(function (Agora) {
"use strict";

const portfolioWorlds = Object.freeze([
  "Artistiek",
  "Sociaal-Ethisch",
  "Maatschappelijk",
  "Spiritueel",
  "Wetenschappelijk",
]);

const worldAliases = Object.freeze({
  artistiek: "Artistiek",
  "artistieke wereld": "Artistiek",
  sociaalethisch: "Sociaal-Ethisch",
  "sociaal-ethische wereld": "Sociaal-Ethisch",
  maatschappelijk: "Maatschappelijk",
  "maatschappelijke wereld": "Maatschappelijk",
  spiritueel: "Spiritueel",
  "spirituele wereld": "Spiritueel",
  wetenschappelijk: "Wetenschappelijk",
  "wetenschappelijke wereld": "Wetenschappelijk",
});

function normalizeWorld(value) {
  if (typeof value !== "string") return null;
  const key = value.trim().toLocaleLowerCase("nl-NL").replace(/\s+/g, "-").replace(/-wereld$/u, "");
  const direct = value.trim().toLocaleLowerCase("nl-NL");
  return worldAliases[direct] || worldAliases[key] || null;
}

function validDate(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/u.test(value)) return null;
  const date = new Date(`${value}T00:00:00`);
  return Number.isNaN(date.getTime()) ? null : value;
}

function statusCategory(challenge) {
  const status = typeof challenge.status === "string" ? challenge.status.trim().toLocaleLowerCase("nl-NL") : "";
  if (["afgerond", "voltooid"].includes(status)) return "completed";
  if ([
    "in uitvoering",
    "actief bezig",
    "startgesprek gepland",
    "startgesprek afgerond",
    "ter beoordeling",
    "nagekeken",
    "fb-gesprek ingepland",
    "fb-gesprek gevoerd",
    "ter verbetering",
    "opnieuw ter beoordeling",
  ].includes(status)) return "started";
  if (["idee", "ideeen genoteerd", "idee genoteerd", "nog niet gestart", "niet gestart"].includes(status)) return "not-started";

  if (typeof challenge.progress === "number" && Number.isFinite(challenge.progress)) {
    if (challenge.progress >= 100) return "completed";
    if (challenge.progress > 0) return "started";
    if (challenge.progress === 0) return "not-started";
  }
  return "unknown";
}

function normalizeLocationDistribution(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const keys = ["workplace", "schoolElsewhere", "outside", "workField"];
  const result = {};
  let knownCount = 0;

  for (const key of keys) {
    const raw = value[key];
    if (raw === null || raw === undefined || raw === "") {
      result[key] = null;
      continue;
    }
    const number = typeof raw === "number" ? raw : Number(raw);
    if (!Number.isFinite(number) || number < 0 || number > 100) return null;
    result[key] = number;
    knownCount += 1;
  }

  if (!knownCount) return null;
  const filled = keys.every((key) => result[key] !== null);
  if (filled) {
    const sum = keys.reduce((total, key) => total + result[key], 0);
    if (Math.abs(sum - 100) > 0.001) return null;
  }
  return result;
}

function normalizeCollaboration(challenge) {
  if (Number.isInteger(challenge.otherGroupMembers) && challenge.otherGroupMembers >= 0) {
    return challenge.otherGroupMembers;
  }
  if (Array.isArray(challenge.participants) && challenge.participants.length > 0) {
    return challenge.participants.length;
  }
  return null;
}

function deadlineRemaining(deadline, today) {
  if (!deadline || !today) return null;
  const deadlineDate = new Date(`${deadline}T00:00:00`);
  const todayDate = new Date(`${today}T00:00:00`);
  if (Number.isNaN(deadlineDate.getTime()) || Number.isNaN(todayDate.getTime())) return null;
  return Math.round((deadlineDate.getTime() - todayDate.getTime()) / 86400000);
}

function derivePortfolio(challenges, todayValue = new Date().toISOString().slice(0, 10)) {
  const today = validDate(todayValue) || new Date().toISOString().slice(0, 10);
  const rows = (Array.isArray(challenges) ? challenges : []).map((challenge) => {
    const worlds = [...new Set((Array.isArray(challenge.selectedWorlds) ? challenge.selectedWorlds : [])
      .map(normalizeWorld)
      .filter(Boolean))];
    const deadline = validDate(challenge.deadline) || validDate(challenge.end);
    const remainingDays = deadlineRemaining(deadline, today);
    const locationDistribution = normalizeLocationDistribution(challenge.locationDistribution);

    return {
      id: challenge.id,
      title: challenge.title || "Onbekende challenge",
      category: challenge.status || null,
      statusCategory: statusCategory(challenge),
      progress: typeof challenge.progress === "number" && Number.isFinite(challenge.progress)
        ? Math.max(0, Math.min(100, challenge.progress))
        : null,
      worlds,
      locationDistribution,
      otherGroupMembers: normalizeCollaboration(challenge),
      deadline,
      remainingDays,
    };
  });

  const progress = { notStarted: 0, started: 0, completed: 0, unknown: 0 };
  rows.forEach((row) => {
    if (row.statusCategory === "completed") progress.completed += 1;
    else if (row.statusCategory === "started") progress.started += 1;
    else if (row.statusCategory === "not-started") progress.notStarted += 1;
    else progress.unknown += 1;
  });

  const deadlineList = rows.filter((row) => row.deadline && row.statusCategory !== "completed");
  const deadlines = {
    upcoming: deadlineList.filter((row) => row.remainingDays !== null && row.remainingDays >= 0).length,
    expired: deadlineList.filter((row) => row.remainingDays !== null && row.remainingDays < 0).length,
    unknown: rows.filter((row) => row.statusCategory !== "completed" && !row.deadline).length,
  };

  const worldCounts = Object.fromEntries(portfolioWorlds.map((world) => [world, 0]));
  rows.forEach((row) => row.worlds.forEach((world) => { worldCounts[world] += 1; }));
  const collaboration = {
    solo: rows.filter((row) => row.otherGroupMembers === 0).length,
    together: rows.filter((row) => row.otherGroupMembers !== null && row.otherGroupMembers > 0).length,
    unknown: rows.filter((row) => row.otherGroupMembers === null).length,
  };

  const completeLocationRows = rows.filter((row) => {
    if (!row.locationDistribution) return false;
    const keys = ["workplace", "schoolElsewhere", "outside", "workField"];
    return keys.every((key) => row.locationDistribution[key] !== null)
      && Math.abs(keys.reduce((sum, key) => sum + row.locationDistribution[key], 0) - 100) < 0.001;
  });
  const locationKeys = [
    ["workplace", "Werkplek"],
    ["schoolElsewhere", "Elders in school"],
    ["outside", "Buiten"],
    ["workField", "Werkveld"],
  ];
  const locations = completeLocationRows.length
    ? Object.fromEntries(locationKeys.map(([key, label]) => [label,
      completeLocationRows.reduce((sum, row) => sum + row.locationDistribution[key], 0) / completeLocationRows.length]))
    : Object.fromEntries(locationKeys.map(([, label]) => [label, null]));

  return { rows, progress, deadlines, worldCounts, collaboration, locations, portfolioWorlds };
}

window.Agora = window.Agora || {};
Object.assign(window.Agora, {
  portfolioWorlds,
  normalizeWorld,
  normalizeLocationDistribution,
  statusCategory,
  derivePortfolio,
});

})(window.Agora = window.Agora || {});
