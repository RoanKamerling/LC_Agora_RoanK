import test from "node:test";
import assert from "node:assert/strict";
import { loadClassicScripts } from "./test/classic-script-loader.mjs";

const { Agora } = loadClassicScripts(["challenge-phases.js"]);
const {
  CHALLENGE_PHASES,
  migrateChallengePhase,
  migrateChallengePhaseData,
  progressFromMilestones,
  getFeedbackRoundCount,
  reliableChallengePhase,
} = Agora;

test("defines exactly eight stable challenge phases", () => {
  assert.equal(CHALLENGE_PHASES.length, 8);
  assert.deepEqual(CHALLENGE_PHASES.map((phase) => phase.id), [1,2,3,4,5,6,7,8]);
});

test("migrates completed and in-progress challenges without guessing meetings", () => {
  assert.equal(migrateChallengePhase({ status: "Afgerond" }), 8);
  assert.equal(migrateChallengePhase({ status: "In uitvoering", progress: 20 }), 4);
  assert.equal(migrateChallengePhase({ status: "Idee" }), 1);
  assert.equal(migrateChallengePhase({ status: "Onbekend" }), 1);
});

test("preserves an explicit phase and normalizes repeated feedback rounds", () => {
  const challenge = migrateChallengePhaseData({
    status: "In uitvoering",
    phase: 7,
    feedbackRounds: [{ status: "held" }, { status: "processed", date: "2026-12-29" }, null],
  });
  assert.equal(challenge.phase, 7);
  assert.equal(challenge.phaseName, "Verder verbeteren");
  assert.equal(getFeedbackRoundCount(challenge), 2);
  assert.equal(challenge.feedbackRounds[0].status, "held");
});

test("calculates progress only from completed concrete milestones", () => {
  assert.deepEqual(progressFromMilestones({
    milestones: [{ title: "A", done: true }, { title: "B", done: false }],
  }), { completed: 1, total: 2, percent: 50 });
  assert.equal(progressFromMilestones({ milestones: [] }), null);
});

test("does not infer a phase from coach feedback text", () => {
  const challenge = migrateChallengePhaseData({
    status: "In uitvoering",
    coachFeedback: [{ text: "Bekijk je aanpak nog eens." }],
  });
  assert.equal(challenge.phase, 4);
});

test("returns a safe route phase only from explicit or confirmed data", () => {
  assert.deepEqual(reliableChallengePhase({ status: "In uitvoering", progress: 50 }), {
    phase: null,
    source: "unknown",
    label: "Procesfase nog niet bevestigd",
  });
  assert.equal(reliableChallengePhase({ phase: 6, feedbackRounds: [{ status: "held" }] }).phase, 6);
  assert.equal(reliableChallengePhase({
    status: "Afgerond",
    milestones: [{ title: "A", done: true }, { title: "B", done: true }],
  }).phase, 8);
  assert.equal(reliableChallengePhase({
    status: "Afgerond",
    milestones: [{ title: "A", done: false }],
  }).phase, null);
});
