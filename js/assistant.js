(function (Agora) {
"use strict";
const assistantConfig = window.Agora.assistantConfig;
const getRequestVerificationToken = window.Agora.getRequestVerificationToken;
const formatAddressText = window.Agora.formatAddressText;

const responseMoods = new Set(["calm", "thinking", "happy", "celebrate"]);
const humorStyles = new Set(["none", "light", "playful"]);
const answerLengths = new Set(["short", "balanced", "detailed"]);
const answerFormats = new Set(["text", "visual"]);

function getAssistantAvailability(access, config = assistantConfig) {
  if (access?.mode === "demo") return "demo";
  if (access?.mode !== "powerpages" || access.status === "signed-out") return "sign-in-required";
  if (access.status !== "ready") return "role-unavailable";
  if (typeof config.endpoint !== "string" || !config.endpoint.trim()) return "unconfigured";
  return "ready";
}

function isSameOriginEndpoint(endpoint, origin) {
  if (typeof endpoint !== "string" || !endpoint.trim() || endpoint.startsWith("//")) return false;
  try {
    return new URL(endpoint, origin).origin === origin;
  } catch {
    return false;
  }
}

function safePreference(value, allowed, fallback) {
  return allowed.has(value) ? value : fallback;
}

function getRoleHint(role) {
  if (role === "coach") return "coach";
  if (role === "admin") return "beheerder";
  return "leerling";
}

function createDemoAssistantReply(message, preferences = {}, role = "student") {
  const prompt = message.toLocaleLowerCase("nl-NL");
  const persona = getRoleHint(role);
  const idea = preferences.interests?.trim();
  let answer;

  if (/\b(plann|agenda|tijd|overzicht|druk)\w*/u.test(prompt)) {
    answer = persona === "coach"
      ? "Maak het klein en concreet: kies samen één haalbaar doel, prik een kort werkblok en spreek af hoe jullie de voortgang bekijken."
      : persona === "beheerder"
        ? "Begin bij de bedoeling: welk resultaat moet er makkelijker worden? Kies één kleine proef, spreek af waaraan je merkt dat die werkt en evalueer met de betrokken leerlingen en coaches."
        : "Probeer een mini-plan: 1) kies één ding, 2) plan 15 minuten in je agenda, 3) schrijf op wat je eerste stap is. Je hoeft niet alles vandaag af te krijgen.";
  } else if (/\b(vast|lukt|moeilijk|stress|begin|start)\w*/u.test(prompt)) {
    answer = persona === "coach"
      ? "Vraag eerst wat al geprobeerd is en wat de leerling zelf als kleinste volgende stap ziet. Bied daarna twee haalbare opties aan en laat de leerling kiezen."
      : persona === "beheerder"
        ? "Onderzoek eerst waar de drempel zit en betrek de gebruiker bij de oplossing. Een kleine, samen geteste aanpassing is vaak informatiever dan meteen een groot plan."
        : "Dat kan gebeuren. Maak de start zo klein dat hij bijna niet kan mislukken: open het document, schrijf één losse zin of werk twee minuten. Daarna mag je opnieuw kiezen.";
  } else if (/\b(challenge|project|idee|interesse)\w*/u.test(prompt)) {
    answer = persona === "student"
      ? "Zet je idee om in drie stapjes: wat wil je maken of uitzoeken, wat heb je daarvoor nodig en wat kun je deze week als eerste proberen?"
      : "Help de leerling om het idee te vertalen naar een eigen vraag, een haalbaar eerste experiment en één manier om te laten zien wat er geleerd is.";
  } else {
    answer = persona === "coach"
      ? "Een helpende start is een open vraag: wat wil je bereiken, wat heb je al geprobeerd en welke kleine stap voelt haalbaar? Ik kan ook meedenken over planning of feedback."
      : persona === "beheerder"
        ? "Ik kan je helpen een vraag op te delen in een klein plan. Denk aan: doel, betrokkenen, eerste proef en hoe je leert van het resultaat."
        : "Vertel me waar je mee bezig bent. We kunnen samen een idee bedenken, een taak in kleine stappen verdelen of een planning maken.";
  }

  if (idea && persona === "student" && preferences.includePersonalContext) {
    answer += ` Als je wilt, kunnen we jouw interesse in ${idea} gebruiken als inspiratie.`;
  }
  if (preferences.answerLength === "short") {
    answer = answer.split(/[.!?]/u)[0] + ".";
  } else if (preferences.answerLength === "detailed") {
    answer += "\n\nKies nu één actie die je in maximaal 10 minuten kunt doen. Als je wilt, help ik je daarna met de volgende stap.";
  }
  if (preferences.answerFormat === "visual") {
    answer = `💡 Idee\n↓\n🧩 Kleine stap\n↓\n✅ Check hoe het ging\n\n${answer}`;
  }
  if (preferences.humorStyle === "playful") {
    answer += "\n\nGeen perfectie-polities op bezoek vandaag 😉";
  } else if (preferences.humorStyle === "light") {
    answer += "\n\nKleine stapjes tellen ook. Zelfs voor taken met grootheidswaan.";
  }
  const mood = /\b(afgerond|gelukt|klaar)\b/iu.test(prompt) ? "celebrate" : "happy";
  return { reply: formatAddressText(answer, role), mood };
}

async function requestCopilotReply({
  message,
  preferences,
  route,
  access,
}, {
  config = assistantConfig,
  fetchImpl = fetch,
  tokenProvider = getRequestVerificationToken,
  origin = window.location.origin,
} = {}) {
  if (getAssistantAvailability(access, config) !== "ready") {
    throw new Error("De Copilot-assistent is niet beschikbaar voor dit account.");
  }
  if (!isSameOriginEndpoint(config.endpoint, origin)) {
    throw new Error("De Copilot-assistent moet via een endpoint op dezelfde beveiligde website worden aangeroepen.");
  }
  const text = typeof message === "string" ? message.trim() : "";
  if (!text || text.length > 2000) throw new Error("Berichten moeten tussen 1 en 2000 tekens bevatten.");

  const request = {
    message: text,
    page: typeof route === "string" ? route.split(":")[0].slice(0, 40) : "home",
    preferences: {
      humorStyle: safePreference(preferences.humorStyle, humorStyles, "light"),
      answerLength: safePreference(preferences.answerLength, answerLengths, "balanced"),
      answerFormat: safePreference(preferences.answerFormat, answerFormats, "text"),
    },
  };
  if (preferences.includePersonalContext) {
    request.personalContext = Object.fromEntries(
      ["interests", "strengths", "growthAreas"]
        .map((key) => [key, typeof preferences[key] === "string" ? preferences[key].trim().slice(0, 500) : ""])
        .filter(([, value]) => value),
    );
  }

  const token = await tokenProvider();
  const endpoint = new URL(config.endpoint, origin);
  const response = await fetchImpl(`${endpoint.pathname}${endpoint.search}`, {
    method: "POST",
    credentials: "same-origin",
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
      __RequestVerificationToken: token,
    },
    body: JSON.stringify(request),
  });
  if (!response.ok) throw new Error(`Copilot kon niet antwoorden (HTTP ${response.status}).`);

  const result = await response.json();
  if (typeof result?.reply !== "string" || !result.reply.trim() || result.reply.length > 12000) {
    throw new Error("De Copilot-service gaf geen geldig antwoord terug.");
  }
  let image;
  if (result.image !== undefined) {
    if (typeof result.image?.url !== "string"
      || !isSameOriginEndpoint(result.image.url, origin)
      || typeof result.image.alt !== "string"
      || !result.image.alt.trim()
      || result.image.alt.length > 300) {
      throw new Error("De Copilot-service gaf geen veilige afbeelding met beschrijving terug.");
    }
    image = { url: new URL(result.image.url, origin).href, alt: result.image.alt.trim() };
  }
  return {
    reply: result.reply,
    mood: responseMoods.has(result.mood) ? result.mood : "calm",
    ...(image ? { image } : {}),
  };
}

window.Agora = window.Agora || {};
Object.assign(window.Agora, {
  getAssistantAvailability,
  createDemoAssistantReply,
  requestCopilotReply,
});

})(window.Agora = window.Agora || {});
