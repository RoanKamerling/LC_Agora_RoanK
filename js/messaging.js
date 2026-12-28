(function (Agora) {
"use strict";
const logicalNamePattern = /^[a-z][a-z0-9_]*$/;
const navigationNamePattern = /^[A-Za-z][A-Za-z0-9_]*$/;
const guidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const demoStorageKey = "agora-demo-messaging";
const powerPagesMessagingConfig = window.Agora.powerPagesMessagingConfig;
const getRequestVerificationToken = window.Agora.getRequestVerificationToken;

const demoDirectory = [
  { id: "demo-sam", displayName: "Sam de Vries", role: "Leerling" },
  { id: "demo-marit", displayName: "Marit de Vries", role: "Coach" },
  { id: "demo-jesse", displayName: "Jesse van Dijk", role: "Leerling" },
  { id: "demo-lina", displayName: "Lina Bakker", role: "Leerling" },
];

const initialDemoState = {
  conversations: [
    { id: "demo-direct", name: "Marit de Vries", type: "direct", participants: ["demo-sam", "demo-marit"] },
    { id: "demo-class", name: "Agora 2A", type: "class", participants: ["demo-sam", "demo-jesse", "demo-lina"] },
  ],
  messages: {
    "demo-direct": [
      { id: "demo-message-1", senderId: "demo-marit", text: "Hoi Sam! Hoe gaat het met je moestuinplan?", createdOn: "2026-12-02T09:10:00.000Z" },
      { id: "demo-message-2", senderId: "demo-sam", text: "Goed! Ik heb al een fijn plekje op het plein gevonden.", createdOn: "2026-12-02T09:15:00.000Z" },
      { id: "demo-message-3", senderId: "demo-marit", text: "Wat mooi. Neem je je schets mee naar ons gesprek maandag?", createdOn: "2026-12-02T09:20:00.000Z" },
    ],
    "demo-class": [
      { id: "demo-message-4", senderId: "demo-jesse", text: "Wie neemt de zaadjes mee voor de moestuin?", createdOn: "2026-12-02T10:00:00.000Z" },
    ],
  },
};

function isValidName(value) {
  return typeof value === "string" && logicalNamePattern.test(value);
}

function hasAuthenticatedPowerPagesIdentity(access) {
  return access?.mode === "powerpages"
    && access.status === "ready"
    && ["student", "coach"].includes(access.role)
    && guidPattern.test(access.contactId || "");
}

function isMessagingConfigured(config = powerPagesMessagingConfig) {
  if (!config?.conversations || !config?.participants || !config?.messages || !config?.directory) return false;
  const logicalNames = [
    config.contactEntitySet,
    config.conversations.entitySet,
    config.conversations.idColumn,
    config.conversations.nameColumn,
    config.conversations.typeColumn,
    config.participants.entitySet,
    config.participants.idColumn,
    config.participants.conversationLookup,
    config.participants.contactLookup,
    config.participants.invitedByLookup,
    config.messages.entitySet,
    config.messages.idColumn,
    config.messages.conversationLookup,
    config.messages.senderLookup,
    config.messages.bodyColumn,
    config.messages.createdOnColumn,
    config.directory.entitySet,
    config.directory.contactLookup,
    config.directory.displayNameColumn,
    config.directory.roleColumn,
  ];
  const navigationNames = [
    config.conversations.creatorNavigation,
    config.participants.conversationNavigation,
    config.participants.contactNavigation,
    config.participants.invitedByNavigation,
    config.messages.conversationNavigation,
    config.messages.senderNavigation,
  ];
  return logicalNames.every(isValidName)
    && navigationNames.every((name) => typeof name === "string" && navigationNamePattern.test(name))
    && [config.directTypeValue, config.groupTypeValue, config.classTypeValue]
      .every((value) => typeof value === "string" && value.trim().length > 0);
}

function readDemoState() {
  const saved = localStorage.getItem(demoStorageKey);
  if (!saved) return structuredClone(initialDemoState);
  try {
    const state = JSON.parse(saved);
    if (!Array.isArray(state.conversations) || !state.messages || typeof state.messages !== "object") {
      throw new Error("The stored message data has an invalid shape.");
    }
    return state;
  } catch (error) {
    console.error("De lokale demo-berichten konden niet worden gelezen.", error);
    return structuredClone(initialDemoState);
  }
}

function saveDemoState(state) {
  localStorage.setItem(demoStorageKey, JSON.stringify(state));
}

function formatConversation(conversation, participantRows, directory, access, config) {
  const participants = participantRows
    .filter((member) => member[`_${config.participants.conversationLookup}_value`] === conversation[config.conversations.idColumn])
    .map((member) => member[`_${config.participants.contactLookup}_value`])
    .filter(Boolean);
  const otherParticipant = participants.find((contactId) => contactId !== access.contactId);
  const otherUser = directory.find((user) => user.id === otherParticipant);
  const typeValue = conversation[config.conversations.typeColumn];
  const type = typeValue === config.classTypeValue ? "class"
    : typeValue === config.groupTypeValue ? "group"
      : "direct";
  const name = type === "direct"
    ? otherUser?.displayName || "Direct gesprek"
    : conversation[config.conversations.nameColumn] || (type === "class" ? "Klasgroep" : "Groepsgesprek");
  return {
    id: conversation[config.conversations.idColumn],
    name,
    type,
    participants,
  };
}

async function powerPagesRequest(path, { method = "GET", body, headers = {}, returnMetadata = false } = {}) {
  const token = await getRequestVerificationToken();
  const response = await fetch(`/_api/${path}`, {
    method,
    credentials: "same-origin",
    headers: {
      Accept: "application/json",
      __RequestVerificationToken: token,
      ...(body === undefined ? {} : { "Content-Type": "application/json" }),
      ...headers,
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  if (!response.ok) throw new Error(`Power Pages messaging request failed (${response.status}).`);
  const entityId = response.headers?.get("OData-EntityId") || "";
  if (response.status === 204) return returnMetadata ? { payload: null, entityId } : null;
  const text = await response.text();
  const payload = text ? JSON.parse(text) : null;
  return returnMetadata ? { payload, entityId } : payload;
}

async function readCollection(path) {
  const rows = [];
  const seenPaths = new Set();
  let nextPath = path;
  while (nextPath) {
    if (seenPaths.has(nextPath)) throw new Error("The messaging API returned a repeated page link.");
    seenPaths.add(nextPath);
    const payload = await powerPagesRequest(nextPath);
    if (!Array.isArray(payload?.value)) throw new Error("The messaging API returned an invalid collection.");
    rows.push(...payload.value);
    const nextLink = payload["@odata.nextLink"];
    if (!nextLink) break;
    const nextUrl = new URL(nextLink, window.location.origin);
    if (nextUrl.origin !== window.location.origin || !nextUrl.pathname.startsWith("/_api/")) {
      throw new Error("The messaging API returned an unsafe page link.");
    }
    nextPath = `${nextUrl.pathname.slice("/_api/".length)}${nextUrl.search}`;
  }
  return rows;
}

function selectQuery(columns, extra = {}) {
  return new URLSearchParams({
    "$select": columns.join(","),
    "$top": "5000",
    ...extra,
  }).toString();
}

async function loadMessagingInbox(access, config = powerPagesMessagingConfig) {
  if (access.mode === "demo") {
    const state = readDemoState();
    return {
      conversations: state.conversations,
      directory: demoDirectory,
    };
  }
  if (!hasAuthenticatedPowerPagesIdentity(access)) {
    throw new Error("Meld je aan met een toegestaan Leerling- of Coachaccount.");
  }
  if (!isMessagingConfigured(config)) return { status: "unconfigured", conversations: [], directory: [] };

  const { conversations: conversationConfig, participants: participantConfig, directory: directoryConfig } = config;
  const conversationFields = [
    conversationConfig.idColumn,
    conversationConfig.nameColumn,
    conversationConfig.typeColumn,
  ];
  const participantFields = [
    participantConfig.idColumn,
    `_${participantConfig.conversationLookup}_value`,
    `_${participantConfig.contactLookup}_value`,
  ];
  const directoryFields = [
    `_${directoryConfig.contactLookup}_value`,
    directoryConfig.displayNameColumn,
    directoryConfig.roleColumn,
  ];
  const [conversationRows, participantRows, directoryRows] = await Promise.all([
    readCollection(`${conversationConfig.entitySet}?${selectQuery(conversationFields)}`),
    readCollection(`${participantConfig.entitySet}?${selectQuery(participantFields)}`),
    readCollection(`${directoryConfig.entitySet}?${selectQuery(directoryFields)}`),
  ]);
  const directory = directoryRows
    .map((row) => ({
      id: row[`_${directoryConfig.contactLookup}_value`],
      displayName: row[directoryConfig.displayNameColumn],
      role: row[directoryConfig.roleColumn],
    }))
    .filter((user) => guidPattern.test(user.id || "") && typeof user.displayName === "string");
  const conversations = conversationRows.map((conversation) =>
    formatConversation(conversation, participantRows, directory, access, config));

  return { status: "ready", conversations, directory };
}

async function loadConversationMessages(access, conversationId, inbox, config = powerPagesMessagingConfig) {
  if (access.mode === "demo") {
    const state = readDemoState();
    const conversation = state.conversations.find((item) => item.id === conversationId);
    if (!conversation) throw new Error("Het geselecteerde gesprek bestaat niet.");
    return (state.messages[conversationId] || []).map((message) => ({
      ...message,
      own: message.senderId === "demo-sam",
      senderName: demoDirectory.find((user) => user.id === message.senderId)?.displayName || "Onbekende deelnemer",
    }));
  }
  if (!hasAuthenticatedPowerPagesIdentity(access)) {
    throw new Error("Meld je aan met een toegestaan Leerling- of Coachaccount.");
  }
  if (!isMessagingConfigured(config)) throw new Error("De berichtenopslag is nog niet geconfigureerd.");
  if (!guidPattern.test(conversationId || "")) throw new Error("Het gesprek heeft geen geldig ID.");

  const messageConfig = config.messages;
  const query = selectQuery(
    [
      messageConfig.idColumn,
      messageConfig.bodyColumn,
      messageConfig.createdOnColumn,
      `_${messageConfig.senderLookup}_value`,
    ],
    {
      "$filter": `_${messageConfig.conversationLookup}_value eq ${conversationId}`,
      "$orderby": `${messageConfig.createdOnColumn} asc`,
    },
  );
  const rows = await readCollection(`${messageConfig.entitySet}?${query}`);
  return rows.map((row) => {
    const senderId = row[`_${messageConfig.senderLookup}_value`];
    return {
      id: row[messageConfig.idColumn],
      senderId,
      senderName: inbox.directory.find((user) => user.id === senderId)?.displayName || "Deelnemer",
      text: row[messageConfig.bodyColumn],
      createdOn: row[messageConfig.createdOnColumn],
      own: senderId === access.contactId,
    };
  });
}

async function createPowerPagesRecord(entitySet, record, idColumn) {
  const response = await powerPagesRequest(entitySet, {
    method: "POST",
    body: record,
    headers: { Prefer: "return=representation" },
    returnMetadata: true,
  });
  const id = response.payload?.[idColumn] || response.entityId.match(guidPattern)?.[0];
  if (typeof id !== "string" || !guidPattern.test(id)) {
    throw new Error(`Power Pages did not return the new ${entitySet} record ID.`);
  }
  return id;
}

async function deletePowerPagesRecord(entitySet, id) {
  await powerPagesRequest(`${entitySet}(${id})`, { method: "DELETE" });
}

async function createMessagingConversation(access, { name, type, contactIds }, inbox, config = powerPagesMessagingConfig) {
  if (!["direct", "group"].includes(type)) throw new Error("Dit type gesprek kan niet vanuit de app worden aangemaakt.");
  if (typeof name !== "string" || name.trim().length > 80) throw new Error("De groepsnaam mag maximaal 80 tekens bevatten.");
  if (!Array.isArray(contactIds)) throw new Error("Selecteer deelnemers voor het gesprek.");
  const selectedIds = [...new Set([access.mode === "demo" ? "demo-sam" : access.contactId, ...contactIds])];
  if (!name.trim() || contactIds.length < (type === "direct" ? 1 : 2)) {
    throw new Error(type === "direct" ? "Kies een deelnemer voor het gesprek." : "Kies minimaal twee deelnemers voor de groepschat.");
  }
  const eligibleIds = new Set(inbox.directory.map((user) => user.id));
  if (contactIds.some((id) => !eligibleIds.has(id))) {
    throw new Error("Een geselecteerde deelnemer staat niet in de toegestane gebruikerslijst.");
  }
  if (type === "direct") {
    const existing = inbox.conversations.find((conversation) =>
      conversation.type === "direct"
      && selectedIds.length === conversation.participants?.length
      && selectedIds.every((id) => conversation.participants.includes(id)));
    if (existing) return existing;
  }

  if (access.mode === "demo") {
    const state = readDemoState();
    const conversation = {
      id: `demo-conversation-${Date.now()}`,
      name: name.trim(),
      type,
      participants: selectedIds,
    };
    state.conversations.unshift(conversation);
    state.messages[conversation.id] = [];
    saveDemoState(state);
    return conversation;
  }
  if (!hasAuthenticatedPowerPagesIdentity(access)) {
    throw new Error("Meld je aan met een toegestaan Leerling- of Coachaccount.");
  }
  if (!isMessagingConfigured(config)) throw new Error("De berichtenopslag is nog niet geconfigureerd.");
  if (contactIds.some((id) => !guidPattern.test(id))) {
    throw new Error("Een deelnemer heeft geen geldig contact-ID.");
  }

  const conversationConfig = config.conversations;
  const participantConfig = config.participants;
  let conversationId = "";
  const createdMemberIds = [];
  try {
    conversationId = await createPowerPagesRecord(conversationConfig.entitySet, {
      [conversationConfig.nameColumn]: name.trim(),
      [conversationConfig.typeColumn]: type === "direct" ? config.directTypeValue : config.groupTypeValue,
      [`${conversationConfig.creatorNavigation}@odata.bind`]: `/${config.contactEntitySet}(${access.contactId})`,
    }, conversationConfig.idColumn);
    for (const contactId of selectedIds) {
      createdMemberIds.push(await createPowerPagesRecord(participantConfig.entitySet, {
        [`${participantConfig.conversationNavigation}@odata.bind`]: `/${conversationConfig.entitySet}(${conversationId})`,
        [`${participantConfig.contactNavigation}@odata.bind`]: `/${config.contactEntitySet}(${contactId})`,
        [`${participantConfig.invitedByNavigation}@odata.bind`]: `/${config.contactEntitySet}(${access.contactId})`,
      }, participantConfig.idColumn));
    }
  } catch (error) {
    console.error("Berichtengesprek aanmaken of deelnemers koppelen is mislukt.", error);
    const cleanupErrors = [];
    for (const id of createdMemberIds) {
      try {
        await deletePowerPagesRecord(participantConfig.entitySet, id);
      } catch (cleanupError) {
        cleanupErrors.push(cleanupError);
      }
    }
    if (conversationId) {
      try {
        await deletePowerPagesRecord(conversationConfig.entitySet, conversationId);
      } catch (cleanupError) {
        cleanupErrors.push(cleanupError);
      }
    }
    if (cleanupErrors.length) console.error("Aangemaakte gespreksrecords konden niet volledig worden teruggedraaid.", cleanupErrors);
    throw new Error("De groepschat kon niet volledig worden aangemaakt. Controleer de tabelmachtigingen of vraag een beheerder om hulp.");
  }
  return { id: conversationId, name: name.trim(), type, participants: selectedIds };
}

async function sendConversationMessage(access, conversationId, text, config = powerPagesMessagingConfig) {
  const messageText = typeof text === "string" ? text.trim() : "";
  if (!messageText) throw new Error("Een bericht mag niet leeg zijn.");
  if (messageText.length > 4000) throw new Error("Een bericht mag maximaal 4000 tekens bevatten.");
  if (access.mode === "demo") {
    const state = readDemoState();
    if (!state.conversations.some((conversation) => conversation.id === conversationId)) {
      throw new Error("Het geselecteerde gesprek bestaat niet.");
    }
    const message = {
      id: `demo-message-${Date.now()}`,
      senderId: "demo-sam",
      text: messageText,
      createdOn: new Date().toISOString(),
    };
    state.messages[conversationId] ||= [];
    state.messages[conversationId].push(message);
    saveDemoState(state);
    return message;
  }
  if (!hasAuthenticatedPowerPagesIdentity(access)) {
    throw new Error("Meld je aan met een toegestaan Leerling- of Coachaccount.");
  }
  if (!isMessagingConfigured(config)) throw new Error("De berichtenopslag is nog niet geconfigureerd.");
  if (!guidPattern.test(conversationId || "")) {
    throw new Error("Het account of gesprek heeft geen geldig ID.");
  }

  const messageConfig = config.messages;
  await powerPagesRequest(messageConfig.entitySet, {
    method: "POST",
    body: {
      [messageConfig.bodyColumn]: messageText,
      [`${messageConfig.conversationNavigation}@odata.bind`]: `/${config.conversations.entitySet}(${conversationId})`,
      [`${messageConfig.senderNavigation}@odata.bind`]: `/${config.contactEntitySet}(${access.contactId})`,
    },
  });
  return {
    id: `sent-${Date.now()}`,
    senderId: access.contactId,
    senderName: access.displayName,
    text: messageText,
    createdOn: new Date().toISOString(),
    own: true,
  };
}

window.Agora = window.Agora || {};
Object.assign(window.Agora, {
  isMessagingConfigured,
  loadMessagingInbox,
  loadConversationMessages,
  createMessagingConversation,
  sendConversationMessage,
});

})(window.Agora = window.Agora || {});
