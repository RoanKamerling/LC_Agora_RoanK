import test from "node:test";
import assert from "node:assert/strict";
import { loadClassicScripts } from "./test/classic-script-loader.mjs";

const { Agora } = loadClassicScripts([
  "addressing.js",
  "powerpages-auth.config.js",
  "powerpages-auth.js",
  "assistant.config.js",
  "assistant.js",
]);
const {
  createDemoAssistantReply,
  getAssistantAvailability,
  requestCopilotReply,
} = Agora;

const access = { mode: "powerpages", status: "ready", role: "student" };

test("requires a school account and a configured endpoint for live Copilot", () => {
  assert.equal(getAssistantAvailability({ mode: "demo" }), "demo");
  assert.equal(getAssistantAvailability({ mode: "powerpages", status: "signed-out" }), "sign-in-required");
  assert.equal(getAssistantAvailability({ mode: "powerpages", status: "unknown-role" }), "role-unavailable");
  assert.equal(getAssistantAvailability(access, { endpoint: "" }), "unconfigured");
  assert.equal(getAssistantAvailability(access, { endpoint: "/api/assistant" }), "ready");
});

test("demo replies adapt to learner, coach, and administrator roles", () => {
  const prompt = "Help me plannen";
  const student = createDemoAssistantReply(prompt, { answerLength: "short" }, "student");
  const coach = createDemoAssistantReply(prompt, { answerLength: "short" }, "coach");
  const admin = createDemoAssistantReply(prompt, { answerLength: "short" }, "admin");

  assert.notEqual(student.reply, coach.reply);
  assert.notEqual(coach.reply, admin.reply);
  assert.equal(student.mood, "happy");
});

test("Copilot requests stay same-origin and omit identity and personal notes by default", async () => {
  let request;
  const result = await requestCopilotReply({
    message: "Help me plannen",
    preferences: { humorStyle: "playful", answerLength: "short", answerFormat: "text" },
    route: "agenda:today",
    access,
  }, {
    config: { endpoint: "/api/assistant" },
    origin: "https://agora.school.nl",
    tokenProvider: async () => "csrf-token",
    fetchImpl: async (url, options) => {
      request = { url, options };
      return { ok: true, json: async () => ({ reply: "Plan één kleine stap.", mood: "happy" }) };
    },
  });

  assert.equal(result.reply, "Plan één kleine stap.");
  assert.equal(request.url, "/api/assistant");
  assert.equal(request.options.credentials, "same-origin");
  assert.equal(request.options.headers.__RequestVerificationToken, "csrf-token");
  assert.deepEqual(JSON.parse(request.options.body), {
    message: "Help me plannen",
    page: "agenda",
    preferences: { humorStyle: "playful", answerLength: "short", answerFormat: "text" },
  });
});

test("personal development notes are sent only after explicit opt-in and are bounded", async () => {
  let body;
  await requestCopilotReply({
    message: "Help me",
    route: "home",
    access,
    preferences: {
      includePersonalContext: true,
      interests: "  tekenen  ",
      strengths: "x".repeat(900),
      growthAreas: "",
    },
  }, {
    config: { endpoint: "/api/assistant" },
    origin: "https://agora.school.nl",
    tokenProvider: async () => "csrf-token",
    fetchImpl: async (_url, options) => {
      body = JSON.parse(options.body);
      return { ok: true, json: async () => ({ reply: "We kunnen beginnen met een schets." }) };
    },
  });

  assert.equal(body.personalContext.interests, "tekenen");
  assert.equal(body.personalContext.strengths.length, 500);
  assert.equal("growthAreas" in body.personalContext, false);
});

test("rejects cross-origin endpoints and invalid Copilot responses", async () => {
  await assert.rejects(
    requestCopilotReply({ message: "Hoi", preferences: {}, route: "home", access }, {
      config: { endpoint: "https://example.com/collect" },
      origin: "https://agora.school.nl",
      tokenProvider: async () => "csrf-token",
      fetchImpl: async () => assert.fail("A foreign endpoint must not be called."),
    }),
    /zelfde beveiligde website/,
  );
  await assert.rejects(
    requestCopilotReply({ message: "Hoi", preferences: {}, route: "home", access }, {
      config: { endpoint: "/api/assistant" },
      origin: "https://agora.school.nl",
      tokenProvider: async () => "csrf-token",
      fetchImpl: async () => ({ ok: true, json: async () => ({ answer: "not the expected reply field" }) }),
    }),
    /geen geldig antwoord/,
  );
});

test("accepts only same-origin images with accessible alternative text", async () => {
  const request = (image) => requestCopilotReply({
    message: "Maak dit visueel",
    preferences: { answerFormat: "visual" },
    route: "home",
    access,
  }, {
    config: { endpoint: "/api/assistant" },
    origin: "https://agora.school.nl",
    tokenProvider: async () => "csrf-token",
    fetchImpl: async () => ({ ok: true, json: async () => ({ reply: "Een klein stappenplan.", image }) }),
  });

  const result = await request({ url: "/assistant-images/plan.png", alt: "Drie stappen naar je doel" });
  assert.equal(result.image.url, "https://agora.school.nl/assistant-images/plan.png");
  assert.equal(result.image.alt, "Drie stappen naar je doel");
  await assert.rejects(
    request({ url: "https://images.example.com/plan.png", alt: "Stappenplan" }),
    /veilige afbeelding/,
  );
  await assert.rejects(
    request({ url: "/assistant-images/plan.png" }),
    /veilige afbeelding/,
  );
});
