import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";

test("challenge wizard source contains the five guided steps", () => {
  const source = fs.readFileSync(new URL("./js/app.js", import.meta.url), "utf8");
  assert.match(source, /Wat wil je ontdekken/);
  assert.match(source, /Geef je idee een naam/);
  assert.match(source, /Wat wil je leren/);
  assert.match(source, /Hoe wil je beginnen/);
  assert.match(source, /Jouw startpunt/);
});

test("challenge preservation uses stable IDs and an existing challenge lookup", () => {
  const source = fs.readFileSync(new URL("./js/app.js", import.meta.url), "utf8");
  assert.match(source, /challenges\.find\(\(challenge\) => challenge\.id === id\)/);
  assert.match(source, /id: id \|\| `challenge-\${Date.now\(\)}`/);
});

function syncWizardForTest(challenge, formValues, participants, edited) {
  const source = fs.readFileSync(new URL("./js/app.js", import.meta.url), "utf8");
  const start = source.indexOf("function syncChallengeWizardDraft()");
  const end = source.indexOf("function saveChallengeWizardDraft()", start);
  assert.ok(start >= 0 && end > start);
  const form = { dataset: { id: challenge.id } };
  class TestFormData {
    get(key) { return formValues[key] ?? null; }
    getAll(key) { return formValues[key] || []; }
  }
  const context = {
    document: { querySelector: () => form },
    FormData: TestFormData,
    challenges: [challenge],
    challengeWizardDraft: challenge,
    challengeWizardParticipants: participants,
    challengeWizardParticipantsEdited: edited,
    selectedChallengeImage: challenge.imageData || "",
  };
  return vm.runInNewContext(`${source.slice(start, end)}\nsyncChallengeWizardDraft()`, context);
}

test("editing participants preserves completed steps, feedback and an older group count until changed", () => {
  const challenge = {
    id: "existing", title: "Test", otherGroupMembers: 3, participants: [],
    milestones: [{ title: "Eerste", done: true, completedAt: "2026-12-01" }, { title: "Tweede", done: false }],
    coachFeedback: [{ text: "Feedback" }], logs: [{ text: "Logboek" }],
  };
  const unchanged = syncWizardForTest(challenge, { firstStep: "Eerste" }, [], false);
  assert.equal(unchanged.otherGroupMembers, 3);
  assert.equal(JSON.stringify(unchanged.milestones), JSON.stringify(challenge.milestones));
  const updated = syncWizardForTest(challenge, { firstStep: "Eerste" }, ["Joost Bakker"], true);
  assert.equal(updated.otherGroupMembers, 1);
  assert.equal(JSON.stringify(updated.participants), JSON.stringify(["Joost Bakker"]));
  assert.equal(JSON.stringify(updated.milestones), JSON.stringify(challenge.milestones));
  assert.equal(JSON.stringify(updated.coachFeedback), JSON.stringify(challenge.coachFeedback));
  assert.equal(JSON.stringify(updated.logs), JSON.stringify(challenge.logs));
  const removed = syncWizardForTest(challenge, { firstStep: "Eerste" }, [], true);
  assert.equal(removed.otherGroupMembers, 0);
});

test("suggestions exclude the current student, coaches and already selected names", () => {
  const source = fs.readFileSync(new URL("./js/app.js", import.meta.url), "utf8");
  const start = source.indexOf("function challengeStudentSuggestions(");
  const end = source.indexOf("function renderChallengeStudentSuggestions()", start);
  assert.ok(start >= 0 && end > start);
  const context = {
    demoProfiles: [
      { id: "dana", name: "Dana de Vries", role: "student" },
      { id: "joost", name: "Joost Bakker", role: "student" },
      { id: "coach", name: "Joost Coach", role: "coach" },
    ],
    powerPagesAccess: { mode: "demo", userName: "dana" },
    challengeWizardParticipants: [],
  };
  vm.runInNewContext(source.slice(start, end), context);
  assert.equal(context.challengeStudentSuggestions("JO")[0].name, "Joost Bakker");
  assert.equal(context.challengeStudentSuggestions("dana").length, 0);
  assert.equal(context.challengeStudentSuggestions("coach").length, 0);
  context.challengeWizardParticipants = ["Joost Bakker"];
  assert.equal(context.challengeStudentSuggestions("jo").length, 0);
  context.powerPagesAccess.mode = "powerpages";
  context.challengeWizardParticipants = [];
  assert.equal(context.challengeStudentSuggestions("jo").length, 0);
});
