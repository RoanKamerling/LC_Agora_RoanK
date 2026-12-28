(function (Agora) {
"use strict";
const powerPagesAuthConfig = window.Agora.powerPagesAuthConfig;

const identifierPattern = /^[a-z][a-z0-9_]*$/;
const tenantIdPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const contactIdPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function isProfileApiConfigured(config = powerPagesAuthConfig) {
  return typeof config.profileEntitySet === "string"
    && identifierPattern.test(config.profileEntitySet)
    && typeof config.roleColumn === "string"
    && identifierPattern.test(config.roleColumn)
    && typeof config.contactColumn === "string"
    && identifierPattern.test(config.contactColumn)
    && typeof config.studentRoleValue === "string"
    && config.studentRoleValue.trim().length > 0
    && typeof config.coachRoleValue === "string"
    && config.coachRoleValue.trim().length > 0
    && typeof config.adminRoleValue === "string"
    && config.adminRoleValue.trim().length > 0;
}

function resolveRoleFromProfileRows(rows, config = powerPagesAuthConfig) {
  if (!Array.isArray(rows) || rows.length !== 1 || !isProfileApiConfigured(config)) return null;

  const value = rows[0]?.[config.roleColumn];
  if (typeof value !== "string") return null;

  const normalizedValue = value.trim().toLocaleLowerCase("nl-NL");
  if (normalizedValue === config.studentRoleValue.trim().toLocaleLowerCase("nl-NL")) return "student";
  if (normalizedValue === config.coachRoleValue.trim().toLocaleLowerCase("nl-NL")) return "coach";
  if (normalizedValue === config.adminRoleValue.trim().toLocaleLowerCase("nl-NL")) return "admin";
  return null;
}

function canShareCoachFeedback(access) {
  return access?.mode === "demo"
    || (access?.mode === "powerpages" && access.status === "ready" && access.role === "coach");
}

function isLocalDevelopmentHost() {
  return ["localhost", "127.0.0.1", "::1"].includes(window.location.hostname);
}

function isGitHubPagesHost(hostname = window.location.hostname) {
  return typeof hostname === "string"
    && hostname.toLocaleLowerCase("nl-NL").endsWith(".github.io");
}

function getPortalContext() {
  return window.Microsoft?.Dynamic365?.Portal || null;
}

async function getRequestVerificationToken() {
  const response = await fetch("/_layout/tokenhtml", {
    credentials: "same-origin",
    headers: { Accept: "text/html" },
  });
  if (!response.ok) throw new Error(`Token request failed (${response.status}).`);

  const tokenDocument = new DOMParser().parseFromString(await response.text(), "text/html");
  const token = tokenDocument.querySelector('input[name="__RequestVerificationToken"]')?.value;
  if (!token) throw new Error("Power Pages did not provide a request verification token.");
  return token;
}

async function loadCurrentUserRole(config) {
  const token = await getRequestVerificationToken();
  const query = new URLSearchParams({
    "$select": `${config.roleColumn},_${config.contactColumn}_value`,
    "$top": "2",
  });
  const response = await fetch(`/_api/${config.profileEntitySet}?${query}`, {
    credentials: "same-origin",
    headers: {
      Accept: "application/json",
      __RequestVerificationToken: token,
    },
  });
  if (!response.ok) throw new Error(`Role profile request failed (${response.status}).`);

  const payload = await response.json();
  const rows = payload?.value;
  if (!Array.isArray(rows) || rows.length !== 1) {
    return { status: rows?.length > 1 ? "multiple-profiles" : "profile-not-found" };
  }

  const role = resolveRoleFromProfileRows(rows, config);
  if (!role) return { status: "unknown-role" };
  const contactId = rows[0][`_${config.contactColumn}_value`];
  if (typeof contactId !== "string" || !contactIdPattern.test(contactId)) {
    return { status: "profile-contact-missing" };
  }
  return { status: "ready", role, contactId };
}

async function initializePowerPagesAccess(config = powerPagesAuthConfig) {
  if (window.location.protocol === "file:" || isLocalDevelopmentHost()) {
    return {
      mode: "demo",
      status: "ready",
      role: "demo",
      displayName: "Sam",
      userName: "",
      host: "local",
    };
  }
  if (isGitHubPagesHost()) {
    return {
      mode: "demo",
      status: "ready",
      role: "demo",
      displayName: "Sam",
      userName: "",
      host: "github-pages",
    };
  }

  const portal = getPortalContext();
  if (!portal) return { mode: "powerpages", status: "runtime-unavailable" };

  const user = portal.User || {};
  const userName = typeof user.userName === "string" ? user.userName.trim() : "";
  if (!userName) return { mode: "powerpages", status: "signed-out" };

  const firstName = typeof user.firstName === "string" ? user.firstName.trim() : "";
  const lastName = typeof user.lastName === "string" ? user.lastName.trim() : "";
  const displayName = [firstName, lastName]
    .filter((name) => typeof name === "string" && name.trim())
    .join(" ") || userName;
  const salutation = ["meneer", "mevrouw"].includes(
    typeof user.salutation === "string" ? user.salutation.trim().toLocaleLowerCase("nl-NL") : "",
  ) ? user.salutation.trim().toLocaleLowerCase("nl-NL") : "";
  const identity = { mode: "powerpages", displayName, userName, firstName, lastName, salutation };

  if (!isProfileApiConfigured(config)) return { ...identity, status: "profile-api-unconfigured" };

  try {
    return { ...identity, ...await loadCurrentUserRole(config) };
  } catch (error) {
    console.error("Power Pages gebruikersrol kon niet worden geladen.", error);
    return { ...identity, status: "role-load-failed" };
  }
}

async function signInWithSchoolAccount() {
  const tenantId = getPortalContext()?.tenant;
  if (typeof tenantId !== "string" || !tenantIdPattern.test(tenantId)) {
    throw new Error("De Microsoft Entra-tenant is niet beschikbaar. Controleer de Power Pages-identiteitsprovider.");
  }

  const token = await getRequestVerificationToken();
  const form = document.createElement("form");
  form.method = "post";
  form.action = "/Account/Login/ExternalLogin";
  form.hidden = true;

  for (const [name, value] of [
    ["__RequestVerificationToken", token],
    ["provider", `https://login.windows.net/${tenantId}/`],
  ]) {
    const input = document.createElement("input");
    input.type = "hidden";
    input.name = name;
    input.value = value;
    form.append(input);
  }

  document.body.append(form);
  form.submit();
}

function signOutFromPowerPages() {
  window.location.assign("/Account/Login/LogOff?returnUrl=%2F");
}

window.Agora = window.Agora || {};
Object.assign(window.Agora, {
  canShareCoachFeedback,
  initializePowerPagesAccess,
  signInWithSchoolAccount,
  signOutFromPowerPages,
  isProfileApiConfigured,
  resolveRoleFromProfileRows,
  isGitHubPagesHost,
  getRequestVerificationToken,
});

})(window.Agora = window.Agora || {});
