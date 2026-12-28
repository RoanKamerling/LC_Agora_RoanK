import test from "node:test";
import assert from "node:assert/strict";
import { loadClassicScripts } from "./test/classic-script-loader.mjs";

const { Agora } = loadClassicScripts([
  "powerpages-auth.config.js",
  "powerpages-auth.js",
]);
const {
  canShareCoachFeedback,
  initializePowerPagesAccess,
  isGitHubPagesHost,
  isProfileApiConfigured,
  resolveRoleFromProfileRows,
} = Agora;

const config = {
  profileEntitySet: "agora_userprofiles",
  roleColumn: "agora_role",
  contactColumn: "agora_contact",
  studentRoleValue: "Leerling",
  coachRoleValue: "Coach",
  adminRoleValue: "Beheerder",
};

test("resolves configured learner and coach roles without case sensitivity", () => {
  assert.equal(resolveRoleFromProfileRows([{ agora_role: "Leerling" }], config), "student");
  assert.equal(resolveRoleFromProfileRows([{ agora_role: "COACH" }], config), "coach");
  assert.equal(resolveRoleFromProfileRows([{ agora_role: "BEHEERDER" }], config), "admin");
});

test("does not resolve missing, duplicate, or unrecognized role profiles", () => {
  assert.equal(resolveRoleFromProfileRows([], config), null);
  assert.equal(resolveRoleFromProfileRows([{ agora_role: "Leerling" }, { agora_role: "Coach" }], config), null);
  assert.equal(resolveRoleFromProfileRows([{ agora_role: "Directeur" }], config), null);
});

test("requires valid Dataverse identifiers before making a profile request", () => {
  assert.equal(isProfileApiConfigured(config), true);
  assert.equal(isProfileApiConfigured({ ...config, profileEntitySet: "agora userprofiles" }), false);
  assert.equal(isProfileApiConfigured({ ...config, roleColumn: "" }), false);
  assert.equal(isProfileApiConfigured({ ...config, contactColumn: "" }), false);
  assert.equal(isProfileApiConfigured({ ...config, profileEntitySet: undefined }), false);
});

test("allows coach feedback only for a verified coach role in Power Pages", () => {
  assert.equal(canShareCoachFeedback({ mode: "powerpages", status: "ready", role: "coach" }), true);
  assert.equal(canShareCoachFeedback({ mode: "powerpages", status: "ready", role: "student" }), false);
  assert.equal(canShareCoachFeedback({ mode: "powerpages", status: "role-load-failed", role: "coach" }), false);
  assert.equal(canShareCoachFeedback({ mode: "demo" }), true);
});

test("recognizes GitHub Pages hosts as static demo hosting", () => {
  assert.equal(isGitHubPagesHost("roankamerling.github.io"), true);
  assert.equal(isGitHubPagesHost("LC-AGORA.GITHUB.IO"), true);
  assert.equal(isGitHubPagesHost("agora.school.nl"), false);
  assert.equal(isGitHubPagesHost(""), false);
});

test("initializes GitHub Pages hosts without Power Pages runtime calls", async (t) => {
  const originalWindow = globalThis.window;
  const originalFetch = globalThis.fetch;
  t.after(() => {
    if (originalWindow === undefined) delete globalThis.window;
    else globalThis.window = originalWindow;
    if (originalFetch === undefined) delete globalThis.fetch;
    else globalThis.fetch = originalFetch;
  });

  globalThis.window = {
    location: { hostname: "roankamerling.github.io" },
  };
  let fetchCalled = false;
  globalThis.fetch = async () => {
    fetchCalled = true;
    throw new Error("Static demo must not call the Power Pages API");
  };

  const access = await initializePowerPagesAccess(config);

  assert.deepEqual(
    { mode: access.mode, status: access.status, host: access.host },
    { mode: "demo", status: "ready", host: "github-pages" },
  );
  assert.equal(fetchCalled, false);
});

test("loads the current account role through the scoped Power Pages Web API", async (t) => {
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

  globalThis.window = {
    location: { hostname: "agora.school.nl" },
    Microsoft: {
      Dynamic365: {
        Portal: { User: { userName: "leerling@example.nl", firstName: "Ada", lastName: "Voorbeeld" } },
      },
    },
  };
  globalThis.DOMParser = class {
    parseFromString() {
      return { querySelector: () => ({ value: "csrf-token" }) };
    }
  };
  const requests = [];
  globalThis.fetch = async (url, options) => {
    requests.push({ url, options });
    if (url === "/_layout/tokenhtml") {
      return { ok: true, status: 200, text: async () => "<html></html>" };
    }
    return {
      ok: true,
      status: 200,
      json: async () => ({
        value: [{
          agora_role: "Leerling",
          _agora_contact_value: "00000000-0000-0000-0000-000000000001",
        }],
      }),
    };
  };

  const access = await initializePowerPagesAccess(config);

  assert.deepEqual(
    {
      status: access.status,
      role: access.role,
      displayName: access.displayName,
      contactId: access.contactId,
    },
    {
      status: "ready",
      role: "student",
      displayName: "Ada Voorbeeld",
      contactId: "00000000-0000-0000-0000-000000000001",
    },
  );
  assert.equal(requests.length, 2);
  assert.match(requests[1].url, /^\/_api\/agora_userprofiles\?/);
  assert.equal(requests[1].options.headers.__RequestVerificationToken, "csrf-token");
});
