import test from "node:test";
import assert from "node:assert/strict";
import { loadClassicScripts } from "./test/classic-script-loader.mjs";

const { Agora } = loadClassicScripts(["addressing.js"]);
const { formatAddressText, formatGreeting } = Agora;

test("formats formal pronouns and common verb forms for coaches and administrators", () => {
  const copy = "Waar ben je goed in? Wat wil jij ontdekken? Je kunt je agenda en je profiel bekijken.";

  assert.equal(
    formatAddressText(copy, "coach"),
    "Waar bent u goed in? Wat wilt u ontdekken? U kunt uw agenda en uw profiel bekijken.",
  );
  assert.equal(
    formatAddressText("Vraag je coach om feedback en kies daarna je volgende stap.", "admin"),
    "Vraag uw coach om feedback en kies daarna uw volgende stap.",
  );
  assert.equal(formatAddressText("Typ je bericht… Open je AI-assistent.", "coach"), "Typ uw bericht… Open uw AI-assistent.");
  assert.equal(
    formatAddressText("Ik ben je demo-assistent. Waar kan ik je mee helpen?", "coach"),
    "Ik ben uw demo-assistent. Waar kan ik u mee helpen?",
  );
  assert.equal(
    formatAddressText("Deze dagen gelden als dagen waarop je taken kunt inplannen.", "coach"),
    "Deze dagen gelden als dagen waarop u uw taken kunt inplannen.",
  );
  assert.equal(formatAddressText("Deel alleen wat je zelf wilt bewaren.", "coach"), "Deel alleen wat u zelf wilt bewaren.");
});

test("keeps informal copy for students", () => {
  const copy = "Wat wil je ontdekken? Je kunt je eigen plan maken.";
  assert.equal(formatAddressText(copy, "student"), copy);
});

test("greets students by first name and formal roles by title and surname", () => {
  assert.equal(
    formatGreeting({ role: "student", displayName: "Dana", firstName: "Dana" }),
    "Hoi Dana, fijn dat je er bent",
  );
  assert.equal(formatGreeting({ role: "student", displayName: "dana@example.nl" }), "Hoi daar, fijn dat je er bent");
  assert.equal(
    formatGreeting({ role: "coach", displayName: "Jan Jansen", lastName: "Jansen", salutation: "meneer" }),
    "Goedendag, meneer Jansen. Fijn dat u er bent",
  );
  assert.equal(
    formatGreeting({ role: "admin", displayName: "Berend Botje", lastName: "Botje" }),
    "Goedendag. Fijn dat u er bent",
  );
});
