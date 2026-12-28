import test from "node:test";
import assert from "node:assert/strict";
import { loadClassicScripts } from "./test/classic-script-loader.mjs";

const { Agora } = loadClassicScripts(["addressing.js"]);
const { formatAddressText, formatGreeting } = Agora;

test("keeps informal pronouns for coaches and administrators", () => {
  const copy = "Waar ben je goed in? Wat wil jij ontdekken? Je kunt je agenda en je profiel bekijken.";

  assert.equal(formatAddressText(copy, "coach"), copy);
  assert.equal(formatAddressText("Vraag je coach om feedback en kies daarna je volgende stap.", "admin"), "Vraag je coach om feedback en kies daarna je volgende stap.");
  assert.equal(formatAddressText("Typ je bericht… Open je AI-assistent.", "coach"), "Typ je bericht… Open je AI-assistent.");
  assert.equal(formatAddressText("Ik ben je demo-assistent. Waar kan ik je mee helpen?", "coach"), "Ik ben je demo-assistent. Waar kan ik je mee helpen?");
  assert.equal(formatAddressText("Deze dagen gelden als dagen waarop je taken kunt inplannen.", "coach"), "Deze dagen gelden als dagen waarop je taken kunt inplannen.");
  assert.equal(formatAddressText("Deel alleen wat je zelf wilt bewaren.", "coach"), "Deel alleen wat je zelf wilt bewaren.");
});

test("keeps informal copy for students", () => {
  const copy = "Wat wil je ontdekken? Je kunt je eigen plan maken.";
  assert.equal(formatAddressText(copy, "student"), copy);
});

test("greets every profile informally", () => {
  assert.equal(
    formatGreeting({ role: "student", displayName: "Dana", firstName: "Dana" }),
    "Hoi Dana, fijn dat je er bent",
  );
  assert.equal(formatGreeting({ role: "student", displayName: "dana@example.nl" }), "Hoi daar, fijn dat je er bent");
  assert.equal(
    formatGreeting({ role: "coach", displayName: "Jan Jansen", firstName: "Jan", lastName: "Jansen", salutation: "meneer" }),
    "Hoi Jan, fijn dat je er bent",
  );
  assert.equal(
    formatGreeting({ role: "admin", displayName: "Berend Botje", firstName: "Berend", lastName: "Botje" }),
    "Hoi Berend, fijn dat je er bent",
  );
});
