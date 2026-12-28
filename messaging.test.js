import test from "node:test";
import assert from "node:assert/strict";
import { loadClassicScripts } from "./test/classic-script-loader.mjs";

const { Agora } = loadClassicScripts([
  "powerpages-auth.config.js",
  "powerpages-auth.js",
  "powerpages-messaging.config.js",
  "messaging.js",
]);
const {
  createMessagingConversation,
  isMessagingConfigured,
  loadConversationMessages,
  loadMessagingInbox,
  sendConversationMessage,
} = Agora;

const messagingConfig = {
  contactEntitySet: "contacts",
  directTypeValue: "direct",
  groupTypeValue: "group",
  classTypeValue: "class",
  conversations: {
    entitySet: "agora_conversations",
    idColumn: "agora_conversationid",
    nameColumn: "agora_name",
    typeColumn: "agora_type",
    creatorNavigation: "agora_Creator",
  },
  participants: {
    entitySet: "agora_conversationparticipants",
    idColumn: "agora_conversationparticipantid",
    conversationLookup: "agora_conversation",
    contactLookup: "agora_contact",
    invitedByLookup: "agora_invitedby",
    conversationNavigation: "agora_Conversation",
    contactNavigation: "agora_Contact",
    invitedByNavigation: "agora_InvitedBy",
  },
  messages: {
    entitySet: "agora_messages",
    idColumn: "agora_messageid",
    conversationLookup: "agora_conversation",
    senderLookup: "agora_sender",
    bodyColumn: "agora_body",
    createdOnColumn: "createdon",
    conversationNavigation: "agora_Conversation",
    senderNavigation: "agora_Sender",
  },
  directory: {
    entitySet: "agora_messagingdirectories",
    contactLookup: "agora_contact",
    displayNameColumn: "agora_displayname",
    roleColumn: "agora_role",
  },
};

test("requires every configured Dataverse messaging entity and field", () => {
  assert.equal(isMessagingConfigured(messagingConfig), true);
  assert.equal(isMessagingConfigured({ ...messagingConfig, messages: undefined }), false);
  assert.equal(isMessagingConfigured(), false);
});

test("creates a local group and persists messages in demo mode", async (t) => {
  const originalStorageDescriptor = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
  const store = new Map();
  Object.defineProperty(globalThis, "localStorage", {
    configurable: true,
    writable: true,
    value: {
      getItem: (key) => store.get(key) || null,
      setItem: (key, value) => store.set(key, value),
    },
  });
  t.after(() => {
    if (originalStorageDescriptor) Object.defineProperty(globalThis, "localStorage", originalStorageDescriptor);
    else delete globalThis.localStorage;
  });

  const access = { mode: "demo" };
  const inbox = await loadMessagingInbox(access);
  const conversation = await createMessagingConversation(
    access,
    { name: "Projectgroep", type: "group", contactIds: ["demo-jesse", "demo-lina"] },
    inbox,
  );
  const sent = await sendConversationMessage(access, conversation.id, "Tot morgen!");
  const messages = await loadConversationMessages(access, conversation.id, inbox);

  assert.equal(conversation.participants.length, 3);
  assert.equal(sent.text, "Tot morgen!");
  assert.equal(messages.at(-1).own, true);
  assert.equal(messages.at(-1).senderName, "Sam de Vries");
});

test("loads Power Pages conversations through the authenticated Web API", async (t) => {
  const originalWindow = globalThis.window;
  const originalFetch = globalThis.fetch;
  const originalDOMParser = globalThis.DOMParser;
  t.after(() => {
    if (originalWindow === undefined) delete globalThis.window;
    else globalThis.window = originalWindow;
    if (originalFetch === undefined) delete globalThis.fetch;
    else globalThis.fetch = originalFetch;
    if (originalDOMParser === undefined) delete globalThis.DOMParser;
    else globalThis.DOMParser = originalDOMParser;
  });

  const selfId = "00000000-0000-0000-0000-000000000001";
  const coachId = "00000000-0000-0000-0000-000000000002";
  const conversationId = "00000000-0000-0000-0000-000000000003";
  globalThis.window = { location: { origin: "https://agora.school.nl" } };
  globalThis.DOMParser = class {
    parseFromString() {
      return { querySelector: () => ({ value: "csrf-token" }) };
    }
  };
  const apiRequests = [];
  globalThis.fetch = async (url, options) => {
    if (url === "/_layout/tokenhtml") {
      return { ok: true, status: 200, text: async () => "<html></html>" };
    }
    apiRequests.push({ url, options });
    const records = url.includes("/agora_conversations?")
      ? [{
        agora_conversationid: conversationId,
        agora_name: "Coach",
        agora_type: "direct",
      }]
      : url.includes("/agora_conversationparticipants?")
        ? [
          { _agora_conversation_value: conversationId, _agora_contact_value: selfId },
          { _agora_conversation_value: conversationId, _agora_contact_value: coachId },
        ]
        : [{
          _agora_contact_value: coachId,
          agora_displayname: "Coach Ada",
          agora_role: "Coach",
        }];
    return { ok: true, status: 200, text: async () => JSON.stringify({ value: records }) };
  };

  const inbox = await loadMessagingInbox({
    mode: "powerpages",
    status: "ready",
    role: "student",
    contactId: selfId,
  }, messagingConfig);

  assert.equal(inbox.status, "ready");
  assert.equal(inbox.conversations[0].name, "Coach Ada");
  assert.deepEqual(inbox.conversations[0].participants, [selfId, coachId]);
  assert.equal(apiRequests.length, 3);
  assert.ok(apiRequests.every((request) => request.options.headers.__RequestVerificationToken === "csrf-token"));
});

test("creates members and sends messages as the authenticated contact", async (t) => {
  const originalFetch = globalThis.fetch;
  const originalDOMParser = globalThis.DOMParser;
  t.after(() => {
    if (originalFetch === undefined) delete globalThis.fetch;
    else globalThis.fetch = originalFetch;
    if (originalDOMParser === undefined) delete globalThis.DOMParser;
    else globalThis.DOMParser = originalDOMParser;
  });

  const selfId = "00000000-0000-0000-0000-000000000001";
  const recipientOne = "00000000-0000-0000-0000-000000000002";
  const recipientTwo = "00000000-0000-0000-0000-000000000003";
  const conversationId = "00000000-0000-0000-0000-000000000004";
  const apiRequests = [];
  globalThis.DOMParser = class {
    parseFromString() {
      return { querySelector: () => ({ value: "csrf-token" }) };
    }
  };
  globalThis.fetch = async (url, options) => {
    if (url === "/_layout/tokenhtml") {
      return { ok: true, status: 200, text: async () => "<html></html>" };
    }
    apiRequests.push({ url, options });
    if (url === "/_api/agora_conversations") {
      return {
        ok: true,
        status: 201,
        headers: { get: () => "" },
        text: async () => JSON.stringify({ agora_conversationid: conversationId }),
      };
    }
    if (url === "/_api/agora_messages") {
      return { ok: true, status: 204, headers: { get: () => "" }, text: async () => "" };
    }
    const memberNumber = apiRequests.filter((request) => request.url === url).length;
    return {
      ok: true,
      status: 201,
      headers: { get: () => "" },
      text: async () => JSON.stringify({
        agora_conversationparticipantid: `00000000-0000-0000-0000-${String(memberNumber).padStart(12, "0")}`,
      }),
    };
  };

  const access = {
    mode: "powerpages",
    status: "ready",
    role: "coach",
    contactId: selfId,
    displayName: "Coach Ada",
  };
  const inbox = {
    directory: [
      { id: recipientOne, displayName: "Leerling Een", role: "Leerling" },
      { id: recipientTwo, displayName: "Leerling Twee", role: "Leerling" },
    ],
  };
  const conversation = await createMessagingConversation(
    access,
    { name: "Projectgroep", type: "group", contactIds: [recipientOne, recipientTwo] },
    inbox,
    messagingConfig,
  );
  await sendConversationMessage(access, conversation.id, "Starten we morgen?", messagingConfig);

  const participantRequests = apiRequests.filter((request) => request.url === "/_api/agora_conversationparticipants");
  assert.equal(participantRequests.length, 3);
  const memberPayloads = participantRequests.map((request) => JSON.parse(request.options.body));
  assert.deepEqual(
    memberPayloads.map((payload) => payload["agora_Contact@odata.bind"]).sort(),
    [`/contacts(${selfId})`, `/contacts(${recipientOne})`, `/contacts(${recipientTwo})`].sort(),
  );
  assert.ok(memberPayloads.every((payload) => payload["agora_InvitedBy@odata.bind"] === `/contacts(${selfId})`));
  assert.equal(
    JSON.parse(apiRequests.find((request) => request.url === "/_api/agora_conversations").options.body)["agora_Creator@odata.bind"],
    `/contacts(${selfId})`,
  );
  assert.equal(
    JSON.parse(apiRequests.find((request) => request.url === "/_api/agora_messages").options.body)["agora_Sender@odata.bind"],
    `/contacts(${selfId})`,
  );
});
