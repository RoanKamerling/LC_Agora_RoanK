(function (Agora) {
"use strict";
const FOCUS_DEFAULT_MINUTES = 25;
const FOCUS_MIN_MINUTES = 5;
const FOCUS_MAX_MINUTES = 180;
const FOCUS_STEP_MINUTES = 5;
const FOCUS_CELEBRATION_DURATION_MS = 5 * 60 * 1000;

function focusCelebrationExpiresAt(completedAt = Date.now()) {
  return completedAt + FOCUS_CELEBRATION_DURATION_MS;
}

function isFocusCelebrationVisible(expiresAt, now = Date.now()) {
  const timestamp = Number(expiresAt);
  return Number.isFinite(timestamp) && timestamp > now;
}

function normalizeFocusTarget(value) {
  const minutes = Number(value);
  return Number.isInteger(minutes)
    && minutes >= FOCUS_MIN_MINUTES
    && minutes <= FOCUS_MAX_MINUTES
    && minutes % FOCUS_STEP_MINUTES === 0
    ? minutes
    : FOCUS_DEFAULT_MINUTES;
}

function focusElapsedMilliseconds(session, now = Date.now()) {
  const startedAt = Number(session?.startedAt);
  if (!Number.isFinite(startedAt) || startedAt <= 0) return 0;
  const pausedMs = Number(session.pausedMs) || 0;
  const pausedAt = Number(session.pausedAt) || 0;
  const currentPauseMs = pausedAt > 0 ? Math.max(0, now - pausedAt) : 0;
  return Math.max(0, now - startedAt - pausedMs - currentPauseMs);
}

function focusMinutes(session, now = Date.now()) {
  return Math.floor(focusElapsedMilliseconds(session, now) / 60000);
}

function focusRemainingMilliseconds(session, now = Date.now()) {
  const targetMinutes = normalizeFocusTarget(session?.targetMinutes);
  return Math.max(0, targetMinutes * 60000 - focusElapsedMilliseconds(session, now));
}

function focusGrowthStage(session, now = Date.now()) {
  const targetMinutes = normalizeFocusTarget(session?.targetMinutes);
  const progress = focusElapsedMilliseconds(session, now) / (targetMinutes * 60000);
  if (progress >= 0.9) return "bloom";
  if (progress >= 0.72) return "bud";
  if (progress >= 0.32) return "growing";
  if (progress >= 0.08) return "sprout";
  return "seed";
}

window.Agora = window.Agora || {};
Object.assign(window.Agora, {
  FOCUS_DEFAULT_MINUTES,
  FOCUS_MIN_MINUTES,
  FOCUS_MAX_MINUTES,
  FOCUS_STEP_MINUTES,
  focusCelebrationExpiresAt,
  isFocusCelebrationVisible,
  normalizeFocusTarget,
  focusElapsedMilliseconds,
  focusMinutes,
  focusRemainingMilliseconds,
  focusGrowthStage,
});

})(window.Agora = window.Agora || {});
