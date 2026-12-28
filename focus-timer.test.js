import assert from "node:assert/strict";
import test from "node:test";
import { loadClassicScripts } from "./test/classic-script-loader.mjs";

const { Agora } = loadClassicScripts(["focus-timer.js"]);
const {
  focusElapsedMilliseconds,
  focusGrowthStage,
  focusMinutes,
  focusRemainingMilliseconds,
  focusCelebrationExpiresAt,
  isFocusCelebrationVisible,
  normalizeFocusTarget,
} = Agora;

test("keeps a completed sunflower visible for five minutes and then hides it", () => {
  const completedAt = 1000;
  const expiresAt = focusCelebrationExpiresAt(completedAt);
  assert.equal(expiresAt, 301000);
  assert.equal(isFocusCelebrationVisible(expiresAt, expiresAt - 1), true);
  assert.equal(isFocusCelebrationVisible(expiresAt, expiresAt), false);
  assert.equal(isFocusCelebrationVisible("invalid", completedAt), false);
});

test("validates focus targets in five-minute increments", () => {
  assert.equal(normalizeFocusTarget(5), 5);
  assert.equal(normalizeFocusTarget(180), 180);
  assert.equal(normalizeFocusTarget(7), 25);
  assert.equal(normalizeFocusTarget(181), 25);
});

test("excludes paused time from elapsed focus and countdown", () => {
  const session = { startedAt: 1000, targetMinutes: 5, pausedMs: 30000, pausedAt: 61000 };
  assert.equal(focusElapsedMilliseconds(session, 91000), 30000);
  assert.equal(focusRemainingMilliseconds(session, 91000), 270000);
  assert.equal(focusMinutes(session, 91000), 0);
});

test("counts whole focused minutes and stops the countdown at zero", () => {
  const session = { startedAt: 1000, targetMinutes: 5, pausedMs: 0, pausedAt: 0 };
  assert.equal(focusMinutes(session, 301000), 5);
  assert.equal(focusRemainingMilliseconds(session, 301000), 0);
});

test("advances the sunflower stages in proportion to the chosen focus goal", () => {
  const session = { startedAt: 1000, targetMinutes: 10, pausedMs: 0, pausedAt: 0 };
  assert.equal(focusGrowthStage(session, 1000), "seed");
  assert.equal(focusGrowthStage(session, 61000), "sprout");
  assert.equal(focusGrowthStage(session, 201000), "growing");
  assert.equal(focusGrowthStage(session, 433000), "bud");
  assert.equal(focusGrowthStage(session, 541000), "bloom");
});
