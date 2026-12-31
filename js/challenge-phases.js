(function (Agora) {
"use strict";

const CHALLENGE_PHASES = Object.freeze([
  Object.freeze({ id: 1, key: "prepare", name: "Voorbereiden", action: "Verken je idee en vul je voorbereiding aan." }),
  Object.freeze({ id: 2, key: "start-conversation", name: "Startgesprek", action: "Plan je startgesprek met je coach." }),
  Object.freeze({ id: 3, key: "process-feedback", name: "Feedback verwerken", action: "Verwerk de inzichten uit je startgesprek." }),
  Object.freeze({ id: 4, key: "execute", name: "Uitvoeren", action: "Werk aan je volgende concrete stap." }),
  Object.freeze({ id: 5, key: "share-feedback", name: "Feedbackmoment", action: "Deel je voortgang en vraag om feedback." }),
  Object.freeze({ id: 6, key: "feedback-conversation", name: "Feedbackgesprek", action: "Plan je feedbackgesprek." }),
  Object.freeze({ id: 7, key: "improve", name: "Verder verbeteren", action: "Pas feedback toe en versterk je challenge." }),
  Object.freeze({ id: 8, key: "complete", name: "Afronden", action: "Rond je challenge af en reflecteer." }),
]);

function isObject(value) {
  return value && typeof value === "object" && !Array.isArray(value);
}

function validPhase(value) {
  const number = Number(value);
  return Number.isInteger(number) && number >= 1 && number <= 8 ? number : null;
}

function normalizeFeedbackRounds(rounds) {
  if (!Array.isArray(rounds)) return [];
  return rounds
    .filter(isObject)
    .map((round, index) => ({
      id: typeof round.id === "string" && round.id ? round.id : `feedback-${index + 1}`,
      status: ["planned", "held", "processed"].includes(round.status) ? round.status : "unknown",
      date: typeof round.date === "string" ? round.date : null,
      note: typeof round.note === "string" ? round.note : "",
    }));
}

function migrateChallengePhase(challenge) {
  if (!isObject(challenge)) return 1;
  const explicitPhase = validPhase(challenge.phase);
  if (explicitPhase) return explicitPhase;
  if (challenge.status === "Afgerond" || challenge.status === "Voltooid") return 8;
  if (typeof challenge.progress === "number" && challenge.progress >= 100) return 8;
  if (challenge.status === "In uitvoering") return 4;
  if (challenge.status === "Idee" || challenge.status === "Idee genoteerd") return 1;
  return 1;
}

function migrateChallengePhaseData(challenge) {
  if (!isObject(challenge)) return challenge;
  const feedbackRounds = normalizeFeedbackRounds(challenge.feedbackRounds);
  const phase = migrateChallengePhase(challenge);
  return {
    ...challenge,
    phase,
    phaseName: CHALLENGE_PHASES.find((item) => item.id === phase)?.name || "Voorbereiden",
    feedbackRounds,
  };
}

function nextPhaseAction(challenge) {
  const migrated = migrateChallengePhaseData(challenge);
  const phase = CHALLENGE_PHASES.find((item) => item.id === migrated.phase) || CHALLENGE_PHASES[0];
  if (migrated.phase === 8) return "Reflecteer op je afgeronde challenge.";
  return phase.action;
}

function progressFromMilestones(challenge) {
  const milestones = Array.isArray(challenge?.milestones)
    ? challenge.milestones
    : Array.isArray(challenge?.steps)
      ? challenge.steps.map((title) => ({ title: typeof title === "string" ? title : "", done: false }))
      : [];
  if (!milestones.length) return null;
  const completed = milestones.filter((item) => item.done === true).length;
  return {
    completed,
    total: milestones.length,
    percent: Math.round((completed / milestones.length) * 100),
  };
}

function getFeedbackRoundCount(challenge) {
  return normalizeFeedbackRounds(challenge?.feedbackRounds).length;
}

function reliableChallengePhase(challenge) {
  if (!isObject(challenge)) return { phase: null, source: "unknown", label: "Procesfase nog niet bevestigd" };
  const explicitPhase = validPhase(challenge.phase);
  if (explicitPhase) {
    return {
      phase: explicitPhase,
      source: "explicit",
      label: CHALLENGE_PHASES.find((item) => item.id === explicitPhase)?.name || "Procesfase nog niet bevestigd",
    };
  }
  if (["Idee", "Idee genoteerd"].includes(challenge.status)) {
    return { phase: 1, source: "idea-status", label: "Voorbereiden" };
  }
  const milestones = Array.isArray(challenge.milestones)
    ? challenge.milestones
    : Array.isArray(challenge.steps)
      ? challenge.steps.map((title) => ({ title: typeof title === "string" ? title : "", done: false }))
      : [];
  if (["Afgerond", "Voltooid"].includes(challenge.status)
      && milestones.length > 0
      && milestones.every((item) => item.done === true)) {
    return { phase: 8, source: "confirmed-complete", label: "Afronden" };
  }
  return { phase: null, source: "unknown", label: "Procesfase nog niet bevestigd" };
}

window.Agora = window.Agora || {};
Object.assign(window.Agora, {
  CHALLENGE_PHASES,
  migrateChallengePhase,
  migrateChallengePhaseData,
  nextPhaseAction,
  progressFromMilestones,
  getFeedbackRoundCount,
  normalizeFeedbackRounds,
  reliableChallengePhase,
});

})(window.Agora = window.Agora || {});
