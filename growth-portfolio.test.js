import test from "node:test";
import assert from "node:assert/strict";
import { loadClassicScripts } from "./test/classic-script-loader.mjs";

const { Agora } = loadClassicScripts(["growth-portfolio.js"]);
const { derivePortfolio, normalizeLocationDistribution, statusCategory } = Agora;

test("maps existing statuses into non-overlapping progress categories", () => {
  assert.equal(statusCategory({ status: "Idee", progress: 0 }), "not-started");
  assert.equal(statusCategory({ status: "In uitvoering", progress: 58 }), "started");
  assert.equal(statusCategory({ status: "Afgerond", progress: 100 }), "completed");
  assert.equal(statusCategory({ status: "Nog onbekend" }), "unknown");
});

test("accepts complete location distributions only when they sum to 100", () => {
  assert.deepEqual(normalizeLocationDistribution({
    workplace: 30,
    schoolElsewhere: 20,
    outside: 50,
    workField: 0,
  }), {
    workplace: 30,
    schoolElsewhere: 20,
    outside: 50,
    workField: 0,
  });
  assert.equal(normalizeLocationDistribution({
    workplace: 30,
    schoolElsewhere: 20,
    outside: 40,
    workField: 0,
  }), null);
});

test("keeps missing collaboration and deadlines unknown", () => {
  const result = derivePortfolio([{
    id: "unknown",
    title: "Onbekende challenge",
    status: "In uitvoering",
  }], "2026-12-29");
  assert.equal(result.rows[0].otherGroupMembers, null);
  assert.equal(result.rows[0].deadline, null);
  assert.equal(result.deadlines.unknown, 1);
});

test("counts deadlines and excludes completed challenges from open deadlines", () => {
  const result = derivePortfolio([
    { id: "a", title: "Aankomend", status: "In uitvoering", deadline: "2027-01-01" },
    { id: "b", title: "Verstreken", status: "In uitvoering", deadline: "2026-12-20" },
    { id: "c", title: "Voltooid", status: "Afgerond", deadline: "2026-12-20" },
  ], "2026-12-29");
  assert.equal(result.deadlines.upcoming, 1);
  assert.equal(result.deadlines.expired, 1);
  assert.equal(result.rows.find((row) => row.id === "c").remainingDays, -9);
});

test("counts a challenge in each selected world without mixing it into an unknown world", () => {
  const result = derivePortfolio([{
    id: "worlds",
    title: "Meer werelden",
    status: "In uitvoering",
    selectedWorlds: ["Artistieke wereld", "Wetenschappelijke wereld", "Onbekende wereld"],
  }]);
  assert.equal(result.worldCounts.Artistiek, 1);
  assert.equal(result.worldCounts.Wetenschappelijk, 1);
  assert.equal(result.worldCounts.Maatschappelijk, 0);
});

test("reports zero group members as zelfstandig and a positive value as samenwerken", () => {
  const result = derivePortfolio([
    { id: "solo", title: "Alleen", status: "In uitvoering", otherGroupMembers: 0 },
    { id: "together", title: "Samen", status: "In uitvoering", otherGroupMembers: 2 },
  ]);
  assert.equal(result.collaboration.solo, 1);
  assert.equal(result.collaboration.together, 1);
  assert.equal(result.collaboration.unknown, 0);
});

test("returns a useful empty derivation for no challenges", () => {
  const result = derivePortfolio([]);
  assert.deepEqual(result.rows, []);
  assert.deepEqual(result.progress, { notStarted: 0, started: 0, completed: 0, unknown: 0 });
  assert.equal(result.worldCounts.Artistiek, 0);
});
