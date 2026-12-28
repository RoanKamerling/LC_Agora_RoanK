(function (Agora) {
"use strict";
const formalRoles = new Set(["coach", "admin"]);

const possessiveNouns = [
  "account", "agenda", "agenda-instellingen", "agenda-item", "agenda-itemen", "ai-assistent", "assistent",
  "antwoord", "bericht", "berichten", "browsergegevens", "challenge", "coach", "coachgesprek", "contactrecord",
  "demo-assistent", "doel", "doelen", "eindproduct", "eindproducten", "feedback", "gesprek", "gesprekken",
  "groep", "interesse", "instellingen", "klasgroep", "kleine", "leerproces", "logboek",
  "mooiste", "notitie", "notities", "ontwikkelprofiel", "ontwikkeling", "persoonlijke",
  "persoonlijk", "planning", "plan", "plannen", "profiel", "reflectie", "reflecties",
  "resultaat", "rol", "school", "schoolaccount", "stappenplan", "taak", "taken", "to-do",
  "to-do's", "uiterlijk", "verbinding", "voorbereiding", "voorkeuren", "voortgang", "vraag",
  "eigen", "eerste", "volgende",
  "vragen", "werk", "werkweek", "werelden", "verhaal",
];

const possessivePattern = new RegExp(
  `\\bje(?=\\s+(?:${possessiveNouns.map((noun) => noun.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|")})\\b)`,
  "giu",
);

const formalVerbForms = new Map([
  ["ben", "bent"], ["bent", "bent"], ["doe", "doet"], ["ga", "gaat"], ["heb", "heeft"],
  ["hebt", "heeft"], ["kan", "kunt"], ["kun", "kunt"], ["kunt", "kunt"], ["maak", "maakt"], ["mag", "mag"],
  ["moet", "moet"], ["probeer", "probeert"], ["schrijf", "schrijft"], ["sta", "staat"],
  ["vind", "vindt"], ["vindt", "vindt"], ["voel", "voelt"], ["weet", "weet"], ["wil", "wilt"],
  ["wilt", "wilt"], ["zie", "ziet"], ["ziet", "ziet"], ["hoef", "hoeft"], ["krijg", "krijgt"],
]);

function isCapitalized(value) {
  return value[0] === value[0]?.toLocaleUpperCase("nl-NL");
}

function preserveCase(replacement, original) {
  return isCapitalized(original)
    ? `${replacement[0].toLocaleUpperCase("nl-NL")}${replacement.slice(1)}`
    : replacement;
}

function isFormalRole(role) {
  return formalRoles.has(role);
}

function formatAddressText(value, role) {
  if (!isFormalRole(role) || typeof value !== "string") return value;

  let text = value
    .replace(/\bjezelf\b/giu, (match) => preserveCase("uzelf", match))
    .replace(/\bjouw\b/giu, (match) => preserveCase("uw", match))
    .replace(/\b(je|jij)\s+(\p{L}+)\s+(\p{L}+)\b/giu, (match, pronoun, noun, verb) => {
      if (noun.toLocaleLowerCase("nl-NL") === "zelf") return match;
      const formalVerb = formalVerbForms.get(verb.toLocaleLowerCase("nl-NL"));
      return formalVerb
        ? `${preserveCase("u", pronoun)} uw ${noun} ${formalVerb}`
        : match;
    })
    .replace(possessivePattern, (match) => preserveCase("uw", match));

  text = text.replace(/\b(\p{L}+)\s+(je|jij)\b/giu, (match, verb, pronoun) => {
    const formalVerb = formalVerbForms.get(verb.toLocaleLowerCase("nl-NL"));
    if (!formalVerb) return match;
    return `${preserveCase(formalVerb, verb)} u`;
  });

  text = text.replace(/\b(je|jij)\s+(\p{L}+)\b/giu, (match, pronoun, verb) => {
    const formalVerb = formalVerbForms.get(verb.toLocaleLowerCase("nl-NL"));
    if (!formalVerb) return match;
    return `${preserveCase("u", pronoun)} ${formalVerb}`;
  });

  return text.replace(/\b(je|jij|jou)\b/giu, (match) => preserveCase("u", match));
}

function formatGreeting(access) {
  const role = access?.role;
  const displayName = typeof access?.displayName === "string" ? access.displayName.trim() : "";

  if (role === "student") {
    const fallbackFirstName = displayName.includes("@") ? "" : displayName.split(/\s+/u)[0];
    const firstName = typeof access?.firstName === "string" && access.firstName.trim()
      ? access.firstName.trim()
      : fallbackFirstName;
    return `Hoi ${firstName || "daar"}, fijn dat je er bent`;
  }

  if (isFormalRole(role)) {
    const lastName = typeof access?.lastName === "string" ? access.lastName.trim() : "";
    const salutation = ["meneer", "mevrouw"].includes(access?.salutation) ? access.salutation : "";
    return salutation && lastName
      ? `Goedendag, ${salutation} ${lastName}. Fijn dat u er bent`
      : "Goedendag. Fijn dat u er bent";
  }

  return "Welkom. Fijn dat je er bent";
}

window.Agora = window.Agora || {};
Object.assign(window.Agora, { isFormalRole, formatAddressText, formatGreeting });

})(window.Agora = window.Agora || {});
