(function (Agora) {
"use strict";
const {
  canShareCoachFeedback,
  initializePowerPagesAccess,
  signInWithSchoolAccount,
  signOutFromPowerPages,
  createDemoAssistantReply,
  getAssistantAvailability,
  requestCopilotReply,
  assistantConfig,
  createMessagingConversation,
  loadConversationMessages,
  loadMessagingInbox,
  sendConversationMessage,
  demoProfiles,
  findDemoProfile,
  formatAddressText,
  formatGreeting,
  isFormalRole,
  FOCUS_DEFAULT_MINUTES,
  FOCUS_MAX_MINUTES,
  FOCUS_MIN_MINUTES,
  FOCUS_STEP_MINUTES,
  focusCelebrationExpiresAt,
  focusGrowthStage,
  focusMinutes,
  focusRemainingMilliseconds,
  isFocusCelebrationVisible,
  normalizeFocusTarget,
  portfolioWorlds,
  derivePortfolio,
  CHALLENGE_PHASES,
  reliableChallengePhase,
  resolveChallengeRouteLandscape,
} = window.Agora;

let powerPagesAccess = {
  mode: "demo",
  status: "ready",
  role: "demo",
  displayName: "Sam",
  userName: "",
  host: "local",
};
let appInitializationPromise = null;
const overviewBackgrounds = [
  { id: "Jungle", name: "Jungle", file: "Jungle.jpg" },
  { id: "Vlag", name: "Vlag", file: "Vlag.jpg" },
];

function setOverviewBackground(backgroundId) {
  const background = overviewBackgrounds.find((item) => item.id === backgroundId) || overviewBackgrounds[0];
  const backgroundUrl = `./backgrounds/${background.file}`;
  document.documentElement.style.setProperty("--overview-background-url", `url("${backgroundUrl}")`);
  localStorage.setItem("agora-overview-background", background.id);
  document.querySelectorAll("[data-background-id]").forEach((button) => {
    const selected = button.dataset.backgroundId === background.id;
    button.classList.toggle("selected", selected);
    button.setAttribute("aria-pressed", String(selected));
  });
  return background;
}
if (powerPagesAccess.mode === "demo" && localStorage.getItem("agora-demo-profile")) {
  const selectedProfile = findDemoProfile(localStorage.getItem("agora-demo-profile"));
  powerPagesAccess = {
    ...powerPagesAccess,
    status: "ready",
    role: selectedProfile.role,
    displayName: selectedProfile.name,
    userName: selectedProfile.id,
    firstName: selectedProfile.firstName,
    lastName: selectedProfile.lastName,
    salutation: selectedProfile.salutation,
    grade: selectedProfile.grade,
  };
}
const app = document.querySelector("#app");
const mainArea = document.querySelector(".main-area");
const modalRoot = document.querySelector("#modalRoot");
const toastRegion = document.querySelector("#toastRegion");
const sidebar = document.querySelector("#sidebar");
const appShell = document.querySelector(".app-shell");
const menuToggle = document.querySelector("#menuToggle");
const mobileMenuToggle = document.querySelector("#mobileMenuToggle");
const sidebarClose = document.querySelector("#sidebarClose");
const sidebarBackdrop = document.querySelector("#sidebarBackdrop");
const demoVersionControl = document.querySelector("#demoVersionControl");
const demoVersionButton = document.querySelector("#demoVersionButton");
const demoVersionPanel = document.querySelector("#demoVersionPanel");
const themeToggle = document.querySelector("#themeToggle");
const overviewOverlaySlider = document.querySelector("#overviewOverlaySlider");
const overviewOverlayValue = document.querySelector("#overviewOverlayValue");
const accountName = document.querySelector("#accountName");
const authAction = document.querySelector("#authAction");
const demoProfileSelect = document.querySelector("#demoProfileSelect");
const profileRoleLabel = document.querySelector("#profileRoleLabel");
const profileIconButton = document.querySelector("#profileIconButton");
const focusWidget = document.querySelector("#focusWidget");
const focusButton = document.querySelector("#focusButton");
const focusHourglassIcon = document.querySelector("#focusHourglassIcon");
const focusCountdown = document.querySelector("#focusCountdown");
const focusTimerControls = document.querySelector("#focusTimerControls");
const focusPauseButton = document.querySelector("#focusPauseButton");
const focusPanel = document.querySelector("#focusPanel");
const focusGoalForm = document.querySelector(".focus-goal-form");
const focusGoalInput = document.querySelector("#focusGoalInput");
const focusActiveContent = document.querySelector("#focusActiveContent");
const focusSunflower = document.querySelector("#focusSunflower");
const focusSunflowerFloat = document.querySelector("#focusSunflowerFloat");
const floatingFocusSunflower = focusSunflower.cloneNode(true);
floatingFocusSunflower.removeAttribute("id");
floatingFocusSunflower.removeAttribute("role");
floatingFocusSunflower.removeAttribute("aria-label");
floatingFocusSunflower.setAttribute("aria-hidden", "true");
focusSunflowerFloat.append(floatingFocusSunflower);
const focusGrowthLabel = document.querySelector("#focusGrowthLabel");
const focusStatus = document.querySelector("#focusStatus");
const focusPanelPoints = document.querySelector("#focusPanelPoints");
const assistantToggle = document.querySelector("#assistantToggle");
const assistantPanel = document.querySelector("#assistantPanel");
const assistantMessages = document.querySelector("#assistantMessages");
const assistantForm = document.querySelector("#assistantForm");
const assistantInput = document.querySelector("#assistantInput");
const assistantStatus = document.querySelector("#assistantStatus");
const assistantSendButton = document.querySelector("#assistantSend");
const assistantRoleLabel = document.querySelector("#assistantRoleLabel");
const assistantTitle = document.querySelector("#assistantTitle");
const assistantHeaderAvatar = document.querySelector("#assistantHeaderAvatar");
const assistantToggleAvatar = document.querySelector("#assistantToggleAvatar");
const assistantLogin = document.querySelector(".assistant-login");
const assistantPrompts = document.querySelector("#assistantPrompts");
const assistantPrivacyNote = document.querySelector(".assistant-privacy-note");

function applyAddressLanguage(root) {
  if (!root || !isFormalRole(powerPagesAccess.role)) return;
  const isProtectedCopy = (element) => Boolean(element.closest("[data-address-preserve]"));
  const isPreservedText = (element) => isProtectedCopy(element) || Boolean(element.closest("textarea, option, script, style"));
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  let node;
  while ((node = walker.nextNode())) {
    if (node.parentElement && !isPreservedText(node.parentElement)) {
      node.nodeValue = formatAddressText(node.nodeValue, powerPagesAccess.role);
    }
  }
  root.querySelectorAll("[aria-label], [title], [placeholder]").forEach((element) => {
    if (isProtectedCopy(element)) return;
    for (const attribute of ["aria-label", "title", "placeholder"]) {
      if (element.hasAttribute(attribute)) {
        element.setAttribute(attribute, formatAddressText(element.getAttribute(attribute), powerPagesAccess.role));
      }
    }
  });
}
const storedAssistantValues = loadSaved("agora-assistant-profile", {});
const storedAssistantProfile = storedAssistantValues && typeof storedAssistantValues === "object" && !Array.isArray(storedAssistantValues)
  ? storedAssistantValues
  : {};
let assistantProfile = {
  name: typeof storedAssistantProfile.name === "string" && storedAssistantProfile.name.trim()
    ? storedAssistantProfile.name.trim().slice(0, 32)
    : "Sammie",
  avatar: normalizeAssistantAvatar(storedAssistantProfile.avatar),
  avatarAccessory: normalizeAssistantAccessory(storedAssistantProfile.avatarAccessory),
  humorStyle: ["none", "light", "playful"].includes(storedAssistantProfile.humorStyle) ? storedAssistantProfile.humorStyle : "light",
  answerLength: ["short", "balanced", "detailed"].includes(storedAssistantProfile.answerLength) ? storedAssistantProfile.answerLength : "balanced",
  answerFormat: ["text", "visual"].includes(storedAssistantProfile.answerFormat) ? storedAssistantProfile.answerFormat : "text",
  interests: typeof storedAssistantProfile.interests === "string" ? storedAssistantProfile.interests.slice(0, 500) : "",
  strengths: typeof storedAssistantProfile.strengths === "string" ? storedAssistantProfile.strengths.slice(0, 500) : "",
  growthAreas: typeof storedAssistantProfile.growthAreas === "string" ? storedAssistantProfile.growthAreas.slice(0, 500) : "",
  includePersonalContext: storedAssistantProfile.includePersonalContext === true,
};
let assistantMessagesHistory = [];
let assistantMood = "calm";
let assistantRequestPending = false;

function updateAuthControls() {
  if (powerPagesAccess.mode === "demo") {
    accountName.hidden = true;
    authAction.hidden = true;
    const profilePicker = document.querySelector("#demoProfilePicker");
    profilePicker.hidden = false;
    profileRoleLabel.textContent = powerPagesAccess.role === "admin" ? "Beheerder" : powerPagesAccess.role === "coach" ? "Coach" : "Leerling";
    demoProfileSelect.innerHTML = `<optgroup label="Beheerder">${demoProfiles.filter((profile) => profile.role === "admin").map((profile) => `<option value="${profile.id}" ${profile.id === powerPagesAccess.userName ? "selected" : ""}>${profile.name}</option>`).join("")}</optgroup><optgroup label="Coaches">${demoProfiles.filter((profile) => profile.role === "coach").map((profile) => `<option value="${profile.id}" ${profile.id === powerPagesAccess.userName ? "selected" : ""}>${profile.name}</option>`).join("")}</optgroup><optgroup label="Leerlingen">${demoProfiles.filter((profile) => profile.role === "student").map((profile) => `<option value="${profile.id}" ${profile.id === powerPagesAccess.userName ? "selected" : ""}>${profile.name}</option>`).join("")}</optgroup>`;
    const selectedProfile = findDemoProfile(powerPagesAccess.userName);
    profileIconButton.innerHTML = `<span class="profile-avatar" role="img" aria-label="Avatar van ${escapeHtml(selectedProfile.name)}">${escapeHtml(selectedProfile.avatar)}</span>`;
    profileIconButton.setAttribute("aria-label", `Profiel en instellingen voor ${selectedProfile.name}`);
    profileIconButton.title = `Profiel en instellingen voor ${selectedProfile.name}`;
    return;
  }

  accountName.hidden = !powerPagesAccess.displayName;
  document.querySelector("#demoProfilePicker").hidden = true;
  profileIconButton.innerHTML = `<span class="profile-avatar" role="img" aria-label="Profielavatar">🧑</span>`;
  const roleLabel = powerPagesAccess.role === "admin" ? "Beheerder" : powerPagesAccess.role === "coach" ? "Coach" : powerPagesAccess.role === "student" ? "Leerling" : "";
  accountName.textContent = [powerPagesAccess.displayName, roleLabel].filter(Boolean).join(" · ");
  authAction.hidden = powerPagesAccess.status === "runtime-unavailable";
  authAction.textContent = powerPagesAccess.status === "signed-out" ? "Inloggen" : "Uitloggen";
  authAction.setAttribute(
    "aria-label",
    formatAddressText(powerPagesAccess.status === "signed-out" ? "Inloggen met je schoolaccount" : "Uitloggen", powerPagesAccess.role),
  );
}

updateAuthControls();
const profileLogin = document.querySelector("#profileLogin");
const profileLoginOptions = document.querySelector("#profileLoginOptions");

function roleLabelForProfile(profile) {
  return profile.role === "admin" ? "Beheerder" : profile.role === "coach" ? "Coach" : "Leerling";
}

function syncProfileLogin(access = powerPagesAccess) {
  if (access.mode !== "demo" || localStorage.getItem("agora-demo-profile")) {
    profileLogin.hidden = true;
    document.body.classList.remove("profile-login-active");
    return;
  }

  profileLoginOptions.innerHTML = demoProfiles.map((profile) => `
    <button class="profile-login-option" type="button" role="radio" aria-checked="false" data-profile-login-id="${escapeHtml(profile.id)}">
      <span class="profile-login-avatar" aria-hidden="true">${escapeHtml(profile.avatar)}</span>
      <span><strong>${escapeHtml(profile.name)}</strong><span>${roleLabelForProfile(profile)}</span></span>
    </button>
  `).join("");
  profileLogin.hidden = false;
  document.body.classList.add("profile-login-active");
  profileLoginOptions.querySelector("button")?.focus();
}

profileLoginOptions.addEventListener("click", (event) => {
  const option = event.target.closest("[data-profile-login-id]");
  if (!option) return;
  const selectedProfile = findDemoProfile(option.dataset.profileLoginId);
  localStorage.setItem("agora-demo-profile", selectedProfile.id);
  window.location.reload();
});

syncProfileLogin();
applyAddressLanguage(document.body);
document.title = formatAddressText(document.title, powerPagesAccess.role);
new MutationObserver(() => applyAddressLanguage(modalRoot)).observe(modalRoot, { childList: true, subtree: true });

function setTheme(theme) {
  const isDark = theme === "dark";
  document.documentElement.dataset.theme = isDark ? "dark" : "light";
  themeToggle.textContent = isDark ? "☀" : "☾";
  themeToggle.setAttribute("aria-label", `${isDark ? "Lichte" : "Donkere"} modus inschakelen`);
  themeToggle.title = `${isDark ? "Lichte" : "Donkere"} modus inschakelen`;
  document.querySelector('meta[name="theme-color"]').content = isDark ? "#151f19" : "#f5f7ed";
}

setTheme(localStorage.getItem("agora-theme") || "light");
appShell.classList.toggle("sidebar-collapsed", localStorage.getItem("agora-sidebar-collapsed") === "true");

function setOverviewOverlay(percent) {
  const safePercent = Math.min(85, Math.max(20, Math.round(Number(percent) / 5) * 5));
  const opacity = (safePercent / 100).toFixed(2);
  document.documentElement.style.setProperty("--overview-overlay-opacity", opacity);
  const progress = ((safePercent - 20) / (85 - 20)) * 100;
  document.documentElement.style.setProperty("--overview-slider-progress", `${progress}%`);
  overviewOverlaySlider.value = String(safePercent);
  overviewOverlayValue.textContent = `${safePercent}%`;
  return safePercent;
}

const savedOverlay = Number(localStorage.getItem("agora-overview-overlay"));
setOverviewOverlay(Number.isFinite(savedOverlay) && savedOverlay ? savedOverlay : 65);

function applyProfileBackgroundSetting() {
  mainArea.classList.toggle("background-all-pages", profileSettings.backgroundEverywhere);
  setOverviewOverlay(profileSettings.overlayPercent);
  overviewOverlaySlider.value = String(profileSettings.overlayPercent);
  overviewOverlayValue.textContent = `${profileSettings.overlayPercent}%`;
}

overviewOverlaySlider.addEventListener("input", () => {
  const percent = setOverviewOverlay(overviewOverlaySlider.value);
  localStorage.setItem("agora-overview-overlay", String(percent));
});

const savedBackground = localStorage.getItem("agora-overview-background");
setOverviewBackground(savedBackground);

document.addEventListener("click", (event) => {
  const option = event.target.closest("[data-background-id]");
  if (!option) return;
  setOverviewBackground(option.dataset.backgroundId);
});

function syncNavigationMenu() {
  const isMobile = window.matchMedia("(max-width: 760px)").matches;
  const isCollapsed = appShell.classList.contains("sidebar-collapsed");
  const isOpen = sidebar.classList.contains("open");
  const desktopLabel = `Navigatiemenu ${isCollapsed ? "uitklappen" : "inklappen"}`;
  const mobileLabel = `Navigatiemenu ${isOpen ? "sluiten" : "openen"}`;
  menuToggle.setAttribute("aria-expanded", String(!isCollapsed));
  menuToggle.setAttribute("aria-label", desktopLabel);
  menuToggle.title = desktopLabel;
  mobileMenuToggle.setAttribute("aria-expanded", String(isOpen));
  mobileMenuToggle.setAttribute("aria-label", mobileLabel);
  mobileMenuToggle.title = mobileLabel;
  sidebarClose.hidden = !isMobile || !isOpen;
  sidebarBackdrop.hidden = !isMobile || !isOpen;
}

function setDemoVersionPanelOpen(open) {
  demoVersionPanel.hidden = !open;
  demoVersionButton.setAttribute("aria-expanded", String(open));
  if (!open) return;
  demoVersionButton.focus({ preventScroll: true });
}

function syncDemoVersionNotice() {
  const visible = powerPagesAccess.mode === "demo" && powerPagesAccess.host === "github-pages";
  demoVersionControl.hidden = !visible;
  if (!visible) setDemoVersionPanelOpen(false);
}

demoVersionButton.addEventListener("click", () => {
  setDemoVersionPanelOpen(demoVersionPanel.hidden);
});
document.addEventListener("keydown", (event) => {
  if (event.key !== "Escape" || demoVersionPanel.hidden) return;
  event.preventDefault();
  setDemoVersionPanelOpen(false);
  demoVersionButton.focus({ preventScroll: true });
});

syncNavigationMenu();

const worlds = [
  "Artistieke wereld",
  "Maatschappelijke wereld",
  "Sociaal-ethische wereld",
  "Spirituele wereld",
  "Wetenschappelijke wereld",
];

const rubricDescriptions = {
  Waarom: [
    "Ik leg duidelijk uit waarom ik een challenge leuk of interessant vind.",
    "Ik leg ook duidelijk uit waarom de challenge voor mij belangrijk is.",
    "Ik leg de relatie uit tussen deze challenge, andere challenges en persoonlijke doelen.",
    "Iemand die mij niet kent, begrijpt waarom deze challenge belangrijk voor mij is.",
  ],
  Hoe: [
    "Ik omschrijf wat ik ongeveer wil onderzoeken of maken en wanneer ik dit af wil hebben.",
    "Ik omschrijf duidelijk wat mijn eindproduct is en werk dit uit in stappen.",
    "Mijn 'This is done when' maakt duidelijk aan welke eisen mijn eindproduct moet voldoen.",
    "Mijn 'This is done when' is zo duidelijk dat iemand anders tot een vergelijkbaar resultaat komt.",
  ],
  Logboek: [
    "Elke keer dat ik aan mijn challenge werk, schrijf ik op wat ik precies heb gedaan.",
    "Ik noteer ook wat ik ervan vond en welke bronnen ik gebruikte.",
    "Ik noteer wat ik deed, welke bronnen ik gebruikte, wat ik ervan vond en wat ik leerde.",
    "Ik noteer ook welke vragen ik nog heb en wat mijn volgende stappen zijn.",
  ],
  Eindproduct: [
    "Mijn eindproduct laat het resultaat zien.",
    "Mijn eindproduct laat ook zien wat ik heb geleerd.",
    "Mijn eindproduct laat zien hoe ik het resultaat heb gemaakt.",
    "Mijn eindproduct laat ook zien hoe ik aan mijn focusvaardigheden heb gewerkt.",
  ],
  Bronnen: [
    "Ik schrijf mijn bronnen op.",
    "Ik houd ook aantekeningen bij met informatie uit mijn bronnen.",
    "Ik gebruik meerdere bronnen en kan de betrouwbaarheid toelichten.",
    "Ik verwijs in mijn eindproduct en aantekeningen naar mijn bronnen.",
  ],
  Timemanagement: [
    "Ik heb zelf een geplande start- en einddatum vastgezet.",
    "Ik kan laten zien dat ik tijd heb ingepland om aan mijn challenge te werken.",
    "Ik kan laten zien dat ik mijn deadlines heb gehaald.",
    "Ik kan met mijn agenda en logboek laten zien dat ik me aan mijn planning heb gehouden.",
  ],
};

const starterChallenges = [
  {
    id: "moestuin",
    title: "Een mini-moestuin op het plein",
    description: "Ik onderzoek hoe we samen groenten kunnen kweken op school.",
    progress: 58,
    icon: "🌱",
    color: "",
    status: "In uitvoering",
    why: "Ik wil ontdekken hoe je met weinig ruimte toch je eigen eten kunt laten groeien.",
    learning: "Ik wil leren hoe planten groeien en hoe je goed samenwerkt.",
    importance: "Ik vind het belangrijk om bewuster met eten en de natuur om te gaan.",
    how: "Een kleine, werkende moestuin met eetbare plantenbakken op het schoolplein.",
    steps: ["Een plek en geschikte planten kiezen", "Materialen verzamelen en de bakken maken", "Planten verzorgen en groei bijhouden"],
    imageData: "",
    selectedWorlds: ["Maatschappelijke wereld", "Wetenschappelijke wereld"],
    worldWhy: "Ik onderzoek hoe we samen duurzaam voedsel kunnen verbouwen.",
    participants: [],
    startFeedback: "",
    milestones: [
      { title: "Een plek en geschikte planten kiezen", done: true },
      { title: "Materialen verzamelen en de bakken maken", done: false },
      { title: "Planten verzorgen en groei bijhouden", done: false },
    ],
    coachFeedback: [{ date: "6 november", text: "Mooie start! Vergeet ook te noteren waarom je juist deze planten kiest." }],
    reflection: {},
    start: "2026-10-12",
    end: "2026-12-11",
    logs: [{ date: "6 november", text: "Ik heb met de conciërge een zonnige plek op het plein bekeken." }],
  },
  {
    id: "podcast",
    title: "Een podcast over lokale helden",
    description: "Een serie korte gesprekken met mensen die iets betekenen voor de buurt.",
    progress: 27,
    icon: "🎙️",
    color: "orange",
    status: "In uitvoering",
    why: "Ik ben benieuwd naar de verhalen van mensen uit mijn buurt.",
    learning: "Ik wil leren interviewen, audio opnemen en monteren.",
    importance: "Door verhalen te delen leren we onze buurt beter kennen.",
    how: "Een podcast met drie korte afleveringen en een eigen intro.",
    steps: ["Mensen uit de buurt kiezen", "Vragen voorbereiden en gesprekken opnemen", "De afleveringen monteren en delen"],
    imageData: "",
    selectedWorlds: ["Artistieke wereld", "Maatschappelijke wereld"],
    worldWhy: "De podcast combineert verhalen maken met ontmoetingen in de buurt.",
    participants: [],
    startFeedback: "",
    milestones: [
      { title: "Mensen uit de buurt kiezen", done: true },
      { title: "Vragen voorbereiden en gesprekken opnemen", done: false },
      { title: "De afleveringen monteren en delen", done: false },
    ],
    coachFeedback: [],
    reflection: {},
    start: "2026-10-20",
    end: "2027-01-15",
    logs: [],
  },
];

let challenges = loadSaved("agora-challenges", starterChallenges);
challenges = challenges.map((challenge) => ({
  ...challenge,
  deadline: typeof challenge.deadline === "string" && challenge.deadline
    ? challenge.deadline
    : (typeof challenge.end === "string" ? challenge.end : ""),
  locationDistribution: challenge.locationDistribution && typeof challenge.locationDistribution === "object"
    ? challenge.locationDistribution
    : null,
  otherGroupMembers: Number.isInteger(challenge.otherGroupMembers) && challenge.otherGroupMembers >= 0
    ? challenge.otherGroupMembers
    : null,
  milestones: challenge.milestones?.length
    ? challenge.milestones
    : (challenge.steps || []).map((title) => ({ title, done: false })),
  worldWhy: challenge.worldWhy || ({
    moestuin: "Ik onderzoek hoe we samen duurzaam voedsel kunnen verbouwen.",
    podcast: "De podcast combineert verhalen maken met ontmoetingen in de buurt.",
  })[challenge.id] || "",
}));
let todos = loadSaved("agora-todos", [
  { text: "Materialenlijst maken voor de moestuin", done: false, private: false },
  { text: "Vragen bedenken voor het eerste interview", done: true, private: true },
]).map((todo, index) => ({ ...todo, id: todo.id || `todo-${Date.now()}-${index}` }));
let agendaItems = loadSaved("agora-agenda", [
  { date: "2026-11-09", time: "09:30", title: "Startgesprek moestuin", type: "Coachgesprek", private: false },
  { date: "2026-11-11", time: "13:15", title: "Workshop: koken met de seizoenen", type: "Workshop", private: false },
  { date: "2026-11-13", time: "14:00", title: "Werktijd podcast", type: "Challenge", private: true },
]);
let agendaSlots = loadSaved("agora-agenda-slots", []);
const workdayOrder = [1, 2, 3, 4, 5, 6, 0];
const storedProfileSettings = loadSaved("agora-profile-settings", { workdays: [1, 2, 3, 4, 5], defaultAgendaView: "workweek" });
const savedProfileSettings = storedProfileSettings && typeof storedProfileSettings === "object" && !Array.isArray(storedProfileSettings)
  ? storedProfileSettings
  : {};
const savedWorkdays = Array.isArray(savedProfileSettings.workdays)
  ? [...new Set(savedProfileSettings.workdays.map(Number).filter((day) => Number.isInteger(day) && day >= 0 && day <= 6))]
  : [1, 2, 3, 4, 5];
let profileSettings = {
  workdays: (savedWorkdays.length ? savedWorkdays : [1, 2, 3, 4, 5]).sort((a, b) => workdayOrder.indexOf(a) - workdayOrder.indexOf(b)),
  defaultAgendaView: ["day", "workweek", "week"].includes(savedProfileSettings.defaultAgendaView) ? savedProfileSettings.defaultAgendaView : "workweek",
  backgroundEverywhere: savedProfileSettings.backgroundEverywhere === true,
  overlayPercent: Number.isFinite(Number(savedProfileSettings.overlayPercent))
    ? Math.min(85, Math.max(20, Math.round(Number(savedProfileSettings.overlayPercent) / 5) * 5))
    : 65,
};
const savedWeeklyGoal = loadSaved("agora-weekly-goal", {});
let weeklyGoalConfigured = savedWeeklyGoal && typeof savedWeeklyGoal === "object" && !Array.isArray(savedWeeklyGoal)
  && savedWeeklyGoal.week === dateKey(startOfWeek(new Date()))
  && typeof savedWeeklyGoal.text === "string";
let weeklyGoal = savedWeeklyGoal && typeof savedWeeklyGoal === "object" && !Array.isArray(savedWeeklyGoal)
  && weeklyGoalConfigured
  ? savedWeeklyGoal.text.slice(0, 180)
  : "";
const savedWellbeingCheckin = loadSaved("agora-wellbeing-checkin", {});
let wellbeingCheckin = savedWellbeingCheckin && typeof savedWellbeingCheckin === "object" && !Array.isArray(savedWellbeingCheckin)
  && savedWellbeingCheckin.date === dateKey(new Date())
  && ["good", "okay", "stuck"].includes(savedWellbeingCheckin.mood)
  ? savedWellbeingCheckin
  : null;
const savedFocusData = loadSaved("agora-focus-data", null);
const storedFocusData = savedFocusData && typeof savedFocusData === "object" && !Array.isArray(savedFocusData)
  ? savedFocusData
  : {};
const savedHomeFocus = storedFocusData.session || loadSaved("agora-home-focus", {});
const nowForFocus = Date.now();
const legacyBreakStartedAt = Number(savedHomeFocus?.breakStartedAt) || 0;
const legacyBreakUntil = Number(savedHomeFocus?.breakUntil) || 0;
const legacyBreakActive = legacyBreakStartedAt > 0 && legacyBreakUntil > nowForFocus;
const savedFocusPoints = storedFocusData.points ?? loadSaved("agora-focus-points", 0);
let focusPoints = Number.isSafeInteger(savedFocusPoints) && savedFocusPoints >= 0 ? savedFocusPoints : 0;
let homeFocus = savedHomeFocus && typeof savedHomeFocus === "object" && !Array.isArray(savedHomeFocus)
  && savedHomeFocus.date === dateKey(new Date())
  ? {
    date: savedHomeFocus.date,
    startedAt: Number(savedHomeFocus.startedAt) || 0,
    targetMinutes: normalizeFocusTarget(savedHomeFocus.targetMinutes),
    pausedAt: Number(savedHomeFocus.pausedAt) || (legacyBreakActive ? legacyBreakStartedAt : 0),
    pausedMs: (Number(savedHomeFocus.pausedMs) || 0) + (legacyBreakStartedAt && !legacyBreakActive ? Math.max(0, legacyBreakUntil - legacyBreakStartedAt) : 0),
  }
  : { date: dateKey(new Date()), startedAt: 0, targetMinutes: FOCUS_DEFAULT_MINUTES, pausedAt: 0, pausedMs: 0 };
let focusPanelOpen = false;
let focusFeedback = "";
const savedFocusCelebrationUntil = Number(storedFocusData.celebrationUntil);
let focusCelebrationUntil = Number.isSafeInteger(savedFocusCelebrationUntil)
  && savedFocusCelebrationUntil > nowForFocus
  && savedFocusCelebrationUntil <= focusCelebrationExpiresAt(nowForFocus)
  ? savedFocusCelebrationUntil
  : 0;
let workshopSignups = loadSaved("agora-workshops", []);
let notifications = loadSaved("agora-notifications", [
  { id: "coach-welcome", title: "Een tip van Marit", text: "Mooie start! Vergeet ook te noteren waarom je juist deze planten kiest.", route: "challenge:moestuin", read: false },
]);
let messagesRead = loadSaved("agora-messages-read", false) === true;
let todoDragActive = false;
let activeRoute = "home";
let activeFilter = "Alles";
let notificationsOpen = false;
let selectedChallengeImage = "";
let agendaEventResize = null;
let agendaView = profileSettings.defaultAgendaView;
let agendaDate = new Date();
let agendaStartMinute = 9 * 60;
let agendaEndMinute = 15 * 60 + 30;
let modalReturnFocus = null;
let messagingInbox = { status: "idle", conversations: [], directory: [] };
let activeConversationId = "";
let activeConversationMessages = [];
let activeMessagesStatus = "idle";
let activeMessageRequestId = "";
let challengeWizardDraft = null;
let challengeWizardParticipants = [];
let challengeWizardParticipantsEdited = false;

function getStorageKey(key) {
  if (!["powerpages", "demo"].includes(powerPagesAccess.mode) || !powerPagesAccess.userName) return key;
  const accountKey = encodeURIComponent(powerPagesAccess.userName.toLocaleLowerCase("nl-NL"));
  return `agora-user-${accountKey}-${key}`;
}

function loadSaved(key, fallback) {
  const saved = localStorage.getItem(getStorageKey(key));
  const safeFallback = powerPagesAccess.mode === "powerpages" && Array.isArray(fallback) ? [] : fallback;
  if (!saved) return structuredClone(safeFallback);
  try {
    return JSON.parse(saved);
  } catch (error) {
    console.error(`De opgeslagen demo-gegevens (${key}) konden niet worden gelezen.`, error);
    return structuredClone(safeFallback);
  }
}

function save(key, value) {
  try {
    localStorage.setItem(getStorageKey(key), JSON.stringify(value));
  } catch (error) {
    console.error(`De demo-gegevens (${key}) konden niet worden opgeslagen.`, error);
    toast("Opslaan is niet gelukt. Controleer of er genoeg ruimte in deze browser is.");
    throw error;
  }
}

function saveFocusData() {
  save("agora-focus-data", { session: homeFocus, points: focusPoints, celebrationUntil: focusCelebrationUntil });
}

function escapeHtml(value = "") {
  return String(value).replace(/[&<>"']/g, (character) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  })[character]);
}

function normalizeAssistantAvatar(avatar) {
  if (["animal", "human", "robot"].includes(avatar)) return avatar;
  return ({ cat: "animal", artist: "human" })[avatar] || "robot";
}

function normalizeAssistantAccessory(accessory) {
  return ["hat", "glasses"].includes(accessory) ? accessory : "none";
}

function assistantAvatarMarkup(avatar, mood = "calm", className = "", accessory = "none") {
  const type = normalizeAssistantAvatar(avatar);
  const selectedAccessory = normalizeAssistantAccessory(accessory);
  const mouth = mood === "celebrate"
    ? '<path class="assistant-avatar-mouth" d="M13 20q3 3 6 0" />'
    : mood === "thinking"
      ? '<path class="assistant-avatar-detail" d="M14 20h4" />'
      : '<path class="assistant-avatar-mouth" d="M13 19q3 2.5 6 0" />';
  const faces = {
    robot: `<path class="assistant-avatar-detail" d="M16 6V4" /><circle class="assistant-avatar-feature" cx="16" cy="3" r="1.5" /><rect class="assistant-avatar-side" x="4.5" y="13" width="3" height="6" rx="1.5" /><rect class="assistant-avatar-side" x="24.5" y="13" width="3" height="6" rx="1.5" /><rect class="assistant-avatar-face" x="7" y="8" width="18" height="17" rx="6" /><circle class="assistant-avatar-eye" cx="12" cy="15" r="1.2" /><circle class="assistant-avatar-eye" cx="20" cy="15" r="1.2" />${mouth}<path class="assistant-avatar-detail" d="M25 16v1.5a4 4 0 0 1-4 4h-1" /><circle class="assistant-avatar-feature" cx="19" cy="21.5" r="1" />`,
    animal: `<path class="assistant-avatar-face" d="m7.5 12-.5-6 6 3a9 9 0 0 1 6 0l6-3-.5 6a9 9 0 0 1-17 0Z" /><path class="assistant-avatar-inner-ear" d="m9 10-.3-1.6 2.2 1.1m12.1.5.3-1.6-2.2 1.1" /><circle class="assistant-avatar-eye" cx="12" cy="15" r="1" /><circle class="assistant-avatar-eye" cx="20" cy="15" r="1" /><path class="assistant-avatar-nose" d="m15 17 1 1 1-1z" />${mouth}`,
    human: `<path class="assistant-avatar-neck" d="M13 22v2h6v-2" /><ellipse class="assistant-avatar-face" cx="16" cy="15" rx="7" ry="9" /><path class="assistant-avatar-hair" d="M9 14c-.4-5.8 2.2-9 7-9s7.3 3.2 7 9c-1.1-1.8-2.3-3-3.5-3.7-2.4 2-6 3-10.5 3.7Z" /><circle class="assistant-avatar-eye" cx="13" cy="15.5" r=".9" /><circle class="assistant-avatar-eye" cx="19" cy="15.5" r=".9" />${mouth}`,
  };
  const accessories = {
    hat: `<path class="assistant-avatar-accessory hat" d="M9 8V6a7 7 0 0 1 14 0v2M7 8h18" />`,
    glasses: `<path class="assistant-avatar-accessory glasses" d="M7.5 14.5h2l.7 2a2 2 0 0 0 3.8 0l.7-2h1l.7 2a2 2 0 0 0 3.8 0l.7-2h2" />`,
  };
  return `<span class="assistant-avatar assistant-avatar-custom assistant-avatar-${type} ${className}" aria-hidden="true"><svg viewBox="0 0 32 32" focusable="false"><circle class="assistant-avatar-disc" cx="16" cy="16" r="15" />${faces[type]}${accessories[selectedAccessory] || ""}</svg></span>`;
}

function assistantRoleName(role = powerPagesAccess.role) {
  return role === "admin" ? "Beheerder" : role === "coach" ? "Coach" : "Leerling";
}

function renderAssistantMessages() {
  assistantMessages.innerHTML = assistantMessagesHistory.map((message) => {
    const fromUser = message.speaker === "user";
    const image = message.image ? `<img class="assistant-response-image" src="${escapeHtml(message.image.url)}" alt="${escapeHtml(message.image.alt)}" loading="lazy" referrerpolicy="no-referrer">` : "";
    return `<article class="assistant-chat-message ${fromUser ? "from-user" : ""} ${message.error ? "has-error" : ""}" data-address-preserve>${fromUser ? "" : assistantAvatarMarkup(assistantProfile.avatar, message.mood, "assistant-message-avatar", assistantProfile.avatarAccessory)}<div class="assistant-message-content"><p>${escapeHtml(message.text)}</p>${image}</div></article>`;
  }).join("");
  assistantMessages.scrollTop = assistantMessages.scrollHeight;
}

function syncAssistantWidget() {
  const availability = getAssistantAvailability(powerPagesAccess, assistantConfig);
  assistantToggleAvatar.innerHTML = assistantAvatarMarkup(assistantProfile.avatar, assistantMood, "assistant-fab-avatar", assistantProfile.avatarAccessory);
  assistantHeaderAvatar.innerHTML = assistantAvatarMarkup(assistantProfile.avatar, assistantMood, "assistant-header-mascot", assistantProfile.avatarAccessory);
  assistantTitle.textContent = assistantProfile.name;
  syncAssistantToggleLabel();
  assistantRoleLabel.textContent = powerPagesAccess.mode === "demo"
    ? "Demo-modus · voorbeeld Leerling"
    : powerPagesAccess.status === "ready"
      ? `Schoolaccount · ${assistantRoleName()}`
      : "Persoonlijke assistent";
  assistantStatus.textContent = assistantRequestPending
    ? "Even denken…"
    : availability === "demo"
    ? "Demo-hulp: dit zijn voorbeeldantwoorden, geen live Copilot."
    : availability === "ready"
      ? "Schoolaccount en rol herkend. De Copilot-verbinding loopt via de schoolserver."
      : availability === "sign-in-required"
        ? "Log in met je Microsoft-schoolaccount om de assistent te gebruiken."
        : availability === "role-unavailable"
          ? "Je schoolaccount of rol is nog niet bevestigd. Vraag de beheerder om hulp."
          : "De beveiligde Copilot-koppeling moet nog door de beheerder worden ingericht.";
  assistantLogin.hidden = availability !== "sign-in-required";
  assistantInput.disabled = assistantRequestPending || !["demo", "ready"].includes(availability);
  assistantSendButton.disabled = assistantInput.disabled;
  assistantPrompts.hidden = !["demo", "ready"].includes(availability);
  assistantInput.placeholder = availability === "demo"
    ? "Vraag om een voorbeeldtip…"
    : availability === "ready"
      ? "Stel een vraag aan Copilot…"
      : "De chat is nog niet beschikbaar";
  assistantPrivacyNote.textContent = availability === "ready"
    ? "Berichten gaan via de schoolserver naar Copilot. Je ontwikkelprofiel wordt alleen gedeeld als je dat aanzet."
    : availability === "demo"
      ? "Demo-antwoorden worden lokaal gemaakt. Deel geen gevoelige informatie."
      : "Persoonlijke voorkeuren blijven in deze browser opgeslagen.";
  applyAddressLanguage(assistantPanel);
  renderAssistantMessages();
}

function syncAssistantToggleLabel() {
  const label = `${assistantPanel.hidden ? "Open" : "Sluit"} ${assistantProfile.name}`;
  assistantToggle.setAttribute("aria-label", formatAddressText(label, powerPagesAccess.role));
}

function openAssistantPersonalizationModal() {
  const avatars = [["animal", "Dier"], ["human", "Mens"], ["robot", "Robot"]];
  const avatarLabels = { animal: "Dier", human: "Mens", robot: "Robot" };
  const accessoryLabels = { none: "zonder accessoire", hat: "met hoofddeksel", glasses: "met bril" };
  modalReturnFocus = document.activeElement;
  modalRoot.innerHTML = `<div class="modal-backdrop" data-action="backdrop-close"><section class="modal assistant-settings-modal" role="dialog" aria-modal="true" aria-labelledby="assistantSettingsTitle" aria-describedby="assistantSettingsDescription" tabindex="-1"><div class="modal-head"><div><h2 id="assistantSettingsTitle">Personaliseer je assistent</h2><p id="assistantSettingsDescription">Kies hoe je assistent eruitziet en antwoord geeft. Je voorkeuren worden alleen in deze browser opgeslagen.</p></div><button class="close-button" type="button" data-action="close-modal" aria-label="Personaliseer-venster sluiten">×</button></div><form data-form="assistant-profile">
    <div class="form-grid">
      <div class="field full"><label for="assistant-name">Naam van je assistent</label><input id="assistant-name" name="name" type="text" maxlength="32" value="${escapeHtml(assistantProfile.name)}" required></div>
      <fieldset class="field full assistant-avatar-options"><legend>Kies een dier, mens of robot</legend><div>${avatars.map(([value, label]) => `<label><input type="radio" name="avatar" value="${value}" ${assistantProfile.avatar === value ? "checked" : ""}><span>${assistantAvatarMarkup(value)}<small>${label}</small></span></label>`).join("")}</div></fieldset>
      <div class="field full"><label for="assistant-avatar-accessory">Hoofddeksel of bril</label><select id="assistant-avatar-accessory" name="avatarAccessory"><option value="none" ${assistantProfile.avatarAccessory === "none" ? "selected" : ""}>Geen accessoire</option><option value="hat" ${assistantProfile.avatarAccessory === "hat" ? "selected" : ""}>Hoofddeksel</option><option value="glasses" ${assistantProfile.avatarAccessory === "glasses" ? "selected" : ""}>Bril</option></select></div>
      <div class="field full assistant-avatar-preview"><span id="assistant-avatar-preview-image">${assistantAvatarMarkup(assistantProfile.avatar, "calm", "assistant-preview-avatar", assistantProfile.avatarAccessory)}</span><span><strong id="assistant-avatar-preview-name">${escapeHtml(assistantProfile.name)}</strong><small id="assistant-avatar-preview-description">${avatarLabels[assistantProfile.avatar]} ${accessoryLabels[assistantProfile.avatarAccessory]}</small></span></div>
      <div class="field"><label for="assistant-humor">Humor</label><select id="assistant-humor" name="humorStyle"><option value="none" ${assistantProfile.humorStyle === "none" ? "selected" : ""}>Geen</option><option value="light" ${assistantProfile.humorStyle === "light" ? "selected" : ""}>Af en toe</option><option value="playful" ${assistantProfile.humorStyle === "playful" ? "selected" : ""}>Lekker speels</option></select></div>
      <div class="field"><label for="assistant-length">Lengte van antwoorden</label><select id="assistant-length" name="answerLength"><option value="short" ${assistantProfile.answerLength === "short" ? "selected" : ""}>Kort</option><option value="balanced" ${assistantProfile.answerLength === "balanced" ? "selected" : ""}>Gemiddeld</option><option value="detailed" ${assistantProfile.answerLength === "detailed" ? "selected" : ""}>Uitgebreid</option></select></div>
      <fieldset class="field full assistant-answer-format"><legend>Liever tekst of visueel?</legend><label><input type="radio" name="answerFormat" value="text" ${assistantProfile.answerFormat === "text" ? "checked" : ""}> Tekst</label><label><input type="radio" name="answerFormat" value="visual" ${assistantProfile.answerFormat === "visual" ? "checked" : ""}> Visueel, met symbolen of een plaatje</label></fieldset>
      <div class="field full"><label for="assistant-interests">Interesses <span>(optioneel)</span></label><textarea id="assistant-interests" name="interests" maxlength="500" placeholder="Bijvoorbeeld: muziek, voetbal, games…">${escapeHtml(assistantProfile.interests)}</textarea></div>
      <div class="field full"><label for="assistant-strengths">Waar ben je goed in? <span>(optioneel)</span></label><textarea id="assistant-strengths" name="strengths" maxlength="500" placeholder="Bijvoorbeeld: creatief denken, goed luisteren…">${escapeHtml(assistantProfile.strengths)}</textarea></div>
      <div class="field full"><label for="assistant-growth-areas">Wat vind je soms lastig of wil je oefenen? <span>(optioneel)</span></label><textarea id="assistant-growth-areas" name="growthAreas" maxlength="500" placeholder="Deel alleen wat je zelf wilt bewaren.">${escapeHtml(assistantProfile.growthAreas)}</textarea></div>
      <label class="assistant-context-consent field full"><input type="checkbox" name="includePersonalContext" ${assistantProfile.includePersonalContext ? "checked" : ""}><span><strong>Gebruik dit profiel in Copilot-gesprekken</strong><small>Staat standaard uit. Als je dit aanzet, worden deze notities met je vraag naar de beveiligde schoolserver gestuurd.</small></span></label>
      <p class="assistant-local-data-note field full">Je notities blijven op dit apparaat en worden alleen met de Copilot-schoolserver gedeeld als je de toestemming hierboven aanzet. Wis je browsergegevens of maak de velden leeg om ze te verwijderen. Zet hier geen wachtwoorden, medische gegevens of informatie over anderen in.</p>
    </div><div class="modal-actions"><button class="secondary-button" type="button" data-action="close-modal">Annuleren</button><button class="primary-button" type="submit">Voorkeuren opslaan</button></div></form></section></div>`;
  const form = modalRoot.querySelector('[data-form="assistant-profile"]');
  const updateAvatarPreview = () => {
    const avatar = normalizeAssistantAvatar(form.querySelector('input[name="avatar"]:checked')?.value);
    const accessory = normalizeAssistantAccessory(form.elements.avatarAccessory.value);
    const name = form.elements.name.value.trim() || "Sammie";
    modalRoot.querySelector("#assistant-avatar-preview-image").innerHTML = assistantAvatarMarkup(avatar, "calm", "assistant-preview-avatar", accessory);
    modalRoot.querySelector("#assistant-avatar-preview-name").textContent = name;
    modalRoot.querySelector("#assistant-avatar-preview-description").textContent = `${avatarLabels[avatar]} ${accessoryLabels[accessory]}`;
  };
  form.addEventListener("input", updateAvatarPreview);
  form.addEventListener("change", updateAvatarPreview);
  modalRoot.querySelector('input[name="avatar"]:checked')?.focus();
}

function assistantGreeting() {
  const availability = getAssistantAvailability(powerPagesAccess, assistantConfig);
  return formatAddressText(availability === "demo"
    ? `Hoi! Ik ben ${assistantProfile.name}, je demo-assistent. Vraag me bijvoorbeeld om hulp met plannen of een challenge.`
    : availability === "ready"
      ? `Hoi! Ik ben ${assistantProfile.name}, je assistent voor de rol ${assistantRoleName().toLocaleLowerCase("nl-NL")}. Waar kan ik je mee helpen?`
      : `Hoi! Ik ben ${assistantProfile.name}. Ik kan je helpen zodra je schoolaccount en de Copilot-koppeling zijn ingesteld.`, powerPagesAccess.role);
}

function addAssistantGreeting() {
  if (assistantMessagesHistory.length) return;
  assistantMessagesHistory.push({ speaker: "assistant", text: assistantGreeting(), mood: "happy", isGreeting: true });
}

function openAssistantHelp(prompt) {
  assistantPanel.hidden = false;
  assistantToggle.setAttribute("aria-expanded", "true");
  syncAssistantToggleLabel();
  addAssistantGreeting();
  syncAssistantWidget();
  assistantInput.value = prompt;
  if (!assistantInput.disabled) assistantInput.focus({ preventScroll: true });
  else assistantPanel.querySelector('[data-action="assistant-personalize"]').focus({ preventScroll: true });
}

async function submitAssistantMessage(form) {
  const message = String(new FormData(form).get("message") || "").trim();
  const availability = getAssistantAvailability(powerPagesAccess, assistantConfig);
  if (!message || assistantRequestPending || !["demo", "ready"].includes(availability)) return;
  assistantMessagesHistory.push({ speaker: "user", text: message });
  assistantInput.value = "";
  assistantRequestPending = true;
  assistantMood = "thinking";
  syncAssistantWidget();
  try {
    const result = availability === "demo"
      ? createDemoAssistantReply(message, assistantProfile, powerPagesAccess.role)
      : await requestCopilotReply({
        message,
        preferences: assistantProfile,
        route: activeRoute,
        access: powerPagesAccess,
      });
    assistantMood = result.mood;
    assistantMessagesHistory.push({ speaker: "assistant", text: formatAddressText(result.reply, powerPagesAccess.role), mood: result.mood, ...(result.image ? { image: result.image } : {}) });
  } catch (error) {
    console.error("De assistent kon niet antwoorden.", error);
    assistantMood = "thinking";
    assistantMessagesHistory.push({
      speaker: "assistant",
      text: error.message || "Er ging iets mis. Probeer het later opnieuw.",
      mood: "thinking",
      error: true,
    });
  } finally {
    assistantRequestPending = false;
    syncAssistantWidget();
    if (!assistantPanel.hidden) assistantInput.focus({ preventScroll: true });
  }
}

function safeDate(value, options = { day: "numeric", month: "short" }) {
  if (!value) return "Nog niet gepland";
  const date = new Date(`${value}T12:00:00`);
  return new Intl.DateTimeFormat("nl-NL", options).format(date);
}

function minutesForTime(time) {
  const [hours, minutes] = String(time).split(":").map(Number);
  return Number.isFinite(hours) && Number.isFinite(minutes) ? hours * 60 + minutes : NaN;
}

function timeForMinutes(minutes) {
  const normalized = ((minutes % 1440) + 1440) % 1440;
  return `${String(Math.floor(normalized / 60)).padStart(2, "0")}:${String(normalized % 60).padStart(2, "0")}`;
}

function agendaItemEndTime(item) {
  const start = minutesForTime(item.time);
  const end = minutesForTime(item.endTime);
  return Number.isFinite(end) && end > start ? item.endTime : timeForMinutes(start + 30);
}

function agendaItemIsPast(item, now = new Date()) {
  const date = new Date(`${item.date}T${agendaItemEndTime(item)}:00`);
  return date.getTime() <= now.getTime();
}

function toast(message) {
  const element = document.createElement("div");
  element.className = "toast";
  element.textContent = formatAddressText(message, powerPagesAccess.role);
  toastRegion.append(element);
  window.setTimeout(() => element.remove(), 3200);
}

function confirmForCurrentUser(message) {
  return window.confirm(formatAddressText(message, powerPagesAccess.role));
}

function syncMessagesNavDot() {
  const dot = document.querySelector('.nav-link[data-route="messages"] .nav-dot');
  if (dot) dot.hidden = messagesRead || activeRoute.split(":")[0] === "messages";
}

function setRoute(route) {
  if (route.split(":")[0] === "agenda" && activeRoute.split(":")[0] !== "agenda") {
    agendaView = profileSettings.defaultAgendaView;
  }
  activeRoute = route;
  if (route.split(":")[0] === "messages") {
    messagesRead = true;
    save("agora-messages-read", true);
  }
  syncMessagesNavDot();
  notificationsOpen = false;
  sidebar.classList.remove("open");
  syncNavigationMenu();
  window.setInterval(() => {
    if (activeRoute.split(":")[0] === "messages"
      && activeConversationId
      && document.visibilityState === "visible"
      && activeMessagesStatus === "ready") {
      void refreshActiveMessages({ quiet: true });
    }
  }, 15000);

  render();
  document.querySelector("#app").focus({ preventScroll: true });
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function cardHeading(title, subtitle = "") {
  return `<div class="section-heading"><div><h2>${title}</h2>${subtitle ? `<p>${subtitle}</p>` : ""}</div></div>`;
}

function challengeImage(challenge, className = "") {
  return challenge.imageData
    ? `<img class="${className}" src="${challenge.imageData}" alt="">`
    : `<span class="${className} challenge-image-fallback">${escapeHtml(challenge.icon || "🌿")}</span>`;
}

function isPreparationComplete(challenge) {
  return Boolean(
    challenge.title?.trim()
    && challenge.why?.trim()
    && challenge.learning?.trim()
    && challenge.importance?.trim()
    && challenge.how?.trim()
    && (challenge.milestones?.length || challenge.steps?.length)
    && challenge.selectedWorlds?.length
    && challenge.worldWhy?.trim()
    && challenge.start
    && challenge.end,
  );
}

function challengeRow(challenge) {
  return `<a class="challenge-row" href="#" data-route="challenge:${escapeHtml(challenge.id)}">
    ${challengeImage(challenge, `mini-art ${challenge.color}`)}
    <span><strong class="challenge-title" data-address-preserve>${escapeHtml(challenge.title)}</strong><span class="challenge-meta" data-address-preserve>${escapeHtml(challenge.status)} · Eind ${safeDate(challenge.end)}</span></span>
    <span class="progress-wrap"><span class="progress-track"><span class="progress-fill" style="width:${Number(challenge.progress) || 0}%"></span></span><span class="progress-number">${Number(challenge.progress) || 0}%</span></span>
  </a>`;
}

function homeDaysUntil(date, now = new Date()) {
  const today = new Date(`${dateKey(now)}T12:00:00`);
  const due = new Date(`${date}T12:00:00`);
  return Number.isNaN(due.getTime()) ? null : Math.round((due - today) / 86400000);
}

function homeWorkdaysUntil(date, now = new Date()) {
  const days = homeDaysUntil(date, now);
  if (days === null || days < 0) return 0;
  let available = 0;
  for (let offset = 1; offset <= days; offset += 1) {
    const workday = new Date(`${dateKey(now)}T12:00:00`);
    workday.setDate(workday.getDate() + offset);
    if (profileSettings.workdays.includes(workday.getDay())) available += 1;
  }
  if (days === 0 && profileSettings.workdays.includes(now.getDay())) available = 1;
  return available;
}

function homeDeadlineStatus(challenge, now = new Date()) {
  const daysLeft = homeDaysUntil(challenge.end, now);
  const remainingSteps = (challenge.milestones || []).filter((step) => !step.done).length;
  const workdaysLeft = homeWorkdaysUntil(challenge.end, now);
  if (daysLeft < 0) return { label: "Deadline verstreken", className: "urgent", daysLeft, remainingSteps, workdaysLeft };
  if (daysLeft <= 2 && remainingSteps > 0) return { label: "Deadline dichtbij", className: "urgent", daysLeft, remainingSteps, workdaysLeft };
  if (remainingSteps > workdaysLeft || (daysLeft <= 7 && Number(challenge.progress) < 35)) {
    return { label: "Extra aandacht", className: "attention", daysLeft, remainingSteps, workdaysLeft };
  }
  return { label: "Op schema", className: "on-track", daysLeft, remainingSteps, workdaysLeft };
}

function homeDateLabel(daysLeft) {
  if (daysLeft < 0) return `${Math.abs(daysLeft)} ${Math.abs(daysLeft) === 1 ? "dag" : "dagen"} geleden`;
  if (daysLeft === 0) return "Vandaag";
  if (daysLeft === 1) return "Morgen";
  return `Over ${daysLeft} dagen`;
}

const focusGrowthLabels = {
  seed: "Zaadje",
  sprout: "Ontkiemd",
  growing: "De zonnebloem groeit",
  bud: "Bijna in bloei",
  bloom: "Zonnebloem in bloei",
};

function formatFocusCountdown(milliseconds) {
  const totalSeconds = Math.ceil(milliseconds / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

function describeFocusCountdown(milliseconds) {
  const totalSeconds = Math.ceil(milliseconds / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  const minuteLabel = minutes === 1 ? "minuut" : "minuten";
  return seconds ? `Nog ${minutes} ${minuteLabel} en ${seconds} seconden` : `Nog ${minutes} ${minuteLabel}`;
}

function setFocusPanelOpen(open, restoreFocus = false) {
  focusPanelOpen = open;
  refreshFocusWidget();
  if (open) {
    const focusTarget = homeFocus.startedAt
      ? focusPauseButton
      : focusGoalInput;
    window.requestAnimationFrame(() => focusTarget?.focus({ preventScroll: true }));
  } else if (restoreFocus) {
    focusButton.focus({ preventScroll: true });
  }
}

function finishFocusSession(goalReached) {
  if (!homeFocus.startedAt) return;
  const reachedGoal = goalReached || focusRemainingMilliseconds(homeFocus) === 0;
  const minutesFocused = Math.min(homeFocus.targetMinutes, focusMinutes(homeFocus));
  const timerControlsHadFocus = focusTimerControls.contains(document.activeElement);
  focusPoints += minutesFocused;
  homeFocus = {
    ...homeFocus,
    startedAt: 0,
    pausedAt: 0,
    pausedMs: 0,
  };
  focusCelebrationUntil = reachedGoal ? focusCelebrationExpiresAt() : 0;
  const minuteLabel = minutesFocused === 1 ? "minuut" : "minuten";
  const pointLabel = minutesFocused === 1 ? "focuspunt" : "focuspunten";
  focusFeedback = reachedGoal
    ? `Gefeliciteerd, je hebt je focusdoel van ${homeFocus.targetMinutes} minuten gehaald! Je verdient ${minutesFocused} ${pointLabel}.`
    : `Je hebt ${minutesFocused} ${minuteLabel} gefocust en ${minutesFocused} ${pointLabel} verdiend.`;
  saveFocusData();
  refreshFocusWidget();
  toast(focusFeedback);
  if (reachedGoal && timerControlsHadFocus) focusSunflowerFloat.focus({ preventScroll: true });
}

function refreshFocusWidget() {
  const accessReady = powerPagesAccess.mode !== "powerpages" || powerPagesAccess.status === "ready";
  const active = Boolean(homeFocus.startedAt) && accessReady;
  const paused = Boolean(homeFocus.pausedAt);
  const remainingMilliseconds = active ? focusRemainingMilliseconds(homeFocus) : 0;
  if (active && remainingMilliseconds === 0) {
    finishFocusSession(true);
    return;
  }
  if (focusCelebrationUntil && !isFocusCelebrationVisible(focusCelebrationUntil)) {
    focusCelebrationUntil = 0;
    saveFocusData();
  }
  const celebrating = isFocusCelebrationVisible(focusCelebrationUntil);
  const stage = active ? focusGrowthStage(homeFocus) : celebrating ? "bloom" : "seed";
  focusPanel.hidden = !focusPanelOpen;
  focusButton.setAttribute("aria-expanded", String(focusPanelOpen));
  const panelActionLabel = focusPanelOpen ? "Focusvenster sluiten" : "Focusvenster openen";
  focusButton.setAttribute("aria-label", active ? `${describeFocusCountdown(remainingMilliseconds)}. ${panelActionLabel}` : focusPanelOpen ? panelActionLabel : "Focusmoment openen");
  focusButton.title = active ? `${describeFocusCountdown(remainingMilliseconds)} · ${panelActionLabel}` : panelActionLabel;
  focusButton.classList.toggle("has-focus-countdown", active);
  focusHourglassIcon.hidden = active;
  focusCountdown.hidden = !active;
  focusCountdown.textContent = formatFocusCountdown(remainingMilliseconds);
  focusTimerControls.hidden = !active;
  focusPauseButton.dataset.action = paused ? "resume-focus" : "pause-focus";
  focusPauseButton.setAttribute("aria-label", paused ? "Focustimer hervatten" : "Focustimer pauzeren");
  focusPauseButton.title = paused ? "Focustimer hervatten" : "Focustimer pauzeren";
  focusPauseButton.innerHTML = paused
    ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m8 5 11 7-11 7z"/></svg>'
    : '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14M16 5v14"/></svg>';
  focusGoalForm.hidden = active;
  focusActiveContent.hidden = !active && !celebrating && !focusFeedback;
  focusSunflower.dataset.stage = stage;
  floatingFocusSunflower.dataset.stage = stage;
  focusSunflowerFloat.hidden = !active && !celebrating;
  document.body.classList.toggle("focus-sunflower-visible", !focusSunflowerFloat.hidden);
  focusSunflowerFloat.disabled = active;
  focusSunflowerFloat.setAttribute("aria-label", active
    ? "Zonnebloem groeit mee met je focusmoment"
    : "Volgroeide zonnebloem verbergen");
  focusSunflowerFloat.title = active ? "Zonnebloem groeit mee met je focusmoment" : "Volgroeide zonnebloem verbergen";
  focusGrowthLabel.textContent = focusGrowthLabels[stage];
  if (active) focusStatus.textContent = formatAddressText(paused ? "Je timer staat gepauzeerd." : "Je bent geconcentreerd aan het werken.", powerPagesAccess.role);
  else focusStatus.textContent = formatAddressText(focusFeedback, powerPagesAccess.role);
  focusPanelPoints.textContent = new Intl.NumberFormat("nl-NL").format(focusPoints);
  const modalFocusPoints = modalRoot.querySelector(".profile-focus-points strong");
  if (modalFocusPoints) modalFocusPoints.textContent = new Intl.NumberFormat("nl-NL").format(focusPoints);
  if (document.activeElement !== focusGoalInput) focusGoalInput.value = String(homeFocus.targetMinutes);
}

function homePage() {
  const now = new Date();
  const today = dateKey(now);
  const activeChallenges = challenges.filter((challenge) => challenge.status !== "Afgerond");
  const mainChallenge = activeChallenges.find((challenge) => challenge.status === "In uitvoering") || activeChallenges[0];
  const nextTodoIndex = todos.findIndex((todo) => !todo.done);
  const nextTodo = nextTodoIndex >= 0 ? todos[nextTodoIndex] : null;
  const nextMilestone = mainChallenge?.milestones?.find((milestone) => !milestone.done);
  const checkinLabels = { good: "Goed", okay: "Gaat wel", stuck: "Ik loop vast" };
  const checkin = wellbeingCheckin?.date === today ? wellbeingCheckin : null;
  const upcomingDeadlines = activeChallenges
    .filter((challenge) => challenge.end)
    .map((challenge) => ({ challenge, ...homeDeadlineStatus(challenge, now) }))
    .filter((challenge) => Number.isFinite(challenge.daysLeft))
    .sort((a, b) => a.daysLeft - b.daysLeft);
  const todayEvents = agendaItems
    .filter((item) => item.date === today && !item.done && new Date(`${item.date}T${item.time || "23:59"}:00`).getTime() >= now.getTime())
    .sort((a, b) => `${a.time}`.localeCompare(`${b.time}`));
  const todayAgendaTasks = agendaSlots
    .filter((slot) => slot.date === today)
    .flatMap((slot) => (slot.tasks || []).filter((task) => !task.done).map((task) => ({ ...task, time: slot.time })))
    .sort((a, b) => String(a.time).localeCompare(String(b.time)));
  const upcomingItems = [
    ...agendaItems
      .filter((item) => item.date >= today && !item.done && new Date(`${item.date}T${item.time || "23:59"}:00`).getTime() >= now.getTime())
      .map((item) => ({
        title: item.title,
        date: item.date,
        time: item.time,
        type: item.type,
        urgency: item.date === today ? 0 : 1,
        label: item.date === today ? "Vandaag" : safeDate(item.date, { weekday: "short", day: "numeric", month: "short" }),
      })),
    ...upcomingDeadlines.map((item) => ({
      title: item.challenge.title,
      date: item.challenge.end,
      type: "Deadline challenge",
      urgency: item.className === "urgent" ? 0 : item.className === "attention" ? 1 : 2,
      label: homeDateLabel(item.daysLeft),
      status: item,
    })),
  ].sort((a, b) => a.urgency - b.urgency || `${a.date}${a.time || ""}`.localeCompare(`${b.date}${b.time || ""}`)).slice(0, 5);
  const currentWeekStart = startOfWeek(now).getTime();
  const weeklySuccesses = [...new Set([
    ...todos
      .filter((todo) => todo.done && Number.isFinite(Date.parse(todo.completedAt)) && Date.parse(todo.completedAt) >= currentWeekStart)
      .map((todo) => todo.text),
    ...agendaSlots.flatMap((slot) => (slot.tasks || [])
      .filter((task) => task.done && Number.isFinite(Date.parse(task.completedAt)) && Date.parse(task.completedAt) >= currentWeekStart)
      .map((task) => task.text)),
    ...challenges.flatMap((challenge) => (challenge.milestones || [])
      .filter((step) => step.done && Number.isFinite(Date.parse(step.completedAt)) && Date.parse(step.completedAt) >= currentWeekStart)
      .map((step) => step.title)),
  ])];
  const feedbackItems = challenges.flatMap((challenge) => (challenge.coachFeedback || [])
    .map((item) => ({ ...item, challengeTitle: challenge.title })));
  const recentFeedback = feedbackItems[feedbackItems.length - 1];
  const inspirationPicks = inspirations.slice(0, 2);
  const nextWorkshop = workshops.find((workshop) => workshop.date >= today);
  const estimatedWeeklyGoal = !weeklyGoalConfigured && Boolean(mainChallenge?.learning);

  return `<div class="welcome-journey">
    <header class="journey-intro">
      <p class="eyebrow">${safeDate(today, { weekday: "long", day: "numeric", month: "long" })}</p>
      <h1>${escapeHtml(formatGreeting(powerPagesAccess))} <span aria-hidden="true">🌿</span></h1>
      <p>Elke kleine stap brengt je dichter bij iets groots.</p>
    </header>

    <section class="journey-chapter journey-checkin" aria-labelledby="wellbeingTitle">
      <div class="journey-chapter-heading"><span aria-hidden="true">01</span><div><p class="eyebrow">Even bij jezelf inchecken</p><h2 id="wellbeingTitle" tabindex="-1">Hoe gaat het met je?</h2></div></div>
      <div class="journey-checkin-content">
        <p class="journey-privacy-note">Je check-in blijft op dit apparaat en is alleen voor jou.</p>
        ${checkin
          ? `<div class="wellbeing-saved" role="status"><span>Vandaag voel je je: <strong>${checkinLabels[checkin.mood]}</strong></span><button class="text-button" type="button" data-action="edit-wellbeing">Aanpassen</button></div>${checkin.mood === "stuck" ? `<div class="wellbeing-support"><p>Je hoeft het niet alleen op te lossen.</p><button class="secondary-button" type="button" data-action="assistant-help" data-prompt="Ik loop vast. Help me één kleine volgende stap te bedenken.">Denk mee met Sammie</button><button class="text-button" type="button" data-route="coaching">Praat met je coach</button></div>` : ""}`
          : `<form class="wellbeing-form" data-form="wellbeing"><fieldset class="wellbeing-options"><legend class="sr-only">Kies hoe het vandaag met je gaat</legend>${Object.entries(checkinLabels).map(([value, label]) => `<label><input type="radio" name="mood" value="${value}" required><span>${label}</span></label>`).join("")}</fieldset><button class="small-button" type="submit">Check-in opslaan</button></form>`}
      </div>
    </section>

    <section class="journey-chapter journey-next" aria-labelledby="todayPlanTitle">
      <div class="journey-chapter-heading"><span aria-hidden="true">02</span><div><p class="eyebrow">Een haalbare stap is genoeg</p><h2 id="todayPlanTitle">Wat is jouw volgende stap?</h2></div></div>
      <article class="journey-step-card">
        ${mainChallenge
          ? `<div class="journey-project-heading"><span class="welcome-project-icon" aria-hidden="true">${escapeHtml(mainChallenge.icon || "🌱")}</span><div><span class="welcome-card-label">Jouw project</span><h3 data-address-preserve>${escapeHtml(mainChallenge.title)}</h3></div></div><p class="welcome-learning-goal"><strong>Wat wil je leren?</strong><span data-address-preserve>${escapeHtml(mainChallenge.learning || mainChallenge.description || "Kies een leerdoel waar je deze week aan wilt werken.")}</span></p><div class="welcome-progress-row"><div class="progress-track"><span class="progress-fill" style="width:${Math.max(0, Math.min(100, Number(mainChallenge.progress) || 0))}%"></span></div><span>${Math.max(0, Math.min(100, Number(mainChallenge.progress) || 0))}%</span></div><div class="journey-next-action"><span class="welcome-next-label">Eerstvolgende stap</span><p class="welcome-next-step" data-address-preserve>${escapeHtml(nextMilestone?.title || nextTodo?.text || "Je hebt alle stappen afgerond. Kies een nieuw doel of vier je succes.")}</p><button class="primary-button" type="button" data-route="challenge:${escapeHtml(mainChallenge.id)}">Ga verder met je project <span aria-hidden="true">→</span></button></div>`
          : `<div class="welcome-project-empty"><span aria-hidden="true">🌱</span><h3>Begin met een eigen project</h3><p>Kies iets wat je wilt onderzoeken, maken of leren.</p><button class="primary-button" type="button" data-action="new-challenge">Maak een challenge</button></div>`}
        <div class="journey-task-row"><div><span class="welcome-card-label">Kleine taak voor vandaag</span>${nextTodo ? `<label class="welcome-next-todo"><input type="checkbox" data-todo="${nextTodoIndex}"><span data-address-preserve>${escapeHtml(nextTodo.text)}</span></label>` : `<p class="welcome-no-events">Je open taken zijn klaar. Je kunt op je eigen tempo een nieuwe stap kiezen.</p>`}</div><button class="text-button" type="button" data-route="agenda">Bekijk planning →</button></div>
        ${todayEvents.length || todayAgendaTasks.length
          ? `<div class="journey-today-note"><strong>Vandaag op je planning</strong>${[...todayEvents.map((item) => `${item.time} · ${item.title}`), ...todayAgendaTasks.map((task) => `${task.time} · ${task.text}`)].slice(0, 3).map((item) => `<p data-address-preserve>${escapeHtml(item)}</p>`).join("")}</div>`
          : ""}
        <details class="journey-weekly-goal"><summary>${weeklyGoal ? "Mijn focusdoel voor deze week aanpassen" : "Een focusdoel voor deze week instellen"}</summary><form data-form="weekly-goal"><label for="weeklyLearningGoal">Mijn focusdoel voor deze week</label><div><input id="weeklyLearningGoal" name="goal" type="text" maxlength="180" value="${escapeHtml(weeklyGoal)}" placeholder="${estimatedWeeklyGoal ? "Kies een kleiner weekdoel…" : "Bijvoorbeeld: ik bereid twee interviewvragen voor"}"><button class="small-button" type="submit">Bewaar doel</button></div>${estimatedWeeklyGoal ? `<small>Suggestie op basis van je challenge; pas dit gerust aan.</small>` : ""}</form></details>
      </article>
    </section>

    <section class="journey-chapter journey-help" aria-labelledby="stuckTitle">
      <div class="journey-chapter-heading"><span aria-hidden="true">03</span><div><p class="eyebrow">Je hoeft het niet alleen te doen</p><h2 id="stuckTitle">Heb je hulp nodig?</h2></div></div>
      <div class="journey-help-card"><h3>Waar loop je vast?</h3><p>Als je even vastloopt, kun je rustig ontdekken wat jou verder helpt.</p><details class="journey-help-options"><summary>Bekijk manieren om hulp te krijgen</summary><div class="journey-help-list">
        <button type="button" data-action="assistant-help" data-prompt="Ik loop vast met mijn schoolwerk. Help me één haalbare volgende stap te kiezen."><span aria-hidden="true">♡</span><span><strong>Praat met Sammie</strong><small>Denk samen na over een kleine volgende stap</small></span><span aria-hidden="true">→</span></button>
        <button type="button" data-route="coaching"><span aria-hidden="true">☼</span><span><strong>Praat met je coach</strong><small>Bespreek waar je tegenaan loopt</small></span><span aria-hidden="true">→</span></button>
        <button type="button" data-route="inspiration"><span aria-hidden="true">✧</span><span><strong>Doe ideeën op</strong><small>Bekijk projecten en nieuwe mogelijkheden</small></span><span aria-hidden="true">→</span></button>
        <button type="button" data-action="new-challenge"><span aria-hidden="true">＋</span><span><strong>Kies een nieuwe uitdaging</strong><small>Begin iets dat je nieuwsgierig maakt</small></span><span aria-hidden="true">→</span></button>
        <button type="button" data-route="agenda"><span aria-hidden="true">▦</span><span><strong>Bekijk je planning</strong><small>Maak ruimte voor je volgende stap</small></span><span aria-hidden="true">→</span></button>
      </div></details></div>
    </section>

    <section class="journey-chapter journey-upcoming" aria-labelledby="upcomingTitle">
      <div class="journey-chapter-heading"><span aria-hidden="true">04</span><div><p class="eyebrow">Op jouw moment</p><h2 id="upcomingTitle">Wat komt eraan?</h2></div><button class="text-button" type="button" data-route="agenda">Open agenda →</button></div>
      <div class="journey-upcoming-list">${upcomingItems.map((item) => `<article class="welcome-upcoming-item"><span class="welcome-upcoming-date">${escapeHtml(item.label)}</span><div><strong data-address-preserve>${escapeHtml(item.title)}</strong><small data-address-preserve>${item.time ? `${escapeHtml(item.time)} · ` : ""}${escapeHtml(item.type)}${item.status ? ` · ${item.status.remainingSteps} open ${item.status.remainingSteps === 1 ? "stap" : "stappen"}, ${item.status.workdaysLeft} werkdagen beschikbaar` : ""}</small></div>${item.status ? `<span class="deadline-pill ${item.status.className}">${item.status.label}</span>` : ""}</article>`).join("") || `<p class="empty-note">Er staan geen afspraken of deadlines op korte termijn.</p>`}</div>
      ${upcomingDeadlines.length ? `<p class="welcome-risk-note">Deadline-indicatie is een schatting op basis van open stappen en ingestelde werkdagen, geen ureninschatting.</p>` : ""}
    </section>

    <section class="journey-chapter journey-inspiration" aria-labelledby="inspirationTitle">
      <div class="journey-chapter-heading"><span aria-hidden="true">05</span><div><p class="eyebrow">Ontdek wat je nieuwsgierig maakt</p><h2 id="inspirationTitle">Laat je inspireren.</h2></div><button class="text-button" type="button" data-route="inspiration">Meer inspiratie →</button></div>
      <div class="journey-stories">${inspirationPicks.map((item) => `<article class="journey-story"><span class="welcome-inspiration-icon" aria-hidden="true">${item.icon}</span><div><span class="welcome-card-label">Project van een leerling</span><h3 data-address-preserve>${escapeHtml(item.title)}</h3><p data-address-preserve>${escapeHtml(item.text)}</p><small data-address-preserve>${escapeHtml(item.author)}</small></div></article>`).join("")}
        <article class="journey-story journey-workshop"><span class="welcome-inspiration-icon" aria-hidden="true">🧭</span><div><span class="welcome-card-label">${nextWorkshop ? `Workshop · ${safeDate(nextWorkshop.date, { weekday: "short", day: "numeric", month: "short" })}` : "Samen ontdekken"}</span><h3>${nextWorkshop ? escapeHtml(nextWorkshop.title) : "Probeer een workshop"}</h3><p>${nextWorkshop ? escapeHtml(nextWorkshop.text) : "Bekijk activiteiten en ontdek wie je daarbij kan helpen."}</p><button class="text-button" type="button" data-route="workshops">Bekijk workshops →</button></div></article>
      </div>
      <details class="journey-afterword"><summary>Bekijk ook je groei, coachbericht en netwerk</summary><div class="journey-afterword-content">
        <section><h3>Jouw groei deze week</h3><div class="welcome-stat-row"><strong>${weeklySuccesses.length}</strong><span>${weeklySuccesses.length === 1 ? "stap afgerond deze week" : "stappen afgerond deze week"}</span></div><div class="welcome-success-list">${weeklySuccesses.slice(0, 3).map((item) => `<p data-address-preserve><span aria-hidden="true">✓</span>${escapeHtml(item)}</p>`).join("") || `<p>Elke nieuwe stap telt. Vink een taak of mijlpaal af om je voortgang bij te houden.</p>`}</div></section>
        <section><h3>Een bericht van je coach</h3>${recentFeedback ? `<p class="welcome-coach-quote" data-address-preserve>“${escapeHtml(recentFeedback.text)}”</p><small data-address-preserve>Bij ${escapeHtml(recentFeedback.challengeTitle)} · ${escapeHtml(recentFeedback.date)}</small>` : `<p class="welcome-extra-copy">Coachfeedback bij je challenges verschijnt hier zodra die beschikbaar is.</p>`}<button class="text-button" type="button" data-route="coaching">Coach & feedback →</button></section>
        <section><h3>Mijn netwerk</h3><p class="welcome-extra-copy">Je coach en workshopbegeleiders kunnen met je meedenken. Via Berichten vind je de mensen met wie je samenwerkt.</p><div class="welcome-network-actions"><button class="text-button" type="button" data-route="coaching">Coach Marit →</button><button class="text-button" type="button" data-route="messages">Berichten →</button></div></section>
      </div></details>
    </section>
  </div>`;
}

function challengesPage() {
  const visible = challenges.filter((challenge) => activeFilter === "Alles" || (activeFilter === "Afgerond" ? challenge.status === "Afgerond" : challenge.status !== "Afgerond"));
  return `<div class="challenges-page"><div class="page-heading"><div><p class="eyebrow">Verkennen en groeien</p><h1>Mijn challenges</h1><p>Jouw nieuwsgierigheid is het begin van elke challenge.</p></div><button class="primary-button" type="button" data-action="new-challenge"><span class="icon-plus" aria-hidden="true">＋</span> Nieuwe challenge</button></div>
  <div class="filter-row">${["Alles", "In uitvoering", "Afgerond"].map((filter) => `<button class="filter-chip ${activeFilter === filter ? "active" : ""}" type="button" data-filter="${filter}">${filter}</button>`).join("")}<span class="search-box">⌕ <label class="visually-hidden" for="challengeSearch">Zoek een challenge</label><input id="challengeSearch" placeholder="Zoek een challenge"></span></div>
  <div class="cards-grid" id="challengeCards">${visible.map((challenge) => `<article class="feature-card challenge-card" data-search="${escapeHtml(challenge.title.toLowerCase())}">
    <div class="feature-body"><div class="challenge-card-heading"><span class="challenge-card-thumb">${challenge.imageData ? `<img class="challenge-card-image" src="${challenge.imageData}" alt="">` : `<span class="challenge-card-fallback">${escapeHtml(challenge.icon || "🌿")}</span>`}</span><div class="challenge-card-name"><h3 data-address-preserve>${escapeHtml(challenge.title)}</h3><span class="feature-tag" data-address-preserve>${escapeHtml(challenge.status)}</span></div></div><p data-address-preserve>${escapeHtml(challenge.description)}</p><div class="progress-wrap"><span class="progress-track" style="flex:1"><span class="progress-fill" style="width:${Number(challenge.progress) || 0}%"></span></span><span class="progress-number">${Number(challenge.progress) || 0}%</span></div><div class="card-actions"><span class="card-meta">Eind ${safeDate(challenge.end)}</span><button class="small-button" type="button" data-route="challenge:${escapeHtml(challenge.id)}">Open challenge →</button></div></div>
  </article>`).join("") || `<p class="empty-note">Je hebt nog geen challenges in deze categorie.</p>`}</div></div>`;
}

function challengeDetailPageLegacy(id) {
  const challenge = challenges.find((item) => item.id === id);
  if (!challenge) return `<div class="page-heading"><div><p class="eyebrow">Challenge</p><h1>Challenge niet gevonden</h1><p>Deze challenge bestaat niet (meer).</p></div><button class="secondary-button" data-route="challenges">← Terug naar challenges</button></div>`;
  const logs = challenge.logs || [];
  const milestones = challenge.milestones || [];
  const coachFeedback = challenge.coachFeedback || [];
  const preparationComplete = isPreparationComplete(challenge);
  const challengeComplete = challenge.status === "Afgerond";
  return `<div class="page-heading"><div><button class="text-button" type="button" data-route="challenges">← Mijn challenges</button><div class="challenge-page-title">${challengeImage(challenge, "challenge-title-image")}<div><p class="eyebrow" data-challenge-progress data-address-preserve>${escapeHtml(challenge.status)} · ${Number(challenge.progress) || 0}%</p><h1 data-address-preserve>${escapeHtml(challenge.title)}</h1></div></div><p data-address-preserve>${escapeHtml(challenge.description)}</p></div><button class="secondary-button" type="button" data-action="edit-challenge" data-id="${escapeHtml(challenge.id)}">Challenge bewerken</button></div>
  <div class="detail-layout"><div>
    <section class="panel detail-panel"><h2>Voorbereiding</h2><span class="detail-label">Waarom wil ik deze challenge doen?</span><p data-address-preserve>${escapeHtml(challenge.why)}</p><span class="detail-label">Wat wil ik leren?</span><p data-address-preserve>${escapeHtml(challenge.learning)}</p><span class="detail-label">Waarom is dit belangrijk voor mijn ontwikkeling?</span><p data-address-preserve>${escapeHtml(challenge.importance)}</p><h3>Hoe ziet mijn eindproduct eruit?</h3><p data-address-preserve>${escapeHtml(challenge.how)}</p><h3>Agora-werelden</h3><p data-address-preserve>${(challenge.selectedWorlds || []).map(escapeHtml).join(" · ") || "Nog niet gekozen"}</p>${challenge.worldWhy ? `<span class="detail-label">Waarom passen deze werelden?</span><p data-address-preserve>${escapeHtml(challenge.worldWhy)}</p>` : ""}${challenge.participants?.length ? `<span class="detail-label">Samen met</span><p data-address-preserve>${challenge.participants.map(escapeHtml).join(", ")}</p>` : ""}<h3>Start- en einddatum</h3><p>${safeDate(challenge.start, { day: "numeric", month: "long", year: "numeric" })} – ${safeDate(challenge.end, { day: "numeric", month: "long", year: "numeric" })}</p><div class="section-heading milestone-heading"><div><h3>Stappenplan & voortgang</h3><p>Vink een stap af wanneer je die hebt bereikt.</p></div><span class="milestone-count" data-milestone-count>${milestones.filter((item) => item.done).length}/${milestones.length}</span></div>${milestones.map((item, index) => `<label class="milestone-item ${item.done ? "done" : ""}"><input type="checkbox" data-milestone="${index}" data-id="${escapeHtml(challenge.id)}" ${item.done ? "checked" : ""}><span data-address-preserve>${escapeHtml(item.title)}</span></label>`).join("") || `<p class="empty-note">Voeg stappen toe door je challenge te bewerken.</p>`}<button class="text-button" type="button" data-action="edit-challenge" data-id="${escapeHtml(challenge.id)}">Stappenplan bewerken →</button></section>
    <section class="panel detail-panel"><h2>Logboek</h2><form class="log-form" data-form="log" data-id="${escapeHtml(challenge.id)}"><textarea name="entry" required placeholder="Wat heb je vandaag gedaan? Wat vond je ervan of wat heb je geleerd?"></textarea><button class="small-button" type="submit">＋ Logboek-item toevoegen</button></form><div class="log-entries">${logs.slice().reverse().map((entry) => `<div class="log-entry"><strong data-address-preserve>${escapeHtml(entry.date)}</strong><p data-address-preserve>${escapeHtml(entry.text)}</p></div>`).join("") || `<p class="empty-note">Je logboek is nog leeg. Elke kleine stap telt.</p>`}</div></section>
    ${preparationComplete ? `<section class="panel detail-panel"><h2>Feedback startgesprek</h2><p>Bespreek je voorbereiding met je coach en noteer hier de feedback.</p><form class="log-form" data-form="start-feedback" data-id="${escapeHtml(challenge.id)}"><textarea name="feedback" placeholder="Wat heb je met je coach besproken?">${escapeHtml(challenge.startFeedback || "")}</textarea><button class="small-button" type="submit">Feedback opslaan</button></form></section>
    <section class="panel detail-panel"><h2>Feedback van je coach</h2>${coachFeedback.map((item) => `<div class="coach-feedback"><span class="coach-feedback-icon">♡</span><div><strong>Marit de Vries <small data-address-preserve>${escapeHtml(item.date)}</small></strong><p data-address-preserve>${escapeHtml(item.text)}</p></div></div>`).join("") || `<p class="empty-note">Coachfeedback verschijnt hier wanneer je coach een tip deelt.</p>`}<button class="text-button" type="button" data-route="coaching">Naar Coach & feedback →</button></section>` : `<section class="panel detail-panel preparation-hint"><h2>Feedback komt beschikbaar na je voorbereiding</h2><p>Vul alle onderdelen van je voorbereiding in om feedback van je startgesprek en coach te bekijken.</p><button class="secondary-button" type="button" data-action="edit-challenge" data-id="${escapeHtml(challenge.id)}">Voorbereiding aanvullen</button></section>`}
    ${challengeComplete ? `<section class="panel detail-panel"><h2>Reflectie</h2><p>Vul dit in wanneer je challenge is afgerond en bespreek het daarna met je coach.</p><form class="form-grid" data-form="reflection" data-id="${escapeHtml(challenge.id)}">${[
      ["good", "Wat vond je goed gaan?"],
      ["whyGood", "Waar kwam dat door?"],
      ["lessGood", "Wat vond je minder goed gaan?"],
      ["addressed", "Wat heb je daaraan gedaan?"],
      ["learned", "Wat heb je geleerd tijdens deze challenge?"],
      ["selfLearned", "Wat heb je geleerd over jezelf?"],
      ["tips", "Welke tips kreeg je of geef je jezelf voor het reviewgesprek?"],
    ].map(([name, label]) => `<div class="field full"><label for="reflection-${name}">${label}</label><textarea id="reflection-${name}" name="${name}">${escapeHtml(challenge.reflection?.[name] || "")}</textarea></div>`).join("")}<div class="field full"><button class="small-button" type="submit">Reflectie opslaan</button></div></form></section>
    <section class="panel detail-panel"><h2>Reflectiegesprek</h2><p>Bespreek deze onderdelen met je coach. Geef elk onderdeel een score van 1 (basis) tot 4 (helemaal volledig).</p>${Object.entries(rubricDescriptions).map(([item, descriptions]) => `<div class="rubric-row"><label for="rubric-${item}">${item}<span id="rubric-value-${item}">2 / 4</span></label><input id="rubric-${item}" type="range" min="1" max="4" value="2" data-rubric="${item}"><details class="rubric-explanation"><summary>Bekijk scorebeschrijvingen</summary><div class="rubric-levels">${descriptions.map((description, index) => `<span><b>${index + 1}. ${["Basis", "Beter", "Redelijk volledig", "Helemaal volledig"][index]}</b><br>${escapeHtml(description)}</span>`).join("")}</div></details></div>`).join("")}</section>` : ""}
  </div><aside class="detail-aside"><section class="panel detail-panel"><h2>In het kort</h2><span class="detail-label">Voortgang</span><div class="progress-wrap" style="margin:8px 0 18px"><span class="progress-track" style="flex:1"><span class="progress-fill" data-progress-fill style="width:${Number(challenge.progress) || 0}%"></span></span><span class="progress-number" data-progress-number>${Number(challenge.progress) || 0}%</span></div>${challengeComplete ? `<button class="secondary-button" type="button" data-action="reopen-challenge" data-id="${escapeHtml(challenge.id)}">Markeer als in uitvoering</button>` : `<button class="primary-button" type="button" data-action="complete-challenge" data-id="${escapeHtml(challenge.id)}" ${challenge.progress < 100 || !preparationComplete ? "disabled title=\"Vul de voorbereiding in en vink alle stappen af\"" : ""}>Markeer als afgerond</button>`}<span class="detail-label" style="display:block;margin-top:18px">Privé / openbaar</span><p>Je kunt een afgeronde challenge delen met anderen. Je persoonlijke reflecties blijven privé.</p><button class="secondary-button" type="button" data-action="share-challenge">Inspireer anderen!</button></section></aside></div>`;
}

function challengeRouteWorldKeys(challenge) {
  const worlds = Array.isArray(challenge?.selectedWorlds) ? challenge.selectedWorlds : [];
  const normalized = worlds.join(" ").toLocaleLowerCase("nl-NL");
  const keys = [];
  if (/artistiek/.test(normalized)) keys.push("artistiek");
  if (/wetenschappelijk/.test(normalized)) keys.push("wetenschappelijk");
  return keys;
}

function challengeRouteStyle(challenge) {
  const values = [challenge?.leerjaar, challenge?.schoolYear, challenge?.grade, powerPagesAccess.grade]
    .filter((value) => typeof value === "string" || typeof value === "number")
    .map((value) => String(value).trim());
  for (const value of values) {
    const match = value.match(/(?:^|\bleerjaar\s*)([1-6])(?:\b|[-])/i);
    if (!match) continue;
    const year = Number(match[1]);
    if (year >= 1 && year <= 2) return "young";
    if (year >= 3 && year <= 6) return "older";
  }
  return null;
}

function challengeRouteMarkup(challenge) {
  const phaseInfo = reliableChallengePhase(challenge);
  const actualPhase = phaseInfo.phase;
  const phase = CHALLENGE_PHASES.find((item) => item.id === (actualPhase || 1)) || CHALLENGE_PHASES[0];
  const style = challengeRouteStyle(challenge);
  const worlds = challengeRouteWorldKeys(challenge);
  let design = null;
  let fallbackMessage = "";
  if (!style) {
    fallbackMessage = "Leerjaar nog niet bekend: de route gebruikt een neutrale, niet-wereldgebonden aanduiding.";
  } else if (worlds.length === 0) {
    fallbackMessage = "Agora-wereld nog niet gekozen: er wordt geen bestaande wereld als vaste keuze voorgedragen.";
  } else {
    try {
      design = resolveChallengeRouteLandscape(style, worlds);
      if (!design.available) fallbackMessage = "Deze wereldcombinatie heeft nog geen Neutrale routeafbeelding.";
    } catch (error) {
      fallbackMessage = "De routeafbeelding kan niet veilig worden geladen.";
    }
  }

  const stops = design?.path?.stops || CHALLENGE_PHASES.map((item, index) => [
    [10, 82], [20, 74], [30, 66], [40, 58], [50, 50], [60, 42], [70, 34], [80, 26],
  ][index]);
  const currentStop = actualPhase ? stops[actualPhase - 1] : stops[0];
  const ratio = design?.canvas ? `${design.canvas.width} / ${design.canvas.height}` : "16 / 9";
  const image = design?.base?.src
    ? `<img class="challenge-route-image" src="${escapeHtml(design.base.src)}" alt="${escapeHtml(design.base.alt)}">`
    : `<div class="challenge-route-neutral" role="img" aria-label="Neutrale ontdekkingsroute zonder beeldvermelding van een wereld"><span aria-hidden="true">🌿</span><p>Neutrale route</p></div>`;
  const routeButtons = CHALLENGE_PHASES.map((item, index) => `
    <button class="challenge-route-stop${actualPhase === item.id ? " is-current" : ""}" type="button"
      data-challenge-route-phase="${item.id}"
      style="--route-x:${stops[index][0]}%;--route-y:${stops[index][1]}%"
      aria-label="Bekijk fase ${item.id}: ${escapeHtml(item.name)}"
      aria-pressed="${actualPhase === item.id ? "true" : "false"}">
      ${item.id}
    </button>
  `).join("");
  const milestoneCount = Array.isArray(challenge.milestones)
    ? `${challenge.milestones.filter((item) => item.done).length}/${challenge.milestones.length}`
    : "0/0";
  const feedbackCount = Array.isArray(challenge.feedbackRounds) ? challenge.feedbackRounds.length : 0;

  return `<details class="challenge-route-card" open>
    <summary><span><strong>Mijn ontdekkingsroute</strong><small>${escapeHtml(phaseInfo.label)}</small></span><span aria-hidden="true">↓</span></summary>
    <div class="challenge-route-content">
      ${fallbackMessage ? `<p class="challenge-route-fallback" role="note">${escapeHtml(fallbackMessage)}</p>` : ""}
      <div class="challenge-route-map" style="--challenge-route-ratio:${ratio}">
        ${image}
        <div class="challenge-route-avatar" style="--route-x:${currentStop[0]}%;--route-y:${currentStop[1]}%" role="img" aria-label="${actualPhase ? `Avatar bij de actuele fase ${phase.name}` : "Avatar bij de neutrale start van de route"}">👤</div>
        <div class="challenge-route-stops" aria-label="Fases van de ontdekkingsroute">${routeButtons}</div>
      </div>
      <div class="challenge-route-info" aria-live="polite" aria-atomic="true">
        <div><span>Je bekijkt</span><strong data-challenge-route-view-title>${actualPhase ? `${actualPhase}. ${escapeHtml(phase.name)}` : "Procesfase nog niet bevestigd"}</strong><p data-challenge-route-view-action>${actualPhase ? escapeHtml(phase.action) : "Er is nog geen betrouwbare procesfase opgeslagen."}</p></div>
        <div class="challenge-route-meta"><span>${milestoneCount} stappen afgevinkt</span><span>${feedbackCount} feedbackronde${feedbackCount === 1 ? "" : "s"}</span></div>
      </div>
    </div>
  </details>`;
}

function challengeDetailPage(id) {
  const challenge = challenges.find((item) => item.id === id);
  if (!challenge) return `<div class="page-heading"><div><p class="eyebrow">Challenge</p><h1>Challenge niet gevonden</h1><p>Deze challenge bestaat niet meer.</p></div><button class="secondary-button" data-route="challenges">← Terug naar challenges</button></div>`;
  const milestones = challenge.milestones || [];
  const completedSteps = milestones.filter((item) => item.done).length;
  const progress = milestones.length ? Math.round((completedSteps / milestones.length) * 100) : (Number(challenge.progress) || 0);
  const nextMilestone = milestones.find((item) => !item.done);
  const nextAction = nextMilestone?.title || (challenge.status === "Afgerond" ? "Je challenge is afgerond" : "Vul je eerste stap in");
  const worlds = (challenge.selectedWorlds || []).join(" · ");
  const logs = challenge.logs || [];
  const coachFeedback = challenge.coachFeedback || [];
  const startDate = challenge.start ? safeDate(challenge.start, { day: "numeric", month: "long", year: "numeric" }) : "Nog niet gepland";
  const endDate = challenge.deadline || challenge.end ? safeDate(challenge.deadline || challenge.end, { day: "numeric", month: "long", year: "numeric" }) : "Nog niet gepland";
  return `<div class="challenge-detail-page">
    <button class="text-button challenge-back" type="button" data-route="challenges">← Mijn challenges</button>
    <header class="challenge-hero">
      <div class="challenge-hero-main">${challengeImage(challenge, "challenge-detail-hero-image")}<div><p class="eyebrow" data-challenge-progress data-address-preserve>${escapeHtml(challenge.status || "Idee")} · ${progress}%</p><h1 data-address-preserve>${escapeHtml(challenge.title)}</h1><p data-address-preserve>${escapeHtml(challenge.description || challenge.why || "Wat wil je vandaag ontdekken?")}</p></div></div>
      <div class="challenge-hero-action"><div class="challenge-progress-ring" data-progress-ring role="img" aria-label="${progress}% voltooid" style="--challenge-progress:${progress * 3.6}deg"><span data-progress-number>${progress}%</span></div><div><span>Volgende stap</span><strong data-challenge-next data-address-preserve>${escapeHtml(nextAction)}</strong></div><button class="primary-button" type="button" data-action="edit-challenge" data-id="${escapeHtml(challenge.id)}">Ga verder met mijn challenge <span aria-hidden="true">→</span></button></div>
    </header>
    ${challengeRouteMarkup(challenge)}
    <div class="challenge-detail-grid">
      <section class="panel challenge-detail-card challenge-steps-card" aria-labelledby="challengeStepsTitle"><div class="challenge-card-heading"><div><p class="eyebrow">Mijn vooruitgang</p><h2 id="challengeStepsTitle">Mijn stappen</h2></div><span class="challenge-step-count">${completedSteps}/${milestones.length}</span></div>${milestones.map((item, index) => `<label class="milestone-item ${item.done ? "done" : ""}"><input type="checkbox" data-milestone="${index}" data-id="${escapeHtml(challenge.id)}" ${item.done ? "checked" : ""}><span data-address-preserve>${escapeHtml(item.title)}</span></label>`).join("") || `<p class="empty-note">Voeg je eerste kleine stap toe.</p>`}<button class="secondary-button" type="button" data-action="edit-challenge" data-id="${escapeHtml(challenge.id)}">Stappen aanpassen</button></section>
      <section class="panel challenge-detail-card challenge-discovery-card" aria-labelledby="challengeDiscoveryTitle"><div class="challenge-card-heading"><div><p class="eyebrow">Mijn ontdekking</p><h2 id="challengeDiscoveryTitle">Wat beweegt mij?</h2></div></div><dl class="challenge-discovery-list"><div><dt>Motivatie</dt><dd data-address-preserve>${escapeHtml(challenge.why || "Nog niet ingevuld")}</dd></div><div><dt>Wat ik wil leren</dt><dd data-address-preserve>${escapeHtml(challenge.learning || "Nog niet ingevuld")}</dd></div><div><dt>Agora-werelden</dt><dd>${worlds || "Nog niet gekozen"}</dd></div><div><dt>Eindproduct</dt><dd data-address-preserve>${escapeHtml(challenge.how || "Nog niet ingevuld")}</dd></div></dl><details><summary>Meer details</summary><p data-address-preserve>${escapeHtml(challenge.importance || "De waaromvraag is nog niet ingevuld.")}</p>${challenge.worldWhy ? `<p data-address-preserve>${escapeHtml(challenge.worldWhy)}</p>` : ""}</details></section>
      <section class="panel challenge-detail-card challenge-log-card" aria-labelledby="challengeLogTitle"><div class="challenge-card-heading"><div><p class="eyebrow">Mijn ervaringen</p><h2 id="challengeLogTitle">Mijn logboek</h2></div></div><form class="log-form" data-form="log" data-id="${escapeHtml(challenge.id)}"><label for="challenge-log-entry">Wat heb je vandaag ontdekt?</label><textarea id="challenge-log-entry" name="entry" required placeholder="Wat deed je, wat viel je op?"></textarea><button class="small-button" type="submit">Logboek-item toevoegen</button></form><div class="log-entries">${logs.slice().reverse().map((entry) => `<div class="log-entry"><strong>${escapeHtml(entry.date)}</strong><p data-address-preserve>${escapeHtml(entry.text)}</p></div>`).join("") || `<p class="empty-note">Wat wil je vandaag ontdekken?</p>`}</div></section>
      <section class="panel challenge-detail-card challenge-coach-card" aria-labelledby="challengeCoachTitle"><div class="challenge-card-heading"><div><p class="eyebrow">Samen groeien</p><h2 id="challengeCoachTitle">Coach & feedback</h2></div></div>${coachFeedback.map((item) => `<div class="coach-feedback"><span class="coach-feedback-icon">♡</span><div><strong>Marit de Vries <small>${escapeHtml(item.date)}</small></strong><p data-address-preserve>${escapeHtml(item.text)}</p></div></div>`).join("") || `<p class="empty-note">Er is nog geen coachfeedback. Je kunt wel een gesprek plannen.</p>`}<button class="text-button" type="button" data-route="coaching">Naar Coach & feedback →</button></section>
      <section class="panel challenge-detail-card challenge-planning-card" aria-labelledby="challengePlanningTitle"><div class="challenge-card-heading"><div><p class="eyebrow">Mijn planning</p><h2 id="challengePlanningTitle">Datums</h2></div></div><dl class="challenge-planning-list"><div><dt>Begindatum</dt><dd>${startDate}</dd></div><div><dt>Einddatum</dt><dd>${endDate}</dd></div><div><dt>Samenwerking</dt><dd data-address-preserve>${challenge.participants?.length ? challenge.participants.map(escapeHtml).join(", ") : challenge.otherGroupMembers === 0 ? "Zelfstandig" : Number.isInteger(challenge.otherGroupMembers) && challenge.otherGroupMembers > 0 ? `${challenge.otherGroupMembers} groepslid${challenge.otherGroupMembers === 1 ? "" : "en"} (namen niet ingevuld)` : "Nog niet ingevuld"}</dd></div></dl></section>
    </div>
  </div>`;
}

const workshops = [
  { id: "koken", title: "Koken met de seizoenen", date: "2026-11-11", time: "13:15", spots: "4 plekken vrij", icon: "🍲", color: "gold", text: "Ontdek wat er groeit, en maak samen een lekkere maaltijd met lokale ingrediënten." },
  { id: "engels", title: "Engels in gesprek", date: "2026-11-16", time: "10:00", spots: "6 plekken vrij", icon: "💬", color: "blue", text: "Oefen Engels op een ontspannen manier met spelletjes en leuke gespreksonderwerpen." },
  { id: "fruit", title: "Fruit plukken bij de boer", date: "2026-11-20", time: "09:30", spots: "2 plekken vrij", icon: "🍎", color: "rose", text: "Ga mee naar de boomgaard en leer hoe fruit van boom tot bord komt." },
];

function workshopAvailability(workshop) {
  const workshopTime = new Date(`${workshop.date}T${workshop.time}:00`).getTime();
  const nearest = agendaItems
    .filter((item) => item.date === workshop.date)
    .filter((item) => !(item.type === "Workshop" && item.title.toLocaleLowerCase().includes(workshop.title.toLocaleLowerCase())))
    .map((item) => ({ item, gap: Math.abs(new Date(`${item.date}T${item.time}:00`).getTime() - workshopTime) / 60000 }))
    .filter(({ gap }) => Number.isFinite(gap) && gap < 30)
    .sort((a, b) => a.gap - b.gap)[0];
  if (!nearest) return { available: true, message: "Geen afspraken binnen 30 minuten" };
  if (nearest.gap < 1) return { available: false, message: `Valt samen met: ${nearest.item.title}` };
  return {
    available: false,
    message: `${Math.floor(nearest.gap)} min. tussenruimte met: ${nearest.item.title}`,
  };
}

function workshopAgendaTitle(workshop) {
  return `Workshop: ${workshop.title}`;
}

function syncWorkshopAgendaSignup(workshop, signed) {
  const title = workshopAgendaTitle(workshop);
  const normalizedWorkshopTitle = workshop.title.toLocaleLowerCase("nl-NL");
  const matchingItems = agendaItems.filter((item) =>
    item.workshopId === workshop.id
    || (
      item.type === "Workshop"
      && item.title.replace(/^Workshop:\s*/iu, "").toLocaleLowerCase("nl-NL") === normalizedWorkshopTitle
    )
  );

  if (signed) {
    if (matchingItems.length) {
      let changed = false;
      agendaItems = agendaItems.map((item) => {
        const matchesWorkshop = item.workshopId === workshop.id
          || (
            item.type === "Workshop"
            && item.title.replace(/^Workshop:\s*/iu, "").toLocaleLowerCase("nl-NL") === normalizedWorkshopTitle
          );
        if (matchesWorkshop) {
          if (item.workshopId === workshop.id) return item;
          changed = true;
          return { ...item, workshopId: workshop.id };
        }
        return item;
      });
      if (changed) save("agora-agenda", agendaItems);
      return;
    }
    agendaItems = [...agendaItems, {
      date: workshop.date,
      time: workshop.time,
      title,
      type: "Workshop",
      private: false,
      workshopId: workshop.id,
    }];
    save("agora-agenda", agendaItems);
    return;
  }

  if (!matchingItems.some((item) => item.workshopId === workshop.id)) return;
  agendaItems = agendaItems.filter((item) => item.workshopId !== workshop.id);
  save("agora-agenda", agendaItems);
}

function syncWorkshopAgendaFromSignups() {
  workshops.forEach((workshop) => {
    syncWorkshopAgendaSignup(workshop, workshopSignups.includes(workshop.id));
  });
}

function workshopsPage() {
  return `<div class="workshops-page"><div class="page-heading"><div><p class="eyebrow">Samen leren</p><h1>Workshops</h1><p>Probeer iets nieuws. We controleren je agenda en waarschuwen als een afspraak binnen 30 minuten van een workshop ligt.</p></div><span class="privacy-label">Workshops aanmaken: voor coaches</span></div><div class="cards-grid">${workshops.map((workshop) => {
    const signed = workshopSignups.includes(workshop.id);
    const availability = workshopAvailability(workshop);
    return `<article class="feature-card workshop-card"><div class="feature-visual ${workshop.color}"><span class="feature-emoji">${workshop.icon}</span><span class="feature-tag">${escapeHtml(workshop.spots)}</span></div><div class="feature-body"><h3>${escapeHtml(workshop.title)}</h3><p>${escapeHtml(workshop.text)}</p><div class="card-meta"><span>${safeDate(workshop.date, { weekday: "long", day: "numeric", month: "long" })}</span><span>${escapeHtml(workshop.time)}</span></div><div class="availability ${availability.available ? "available" : "conflict"}"><span>${availability.available ? "✓" : "!"}</span><span><strong>${availability.available ? "Volgens je agenda beschikbaar" : "Let op: korte tussenruimte"}</strong><small>${escapeHtml(availability.message)}</small></span></div><div class="card-actions"><span class="card-meta">Begeleider: ${workshop.id === "fruit" ? "Juf Noor" : "Coach Marit"}</span><button class="${signed ? "secondary-button" : "small-button"}" type="button" data-action="signup" data-id="${workshop.id}">${signed ? "Aangemeld ✓" : "Ik doe mee"}</button></div></div></article>`;
  }).join("")}</div></div>`;
}

const inspirations = [
  { title: "Een kast vol verhalen", author: "Noor · Agora 3", text: "Ik maakte een minibieb voor boeken die anders ongebruikt blijven. Met verhalen uit de buurt erbij.", icon: "📚", color: "", tags: "kunst, buurt, verhalen" },
  { title: "Vogelvriendelijke tuin", author: "Yassin · Agora 2", text: "Welke planten maken onze tuin aantrekkelijk voor vogels en insecten? Ik bouwde ook zelf een voederplek.", icon: "🐦", color: "blue", tags: "natuur, onderzoek, maken" },
  { title: "Een maaltijd voor iedereen", author: "Lotte · Agora 4", text: "Samen met een buurtcentrum bedacht en kookte ik een betaalbare, vegetarische maaltijd.", icon: "🥕", color: "gold", tags: "koken, samen, buurt" },
];

function inspirationPage() {
  return `<div class="inspiration-page"><div class="page-heading"><div><p class="eyebrow">Ideeën groeien als je ze deelt</p><h1>Inspiratie</h1><p>Bekijk afgeronde challenges van andere leerlingen. Misschien begint hier jouw volgende idee.</p></div></div><div class="cards-grid">${inspirations.map((item, index) => `<article class="feature-card"><div class="feature-visual ${item.color}"><span class="feature-emoji">${item.icon}</span><span class="feature-tag">Afgerond · openbaar</span></div><div class="feature-body"><h3 data-address-preserve>${escapeHtml(item.title)}</h3><p data-address-preserve>${escapeHtml(item.text)}</p><div class="card-meta"><span data-address-preserve>${escapeHtml(item.author)}</span><span data-address-preserve>${escapeHtml(item.tags)}</span></div><div class="card-actions"><span class="privacy-label">Gedeeld met toestemming</span><button class="small-button" type="button" data-action="copy-inspiration" data-index="${index}">Gebruik als inspiratie ↗</button></div></div></article>`).join("")}</div><div class="coach-note"><span>🌿</span><div><strong>Jouw verhaal kan een ander op weg helpen</strong><p>Een challenge wordt pas hier zichtbaar als jij die na afronding zelf openbaar maakt. Persoonlijke notities en reflecties blijven privé.</p></div></div></div>`;
}

function agendaPage() {
  const views = [["day", "Dag"], ["workweek", "Werkweek"], ["week", "Week"], ["month", "Maand"], ["year", "Jaar"]];
  const title = agendaRangeTitle();
  const calendar = agendaView === "year"
    ? renderAgendaYear()
    : agendaView === "month"
      ? renderAgendaMonth()
      : agendaView === "workweek" || agendaView === "week"
        ? renderAgendaWorkweek()
      : renderAgendaDays();
  return `<div class="page-heading"><div><p class="eyebrow">Ruimte voor jouw plannen</p><h1>Agenda</h1><p>Plan taken in de vrije momenten en vink ze af zodra je klaar bent.</p></div><div class="heading-actions"><button class="secondary-button" type="button" data-action="new-coaching">♡ Coachgesprek</button><button class="primary-button" type="button" data-action="new-event"><span class="icon-plus">＋</span> Agenda-item</button></div></div>
  <div class="agenda-layout"><section class="panel calendar-panel"><div class="calendar-toolbar"><div class="calendar-navigation"><button class="calendar-nav-button" type="button" data-action="agenda-previous" aria-label="Vorige periode">‹</button><button class="calendar-today-button" type="button" data-action="agenda-today">Vandaag</button><button class="calendar-nav-button" type="button" data-action="agenda-next" aria-label="Volgende periode">›</button><h2>${title}</h2></div><div class="calendar-views" aria-label="Agendaweergave">${views.map(([value, label]) => `<button class="calendar-view-button ${agendaView === value ? "active" : ""}" type="button" data-action="agenda-view" data-view="${value}" aria-pressed="${agendaView === value}">${label}</button>`).join("")}</div></div>${calendar}<div class="calendar-legend"><span><i class="legend-dot routine"></i> Vast dagmoment</span><span><i class="legend-dot planned"></i> Eigen afspraak</span><span><i class="legend-dot planning"></i> Vrij moment · plan taken hier</span></div></section>
  <section class="panel todo-panel ${todoDragActive ? "todo-drag-active" : ""}" data-todo-drop><div class="panel-head"><div><h2>Mijn to-do's</h2><p>Sleep een taak naar een vrij moment of kies Plannen</p></div></div>${todos.map((item, index) => `<div class="todo-item ${item.done ? "done" : ""}" ${item.done ? "" : `draggable="true" data-todo-drag="${escapeHtml(item.id)}" title="Sleep naar een vrij moment in je agenda"`}><input type="checkbox" data-todo="${index}" aria-label="Markeer ${escapeHtml(item.text)} als ${item.done ? "niet afgerond" : "afgerond"}" ${item.done ? "checked" : ""}><span class="todo-text">${escapeHtml(item.text)}</span><button class="privacy-toggle" type="button" data-privacy-toggle="${index}" aria-label="${item.private ? "Maak openbaar" : "Maak privé"}: ${escapeHtml(item.text)}" title="${item.private ? "Privé" : "Openbaar"}">${eyeIcon(item.private)}</button>${item.done ? "" : `<button class="todo-schedule-button" type="button" data-action="schedule-todo" data-id="${escapeHtml(item.id)}">Plannen</button>`}<button class="todo-delete-button" type="button" data-action="delete-todo" data-id="${escapeHtml(item.id)}" aria-label="Verwijder taak: ${escapeHtml(item.text)}" title="Verwijderen">×</button></div>`).join("") || `<p class="empty-note">Nog geen taken. Voeg er een toe!</p>`}<form class="add-todo" data-form="todo"><div class="todo-input-wrap"><input name="text" required placeholder="Nieuwe taak..." aria-label="Nieuwe taak"><button class="new-todo-privacy" type="button" data-new-todo-privacy aria-pressed="false" aria-label="Nieuwe taak is openbaar; maak privé" title="Openbaar">${eyeIcon(false)}</button></div></form><button class="todo-trash" type="button" data-todo-trash hidden aria-label="Verwijder gesleepte taak"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M9 7V4h6v3m3 0-1 13H7L6 7m3 3v7m6-7v7"></path></svg></button></section></div>`;
}

function eyeIcon(isPrivate) {
  return `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2.5 12s3.2-6 9.5-6 9.5 6 9.5 6-3.2 6-9.5 6-9.5-6-9.5-6Z"></path><circle cx="12" cy="12" r="2.8"></circle>${isPrivate ? `<path d="M3 3l18 18"></path>` : ""}</svg>`;
}

function agendaEventTypeClass(type) {
  const classes = {
    Challenge: "event-challenge",
    Coachgesprek: "event-coaching",
    Workshop: "event-workshop",
    Anders: "event-other",
  };
  return classes[type] || "event-other";
}

const dailyAgendaSchedule = [
  { time: "09:00", title: "Dagstart" },
  { time: "10:40", title: "Pauze + lezen" },
  { time: "12:45", title: "Pauze" },
  { time: "14:30", title: "Dagafsluiting" },
  { time: "15:00", title: "Thuis" },
];

const agendaPlanningTimes = ["09:30", "11:35", "13:15", "14:45"];

function dateKey(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function startOfWeek(date) {
  const monday = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7));
  return monday;
}

function orderedWorkdays() {
  return workdayOrder.filter((day) => profileSettings.workdays.includes(day));
}

function agendaRangeTitle() {
  if (agendaView === "day") return safeDate(dateKey(agendaDate), { weekday: "long", day: "numeric", month: "long", year: "numeric" });
  if (agendaView === "month") return safeDate(dateKey(agendaDate), { month: "long", year: "numeric" });
  if (agendaView === "year") return String(agendaDate.getFullYear());
  const first = startOfWeek(agendaDate);
  const last = new Date(first);
  let rangeStart = first;
  if (agendaView === "workweek") {
    const days = orderedWorkdays();
    rangeStart = new Date(first);
    rangeStart.setDate(first.getDate() + (days[0] === 0 ? 6 : days[0] - 1));
    last.setDate(first.getDate() + (days[days.length - 1] === 0 ? 6 : days[days.length - 1] - 1));
  } else {
    last.setDate(first.getDate() + 6);
  }
  const firstLabel = safeDate(dateKey(rangeStart), { day: "numeric", month: "short" });
  const lastLabel = safeDate(dateKey(last), { day: "numeric", month: "short", year: "numeric" });
  return `${firstLabel} – ${lastLabel}`;
}

function agendaItemsForDate(date) {
  const key = dateKey(date);
  const items = agendaItems
    .map((item, index) => ({ ...item, index, routine: false }))
    .filter((item) => item.date === key);
  if (isWorkday(key)) {
    items.push(...dailyAgendaSchedule.map((item) => ({ ...item, date: key, routine: true, private: false })));
    const savedSlots = agendaSlots.filter((slot) => slot.date === key);
    const slotTimes = new Set([
      ...agendaPlanningTimes.filter((time) => !(time === "13:15" && date.getDay() === 3)),
      ...savedSlots.map((slot) => slot.time),
    ]);
    items.push(...[...slotTimes]
      .map((time) => ({
        date: key,
        time,
        title: "",
        type: "Planning",
        slot: true,
        tasks: savedSlots.find((slot) => slot.time === time)?.tasks || [],
        routine: false,
        private: true,
      })));
  }
  return items.sort((a, b) => a.time.localeCompare(b.time) || Number(b.slot) - Number(a.slot));
}

function agendaEventMarkup(item, compact = false, showTime = true, workweekStyle = "") {
  const routine = item.routine;
  const completed = !routine && Boolean(item.done);
  if (item.slot) {
    const tasks = item.tasks.map((task, index) => `<div class="agenda-slot-task ${task.done ? "done" : ""}" draggable="true" data-agenda-drag-task="${index}" data-agenda-detail-kind="task" data-date="${item.date}" data-time="${item.time}" data-index="${index}" data-agenda-drop-target="${item.date}" data-drop-time="${item.time}"><label class="agenda-task-check"><input type="checkbox" data-address-preserve data-agenda-slot-date="${item.date}" data-agenda-slot-time="${item.time}" data-agenda-slot-task="${index}" aria-label="Markeer ${escapeHtml(task.text)} als ${task.done ? "niet afgerond" : "afgerond"}" ${task.done ? "checked" : ""}></label><button class="agenda-item-details" data-address-preserve type="button" data-action="agenda-item-details" data-kind="task" data-date="${item.date}" data-time="${item.time}" data-index="${index}">${escapeHtml(task.text)}</button><button class="privacy-toggle agenda-task-privacy" data-address-preserve type="button" data-agenda-task-privacy="${index}" data-date="${item.date}" data-time="${item.time}" aria-label="${task.private ? "Maak openbaar" : "Maak privé"}: ${escapeHtml(task.text)}" title="${task.private ? "Privé" : "Openbaar"}">${eyeIcon(Boolean(task.private))}</button><button class="task-delete-button" data-address-preserve type="button" data-action="delete-agenda-task" data-date="${item.date}" data-time="${item.time}" data-index="${index}" aria-label="Verwijder taak: ${escapeHtml(task.text)}">×</button></div>`).join("");
    const addTask = `<button class="agenda-add-row" type="button" data-action="add-agenda-entry" data-date="${item.date}" data-time="${item.time}" aria-label="Taak of gebeurtenis toevoegen om ${item.time}"><span class="visually-hidden">Taak of gebeurtenis toevoegen</span></button>`;
    return `<div class="calendar-event planning-slot ${item.tasks.length ? "has-tasks" : "empty-slot"} ${compact ? "compact" : ""}" data-agenda-drop-target="${item.date}" data-drop-time="${item.time}">${showTime ? `<span class="calendar-event-time">${escapeHtml(item.time)}</span>` : ""}<div class="planning-slot-content">${tasks}${addTask}</div></div>`;
  }
  if (routine) {
    return `<button class="calendar-event routine-event routine-event-button ${compact ? "compact" : ""}" data-address-preserve type="button" ${workweekStyle ? `style="${workweekStyle}"` : ""} data-action="add-routine-event" data-date="${item.date}" data-time="${item.time}" data-agenda-drop-target="${item.date}" data-drop-time="${item.time}" aria-label="Agenda-item toevoegen bij ${escapeHtml(item.title)} op ${safeDate(item.date, { weekday: "long", day: "numeric", month: "long" })}">${showTime ? `<span class="calendar-event-time">${escapeHtml(item.time)}</span><span class="calendar-event-copy"><strong>${escapeHtml(item.title)}</strong></span>` : ""}</button>`;
  }
  const endTime = agendaItemEndTime(item);
  const showEventTime = showTime && minutesForTime(endTime) - minutesForTime(item.time) !== 30;
  const startMinute = minutesForTime(item.time);
  const endMinute = minutesForTime(endTime);
  const resizeHandles = workweekStyle
    ? `${startMinute >= agendaStartMinute ? `<button class="agenda-event-resize-handle resize-start" data-address-preserve type="button" data-agenda-resize-edge="start" data-agenda-resize-index="${item.index}" aria-label="Begintijd van ${escapeHtml(item.title)} aanpassen, nu ${escapeHtml(item.time)}. Gebruik de pijltjestoetsen om kwartieren te wijzigen." aria-keyshortcuts="ArrowUp ArrowDown" title="Sleep om de begintijd te wijzigen; pijl omhoog of omlaag wijzigt 15 minuten"></button>` : ""}${endMinute <= agendaEndMinute ? `<button class="agenda-event-resize-handle resize-end" data-address-preserve type="button" data-agenda-resize-edge="end" data-agenda-resize-index="${item.index}" aria-label="Eindtijd van ${escapeHtml(item.title)} aanpassen, nu ${escapeHtml(endTime)}. Gebruik de pijltjestoetsen om kwartieren te wijzigen." aria-keyshortcuts="ArrowUp ArrowDown" title="Sleep om de eindtijd te wijzigen; pijl omhoog of omlaag wijzigt 15 minuten"></button>` : ""}`
    : "";
  return `<div class="calendar-event planned-event ${agendaEventTypeClass(item.type)} ${item.type === "Workshop" ? "amber" : ""} ${completed ? "completed" : ""} ${!completed && agendaItemIsPast(item) ? "past-agenda-event" : ""} ${workweekStyle ? "workweek-agenda-event" : ""} ${compact ? "compact" : ""}" ${workweekStyle ? `style="${workweekStyle}"` : ""} draggable="true" data-agenda-drag-event="${item.index}" data-agenda-detail-kind="event" data-agenda-drop-target="${item.date}" data-drop-time="${item.time}">
    <button class="agenda-item-details" type="button" data-action="agenda-item-details" data-kind="event" data-index="${item.index}">${showEventTime ? `<span class="calendar-event-time">${escapeHtml(item.time)}–${escapeHtml(endTime)}</span>` : ""}<span class="calendar-event-copy"><strong data-address-preserve>${escapeHtml(item.title)}</strong><small>${escapeHtml(item.type)} · ${item.private ? "Privé" : "Gedeeld met je coach"}</small></span></button>${item.private ? `<span class="agenda-private-indicator" aria-hidden="true" title="Privé agenda-item">${eyeIcon(true)}</span>` : ""}${resizeHandles}
  </div>`;
}

function renderAgendaWorkweek() {
  const first = startOfWeek(agendaDate);
  const dayNumbers = agendaView === "workweek" ? orderedWorkdays() : workdayOrder;
  const dates = dayNumbers.map((day) => {
    const date = new Date(first);
    date.setDate(first.getDate() + (day === 0 ? 6 : day - 1));
    return date;
  });
  const itemsByDate = dates.map(agendaItemsForDate);
  const now = new Date();
  const agendaEventsByDate = dates.map((date) => agendaItems
    .map((item, index) => ({ ...item, index }))
    .filter((item) => item.date === dateKey(date)));
  const floorHalfHour = (minute) => Math.floor(minute / 30) * 30;
  const startMinute = agendaStartMinute;
  const endMinute = agendaEndMinute;
  const times = Array.from({ length: Math.max(1, (endMinute - startMinute) / 30) }, (_, index) => timeForMinutes(startMinute + index * 30));
  const rowHeights = times.map((time) => {
    const minute = minutesForTime(time);
    const maxSlotContent = Math.max(0, ...itemsByDate.map((items) => {
      const slots = items.filter((item) => item.slot && floorHalfHour(minutesForTime(item.time)) === minute && item.tasks.length);
      const taskCount = slots.reduce((sum, slot) => sum + slot.tasks.length, 0);
      return taskCount * 50 + slots.length * 24 + 8;
    }));
    return Math.max(48, 34 + maxSlotContent);
  });
  const visibleEventsByDate = agendaEventsByDate.map((events) => events.filter((item) => {
    const start = minutesForTime(item.time);
    const end = minutesForTime(agendaItemEndTime(item));
    return start < endMinute && end > startMinute;
  }));
  const taskTimesByDate = itemsByDate.map((items) => items
    .filter((item) => item.slot && item.tasks.length && minutesForTime(item.time) < endMinute && minutesForTime(item.time) + 30 > startMinute)
    .map((item) => minutesForTime(item.time)));
  const currentMinute = now.getHours() * 60 + now.getMinutes();
  const rowOffsets = [0];
  for (const height of rowHeights) rowOffsets.push(rowOffsets[rowOffsets.length - 1] + height);
  const pixelAtMinute = (minute) => {
    const clipped = Math.max(startMinute, Math.min(endMinute, minute));
    if (clipped === endMinute) return rowOffsets[rowOffsets.length - 1];
    const row = Math.floor((clipped - startMinute) / 30);
    return rowOffsets[row] + ((clipped - (startMinute + row * 30)) / 30) * rowHeights[row];
  };
  const eventLayoutsByDate = agendaEventsByDate.map((events, dayIndex) => {
    const sorted = visibleEventsByDate[dayIndex].map((item) => ({
      item,
      start: minutesForTime(item.time),
      end: minutesForTime(agendaItemEndTime(item)),
    })).sort((a, b) => a.start - b.start || a.end - b.end);
    let group = [];
    let laneEnds = [];
    let groupEnd = -Infinity;
    const layoutEvent = (entry) => {
      const lane = laneEnds.findIndex((end) => end <= entry.start);
      entry.lane = lane < 0 ? laneEnds.length : lane;
      laneEnds[entry.lane] = entry.end;
      group.push(entry);
      groupEnd = Math.max(groupEnd, entry.end);
    };
    const finishGroup = () => {
      const overlapsTask = group.some((entry) => taskTimesByDate[dayIndex]
        .some((taskMinute) => taskMinute >= entry.start && taskMinute < entry.end));
      const laneCount = laneEnds.length;
      const totalLanes = laneCount + (overlapsTask ? 1 : 0);
      group.forEach((entry) => {
        entry.laneCount = totalLanes;
      });
      group = [];
      laneEnds = [];
      groupEnd = -Infinity;
    };
    for (const entry of sorted) {
      if (group.length && entry.start >= groupEnd) finishGroup();
      layoutEvent(entry);
    }
    if (group.length) finishGroup();
    return sorted.map((entry) => entry);
  });
  const eventsByDateAndTime = eventLayoutsByDate.map((events, dayIndex) => {
    const grouped = new Map();
    for (const { item, start, end, lane, laneCount } of events) {
      const visibleStart = Math.max(start, startMinute);
      const visibleEnd = Math.min(end, endMinute);
      if (visibleEnd <= visibleStart) continue;
      const startCell = floorHalfHour(visibleStart);
      const startRow = (startCell - startMinute) / 30;
      const top = pixelAtMinute(visibleStart) - rowOffsets[startRow] - 1;
      const height = pixelAtMinute(visibleEnd) - pixelAtMinute(visibleStart);
      const width = 100 / laneCount;
      const style = `top:${top}px;left:calc(${lane * width}% + 2px);width:calc(${width}% - 4px);height:${Math.max(1, height)}px;`;
      const key = timeForMinutes(startCell);
      const markup = agendaEventMarkup(item, false, true, style);
      grouped.set(key, `${grouped.get(key) || ""}${markup}`);
    }
    return grouped;
  });
  const gridColumns = `54px 100px repeat(${dates.length}, minmax(112px, 1fr))`;
  const minimumWidth = 154 + dates.length * 112;
  const rows = times.map((time, rowIndex) => {
    const minute = minutesForTime(time);
    const rowEnd = minute + 30;
    const routines = dailyAgendaSchedule.filter((item) => floorHalfHour(minutesForTime(item.time)) === minute);
    const routineNames = [...new Set(routines.map((item) => item.title))];
    const activityMarkup = routineNames.map((title) => title === "Dagafsluiting"
      ? `<span class="activity-label-full">Dagafsluiting</span><span class="activity-label-compact">Dag-afsluiting</span>`
      : title === "Dagstart"
        ? `<span class="activity-label-full">Dagstart</span><span class="activity-label-compact">Dag-start</span>`
        : escapeHtml(title)).join("<br>");
    const activity = `<div class="workweek-activity" role="cell">${activityMarkup}</div>`;
    const dayCells = itemsByDate.map((items, dayIndex) => {
      const date = dateKey(dates[dayIndex]);
      const routineItems = isWorkday(date) ? routines.map((routine) => ({ ...routine, date, routine: true })) : [];
      const slots = items.filter((item) => item.slot && floorHalfHour(minutesForTime(item.time)) === minute);
      const tasks = slots.flatMap((slot) => slot.tasks.map((task, index) => ({
        slot,
        task,
        index,
        markup: `<div class="agenda-slot-task ${task.done ? "done" : ""}" draggable="true" data-agenda-drag-task="${index}" data-agenda-detail-kind="task" data-date="${date}" data-time="${slot.time}" data-index="${index}" data-agenda-drop-target="${date}" data-drop-time="${time}"><label class="agenda-task-check"><input type="checkbox" data-address-preserve data-agenda-slot-date="${date}" data-agenda-slot-time="${slot.time}" data-agenda-slot-task="${index}" aria-label="Markeer ${escapeHtml(task.text)} als ${task.done ? "niet afgerond" : "afgerond"}" ${task.done ? "checked" : ""}></label><button class="agenda-item-details" data-address-preserve type="button" data-action="agenda-item-details" data-kind="task" data-date="${date}" data-time="${slot.time}" data-index="${index}">${escapeHtml(task.text)}</button><button class="privacy-toggle agenda-task-privacy" data-address-preserve type="button" data-agenda-task-privacy="${index}" data-date="${date}" data-time="${slot.time}" aria-label="${task.private ? "Maak openbaar" : "Maak privé"}: ${escapeHtml(task.text)}" title="${task.private ? "Privé" : "Openbaar"}">${eyeIcon(Boolean(task.private))}</button><button class="task-delete-button" data-address-preserve type="button" data-action="delete-agenda-task" data-date="${date}" data-time="${slot.time}" data-index="${index}" aria-label="Verwijder taak: ${escapeHtml(task.text)}">×</button></div>`,
      })));
      const taskContent = tasks.length
        ? `<div class="workweek-task-layer">${tasks.map((entry) => entry.markup).join("")}${slots.map((slot) => `<button class="agenda-add-row" type="button" data-action="add-agenda-entry" data-date="${date}" data-time="${slot.time}" aria-label="Taak of gebeurtenis toevoegen om ${slot.time}"><span class="visually-hidden">Taak of gebeurtenis toevoegen</span></button>`).join("")}</div>`
        : "";
      const cellAdd = `<button class="agenda-cell-add" type="button" data-action="add-agenda-entry" data-date="${date}" data-time="${time}" aria-label="Taak of gebeurtenis toevoegen op ${safeDate(date, { weekday: "long", day: "numeric", month: "long" })} om ${time}"><span class="visually-hidden">Taak of gebeurtenis toevoegen</span></button>`;
      const routineMarkup = routineItems.map((item) => {
        const offset = (minutesForTime(item.time) - minute) / 30 * rowHeights[rowIndex];
        return agendaEventMarkup(item, true, false, `top:${offset}px;left:2px;right:2px;height:24px;`);
      }).join("");
      const eventMarkup = eventsByDateAndTime[dayIndex].get(time) || "";
      const marker = date === dateKey(now) && currentMinute >= minute && currentMinute < rowEnd
        ? `<div class="agenda-now-marker" aria-hidden="true" style="top:${(currentMinute - minute) / 30 * rowHeights[rowIndex]}px"></div>`
        : "";
      return `<div class="workweek-cell${eventMarkup ? " has-spanning-event" : ""}" role="cell" data-agenda-drop-target="${date}" data-drop-time="${time}">${cellAdd}${routineMarkup}${eventMarkup}${taskContent}${marker}</div>`;
    }).join("");
    const rowHeight = rowHeights[rowIndex];
    return `<div class="workweek-row" role="row" style="--row-height:${rowHeight}px;grid-template-columns:${gridColumns}"><time class="workweek-grid-time" role="rowheader">${escapeHtml(time)}</time>${activity}${dayCells}</div>`;
  }).join("");
  const headers = `<div class="workweek-header-row" role="row" style="grid-template-columns:${gridColumns}"><span class="workweek-header-cell" role="columnheader">Tijd</span><span class="workweek-header-cell" role="columnheader">Activiteit</span>${dates.map((date) => `<span class="workweek-header-cell" role="columnheader"><strong>${safeDate(dateKey(date), { weekday: "long" })}</strong><small>${safeDate(dateKey(date), { day: "numeric", month: "short" })}</small></span>`).join("")}</div>`;
  const viewLabel = agendaView === "workweek" ? "Werkweekagenda" : "Weekagenda";
  return `<div class="workweek-vertical-scroll" role="region" aria-label="${viewLabel}. Scroll omhoog voor eerdere uren, omlaag voor latere uren en horizontaal voor andere dagen." tabindex="0"><div class="workweek-calendar" role="table" aria-label="${viewLabel} van ${timeForMinutes(startMinute)} tot ${timeForMinutes(endMinute)}" style="min-width:${minimumWidth}px">${headers}${rows}</div></div>`;
}

function resetAgendaVisibleRange() {
  agendaStartMinute = 9 * 60;
  agendaEndMinute = 15 * 60 + 30;
}

function expandAgendaVisibleRange(direction) {
  if (!["workweek", "week"].includes(agendaView) || activeRoute.split(":")[0] !== "agenda") return false;
  if (direction < 0 && agendaStartMinute === 0) return false;
  if (direction > 0 && agendaEndMinute === 24 * 60) return false;
  const previousScroller = document.querySelector(".workweek-vertical-scroll");
  const previousScrollTop = previousScroller?.scrollTop || 0;
  const previousScrollLeft = previousScroller?.scrollLeft || 0;
  agendaStartMinute = direction < 0 ? Math.max(0, agendaStartMinute - 60) : agendaStartMinute;
  agendaEndMinute = direction > 0 ? Math.min(24 * 60, agendaEndMinute + 60) : agendaEndMinute;
  const pageScroll = window.scrollY;
  render();
  const scroller = document.querySelector(".workweek-vertical-scroll");
  if (scroller) {
    scroller.scrollTop = direction < 0 ? previousScrollTop : scroller.scrollHeight;
    scroller.scrollLeft = previousScrollLeft;
    scroller.focus({ preventScroll: true });
  }
  window.scrollTo(0, pageScroll);
  return true;
}

function renderAgendaDays() {
  const first = agendaView === "day" ? new Date(agendaDate) : startOfWeek(agendaDate);
  const count = 1;
  return `<div class="calendar-days single-day">${Array.from({ length: count }, (_, index) => {
    const date = new Date(first);
    date.setDate(first.getDate() + index);
    const items = agendaItemsForDate(date);
    return `<section class="calendar-day-column"><h3><span>${safeDate(dateKey(date), { weekday: "short" })}</span><strong>${safeDate(dateKey(date), { day: "numeric", month: "short" })}</strong></h3><div class="calendar-day-events">${items.map((item) => agendaEventMarkup(item, count > 1)).join("") || `<p class="calendar-empty">Geen momenten</p>`}</div></section>`;
  }).join("")}</div>`;
}

function renderAgendaMonth() {
  const firstDay = new Date(agendaDate.getFullYear(), agendaDate.getMonth(), 1);
  const gridStart = startOfWeek(firstDay);
  const dates = Array.from({ length: 42 }, (_, index) => {
    const date = new Date(gridStart);
    date.setDate(gridStart.getDate() + index);
    const events = agendaItemsForDate(date).filter((item) => !item.slot || item.tasks.length);
    return `<div class="month-day ${date.getMonth() === agendaDate.getMonth() ? "" : "outside-month"} ${dateKey(date) === dateKey(new Date()) ? "today" : ""}"><button class="month-day-select" type="button" data-action="agenda-select-day" data-date="${dateKey(date)}" aria-label="Toon agenda voor ${safeDate(dateKey(date), { weekday: "long", day: "numeric", month: "long" })}">${date.getDate()}</button>${events.slice(0, 3).map((item) => item.slot
    ? item.tasks.map((task, index) => `<div class="month-event planned ${task.private ? "private" : ""}" draggable="true" data-agenda-drag-task="${index}" data-agenda-detail-kind="task" data-date="${item.date}" data-time="${item.time}" data-index="${index}" data-agenda-drop-target="${item.date}" data-drop-time="${item.time}"><input type="checkbox" data-address-preserve data-agenda-slot-date="${item.date}" data-agenda-slot-time="${item.time}" data-agenda-slot-task="${index}" aria-label="Markeer ${escapeHtml(task.text)} als ${task.done ? "niet afgerond" : "afgerond"}" ${task.done ? "checked" : ""}><button class="agenda-item-details" data-address-preserve type="button" data-action="agenda-item-details" data-kind="task" data-date="${item.date}" data-time="${item.time}" data-index="${index}" aria-label="${escapeHtml(`${item.time} ${task.text}${task.private ? ", privé agenda-item" : ""}`)}">${escapeHtml(item.time)} ${escapeHtml(task.text)}</button>${task.private ? `<span class="agenda-private-indicator" aria-hidden="true" title="Privé agenda-item">${eyeIcon(true)}</span>` : ""}<button class="task-delete-button" data-address-preserve type="button" data-action="delete-agenda-task" data-date="${item.date}" data-time="${item.time}" data-index="${index}" aria-label="Verwijder taak: ${escapeHtml(task.text)}">×</button></div>`).join("")
      : item.routine
        ? `<button class="month-event routine" type="button" data-action="add-routine-event" data-date="${item.date}" data-time="${item.time}" data-agenda-drop-target="${item.date}" data-drop-time="${item.time}" aria-label="Agenda-item toevoegen bij ${escapeHtml(item.title)}">${escapeHtml(item.time)} ${escapeHtml(item.title)}</button>`
        : `<div class="month-event planned ${agendaEventTypeClass(item.type)} ${item.type === "Workshop" ? "amber" : ""} ${item.private ? "private" : ""} ${!item.done && agendaItemIsPast(item) ? "past-agenda-event" : ""}" draggable="true" data-agenda-drag-event="${item.index}" data-agenda-detail-kind="event" data-agenda-drop-target="${item.date}" data-drop-time="${item.time}"><button class="agenda-item-details" data-address-preserve type="button" data-action="agenda-item-details" data-kind="event" data-index="${item.index}" aria-label="${escapeHtml(`${item.title}${item.private ? ", privé agenda-item" : ""}`)}">${minutesForTime(agendaItemEndTime(item)) - minutesForTime(item.time) === 30 ? "" : `${escapeHtml(item.time)}–${escapeHtml(agendaItemEndTime(item))} `}${escapeHtml(item.title)}</button>${item.private ? `<span class="agenda-private-indicator" aria-hidden="true" title="Privé agenda-item">${eyeIcon(true)}</span>` : ""}</div>`).join("")}${events.length > 3 ? `<button class="month-more" type="button" data-action="agenda-select-day" data-date="${dateKey(date)}">+${events.length - 3} meer</button>` : ""}</div>`;
  });
  return `<div class="month-calendar"><div class="month-weekdays">${["Ma", "Di", "Wo", "Do", "Vr", "Za", "Zo"].map((day) => `<span>${day}</span>`).join("")}</div><div class="month-grid">${dates.join("")}</div></div>`;
}

function renderAgendaYear() {
  return `<div class="year-calendar">${Array.from({ length: 12 }, (_, month) => {
    const first = new Date(agendaDate.getFullYear(), month, 1);
    const offset = (first.getDay() + 6) % 7;
    const days = new Date(agendaDate.getFullYear(), month + 1, 0).getDate();
    return `<button class="year-month" type="button" data-action="agenda-open-month" data-month="${month}" aria-label="Open ${safeDate(dateKey(first), { month: "long" })}"><strong>${safeDate(dateKey(first), { month: "long" })}</strong><span class="year-month-days">${Array.from({ length: offset }, () => `<i></i>`).join("")}${Array.from({ length: days }, (_, day) => {
      const date = new Date(agendaDate.getFullYear(), month, day + 1);
      const hasItems = agendaItemsForDate(date).length > 0;
      return `<i class="${hasItems ? "has-events" : ""}">${day + 1}</i>`;
    }).join("")}</span></button>`;
  }).join("")}</div>`;
}

function coachingPage() {
  const canShareFeedback = canShareCoachFeedback(powerPagesAccess);
  const sessions = agendaItems
    .filter((item) => item.type === "Coachgesprek")
    .sort((a, b) => `${a.date}${a.time}`.localeCompare(`${b.date}${b.time}`));
  const recentFeedback = challenges.filter(isPreparationComplete).flatMap((challenge) => (challenge.coachFeedback || []).map((item) => ({
    ...item, challengeId: challenge.id, challengeTitle: challenge.title,
  })));
  return `<div class="page-heading"><div><p class="eyebrow">Samen verder groeien</p><h1>Coach & feedback</h1><p>Plan een gesprek en houd coachfeedback bij je challenges bij.</p></div><button class="primary-button" type="button" data-action="new-coaching"><span class="icon-plus">＋</span> Gesprek aanvragen</button></div>
  <div class="coaching-layout">
    <section class="panel"><div class="panel-head"><div><h2>Coachgesprekken</h2><p>Je afspraken met Marit de Vries</p></div></div>${sessions.map((item) => `<article class="session-card"><span class="session-date"><strong>${safeDate(item.date, { day: "numeric" })}</strong><small>${safeDate(item.date, { month: "short" })}</small></span><div class="session-info"><strong data-address-preserve>${escapeHtml(item.title)}</strong><small>${escapeHtml(item.time)} · ${item.reminder ? "Herinnering ingesteld" : "Geen herinnering"}</small></div><span class="session-status">${item.date >= new Date().toISOString().slice(0, 10) ? "Gepland" : "Afgerond"}</span></article>`).join("") || `<p class="empty-note">Nog geen coachgesprekken gepland. Vraag hierboven een gesprek aan.</p>`}
      <div class="coach-note"><span>🌿</span><div><strong>Neem je vragen mee</strong><p>Noteer vooraf wat je wilt bespreken. Je kunt je voorbereiding en feedback bewaren bij de bijbehorende challenge.</p></div></div>
    </section>
    <section class="panel feedback-panel"><div class="panel-head"><div><h2>Coachfeedback</h2><p>${canShareFeedback ? "Een tip die bij je challenge bewaard blijft" : "Feedback van je coach"}</p></div></div>${canShareFeedback ? `<form class="feedback-form" data-form="coach-feedback"><label class="field"><span>Bij welke challenge hoort dit?</span><select name="challengeId" required>${challenges.map((challenge) => `<option value="${escapeHtml(challenge.id)}">${escapeHtml(challenge.title)}</option>`).join("")}</select></label><label class="field"><span>Feedback of volgende stap</span><textarea name="text" required placeholder="Wat viel op? Wat is een fijne volgende stap?"></textarea></label><button class="small-button" type="submit">Feedback opslaan</button></form>` : ""}
      <div class="feedback-history"><h3>Recente feedback</h3>${recentFeedback.slice().reverse().map((item) => `<article class="coach-feedback"><span class="coach-feedback-icon">♡</span><div><strong data-address-preserve>${escapeHtml(item.challengeTitle)} <small>${escapeHtml(item.date)}</small></strong><p data-address-preserve>${escapeHtml(item.text)}</p></div></article>`).join("") || `<p class="empty-note">Opgeslagen feedback verschijnt hier.</p>`}</div>
    </section>
  </div>`;
}

function renderNotifications() {
  const panel = document.querySelector("#notificationPanel");
  const button = document.querySelector(".notification-button");
  const count = document.querySelector("#notificationCount");
  if (!panel || !button || !count) return;
  const reminders = agendaItems
    .filter((item) => item.reminder && !item.reminderRead && item.date >= new Date().toISOString().slice(0, 10))
    .map((item) => ({
      id: `reminder-${item.date}-${item.time}-${item.title}`,
      title: "Herinnering",
      text: `${item.title} · ${safeDate(item.date, { day: "numeric", month: "short" })} om ${item.time}`,
      route: item.type === "Coachgesprek" ? "coaching" : "agenda",
      read: false,
    }));
  const items = [...notifications, ...reminders];
  const unread = items.filter((item) => !item.read).length;
  button.classList.toggle("has-unread", unread > 0);
  count.hidden = unread === 0;
  count.textContent = unread > 9 ? "9+" : String(unread);
  button.setAttribute("aria-expanded", String(notificationsOpen));
  panel.hidden = !notificationsOpen;
  panel.innerHTML = `<div class="notification-head"><strong>Meldingen</strong><button class="text-button" type="button" data-action="read-notifications">Alles gelezen</button></div>${items.length ? items.slice().reverse().map((item) => `<button class="notification-item ${item.read ? "read" : ""}" type="button" data-action="open-notification" data-id="${escapeHtml(item.id)}" data-route="${escapeHtml(item.route)}"><span class="notification-icon">${item.id.startsWith("reminder-") ? "◷" : "♡"}</span><span><strong data-address-preserve>${escapeHtml(item.title)}</strong><small data-address-preserve>${escapeHtml(item.text)}</small></span>${item.read ? "" : `<i></i>`}</button>`).join("") : `<p class="empty-note">Je bent helemaal bij 🌱</p>`}<p class="notification-foot">Herinneringen zijn alleen zichtbaar in dit prototype.</p>`;
  applyAddressLanguage(panel);
}

function requestMessagingInbox() {
  if (messagingInbox.status !== "idle") return;
  messagingInbox.status = "loading";
  void loadMessagingInbox(powerPagesAccess).then((inbox) => {
    messagingInbox = { ...inbox, status: inbox.status || "ready" };
    if (messagingInbox.status === "ready") {
      if (!messagingInbox.conversations.some((item) => item.id === activeConversationId)) {
        activeConversationId = messagingInbox.conversations[0]?.id || "";
      }
    }
  }).catch((error) => {
    console.error("Gesprekken konden niet worden geladen.", error);
    messagingInbox = { status: "error", conversations: [], directory: [], error: error.message };
  }).finally(() => {
    if (activeRoute.split(":")[0] === "messages") render();
  });
}

function messageMarkup(message) {
  const timestamp = message.createdOn ? new Date(message.createdOn) : null;
  const timeLabel = timestamp && !Number.isNaN(timestamp.getTime())
    ? timestamp.toLocaleString("nl-NL", { dateStyle: "short", timeStyle: "short" })
    : "";
  const sender = message.own ? (isFormalRole(powerPagesAccess.role) ? "U" : "Jij") : message.senderName || "Deelnemer";
  return `<article class="chat-bubble ${message.own ? "own" : ""}"><p data-address-preserve>${escapeHtml(message.text)}</p><small>${escapeHtml(sender)}${timeLabel ? ` · ${escapeHtml(timeLabel)}` : ""}</small></article>`;
}

function updateMessageLog() {
  const log = document.querySelector("#chatLog");
  if (!log) return;
  const previousScrollTop = log.scrollTop;
  const wasAtBottom = log.scrollHeight - log.clientHeight - previousScrollTop < 50;
  log.innerHTML = activeConversationMessages.map(messageMarkup).join("")
    || `<p class="empty-note">Nog geen berichten. Stuur het eerste bericht.</p>`;
  if (wasAtBottom) log.scrollTop = log.scrollHeight;
}

async function refreshActiveMessages({ quiet = false } = {}) {
  if (!activeConversationId || messagingInbox.status !== "ready") return;
  const conversationId = activeConversationId;
  if (activeMessageRequestId === conversationId) return;
  activeMessageRequestId = conversationId;
  const status = document.querySelector("#messageStatus");
  if (!quiet && status) status.textContent = "Berichten ophalen…";
  try {
    const messages = await loadConversationMessages(powerPagesAccess, conversationId, messagingInbox);
    if (conversationId !== activeConversationId) return;
    const changed = messages.length !== activeConversationMessages.length
      || messages.some((message, index) => message.id !== activeConversationMessages[index]?.id);
    const hadNewMessages = messages.length > activeConversationMessages.length;
    activeConversationMessages = messages;
    activeMessagesStatus = "ready";
    if (changed) updateMessageLog();
    if (status && (hadNewMessages || !quiet)) {
      status.textContent = hadNewMessages ? "Nieuwe berichten geladen." : "Berichten zijn bijgewerkt.";
    }
  } catch (error) {
    if (conversationId !== activeConversationId) return;
    console.error("Berichten konden niet worden opgehaald.", error);
    activeMessagesStatus = "error";
    if (status) status.textContent = "Berichten konden niet worden vernieuwd. Probeer het opnieuw.";
    if (!quiet) toast("Berichten ophalen is niet gelukt.");
  } finally {
    if (activeMessageRequestId === conversationId) activeMessageRequestId = "";
  }
}

function requestActiveMessages() {
  if (activeMessagesStatus !== "idle" || !activeConversationId) return;
  activeMessagesStatus = "loading";
  void refreshActiveMessages();
}

function messagesPage() {
  if (messagingInbox.status === "idle") requestMessagingInbox();
  const actionsDisabled = messagingInbox.status !== "ready" ? "disabled" : "";
  const heading = `<div class="page-heading"><div><p class="eyebrow">Veilig contact via Agora</p><h1>Berichten</h1><p>Stuur een persoonlijk bericht, start een groepschat of praat mee in de automatische klasgroepen.</p></div><div class="message-actions"><button class="secondary-button" type="button" data-action="new-direct-message" ${actionsDisabled}>＋ Nieuw gesprek</button><button class="primary-button" type="button" data-action="new-group" ${actionsDisabled}>＋ Nieuwe groep</button></div></div>`;
  if (messagingInbox.status === "loading") {
    return `${heading}<p class="empty-note" role="status">Je gesprekken worden geladen…</p>`;
  }
  if (messagingInbox.status === "unconfigured") {
    return `${heading}<section class="panel messaging-notice"><h2>Berichten zijn nog niet ingericht</h2><p>De beheerder moet de berichten-tabellen, de gebruikerslijst en de bijbehorende Power Pages-tabelmachtigingen configureren.</p></section>`;
  }
  if (messagingInbox.status === "error") {
    return `${heading}<section class="panel messaging-notice" role="alert"><h2>Gesprekken laden is niet gelukt</h2><p>${escapeHtml(messagingInbox.error || "Controleer je verbinding en toegangsrechten.")}</p><button class="secondary-button" type="button" data-action="retry-messages">Opnieuw proberen</button></section>`;
  }

  const conversation = messagingInbox.conversations.find((item) => item.id === activeConversationId);
  if (conversation) requestActiveMessages();
  const rows = messagingInbox.conversations.map((item) => {
    const typeLabel = item.type === "class" ? "Klasgroep" : item.type === "group" ? "Groepschat" : "1-op-1";
    const participantCount = item.participants?.length || 0;
    return `<button class="conversation ${item.id === activeConversationId ? "active" : ""}" type="button" data-action="open-message-conversation" data-id="${escapeHtml(item.id)}" ${item.id === activeConversationId ? 'aria-current="true"' : ""}><span class="conversation-avatar" aria-hidden="true">${item.type === "class" ? "K" : item.type === "group" ? "G" : "↔"}</span><span class="conversation-copy"><strong data-address-preserve>${escapeHtml(item.name)}</strong><small>${typeLabel}${participantCount ? ` · ${participantCount} deelnemers` : ""}</small></span></button>`;
  }).join("");

  const currentMessages = activeMessagesStatus === "loading"
    ? `<p class="empty-note">Berichten worden geladen…</p>`
    : activeMessagesStatus === "error"
      ? `<p class="empty-note" role="alert">Berichten zijn niet beschikbaar. Gebruik ‘Verversen’ om het opnieuw te proberen.</p>`
      : activeConversationMessages.map(messageMarkup).join("") || `<p class="empty-note">Nog geen berichten. Stuur het eerste bericht.</p>`;
  const thread = conversation
    ? `<section class="chat-window" aria-label="Gesprek"><div class="chat-header"><div><h2 id="chatTitle" data-address-preserve tabindex="-1">${escapeHtml(conversation.name)}</h2><small>${conversation.type === "class" ? "Automatische klasgroep" : conversation.type === "group" ? "Groepsgesprek" : "Persoonlijk gesprek"}</small></div><button class="text-button" type="button" data-action="refresh-messages">Verversen</button></div><div class="chat-log" id="chatLog" data-address-preserve role="log" tabindex="0" aria-label="Berichten in ${escapeHtml(conversation.name)}" aria-live="polite" aria-relevant="additions text">${currentMessages}</div><p class="message-status" id="messageStatus" role="status" aria-live="polite"></p><form class="chat-composer" data-form="message" data-id="${escapeHtml(conversation.id)}"><label for="messageText">Jouw bericht</label><div class="message-compose-row"><textarea id="messageText" name="text" required maxlength="4000" rows="2" placeholder="Typ je bericht…"></textarea><button class="small-button" type="submit">Verstuur</button></div></form></section>`
    : `<section class="chat-window chat-empty"><p class="empty-note">${messagingInbox.conversations.length ? "Kies een gesprek om de berichten te bekijken." : "Je hebt nog geen gesprekken. Start een gesprek of vraag je coach om je aan een klasgroep toe te voegen."}</p></section>`;
  return `${heading}<div class="messages-layout"><aside class="conversation-list" aria-label="Je gesprekken"><h2>Gesprekken</h2>${rows || `<p class="empty-note">Nog geen gesprekken.</p>`}</aside>${thread}</div>`;
}

function openMessageCreationModal(type) {
  if (messagingInbox.status !== "ready") {
    toast("De gebruikerslijst is nog niet beschikbaar.");
    return;
  }
  const isGroup = type === "group";
  const currentContactId = powerPagesAccess.mode === "demo" ? "demo-sam" : powerPagesAccess.contactId;
  const recipients = messagingInbox.directory.filter((user) => user.id !== currentContactId);
  if (!recipients.length) {
    toast("Er zijn geen andere aangemelde gebruikers beschikbaar.");
    return;
  }
  const recipientOptions = recipients.map((user) =>
    `<option value="${escapeHtml(user.id)}">${escapeHtml(user.displayName)} · ${escapeHtml(user.role || "Agora-gebruiker")}</option>`,
  ).join("");
  const groupRecipientOptions = recipients.map((user, index) =>
    `<label class="message-recipient" for="messageRecipient${index}"><input id="messageRecipient${index}" type="checkbox" name="contactIds" value="${escapeHtml(user.id)}"><span><strong>${escapeHtml(user.displayName)}</strong><small>${escapeHtml(user.role || "Agora-gebruiker")}</small></span></label>`,
  ).join("");
  modalReturnFocus = document.activeElement;
  modalRoot.innerHTML = `<div class="modal-backdrop" data-action="backdrop-close"><section class="modal message-modal" role="dialog" aria-modal="true" aria-labelledby="modalTitle" aria-describedby="messageModalDescription" tabindex="-1">
    <div class="modal-head"><div><h2 id="modalTitle">${isGroup ? "Nieuwe groepschat" : "Nieuw gesprek"}</h2><p id="messageModalDescription">${isGroup ? "Kies deelnemers uit de aangemelde Agora-gebruikers." : "Start een persoonlijk gesprek met een leerling of coach."}</p></div><button class="close-button" type="button" data-action="close-modal" aria-label="Venster sluiten">×</button></div>
    <form data-form="message-create" data-type="${type}">
      ${isGroup ? `<div class="field"><label for="messageGroupName">Naam van de groep</label><input id="messageGroupName" name="name" required maxlength="80" placeholder="Bijvoorbeeld: Projectgroep moestuin"></div>` : ""}
      ${isGroup
        ? `<fieldset class="message-recipient-field" aria-describedby="messageRecipientHint"><legend>Deelnemers (kies minimaal twee)</legend><p class="field-hint" id="messageRecipientHint">Selecteer de deelnemers. Jij wordt zelf ook toegevoegd.</p><div class="message-recipient-list">${groupRecipientOptions}</div></fieldset>`
        : `<div class="field"><label for="messageRecipients">Leerling of coach</label><select id="messageRecipients" name="contactIds" required>${recipientOptions}</select></div>`}
      <div class="modal-actions"><button class="secondary-button" type="button" data-action="close-modal">Annuleren</button><button class="primary-button" type="submit">${isGroup ? "Groepschat maken" : "Gesprek starten"}</button></div>
    </form>
  </section></div>`;
  modalRoot.querySelector('[name="contactIds"]')?.focus();
}

async function submitMessageCreation(form) {
  const submitButton = form.querySelector('button[type="submit"]');
  const type = form.dataset.type;
  const formData = new FormData(form);
  const contactIds = formData.getAll("contactIds").map(String);
  if (type === "group" && contactIds.length < 2) {
    toast("Kies minimaal twee andere deelnemers voor de groepschat.");
    form.querySelector('[name="contactIds"]')?.focus();
    return;
  }
  if (type === "direct" && contactIds.length !== 1) {
    toast("Kies één leerling of coach.");
    form.querySelector('[name="contactIds"]')?.focus();
    return;
  }
  const recipient = messagingInbox.directory.find((user) => user.id === contactIds[0]);
  const name = type === "group" ? String(formData.get("name") || "").trim() : recipient?.displayName || "";
  submitButton.disabled = true;
  try {
    const conversation = await createMessagingConversation(
      powerPagesAccess,
      { name, type, contactIds },
      messagingInbox,
    );
    if (!messagingInbox.conversations.some((item) => item.id === conversation.id)) {
      messagingInbox.conversations.unshift(conversation);
    }
    activeConversationId = conversation.id;
    activeConversationMessages = [];
    activeMessagesStatus = "idle";
    closeModal();
    render();
    document.querySelector("#chatTitle")?.focus();
    toast(type === "group" ? "De groepschat is aangemaakt." : "Het gesprek is geopend.");
  } catch (error) {
    console.error("Het gesprek kon niet worden aangemaakt.", error);
    toast(error.message || "Het gesprek kon niet worden aangemaakt.");
    submitButton.disabled = false;
  }
}

async function submitMessage(form) {
  const submitButton = form.querySelector('button[type="submit"]');
  const input = form.elements.text;
  const text = String(input.value).trim();
  if (!text || !activeConversationId) return;
  submitButton.disabled = true;
  try {
    const message = await sendConversationMessage(powerPagesAccess, activeConversationId, text);
    activeConversationMessages.push(message);
    input.value = "";
    updateMessageLog();
    const status = document.querySelector("#messageStatus");
    if (status) status.textContent = "Bericht verzonden.";
    input.focus();
  } catch (error) {
    console.error("Het bericht kon niet worden verzonden.", error);
    const status = document.querySelector("#messageStatus");
    if (status) status.textContent = "Bericht niet verzonden.";
    toast(error.message || "Het bericht kon niet worden verzonden.");
  } finally {
    submitButton.disabled = false;
  }
}

function locationDistributionMarkup(distribution) {
  if (!distribution) return "Onbekend";
  const labels = [
    ["workplace", "Werkplek"],
    ["schoolElsewhere", "elders in school"],
    ["outside", "buiten"],
    ["workField", "werkveld"],
  ];
  const parts = labels
    .filter(([key]) => typeof distribution[key] === "number")
    .map(([key, label]) => `${label} ${Math.round(distribution[key])}%`);
  return parts.length ? parts.join(" · ") : "Onbekend";
}

function portfolioStatusLabel(row) {
  if (row.statusCategory === "not-started") return "Nog niet gestart";
  if (row.statusCategory === "started") return "Gestart";
  if (row.statusCategory === "completed") return "Voltooid";
  return "Onbekend";
}

function portfolioTableMarkup(rows) {
  if (!rows.length) {
    return `<div class="portfolio-empty"><h3>Nog geen challenges</h3><p>Maak in Challenges een eerste challenge. Deze tabel wordt daaruit automatisch gevuld.</p><button class="small-button" type="button" data-route="challenges">Naar Challenges</button></div>`;
  }
  return `<div class="portfolio-table-wrap"><table class="portfolio-table"><thead><tr><th scope="col">Challenge</th><th scope="col">Werelden</th><th scope="col">Locatieverdeling</th><th scope="col">Andere groepsleden</th><th scope="col">Voortgang</th><th scope="col">Deadline</th><th scope="col"><span class="visually-hidden">Wijzigen</span></th></tr></thead><tbody>${rows.map((row) => {
    const deadlineText = row.deadline ? safeDate(row.deadline, { day: "numeric", month: "long", year: "numeric" }) : "Onbekend";
    const remainingText = row.remainingDays === null
      ? ""
      : row.remainingDays < 0
        ? `${Math.abs(row.remainingDays)} dag${Math.abs(row.remainingDays) === 1 ? "" : "en"} verstreken`
        : `${row.remainingDays} dag${row.remainingDays === 1 ? "" : "en"} resterend`;
    return `<tr><td data-label="Challenge"><strong>${escapeHtml(row.title)}</strong><small>${escapeHtml(row.category || "Status onbekend")}</small></td><td data-label="Werelden">${row.worlds.length ? row.worlds.map(escapeHtml).join(" · ") : "Onbekend"}</td><td data-label="Locatieverdeling">${escapeHtml(locationDistributionMarkup(row.locationDistribution))}</td><td data-label="Andere groepsleden">${row.otherGroupMembers === null ? "Onbekend" : escapeHtml(String(row.otherGroupMembers))}</td><td data-label="Voortgang"><span class="portfolio-status portfolio-status-${row.statusCategory}">${portfolioStatusLabel(row)}</span><small>${row.progress === null ? "Voortgang onbekend" : `${row.progress}%`}</small></td><td data-label="Deadline"><strong>${escapeHtml(deadlineText)}</strong>${remainingText ? `<small>${escapeHtml(remainingText)}</small>` : ""}</td><td data-label="Wijzigen"><button class="text-button" type="button" data-route="challenge:${escapeHtml(row.id)}">Bekijken</button></td></tr>`;
  }).join("")}</tbody></table></div>`;
}

function updatePortfolioTable() {
  const content = document.querySelector("#portfolioTableContent");
  const search = document.querySelector("#portfolioSearch");
  const progressFilter = document.querySelector("#portfolioProgressFilter");
  const worldFilter = document.querySelector("#portfolioWorldFilter");
  const deadlineFilter = document.querySelector("#portfolioDeadlineFilter");
  if (!content) return;

  const portfolio = derivePortfolio(challenges, dateKey(new Date()));
  const query = search?.value.trim().toLocaleLowerCase("nl-NL") || "";
  const progressValue = progressFilter?.value || "all";
  const worldValue = worldFilter?.value || "all";
  const deadlineValue = deadlineFilter?.value || "all";
  const filtered = portfolio.rows.filter((row) => {
    if (query && !row.title.toLocaleLowerCase("nl-NL").includes(query)) return false;
    if (progressValue !== "all" && row.statusCategory !== progressValue) return false;
    if (worldValue !== "all" && !row.worlds.includes(worldValue)) return false;
    if (deadlineValue === "missing" && row.deadline) return false;
    if (deadlineValue === "upcoming" && !(row.deadline && row.statusCategory !== "completed" && row.remainingDays !== null && row.remainingDays >= 0)) return false;
    if (deadlineValue === "expired" && !(row.deadline && row.statusCategory !== "completed" && row.remainingDays !== null && row.remainingDays < 0)) return false;
    if (deadlineValue === "missing" && row.deadline) return false;
    return true;
  });
  content.innerHTML = portfolioTableMarkup(filtered);
}

function portfolioPage() {
  const portfolio = derivePortfolio(challenges, dateKey(new Date()));
  const worldMax = Math.max(1, ...Object.values(portfolio.worldCounts));
  const locationValues = Object.values(portfolio.locations).filter((value) => typeof value === "number");
  const knownProgress = portfolio.progress.notStarted + portfolio.progress.started + portfolio.progress.completed;
  const completedPercent = knownProgress ? Math.round(portfolio.progress.completed / knownProgress * 100) : 0;
  const startedPercent = knownProgress ? Math.round(portfolio.progress.started / knownProgress * 100) : 0;
  const notStartedPercent = knownProgress ? Math.max(0, 100 - completedPercent - startedPercent) : 0;
  const worldCount = Object.values(portfolio.worldCounts).filter((count) => count > 0).length;
  const collaborationMax = Math.max(1, portfolio.collaboration.solo, portfolio.collaboration.together);
  const collaborationKnown = portfolio.collaboration.solo + portfolio.collaboration.together;

  const worldBars = portfolioWorlds.map((world) => {
    const count = portfolio.worldCounts[world];
    return `<div class="portfolio-world-row"><div><span>${world}</span><strong>${count}</strong></div><div class="portfolio-world-track" role="img" aria-label="${world}: ${count} challenges"><span style="width:${count / worldMax * 100}%"></span></div></div>`;
  }).join("");

  const locationBars = Object.entries(portfolio.locations).map(([label, value]) => {
    if (typeof value !== "number") {
      return `<div class="portfolio-location-row"><span>${label}</span><strong>Onbekend</strong></div>`;
    }
    return `<div class="portfolio-location-row"><div><span>${label}</span><strong>${Math.round(value)}%</strong></div><div class="portfolio-location-track" role="img" aria-label="${label}: ${Math.round(value)} procent"><span style="width:${Math.round(value)}%"></span></div></div>`;
  }).join("");

  const profileName = powerPagesAccess.displayName || "leerling";
  return `<div class="portfolio-dashboard">
    <header class="portfolio-hero">
      <div>
        <p class="eyebrow">Groeiportfolio</p>
        <h1>Hoi ${escapeHtml(profileName)}, kijk hoe ver je al bent gekomen</h1>
        <p>Je Challenges worden automatisch omgezet in inzicht. Kleine stappen tellen mee.</p>
      </div>
      <div class="portfolio-hero-mark" aria-hidden="true"><span>🌱</span></div>
    </header>

    <div class="portfolio-stat-grid">
      <article class="portfolio-stat-card"><span class="portfolio-stat-icon">◎</span><div><strong>${portfolio.rows.length}</strong><span>Challenges totaal</span></div></article>
      <article class="portfolio-stat-card accent"><span class="portfolio-stat-icon">✓</span><div><strong>${portfolio.progress.completed}</strong><span>Voltooid</span></div></article>
      <article class="portfolio-stat-card"><span class="portfolio-stat-icon">◷</span><div><strong>${portfolio.deadlines.upcoming}</strong><span>Aankomende deadlines</span></div></article>
      <article class="portfolio-stat-card"><span class="portfolio-stat-icon">◉</span><div><strong>${worldCount}</strong><span>Werelden verkend</span></div></article>
    </div>

    <div class="portfolio-dashboard-grid">
      <section class="panel portfolio-card portfolio-progress-card" aria-labelledby="progressInsightTitle">
        <div class="portfolio-card-heading"><div><p class="eyebrow">Voortgang</p><h2 id="progressInsightTitle">Jouw Challenges</h2></div></div>
        ${knownProgress
          ? `<div class="portfolio-progress-layout"><div class="portfolio-progress-ring" role="img" aria-label="${completedPercent}% voltooid, ${startedPercent}% gestart, ${notStartedPercent}% nog niet gestart" style="--ring-completed:${completedPercent * 3.6}deg;--ring-started:${(completedPercent + startedPercent) * 3.6}deg"><div><strong>${completedPercent}%</strong><span>voltooid</span></div></div><div class="portfolio-progress-legend"><div><i class="completed"></i><span>Voltooid</span><strong>${portfolio.progress.completed}</strong></div><div><i class="started"></i><span>Gestart</span><strong>${portfolio.progress.started}</strong></div><div><i class="not-started"></i><span>Nog niet gestart</span><strong>${portfolio.progress.notStarted}</strong></div></div></div>`
          : `<p class="portfolio-empty-inline">Nog geen Challenge-status om te tonen.</p>`}
        ${portfolio.progress.unknown ? `<p class="portfolio-chart-note">${portfolio.progress.unknown} Challenge(s) heeft een onbekende status.</p>` : ""}
      </section>

      <section class="panel portfolio-card portfolio-world-card" aria-labelledby="worldInsightTitle">
        <div class="portfolio-card-heading"><div><p class="eyebrow">Verkenning</p><h2 id="worldInsightTitle">Werelden</h2></div></div>
        <div class="portfolio-world-list">${worldBars}</div>
        <p class="portfolio-chart-note">Een challenge kan in meerdere werelden tellen.</p>
      </section>

      <section class="panel portfolio-card portfolio-deadline-card" aria-labelledby="deadlineInsightTitle">
        <div class="portfolio-card-heading"><div><p class="eyebrow">Planning</p><h2 id="deadlineInsightTitle">Deadlines</h2></div></div>
        <div class="portfolio-deadline-hero"><strong>${portfolio.deadlines.upcoming}</strong><span>aankomend</span></div>
        <div class="portfolio-deadline-list"><div><span>Verstreken</span><strong>${portfolio.deadlines.expired}</strong></div><div><span>Zonder datum</span><strong>${portfolio.deadlines.unknown}</strong></div></div>
        <p class="portfolio-chart-note">Voltooide Challenges tellen niet mee als open deadline.</p>
      </section>

      <section class="panel portfolio-card portfolio-collaboration-card" aria-labelledby="collaborationInsightTitle">
        <div class="portfolio-card-heading"><div><p class="eyebrow">Samenwerking</p><h2 id="collaborationInsightTitle">Alleen of samen</h2></div></div>
        ${collaborationKnown
          ? `<div class="portfolio-collaboration-layout"><div class="portfolio-solo-ring" role="img" aria-label="${portfolio.collaboration.solo} zelfstandig en ${portfolio.collaboration.together} samenwerkend"><span>${portfolio.collaboration.solo}</span><small>alleen</small></div><div class="portfolio-collaboration-values"><div><span>Samenwerken</span><strong>${portfolio.collaboration.together}</strong></div><div class="portfolio-collaboration-track" aria-hidden="true"><span style="width:${portfolio.collaboration.together / collaborationMax * 100}%"></span></div></div></div>`
          : `<p class="portfolio-empty-inline">Voeg groepsleden toe in een Challenge om dit overzicht te vullen.</p>`}
        ${portfolio.collaboration.unknown ? `<p class="portfolio-chart-note">${portfolio.collaboration.unknown} Challenge(s) heeft onbekende groepsgrootte.</p>` : `<p class="portfolio-chart-note">0 andere groepsleden betekent zelfstandig werken.</p>`}
      </section>

      <section class="panel portfolio-card portfolio-location-card" aria-labelledby="locationInsightTitle">
        <div class="portfolio-card-heading"><div><p class="eyebrow">Locaties</p><h2 id="locationInsightTitle">Waar je werkt</h2></div></div>
        ${locationValues.length ? `<div class="portfolio-location-list">${locationBars}</div><p class="portfolio-chart-note">Gemiddelde van volledig ingevulde verdelingen van 100%.</p>` : `<p class="portfolio-empty-inline">Voer bij een Challenge vier locatiepercentages in; dan verschijnt hier het overzicht.</p>`}
      </section>
    </div>

    <details class="portfolio-table-panel" open>
      <summary><span><span class="eyebrow">Alles in detail</span><strong>Challenge-overzicht</strong></span><span class="portfolio-details-action">Openen/sluiten</span></summary>
      <div class="portfolio-controls">
        <label for="portfolioSearch">Zoeken<input id="portfolioSearch" type="search" placeholder="Zoek op titel"></label>
        <label for="portfolioProgressFilter">Voortgang<select id="portfolioProgressFilter" data-portfolio-filter="progress"><option value="all">Alle</option><option value="not-started">Nog niet gestart</option><option value="started">Gestart</option><option value="completed">Voltooid</option><option value="unknown">Onbekend</option></select></label>
        <label for="portfolioWorldFilter">Wereld<select id="portfolioWorldFilter" data-portfolio-filter="world"><option value="all">Alle werelden</option>${portfolioWorlds.map((world) => `<option value="${world}">${world}</option>`).join("")}</select></label>
        <label for="portfolioDeadlineFilter">Deadline<select id="portfolioDeadlineFilter" data-portfolio-filter="deadline"><option value="all">Alle</option><option value="upcoming">Aankomend</option><option value="expired">Verstreken</option><option value="missing">Geen deadline</option></select></label>
      </div>
      <div id="portfolioTableContent">${portfolioTableMarkup(portfolio.rows)}</div>
    </details>
  </div>`;
}

function render() {
  syncMessagesNavDot();
  if (powerPagesAccess.mode === "powerpages" && powerPagesAccess.status !== "ready") {
    const accessMessages = {
      "signed-out": ["Log in met je schoolaccount", "Meld je aan via de Microsoft-accountknop bovenaan."],
      "runtime-unavailable": ["Power Pages niet gevonden", "Open deze website via de gepubliceerde Power Pages-site om aan te melden."],
      "profile-api-unconfigured": ["Rollen zijn nog niet ingericht", "Een beheerder moet het Dataverse-profiel en de Power Pages Web API configureren."],
      "profile-not-found": ["Geen profiel gevonden", "Vraag de beheerder om je contactrecord aan de site en aan een Leerling- of Coachrol te koppelen."],
      "profile-contact-missing": ["Contactkoppeling ontbreekt", "Je profiel is niet gekoppeld aan een contactrecord. Vraag de Power Pages-beheerder om dit te herstellen."],
      "multiple-profiles": ["Profielinstelling controleren", "Er zijn meerdere rolprofielen gevonden. Vraag de beheerder om dit te corrigeren."],
      "unknown-role": ["Geen toegestane rol", "Alleen een profiel met de rol Leerling of Coach krijgt toegang. Vraag de beheerder om je rol te controleren."],
      "role-load-failed": ["Rol kon niet worden gecontroleerd", "Controleer je verbinding of vraag de Power Pages-beheerder om de Web API- en tabelmachtigingen te controleren."],
    };
    const [title, message] = accessMessages[powerPagesAccess.status] || accessMessages["role-load-failed"];
    app.classList.remove("agenda-active");
    mainArea.classList.remove("overview-active");
    document.querySelectorAll(".nav-link").forEach((link) => link.classList.remove("active"));
    document.querySelector("#notificationPanel").hidden = true;
    modalRoot.innerHTML = "";
    app.innerHTML = `<section class="panel access-gate" aria-labelledby="accessGateTitle"><p class="eyebrow">Agora · schoolaccount</p><h1 id="accessGateTitle">${title}</h1><p>${message}</p>${powerPagesAccess.status !== "signed-out" && powerPagesAccess.status !== "runtime-unavailable" ? `<button class="secondary-button" type="button" data-action="retry-access">Opnieuw controleren</button>` : ""}</section>`;
    return;
  }

  const route = activeRoute.split(":")[0];
  const pages = {
    home: ["Overzicht", homePage],
    challenges: ["Challenges", challengesPage],
    workshops: ["Workshops", workshopsPage],
    inspiration: ["Inspiratie", inspirationPage],
    agenda: ["Agenda", agendaPage],
    coaching: ["Coach & feedback", coachingPage],
    messages: ["Berichten", messagesPage],
    portfolio: ["Groeiportfolio", portfolioPage],
  };
  const [label, page] = route === "challenge" ? ["Challenges", null] : (pages[route] || pages.home);
  app.classList.toggle("agenda-active", route === "agenda");
  mainArea.classList.toggle("overview-active", route === "home");
  document.querySelectorAll(".nav-link").forEach((link) => link.classList.toggle("active", link.dataset.route === route));
  const dataNotice = powerPagesAccess.mode === "demo" && powerPagesAccess.host === "github-pages"
    ? ""
    : powerPagesAccess.mode === "powerpages"
      ? `<aside class="prototype-data-warning" role="note"><strong>Prototypegegevens:</strong> Agenda, taken, challenges en coachfeedback zijn nog niet gekoppeld aan Dataverse. Deze onderdelen worden alleen in deze browser opgeslagen; gebruik daar geen gevoelige leerlinggegevens.</aside>`
    : "";
  app.innerHTML = `${dataNotice}${route === "challenge" ? challengeDetailPage(activeRoute.split(":")[1]) : page()}`;
  applyAddressLanguage(app);
  renderNotifications();
  refreshFocusWidget();
}

authAction.addEventListener("click", async () => {
  if (powerPagesAccess.status === "signed-out") {
    try {
      await signInWithSchoolAccount();
    } catch (error) {
      console.error("Aanmelden met het schoolaccount is niet gelukt.", error);
      toast("Aanmelden is niet gelukt. Controleer de Power Pages-identiteitsprovider.");
    }
    return;
  }
  signOutFromPowerPages();
});

document.addEventListener("click", (event) => {
  if (event.target.closest('.nav-link[data-route="messages"]')) {
    messagesRead = true;
    save("agora-messages-read", true);
    syncMessagesNavDot();
  }
}, true);

document.addEventListener("click", async (event) => {
  const retryButton = event.target.closest('[data-action="retry-access"]');
  if (!retryButton) return;
  retryButton.disabled = true;
  powerPagesAccess = await initializePowerPagesAccess();
  updateAuthControls();
  render();
  app.focus();
});

function openChallengeModal(existingId = "") {
  modalReturnFocus = document.activeElement;
  const existing = challenges.find((item) => item.id === existingId);
  const savedDraft = existingId ? null : loadSaved("agora-challenge-draft", null);
  const pendingDraft = existingId ? null : (challengeWizardDraft || savedDraft);
  const draft = existing || (pendingDraft && !challenges.some((item) => item.id === pendingDraft.id) ? pendingDraft : null) || {
    id: `challenge-${Date.now()}`,
    title: "",
    description: "",
    why: "",
    learning: "",
    importance: "",
    how: "",
    worlds: [],
    selectedWorlds: [],
    steps: [],
    milestones: [],
    participants: [],
    otherGroupMembers: null,
    start: "",
    end: "",
    deadline: "",
  };
  challengeWizardDraft = draft;
  challengeWizardParticipants = Array.isArray(draft.participants) ? [...draft.participants] : [];
  challengeWizardParticipantsEdited = false;
  selectedChallengeImage = draft.imageData || "";
  const previousCount = Number.isInteger(draft.otherGroupMembers) && draft.otherGroupMembers >= 0
    && draft.otherGroupMembers !== challengeWizardParticipants.length
    ? `<p class="challenge-members-note">Eerder is een aantal van ${draft.otherGroupMembers} vastgelegd zonder overeenkomende namen. Als je de namen wijzigt, wordt dit aantal vervangen door het aantal gekozen namen.</p>`
    : "";
  const initialStep = existing ? 1 : 1;
  modalRoot.innerHTML = `<div class="modal-backdrop" data-action="backdrop-close"><section class="modal challenge-wizard" role="dialog" aria-modal="true" aria-labelledby="challengeWizardTitle" tabindex="-1">
    <div class="modal-head"><div><p class="eyebrow">Mijn nieuwe challenge</p><h2 id="challengeWizardTitle">${existing ? "Je challenge aanvullen" : "Begin met een idee"}</h2><p>Stap <span data-challenge-wizard-step-label>1</span> van 5 · alles optioneel, behalve een titel of eerste idee.</p></div><button class="close-button" type="button" data-action="close-modal" aria-label="Venster sluiten">×</button></div>
    <div class="challenge-wizard-progress" aria-hidden="true">${[1,2,3,4,5].map((step) => `<span class="${step === initialStep ? "active" : ""}" data-wizard-progress="${step}"></span>`).join("")}</div>
    <form data-form="challenge-wizard" data-id="${escapeHtml(draft.id)}">
      <div class="challenge-wizard-step" data-challenge-wizard-step="1"><p class="challenge-wizard-lead">Wat wil je ontdekken, maken, onderzoeken of veranderen?</p><label for="challenge-wizard-idea">Je eerste idee</label><textarea id="challenge-wizard-idea" name="idea" rows="4" placeholder="Bijvoorbeeld: ik wil een rustige plek maken voor vogels in de buurt.">${escapeHtml(draft.description || draft.why || "")}</textarea><div class="challenge-wizard-actions"><button class="small-button" type="button" data-action="challenge-wizard-save">Bewaar mijn idee</button><button class="primary-button" type="button" data-action="challenge-wizard-next">Volgende <span aria-hidden="true">→</span></button></div></div>
      <div class="challenge-wizard-step" data-challenge-wizard-step="2" hidden><p class="challenge-wizard-lead">Geef je idee een naam</p><label for="challenge-wizard-title">Voorlopige titel</label><input id="challenge-wizard-title" name="title" maxlength="90" value="${escapeHtml(draft.title || "")}" placeholder="Bijvoorbeeld: Vogelvriendelijke tuin"><label for="challenge-wizard-description">Korte beschrijving (optioneel)</label><textarea id="challenge-wizard-description" name="description" rows="3">${escapeHtml(draft.description || "")}</textarea><div class="challenge-wizard-actions"><button class="secondary-button" type="button" data-action="challenge-wizard-back">← Vorige</button><button class="small-button" type="button" data-action="challenge-wizard-save">Bewaar mijn idee</button><button class="primary-button" type="button" data-action="challenge-wizard-next">Volgende <span aria-hidden="true">→</span></button></div></div>
      <div class="challenge-wizard-step" data-challenge-wizard-step="3" hidden><p class="challenge-wizard-lead">Wat wil je leren? <span>Alles is optioneel</span></p><label for="challenge-wizard-learning">Leerdoel</label><textarea id="challenge-wizard-learning" name="learning" rows="3">${escapeHtml(draft.learning || "")}</textarea><fieldset><legend>Agora-werelden</legend><div class="world-options">${worlds.map((world) => `<label><input type="checkbox" name="worlds" value="${world}" ${(draft.selectedWorlds || []).includes(world) ? "checked" : ""}>${world}</label>`).join("")}</div></fieldset><label for="challenge-wizard-how">Hoe ziet je eindproduct eruit?</label><textarea id="challenge-wizard-how" name="how" rows="3">${escapeHtml(draft.how || "")}</textarea><div class="challenge-wizard-actions"><button class="secondary-button" type="button" data-action="challenge-wizard-back">← Vorige</button><button class="small-button" type="button" data-action="challenge-wizard-save">Bewaar mijn idee</button><button class="primary-button" type="button" data-action="challenge-wizard-next">Volgende <span aria-hidden="true">→</span></button></div></div>
      <div class="challenge-wizard-step" data-challenge-wizard-step="4" hidden><p class="challenge-wizard-lead">Hoe wil je beginnen? <span>Alles is optioneel</span></p><label for="challenge-wizard-first-step">Je eerste stap</label><input id="challenge-wizard-first-step" name="firstStep" value="${escapeHtml((draft.milestones || draft.steps || []).map((item) => typeof item === "string" ? item : item.title)[0] || "")}" placeholder="Bijvoorbeeld: twee voorbeelden bekijken"><label for="challenge-wizard-start">Startdatum</label><input id="challenge-wizard-start" name="start" type="date" value="${escapeHtml(draft.start || "")}"><label for="challenge-wizard-deadline">Deadline</label><input id="challenge-wizard-deadline" name="deadline" type="date" value="${escapeHtml(draft.deadline || draft.end || "")}">${powerPagesAccess.mode === "demo" ? `<label for="challenge-wizard-members">Demoleerling toevoegen (optioneel)</label><p class="challenge-members-note" id="challenge-members-help">Typ een naam en kies een suggestie. De namen zijn fictief; de challenge wordt niet gedeeld en er wordt geen uitnodiging verstuurd.</p><div class="challenge-members-entry"><input id="challenge-wizard-members" type="text" autocomplete="off" aria-controls="challenge-student-options" aria-describedby="challenge-members-help challenge-members-status" placeholder="Typ de naam van een leerling"><button class="secondary-button" type="button" data-action="challenge-add-participant">Toevoegen</button></div><ul id="challenge-student-options" class="challenge-student-options" aria-label="Suggesties voor demoleerlingen" hidden></ul>` : `<p class="challenge-members-note">Leerlingen toevoegen is nog niet beschikbaar: er is geen veilige leerlingendatabase gekoppeld.</p>`}${previousCount}<p class="challenge-members-status" id="challenge-members-status" role="status" aria-live="polite"></p><ul class="challenge-members-list" aria-label="Toegevoegde leerlingen" data-challenge-participants></ul><div class="challenge-wizard-actions"><button class="secondary-button" type="button" data-action="challenge-wizard-back">← Vorige</button><button class="small-button" type="button" data-action="challenge-wizard-save">Bewaar mijn idee</button><button class="primary-button" type="button" data-action="challenge-wizard-next">Naar overzicht <span aria-hidden="true">→</span></button></div></div>
      <div class="challenge-wizard-step" data-challenge-wizard-step="5" hidden><p class="challenge-wizard-lead">Jouw startpunt</p><div class="challenge-wizard-summary"><strong data-challenge-wizard-summary-title>${escapeHtml(draft.title || "Mijn nieuwe challenge")}</strong><p data-challenge-wizard-summary-idea>${escapeHtml(draft.description || draft.why || "Nog geen idee ingevuld")}</p><span>Je kunt alles later aanvullen.</span></div><div class="challenge-wizard-actions"><button class="secondary-button" type="button" data-action="challenge-wizard-back">← Vorige</button><button class="primary-button" type="button" data-action="challenge-wizard-save">Bewaar mijn challenge</button></div></div>
    </form>
  </section></div>`;
  renderChallengeParticipants();
  document.querySelector("#challenge-wizard-idea").focus();
}

function challengeStudentSuggestions(query) {
  const search = query.trim().toLocaleLowerCase("nl-NL");
  if (!search || powerPagesAccess.mode !== "demo") return [];
  return demoProfiles.filter((profile) => profile.role === "student"
    && profile.id !== powerPagesAccess.userName
    && profile.name.toLocaleLowerCase("nl-NL").includes(search)
    && !challengeWizardParticipants.some((participant) => participant.toLocaleLowerCase("nl-NL") === profile.name.toLocaleLowerCase("nl-NL")));
}

function renderChallengeStudentSuggestions() {
  const input = modalRoot.querySelector("#challenge-wizard-members");
  const list = modalRoot.querySelector("#challenge-student-options");
  if (!input || !list) return;
  const matches = challengeStudentSuggestions(input.value);
  list.innerHTML = matches.map((profile) => `<li><button type="button" data-action="challenge-select-participant" data-id="${escapeHtml(profile.id)}">Voeg ${escapeHtml(profile.name)} toe</button></li>`).join("");
  list.hidden = matches.length === 0;
  modalRoot.querySelector("#challenge-members-status").textContent = input.value.trim()
    ? `${matches.length} ${matches.length === 1 ? "suggestie" : "suggesties"} beschikbaar.`
    : "";
}

function renderChallengeParticipants() {
  const list = modalRoot.querySelector("[data-challenge-participants]");
  if (!list) return;
  list.innerHTML = challengeWizardParticipants.map((name, index) => `<li><span data-address-preserve>${escapeHtml(name)}</span><button class="text-button" type="button" data-action="challenge-remove-participant" data-index="${index}" aria-label="${escapeHtml(`${name} verwijderen`)}">Verwijder</button></li>`).join("");
}

function addChallengeParticipant() {
  const input = modalRoot.querySelector("#challenge-wizard-members");
  const status = modalRoot.querySelector("#challenge-members-status");
  if (!input || powerPagesAccess.mode !== "demo") return;
  const name = input.value.trim().toLocaleLowerCase("nl-NL");
  const student = demoProfiles.find((profile) => profile.role === "student"
    && profile.id !== powerPagesAccess.userName && profile.name.toLocaleLowerCase("nl-NL") === name);
  if (!student) {
    status.textContent = "Kies een andere demoleerling uit de suggesties.";
    input.focus();
    return;
  }
  if (challengeWizardParticipants.some((participant) => participant.toLocaleLowerCase("nl-NL") === name)) {
    status.textContent = `${student.name} is al toegevoegd.`;
    input.focus();
    return;
  }
  challengeWizardParticipants.push(student.name);
  challengeWizardParticipantsEdited = true;
  input.value = "";
  renderChallengeParticipants();
  renderChallengeStudentSuggestions();
  status.textContent = `${student.name} toegevoegd.`;
  input.focus();
}

function validateChallengeParticipantInput() {
  const input = modalRoot.querySelector("#challenge-wizard-members");
  if (!input?.value.trim()) return true;
  modalRoot.querySelector("#challenge-members-status").textContent = "Voeg de naam eerst toe of maak het naamveld leeg.";
  input.focus();
  return false;
}

function syncChallengeWizardDraft() {
  const form = document.querySelector('form[data-form="challenge-wizard"]');
  if (!form) return null;
  const data = new FormData(form);
  const existing = challenges.find((item) => item.id === form.dataset.id);
  const base = challengeWizardDraft || existing || {};
  const firstStep = String(data.get("firstStep") || "").trim();
  const title = String(data.get("title") || "").trim();
  const idea = String(data.get("idea") || "").trim();
  const description = String(data.get("description") || "").trim();
  const selectedWorlds = data.getAll("worlds");
  const previousMilestones = base.milestones?.length
    ? base.milestones
    : (base.steps || []).map((title) => ({ title, done: false }));
  const milestones = firstStep
    ? [{ ...(previousMilestones[0] || { done: false }), title: firstStep }, ...previousMilestones.slice(1)]
    : previousMilestones;
  const challenge = {
    ...base,
    id: form.dataset.id,
    title: title || existing?.title || (idea ? idea.slice(0, 90) : "Mijn nieuwe challenge"),
    description: description || idea || existing?.description || "",
    why: idea || existing?.why || "",
    learning: String(data.get("learning") || "").trim() || existing?.learning || "",
    importance: existing?.importance || "",
    how: String(data.get("how") || "").trim() || existing?.how || "",
    worldWhy: existing?.worldWhy || "",
    selectedWorlds: selectedWorlds.length ? selectedWorlds : (existing?.selectedWorlds || []),
    participants: [...challengeWizardParticipants],
    otherGroupMembers: challengeWizardParticipantsEdited ? challengeWizardParticipants.length : (base.otherGroupMembers ?? null),
    locationDistribution: existing?.locationDistribution || null,
    progress: existing?.progress ?? 0,
    status: existing?.status || "Idee",
    icon: existing?.icon || "🌿",
    color: existing?.color || "",
    imageData: selectedChallengeImage,
    milestones,
    steps: milestones.map((item) => item.title),
    coachFeedback: existing?.coachFeedback || [],
    startFeedback: existing?.startFeedback || "",
    reflection: existing?.reflection || {},
    start: String(data.get("start") || "").trim() || existing?.start || "",
    deadline: String(data.get("deadline") || "").trim() || existing?.deadline || "",
    end: String(data.get("deadline") || "").trim() || existing?.end || "",
    logs: existing?.logs || [],
  };
  challengeWizardDraft = challenge;
  return challenge;
}

function saveChallengeWizardDraft() {
  const challenge = syncChallengeWizardDraft();
  if (!challenge) return;
  const index = challenges.findIndex((item) => item.id === challenge.id);
  if (index >= 0) challenges[index] = challenge;
  else challenges.unshift(challenge);
  save("agora-challenges", challenges);
  save("agora-challenge-draft", challenge);
  closeModal();
  setRoute(`challenge:${challenge.id}`);
  toast("Je idee is opgeslagen. Je kunt het later aanvullen.");
}

function showChallengeWizardStep(step) {
  const nextStep = Math.min(5, Math.max(1, step));
  document.querySelectorAll("[data-challenge-wizard-step]").forEach((panel) => {
    panel.hidden = Number(panel.dataset.challengeWizardStep) !== nextStep;
  });
  document.querySelectorAll("[data-wizard-progress]").forEach((marker) => {
    marker.classList.toggle("active", Number(marker.dataset.wizardProgress) === nextStep);
  });
  const label = document.querySelector("[data-challenge-wizard-step-label]");
  if (label) label.textContent = String(nextStep);
  const title = document.querySelector(`[data-challenge-wizard-step="${nextStep}"] input, [data-challenge-wizard-step="${nextStep}"] textarea`);
  title?.focus({ preventScroll: true });
  syncChallengeWizardDraft();
  if (nextStep === 5) {
    const draft = challengeWizardDraft;
    const summaryTitle = document.querySelector("[data-challenge-wizard-summary-title]");
    const summaryIdea = document.querySelector("[data-challenge-wizard-summary-idea]");
    if (summaryTitle) summaryTitle.textContent = draft?.title || "Mijn nieuwe challenge";
    if (summaryIdea) summaryIdea.textContent = draft?.description || draft?.why || "Nog geen idee ingevuld";
  }
}

function openEventModal(type = "", date = dateKey(agendaDate), time = "13:00") {
  openAgendaEntryModal(date, time, "event", type, false);
}

function openAgendaEntryModal(date, time, selectedKind = "task", eventType = "", allowTask = true) {
  modalReturnFocus = document.activeElement;
  const endTime = timeForMinutes(minutesForTime(time) + 30);
  const selectedEventType = ["Challenge", "Coachgesprek", "Workshop", "Anders"].includes(eventType) ? eventType : "Anders";
  const kindSelector = allowTask ? `<fieldset class="field full agenda-entry-kind"><legend>Wat wil je toevoegen?</legend><label><input type="radio" name="kind" value="task" ${selectedKind === "task" ? "checked" : ""}> Taak</label><label><input type="radio" name="kind" value="event" ${selectedKind === "event" ? "checked" : ""}> Gebeurtenis</label></fieldset>` : `<input type="hidden" name="kind" value="event">`;
  modalRoot.innerHTML = `<div class="modal-backdrop" data-action="backdrop-close"><section class="modal" role="dialog" aria-modal="true" aria-labelledby="agendaEntryTitle" aria-describedby="agendaEntryDescription" tabindex="-1"><div class="modal-head"><div><h2 id="agendaEntryTitle">Toevoegen aan je agenda</h2><p id="agendaEntryDescription">${allowTask ? "Kies een taak of gebeurtenis. " : "Voeg een agenda-item toe. "}De starttijd staat vast op het gekozen halfuur.</p></div><button class="close-button" type="button" data-action="close-modal" aria-label="Venster sluiten">×</button></div>
  <form data-form="agenda-entry" data-date="${escapeHtml(date)}" data-time="${escapeHtml(time)}"><div class="form-grid">${kindSelector}<div class="field full"><label for="agenda-entry-title">Naam *</label><input id="agenda-entry-title" name="title" required maxlength="100" value="${eventType === "Coachgesprek" ? "Coachgesprek met Marit" : ""}" autocomplete="off"></div><div class="field"><label for="agenda-entry-date">Datum</label><input id="agenda-entry-date" type="date" value="${escapeHtml(date)}" readonly></div><div class="field"><label for="agenda-entry-time">Begintijd</label><input id="agenda-entry-time" type="time" value="${escapeHtml(time)}" readonly></div><div class="field full" data-agenda-event-fields ${selectedKind === "event" ? "" : "hidden"}><label for="agenda-entry-end-time">Eindtijd *</label><input id="agenda-entry-end-time" name="endTime" type="time" value="${escapeHtml(endTime)}" ${selectedKind === "event" ? "required" : ""}></div><div class="field full" data-agenda-event-fields ${selectedKind === "event" ? "" : "hidden"}><label for="agenda-entry-type">Soort gebeurtenis</label><select id="agenda-entry-type" name="eventType"><option ${selectedEventType === "Challenge" ? "selected" : ""}>Challenge</option><option ${selectedEventType === "Coachgesprek" ? "selected" : ""}>Coachgesprek</option><option ${selectedEventType === "Workshop" ? "selected" : ""}>Workshop</option><option ${selectedEventType === "Anders" ? "selected" : ""}>Anders</option></select></div><div class="field full"><span class="field-label">Zichtbaarheid</span><button class="agenda-entry-privacy" type="button" data-new-agenda-entry-privacy aria-pressed="false" aria-label="Openbaar; wijzig naar privé" title="Openbaar">${eyeIcon(false)}<span>Openbaar, gedeeld met je coach</span></button></div><div class="field full" data-agenda-event-fields ${selectedKind === "event" ? "" : "hidden"}><label class="visibility-choice reminder-choice"><input type="checkbox" name="reminder" checked><span><strong>Herinnering sturen</strong><small>De herinnering verschijnt in het meldingenmenu van dit prototype.</small></span></label></div></div><div class="modal-actions"><button class="secondary-button" type="button" data-action="close-modal">Annuleren</button><button class="primary-button" type="submit">Toevoegen</button></div></form></section></div>`;
  document.querySelector("#agenda-entry-title").focus();
}

function openAgendaMoveModal(kind, date, time, index, returnFocus = modalReturnFocus) {
  const task = kind === "task"
    ? agendaSlots.find((slot) => slot.date === date && slot.time === time)?.tasks[index]
    : null;
  const item = kind === "event" ? agendaItems[index] : task;
  if (!item) return;
  modalReturnFocus = returnFocus?.isConnected ? returnFocus : null;
  modalRoot.innerHTML = `<div class="modal-backdrop" data-action="backdrop-close"><section class="modal" role="dialog" aria-modal="true" aria-labelledby="agendaMoveTitle" tabindex="-1"><div class="modal-head"><div><h2 id="agendaMoveTitle">Agenda-item verplaatsen</h2><p><span data-address-preserve>${escapeHtml(item.title || item.text)}</span> · kies de nieuwe datum en begintijd.</p></div><button class="close-button" type="button" data-action="close-modal" aria-label="Venster sluiten">×</button></div><form data-form="agenda-move" data-kind="${kind}" data-date="${escapeHtml(date)}" data-time="${escapeHtml(time)}" data-index="${index}"><div class="form-grid"><div class="field"><label for="agenda-move-date">Nieuwe datum *</label><input id="agenda-move-date" name="date" type="date" required value="${escapeHtml(date)}"></div><div class="field"><label for="agenda-move-time">Nieuwe begintijd *</label><input id="agenda-move-time" name="time" type="time" required value="${escapeHtml(time)}" step="900"></div></div><div class="modal-actions"><button class="secondary-button" type="button" data-action="close-modal">Annuleren</button><button class="primary-button" type="submit">Verplaatsen</button></div></form></section></div>`;
  document.querySelector("#agenda-move-date").focus();
}

function openAgendaItemDetails(kind, date, time, index, returnFocus = document.activeElement) {
  const task = kind === "task"
    ? agendaSlots.find((slot) => slot.date === date && slot.time === time)?.tasks[index]
    : null;
  const item = kind === "event" ? agendaItems[index] : task;
  if (!item) return;
  const title = kind === "task" ? item.text : item.title;
  const itemDate = kind === "task" ? date : item.date;
  const startTime = kind === "task" ? time : item.time;
  const endTime = kind === "task" ? timeForMinutes(minutesForTime(time) + 30) : agendaItemEndTime(item);
  const details = kind === "task"
    ? `<div><dt>Status</dt><dd>${item.done ? "Afgerond" : "Nog te doen"}</dd></div>`
    : `<div><dt>Soort</dt><dd>${escapeHtml(item.type || "Gebeurtenis")}</dd></div>`;
  const visibility = item.private ? "Privé" : "Gedeeld met je coach";
  modalReturnFocus = returnFocus?.isConnected ? returnFocus : null;
  modalRoot.innerHTML = `<div class="modal-backdrop" data-action="backdrop-close"><section class="modal agenda-details-modal" role="dialog" aria-modal="true" aria-labelledby="agendaDetailsTitle" tabindex="-1"><div class="modal-head"><div><h2 id="agendaDetailsTitle" data-address-preserve>${escapeHtml(title)}</h2><p>Details van deze ${kind === "task" ? "taak" : "gebeurtenis"}.</p></div><button class="close-button" type="button" data-action="close-modal" aria-label="Details sluiten">×</button></div><dl class="agenda-details-list"><div><dt>Datum</dt><dd>${safeDate(itemDate, { weekday: "long", day: "numeric", month: "long", year: "numeric" })}</dd></div><div><dt>Tijd</dt><dd>${escapeHtml(startTime)}–${escapeHtml(endTime)}</dd></div>${details}<div><dt>Zichtbaarheid</dt><dd>${visibility}</dd></div>${kind === "event" && item.reminder ? "<div><dt>Herinnering</dt><dd>Ingeschakeld</dd></div>" : ""}</dl><div class="modal-actions"><button class="secondary-button" type="button" data-action="edit-agenda-item" data-kind="${kind}" data-date="${escapeHtml(itemDate)}" data-time="${escapeHtml(startTime)}" data-index="${index}">Bewerken</button><button class="secondary-button" type="button" data-action="move-agenda-item" data-kind="${kind}" data-date="${escapeHtml(itemDate)}" data-time="${escapeHtml(startTime)}" data-index="${index}">Verplaatsen</button><button class="primary-button" type="button" data-action="close-modal">Sluiten</button></div></section></div>`;
  modalRoot.querySelector(".close-button").focus();
}

function openAgendaEditModal(kind, date, time, index, returnFocus = modalReturnFocus) {
  const task = kind === "task"
    ? agendaSlots.find((slot) => slot.date === date && slot.time === time)?.tasks[index]
    : null;
  const item = kind === "event" ? agendaItems[index] : task;
  if (!item) {
    toast("Dit agenda-item kon niet worden gevonden.");
    closeModal();
    return;
  }
  const isPrivate = Boolean(item.private);
  const title = kind === "task" ? item.text : item.title;
  const privacyButton = `<div class="field full"><span class="field-label">Zichtbaarheid</span><button class="agenda-entry-privacy" type="button" data-edit-agenda-privacy aria-pressed="${isPrivate}" aria-label="${isPrivate ? "Privé; wijzig naar openbaar" : "Openbaar; wijzig naar privé"}" title="${isPrivate ? "Privé" : "Openbaar"}">${eyeIcon(isPrivate)}<span>${isPrivate ? "Privé, alleen zichtbaar voor jou" : "Openbaar, gedeeld met je coach"}</span></button></div>`;
  const fields = kind === "task"
    ? `<div class="field full"><label for="agenda-edit-title">Naam *</label><input id="agenda-edit-title" name="title" required maxlength="100" value="${escapeHtml(title)}"></div><p class="field-hint full">Versleep deze taak in de agenda om datum of tijd te wijzigen.</p>`
    : `<div class="field full"><label for="agenda-edit-title">Naam *</label><input id="agenda-edit-title" name="title" required maxlength="100" value="${escapeHtml(title)}"></div><div class="field"><label for="agenda-edit-date">Datum *</label><input id="agenda-edit-date" name="date" type="date" required value="${escapeHtml(item.date)}"></div><div class="field"><label for="agenda-edit-time">Begintijd *</label><input id="agenda-edit-time" name="time" type="time" step="900" required value="${escapeHtml(item.time)}"></div><div class="field"><label for="agenda-edit-end-time">Eindtijd *</label><input id="agenda-edit-end-time" name="endTime" type="time" step="900" required value="${escapeHtml(agendaItemEndTime(item))}"></div><div class="field"><label for="agenda-edit-type">Soort gebeurtenis</label><select id="agenda-edit-type" name="eventType">${["Challenge", "Coachgesprek", "Workshop", "Anders"].map((type) => `<option ${type === item.type ? "selected" : ""}>${type}</option>`).join("")}</select></div>${privacyButton}<div class="field full"><label class="visibility-choice reminder-choice"><input type="checkbox" name="reminder" ${item.reminder ? "checked" : ""}><span><strong>Herinnering sturen</strong><small>De herinnering verschijnt in het meldingenmenu van dit prototype.</small></span></label></div>`;
  modalReturnFocus = returnFocus?.isConnected ? returnFocus : null;
  modalRoot.innerHTML = `<div class="modal-backdrop" data-action="backdrop-close"><section class="modal" role="dialog" aria-modal="true" aria-labelledby="agendaEditTitle" aria-describedby="agendaEditDescription" tabindex="-1"><div class="modal-head"><div><h2 id="agendaEditTitle">Agenda-item bewerken</h2><p id="agendaEditDescription">${kind === "task" ? "Pas de naam of zichtbaarheid van deze taak aan." : "Pas de gebeurtenis, tijd of zichtbaarheid aan."}</p></div><button class="close-button" type="button" data-action="close-modal" aria-label="Bewerken sluiten">×</button></div><form data-form="agenda-edit" data-kind="${kind}" data-date="${escapeHtml(date)}" data-time="${escapeHtml(time)}" data-index="${index}"><div class="form-grid">${fields}${privacyButton && kind === "task" ? privacyButton : ""}</div><div class="modal-actions"><button class="secondary-button" type="button" data-action="close-modal">Annuleren</button><button class="primary-button" type="submit">Wijzigingen opslaan</button></div></form></section></div>`;
  modalRoot.querySelector("#agenda-edit-title").focus();
}

function openProfileSettingsModal() {
  const days = [
    [1, "Maandag"], [2, "Dinsdag"], [3, "Woensdag"], [4, "Donderdag"],
    [5, "Vrijdag"], [6, "Zaterdag"], [0, "Zondag"],
  ];
  const selectedBackground = overviewBackgrounds.find((background) => background.id === localStorage.getItem("agora-overview-background")) || overviewBackgrounds[0];
  const backgroundOptions = overviewBackgrounds.map((background) => `
    <button class="background-option ${background.id === selectedBackground.id ? "selected" : ""}" type="button" data-background-id="${background.id}" aria-pressed="${background.id === selectedBackground.id}">
      <img src="./backgrounds/${background.file}" alt="">
      <span>${background.name}</span>
    </button>
  `).join("");
  modalReturnFocus = document.activeElement;
  modalRoot.innerHTML = `<div class="modal-backdrop" data-action="backdrop-close"><section class="modal profile-settings-modal" role="dialog" aria-modal="true" aria-labelledby="profileSettingsTitle" aria-describedby="profileSettingsDescription" tabindex="-1"><div class="modal-head"><div><h2 id="profileSettingsTitle">Profiel en instellingen</h2><p id="profileSettingsDescription">Bekijk je focuspunten en pas je persoonlijke agenda- en achtergrondinstellingen aan. Deze gegevens worden in dit profiel op deze browser opgeslagen.</p><p class="profile-focus-points"><strong>${new Intl.NumberFormat("nl-NL").format(focusPoints)}</strong><span>Focuspunten</span></p></div><button class="close-button" type="button" data-action="close-modal" aria-label="Profielinstellingen sluiten">×</button></div><form data-form="profile-settings"><div class="form-grid"><fieldset class="field full profile-backgrounds"><legend>Achtergrond</legend><p class="field-hint">Kies een rustige achtergrond.</p><div class="profile-background-options" role="group" aria-label="Achtergrond kiezen">${backgroundOptions}</div><label class="profile-background-all" for="profile-background-everywhere"><input id="profile-background-everywhere" type="checkbox" name="backgroundEverywhere" ${profileSettings.backgroundEverywhere ? "checked" : ""}><span>Achtergrond op alle subpagina's weergeven</span></label><label class="profile-overlay-setting" for="profile-overlay-slider"><span>Donkerte achtergrond</span><input id="profile-overlay-slider" name="overlayPercent" type="range" min="20" max="85" step="5" value="${profileSettings.overlayPercent}"><output id="profile-overlay-value" for="profile-overlay-slider">${profileSettings.overlayPercent}%</output></label></fieldset><fieldset class="field full profile-workdays" aria-describedby="profileWorkdaysDescription profileWorkdaysError"><legend>Werkdagen</legend><p id="profileWorkdaysDescription" class="field-hint">Deze dagen verschijnen in Werkweek en gelden als dagen waarop je taken kunt inplannen.</p><div class="profile-workday-options">${days.map(([day, label]) => `<label><input type="checkbox" name="workdays" value="${day}" ${profileSettings.workdays.includes(day) ? "checked" : ""}><span>${label}</span></label>`).join("")}</div><p id="profileWorkdaysError" class="form-error" role="alert" hidden>Kies minimaal één werkdag.</p></fieldset><div class="field full"><label for="profile-default-view">Standaard agendaweergave</label><select id="profile-default-view" name="defaultAgendaView"><option value="day" ${profileSettings.defaultAgendaView === "day" ? "selected" : ""}>Dag</option><option value="workweek" ${profileSettings.defaultAgendaView === "workweek" ? "selected" : ""}>Werkweek</option><option value="week" ${profileSettings.defaultAgendaView === "week" ? "selected" : ""}>Week</option></select></div></div><div class="modal-actions"><button class="secondary-button" type="button" data-action="close-modal">Annuleren</button><button class="primary-button" type="submit">Instellingen opslaan</button></div></form></section></div>`;
  modalRoot.querySelector('input[name="workdays"]').focus();
}

function openTodoScheduleModal(todoId) {
  const todo = todos.find((item) => item.id === todoId);
  if (!todo || todo.done) return;
  modalReturnFocus = document.activeElement;
  const date = dateKey(agendaDate);
  modalRoot.innerHTML = `<div class="modal-backdrop" data-action="backdrop-close"><section class="modal" role="dialog" aria-modal="true" aria-labelledby="todoScheduleTitle" tabindex="-1"><div class="modal-head"><div><h2 id="todoScheduleTitle">Taak inplannen</h2><p><span data-address-preserve>${escapeHtml(todo.text)}</span> · kies een werkdag en begintijd.</p></div><button class="close-button" type="button" data-action="close-modal" aria-label="Venster sluiten">×</button></div><form data-form="agenda-schedule-todo" data-id="${escapeHtml(todo.id)}"><div class="form-grid"><div class="field"><label for="todo-schedule-date">Datum *</label><input id="todo-schedule-date" name="date" type="date" required value="${date}"></div><div class="field"><label for="todo-schedule-time">Begintijd *</label><input id="todo-schedule-time" name="time" type="time" required value="09:00" step="1800"></div></div><div class="modal-actions"><button class="secondary-button" type="button" data-action="close-modal">Annuleren</button><button class="primary-button" type="submit">Inplannen</button></div></form></section></div>`;
  document.querySelector("#todo-schedule-date").focus();
}

function addAgendaSlotTask(date, time, text, todoId = "", isPrivate = false) {
  let slot = agendaSlots.find((item) => item.date === date && item.time === time);
  if (!slot) {
    slot = { date, time, tasks: [] };
    agendaSlots.push(slot);
  }
  slot.tasks.push({ text, done: false, private: isPrivate, ...(todoId ? { todoId } : {}) });
  save("agora-agenda-slots", agendaSlots);
}

function getAgendaSlot(date, time) {
  let slot = agendaSlots.find((item) => item.date === date && item.time === time);
  if (!slot) {
    slot = { date, time, tasks: [] };
    agendaSlots.push(slot);
  }
  return slot;
}

function isWorkday(date) {
  const day = new Date(`${date}T12:00:00`).getDay();
  return profileSettings.workdays.includes(day);
}

function closeModal() {
  const returnFocus = modalReturnFocus;
  modalRoot.innerHTML = "";
  selectedChallengeImage = "";
  modalReturnFocus = null;
  if (returnFocus?.isConnected) returnFocus.focus();
}

async function compressChallengeImage(file) {
  if (!file.type.startsWith("image/")) throw new Error("Kies een afbeeldingsbestand.");
  if (file.size > 10 * 1024 * 1024) throw new Error("De afbeelding mag maximaal 10 MB groot zijn.");
  const imageUrl = URL.createObjectURL(file);
  const image = new Image();
  try {
    image.src = imageUrl;
    await image.decode();
    const scale = Math.min(1, 900 / Math.max(image.naturalWidth, image.naturalHeight));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
    const context = canvas.getContext("2d");
    if (!context) throw new Error("De afbeelding kon niet worden verwerkt.");
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    for (const quality of [0.78, 0.66, 0.54, 0.42, 0.3]) {
      const dataUrl = canvas.toDataURL("image/jpeg", quality);
      if (dataUrl.length <= 240000) return dataUrl;
    }
    throw new Error("De afbeelding blijft na verkleinen te groot. Kies een kleinere afbeelding.");
  } finally {
    URL.revokeObjectURL(imageUrl);
  }
}

document.addEventListener("wheel", (event) => {
  const scroller = event.target.closest(".workweek-vertical-scroll");
  if (!scroller) return;
  const atTop = scroller.scrollTop <= 0;
  const atBottom = scroller.scrollTop + scroller.clientHeight >= scroller.scrollHeight - 2;
  if (event.deltaY < 0 && atTop && agendaStartMinute > 0) {
    event.preventDefault();
    expandAgendaVisibleRange(-1);
  } else if (event.deltaY > 0 && atBottom && agendaEndMinute < 24 * 60) {
    event.preventDefault();
    expandAgendaVisibleRange(1);
  }
}, { passive: false });

document.addEventListener("keydown", (event) => {
  if (!event.target.matches(".workweek-vertical-scroll")) return;
  const scroller = event.target;
  const atTop = scroller.scrollTop <= 0;
  const atBottom = scroller.scrollTop + scroller.clientHeight >= scroller.scrollHeight - 2;
  if ((event.key === "ArrowUp" || event.key === "PageUp") && atTop && agendaStartMinute > 0) {
    event.preventDefault();
    expandAgendaVisibleRange(-1);
  } else if ((event.key === "ArrowDown" || event.key === "PageDown") && atBottom && agendaEndMinute < 24 * 60) {
    event.preventDefault();
    expandAgendaVisibleRange(1);
  }
});

document.addEventListener("click", (event) => {
  const routePhaseButton = event.target.closest("[data-challenge-route-phase]");
  if (routePhaseButton) {
    const phaseId = Number(routePhaseButton.dataset.challengeRoutePhase);
    const phase = CHALLENGE_PHASES.find((item) => item.id === phaseId);
    if (!phase) return;
    const card = routePhaseButton.closest(".challenge-route-card");
    card?.querySelectorAll("[data-challenge-route-phase]").forEach((button) => {
      button.classList.toggle("is-viewing", button === routePhaseButton);
      button.setAttribute("aria-pressed", String(button === routePhaseButton));
    });
    const title = card?.querySelector("[data-challenge-route-view-title]");
    const action = card?.querySelector("[data-challenge-route-view-action]");
    if (title) title.textContent = `${phase.id}. ${phase.name}`;
    if (action) action.textContent = phase.action;
    return;
  }
  const agendaPrivacyToggle = event.target.closest("[data-agenda-task-privacy]");
  if (agendaPrivacyToggle) {
    const slot = agendaSlots.find((item) => item.date === agendaPrivacyToggle.dataset.date && item.time === agendaPrivacyToggle.dataset.time);
    const task = slot?.tasks[Number(agendaPrivacyToggle.dataset.agendaTaskPrivacy)];
    if (!task) return;
    task.private = !task.private;
    save("agora-agenda-slots", agendaSlots);
    render();
    return;
  }
  const agendaTaskPrivacy = event.target.closest("[data-new-agenda-task-privacy]");
  if (agendaTaskPrivacy) {
    const isPrivate = agendaTaskPrivacy.getAttribute("aria-pressed") !== "true";
    agendaTaskPrivacy.setAttribute("aria-pressed", String(isPrivate));
    agendaTaskPrivacy.setAttribute("aria-label", `Taak is ${isPrivate ? "privé" : "openbaar"}; wijzig zichtbaarheid`);
    agendaTaskPrivacy.title = isPrivate ? "Privé" : "Openbaar";
    agendaTaskPrivacy.innerHTML = eyeIcon(isPrivate);
    return;
  }
  const agendaEntryPrivacy = event.target.closest("[data-new-agenda-entry-privacy]");
  if (agendaEntryPrivacy) {
    const isPrivate = agendaEntryPrivacy.getAttribute("aria-pressed") !== "true";
    agendaEntryPrivacy.setAttribute("aria-pressed", String(isPrivate));
    agendaEntryPrivacy.setAttribute("aria-label", `${isPrivate ? "Privé" : "Openbaar"}; wijzig zichtbaarheid`);
    agendaEntryPrivacy.title = isPrivate ? "Privé" : "Openbaar";
    agendaEntryPrivacy.querySelector("span").textContent = formatAddressText(isPrivate ? "Privé, alleen zichtbaar voor jou" : "Openbaar, gedeeld met je coach", powerPagesAccess.role);
    agendaEntryPrivacy.querySelector("svg").outerHTML = eyeIcon(isPrivate);
    return;
  }
  const agendaEditPrivacy = event.target.closest("[data-edit-agenda-privacy]");
  if (agendaEditPrivacy) {
    const isPrivate = agendaEditPrivacy.getAttribute("aria-pressed") !== "true";
    agendaEditPrivacy.setAttribute("aria-pressed", String(isPrivate));
    agendaEditPrivacy.setAttribute("aria-label", `${isPrivate ? "Privé" : "Openbaar"}; wijzig zichtbaarheid`);
    agendaEditPrivacy.title = isPrivate ? "Privé" : "Openbaar";
    agendaEditPrivacy.querySelector("span").textContent = formatAddressText(isPrivate ? "Privé, alleen zichtbaar voor jou" : "Openbaar, gedeeld met je coach", powerPagesAccess.role);
    agendaEditPrivacy.querySelector("svg").outerHTML = eyeIcon(isPrivate);
    return;
  }
  const privacyToggle = event.target.closest("[data-privacy-toggle]");
  if (privacyToggle) {
    const todo = todos[Number(privacyToggle.dataset.privacyToggle)];
    if (!todo) return;
    todo.private = !todo.private;
    save("agora-todos", todos);
    render();
    return;
  }
  const newTodoPrivacy = event.target.closest("[data-new-todo-privacy]");
  if (newTodoPrivacy) {
    const isPrivate = newTodoPrivacy.getAttribute("aria-pressed") !== "true";
    newTodoPrivacy.setAttribute("aria-pressed", String(isPrivate));
    newTodoPrivacy.setAttribute("aria-label", `Nieuwe taak is ${isPrivate ? "privé" : "openbaar"}; wijzig zichtbaarheid`);
    newTodoPrivacy.title = isPrivate ? "Privé" : "Openbaar";
    newTodoPrivacy.innerHTML = eyeIcon(isPrivate);
    return;
  }
  const trashButton = event.target.closest("[data-todo-trash]");
  if (trashButton) return;
  const agendaDetailCard = event.target.closest("[data-agenda-detail-kind]");
  if (agendaDetailCard && !event.target.closest("button, input, select, a, label")) {
    openAgendaItemDetails(
      agendaDetailCard.dataset.agendaDetailKind,
      agendaDetailCard.dataset.date,
      agendaDetailCard.dataset.time,
      Number(agendaDetailCard.dataset.index ?? agendaDetailCard.dataset.agendaDragEvent),
      agendaDetailCard.querySelector(".agenda-item-details"),
    );
    return;
  }
  const action = event.target.closest("[data-action]");
  if (focusPanelOpen && !event.target.closest("#focusWidget")) setFocusPanelOpen(false);
  if (action?.dataset.action === "agenda-view") {
    agendaView = action.dataset.view;
    if (["workweek", "week"].includes(agendaView)) resetAgendaVisibleRange();
    render();
    return;
  }
  if (action?.dataset.action === "agenda-previous" || action?.dataset.action === "agenda-next") {
    const direction = action.dataset.action === "agenda-next" ? 1 : -1;
    const date = new Date(agendaDate);
    if (agendaView === "day") date.setDate(date.getDate() + direction);
    else if (agendaView === "workweek") date.setDate(date.getDate() + direction * 7);
    else if (agendaView === "week") date.setDate(date.getDate() + direction * 7);
    else if (agendaView === "month") date.setMonth(date.getMonth() + direction);
    else date.setFullYear(date.getFullYear() + direction);
    agendaDate = date;
    resetAgendaVisibleRange();
    render();
    return;
  }
  if (action?.dataset.action === "agenda-today") {
    agendaDate = new Date();
    resetAgendaVisibleRange();
    render();
    return;
  }
  if (action?.dataset.action === "agenda-select-day") {
    agendaDate = new Date(`${action.dataset.date}T12:00:00`);
    agendaView = "day";
    render();
    return;
  }
  if (action?.dataset.action === "agenda-open-month") {
    agendaDate = new Date(agendaDate.getFullYear(), Number(action.dataset.month), 1);
    agendaView = "month";
    render();
    return;
  }
  if (action?.dataset.action === "dismiss-focus-sunflower"
    && !homeFocus.startedAt
    && isFocusCelebrationVisible(focusCelebrationUntil)) {
    const restoreFocus = document.activeElement === focusSunflowerFloat;
    focusCelebrationUntil = 0;
    saveFocusData();
    refreshFocusWidget();
    if (restoreFocus) assistantToggle.focus({ preventScroll: true });
    return;
  }
  if (action?.dataset.action === "open-focus") {
    setFocusPanelOpen(!focusPanelOpen);
    return;
  }
  if (action?.dataset.action === "close-focus") {
    setFocusPanelOpen(false, true);
    return;
  }
  if (action?.dataset.action === "pause-focus" && homeFocus.startedAt && !homeFocus.pausedAt) {
    homeFocus.pausedAt = Date.now();
    focusFeedback = "Je timer staat gepauzeerd.";
    saveFocusData();
    refreshFocusWidget();
    return;
  }
  if (action?.dataset.action === "resume-focus" && homeFocus.startedAt && homeFocus.pausedAt) {
    homeFocus.pausedMs += Math.max(0, Date.now() - homeFocus.pausedAt);
    homeFocus.pausedAt = 0;
    focusFeedback = "Je timer loopt weer. Veel succes!";
    saveFocusData();
    refreshFocusWidget();
    return;
  }
  if (action?.dataset.action === "stop-focus" && homeFocus.startedAt) {
    finishFocusSession(false);
    focusGoalInput.focus({ preventScroll: true });
    return;
  }
  if (action?.dataset.action === "toggle-notifications") {
    notificationsOpen = !notificationsOpen;
    renderNotifications();
    return;
  }
  if (action?.dataset.action === "read-notifications") {
    notifications = notifications.map((item) => ({ ...item, read: true }));
    agendaItems = agendaItems.map((item) => item.reminder ? { ...item, reminderRead: true } : item);
    save("agora-notifications", notifications);
    save("agora-agenda", agendaItems);
    renderNotifications();
    return;
  }
  if (action?.dataset.action === "open-notification") {
    const item = [...notifications].find((notification) => notification.id === action.dataset.id);
    if (item) {
      notifications = notifications.map((notification) => notification.id === item.id ? { ...notification, read: true } : notification);
      save("agora-notifications", notifications);
    } else {
      agendaItems = agendaItems.map((agendaItem) => `reminder-${agendaItem.date}-${agendaItem.time}-${agendaItem.title}` === action.dataset.id ? { ...agendaItem, reminderRead: true } : agendaItem);
      save("agora-agenda", agendaItems);
    }
    notificationsOpen = false;
    setRoute(action.dataset.route);
    return;
  }
  const routeLink = event.target.closest("[data-route]");
  if (routeLink) {
    event.preventDefault();
    if (routeLink.dataset.route === "messages") {
      messagesRead = true;
      save("agora-messages-read", true);
      syncMessagesNavDot();
    }
    setRoute(routeLink.dataset.route);
    return;
  }
  if (action?.dataset.action === "assistant-close") {
    assistantPanel.hidden = true;
    assistantToggle.setAttribute("aria-expanded", "false");
    syncAssistantToggleLabel();
    assistantToggle.focus({ preventScroll: true });
    return;
  }
  if (action?.dataset.action === "assistant-personalize") {
    openAssistantPersonalizationModal();
    return;
  }
  if (action?.dataset.action === "assistant-login") {
    authAction.click();
    return;
  }
  if (action?.dataset.action === "assistant-suggest") {
    assistantInput.value = action.dataset.prompt;
    assistantForm.requestSubmit();
    return;
  }
  if (action?.dataset.action === "assistant-help") {
    openAssistantHelp(action.dataset.prompt || "Help me één kleine volgende stap te bedenken.");
    return;
  }
  if (action?.dataset.action === "edit-wellbeing") {
    wellbeingCheckin = null;
    save("agora-wellbeing-checkin", {});
    render();
    document.querySelector('input[name="mood"]')?.focus({ preventScroll: true });
    return;
  }
  if (!action) return;
  if (action.dataset.action === "profile-settings") {
    openProfileSettingsModal();
    return;
  }
  if (action.dataset.action === "agenda-item-details") {
    openAgendaItemDetails(action.dataset.kind, action.dataset.date, action.dataset.time, Number(action.dataset.index), action);
    return;
  }
  if (action.dataset.action === "edit-agenda-item") {
    openAgendaEditModal(action.dataset.kind, action.dataset.date, action.dataset.time, Number(action.dataset.index), modalReturnFocus);
    return;
  }
  if (action.dataset.action === "move-agenda-item") {
    openAgendaMoveModal(action.dataset.kind, action.dataset.date, action.dataset.time, Number(action.dataset.index), modalReturnFocus);
    return;
  }
  if (action.dataset.action === "new-challenge") openChallengeModal();
  if (action.dataset.action === "edit-challenge") openChallengeModal(action.dataset.id);
  if (action.dataset.action === "challenge-add-participant") {
    addChallengeParticipant();
    return;
  }
  if (action.dataset.action === "challenge-select-participant") {
    const profile = demoProfiles.find((item) => item.id === action.dataset.id && item.role === "student");
    const input = modalRoot.querySelector("#challenge-wizard-members");
    if (!profile || !input || powerPagesAccess.mode !== "demo") return;
    input.value = profile.name;
    addChallengeParticipant();
    return;
  }
  if (action.dataset.action === "challenge-remove-participant") {
    const index = Number(action.dataset.index);
    if (!Number.isInteger(index) || index < 0 || index >= challengeWizardParticipants.length) return;
    const [name] = challengeWizardParticipants.splice(index, 1);
    challengeWizardParticipantsEdited = true;
    renderChallengeParticipants();
    renderChallengeStudentSuggestions();
    modalRoot.querySelector("#challenge-members-status").textContent = `${name} verwijderd.`;
    (modalRoot.querySelector("#challenge-wizard-members") || modalRoot.querySelector('[data-action="challenge-wizard-back"]'))?.focus();
    return;
  }
  if (action.dataset.action === "challenge-wizard-next") {
    if (!validateChallengeParticipantInput()) return;
    const current = document.querySelector("[data-challenge-wizard-step]:not([hidden])");
    if (current) showChallengeWizardStep(Number(current.dataset.challengeWizardStep) + 1);
    return;
  }
  if (action.dataset.action === "challenge-wizard-back") {
    if (!validateChallengeParticipantInput()) return;
    const current = document.querySelector("[data-challenge-wizard-step]:not([hidden])");
    if (current) showChallengeWizardStep(Number(current.dataset.challengeWizardStep) - 1);
    return;
  }
  if (action.dataset.action === "challenge-wizard-save") {
    if (!validateChallengeParticipantInput()) return;
    saveChallengeWizardDraft();
    return;
  }
  if (action.dataset.action === "remove-challenge-image") {
    selectedChallengeImage = "";
    const fileInput = document.querySelector("#challenge-image");
    if (fileInput) fileInput.value = "";
    const preview = document.querySelector("#challengeImagePreview");
    if (preview) {
      preview.classList.add("empty");
      preview.textContent = "Nog geen afbeelding gekozen";
    }
  }
  if (action.dataset.action === "new-event") openEventModal();
  if (action.dataset.action === "new-coaching") openEventModal("Coachgesprek");
  if (action.dataset.action === "add-routine-event") {
    openEventModal("", action.dataset.date, action.dataset.time);
    return;
  }
  if (action.dataset.action === "add-agenda-entry") {
    openAgendaEntryModal(action.dataset.date, action.dataset.time);
    return;
  }
  if (action.dataset.action === "schedule-todo") {
    openTodoScheduleModal(action.dataset.id);
    return;
  }
  if (action.dataset.action === "delete-todo") {
    const todo = todos.find((item) => item.id === action.dataset.id);
    if (!todo) return;
    todos = todos.filter((item) => item.id !== todo.id);
    save("agora-todos", todos);
    render();
    toast("To-do verwijderd.");
    return;
  }
  if (action.dataset.action === "delete-agenda-task") {
    const slot = agendaSlots.find((item) => item.date === action.dataset.date && item.time === action.dataset.time);
    const [task] = slot?.tasks.splice(Number(action.dataset.index), 1) || [];
    if (!task) return;
    if (task.todoId) todos = todos.filter((todo) => todo.id !== task.todoId);
    save("agora-agenda-slots", agendaSlots);
    save("agora-todos", todos);
    render();
    document.querySelector(`[data-action="add-agenda-entry"][data-date="${action.dataset.date}"][data-time="${action.dataset.time}"]`)?.focus();
    toast("Taak uit de agenda verwijderd.");
    return;
  }
  if (action.dataset.action === "close-modal") closeModal();
  if (action.dataset.action === "backdrop-close" && event.target === action) closeModal();
  if (action.dataset.action === "signup") {
    const { id } = action.dataset;
    const signed = !workshopSignups.includes(id);
    workshopSignups = signed ? [...workshopSignups, id] : workshopSignups.filter((item) => item !== id);
    save("agora-workshops", workshopSignups);
    const workshop = workshops.find((item) => item.id === id);
    if (workshop) syncWorkshopAgendaSignup(workshop, signed);
    render();
    toast(workshopSignups.includes(id) ? "Je staat op de deelnemerslijst (demo)." : "Je aanmelding is verwijderd.");
  }
  if (action.dataset.action === "copy-inspiration") {
    const inspiration = inspirations[Number(action.dataset.index)];
    challenges.push({
      id: `challenge-${Date.now()}`, title: inspiration.title, description: `Mijn eigen versie, geïnspireerd door ${inspiration.author}.`,
      progress: 0, icon: inspiration.icon, color: inspiration.color, status: "Idee", why: "", learning: "", importance: "", how: "", steps: [], selectedWorlds: [], start: "", end: "", logs: [],
    });
    save("agora-challenges", challenges);
    toast("Idee gekopieerd. Geef er nu je eigen draai aan!");
    setRoute("challenges");
  }
  if (action.dataset.action === "share-challenge") toast("Als coach en leerling akkoord zijn, kun je een afgeronde challenge openbaar maken.");
  if (action.dataset.action === "complete-challenge" || action.dataset.action === "reopen-challenge") {
    const challenge = challenges.find((item) => item.id === action.dataset.id);
    if (!challenge) return;
    if (action.dataset.action === "complete-challenge") {
      if (!isPreparationComplete(challenge)) {
        toast("Vul eerst je hele voorbereiding in voordat je de challenge afrondt.");
        return;
      }
      if (!challenge.milestones?.length || challenge.milestones.some((item) => !item.done)) {
        toast("Vink eerst alle stappen in je stappenplan af.");
        return;
      }
      challenge.progress = 100;
      challenge.status = "Afgerond";
      notifications.unshift({
        id: `completed-${Date.now()}`,
        title: "Challenge afgerond",
        text: `Gefeliciteerd met: ${challenge.title}`,
        route: `challenge:${challenge.id}`,
        read: false,
      });
      save("agora-notifications", notifications);
    } else {
      challenge.status = "In uitvoering";
    }
    save("agora-challenges", challenges);
    render();
    toast(action.dataset.action === "complete-challenge" ? "Je challenge is afgerond. Je reflectie is nu beschikbaar." : "Je challenge staat weer op 'In uitvoering'.");
  }
  if (action.dataset.action === "new-group") openMessageCreationModal("group");
  if (action.dataset.action === "new-direct-message") openMessageCreationModal("direct");
  if (action.dataset.action === "open-message-conversation") {
    activeConversationId = action.dataset.id;
    activeConversationMessages = [];
    activeMessagesStatus = "idle";
    render();
    document.querySelector("#chatTitle")?.focus();
  }
  if (action.dataset.action === "refresh-messages") {
    activeMessagesStatus = "loading";
    void refreshActiveMessages();
  }
  if (action.dataset.action === "retry-messages") {
    messagingInbox = { status: "idle", conversations: [], directory: [] };
    requestMessagingInbox();
    render();
  }
  if (action.dataset.action === "portfolio-item") toast("Bestanden en bewijsstukken toevoegen vraagt om veilige opslag en toegangsrechten.");
});

document.addEventListener("input", (event) => {
  if (event.target.matches("#challenge-wizard-members")) renderChallengeStudentSuggestions();
  if (event.target.matches("#profile-overlay-slider")) {
    const percent = setOverviewOverlay(event.target.value);
    document.querySelector("#profile-overlay-value").textContent = `${percent}%`;
  }
  if (event.target.matches("#portfolioSearch")) updatePortfolioTable();
});

document.addEventListener("change", (event) => {
  if (event.target.matches("[data-portfolio-filter]")) updatePortfolioTable();
});

document.addEventListener("submit", async (event) => {
  const form = event.target.closest("form[data-form]");
  if (!form) return;
  event.preventDefault();
  if (form.dataset.form === "coach-feedback"
    && !canShareCoachFeedback(powerPagesAccess)) {
    toast("Alleen accounts met de Coach-rol kunnen coachfeedback toevoegen.");
    return;
  }
  const data = new FormData(form);

  if (form.dataset.form === "message-create") {
    await submitMessageCreation(form);
    return;
  }
  if (form.dataset.form === "assistant-message") {
    await submitAssistantMessage(form);
    return;
  }
  if (form.dataset.form === "assistant-profile") {
    const values = new FormData(form);
    assistantProfile = {
      ...assistantProfile,
      name: String(values.get("name") || "Sammie").trim().slice(0, 32) || "Sammie",
      avatar: normalizeAssistantAvatar(String(values.get("avatar") || "robot")),
      avatarAccessory: normalizeAssistantAccessory(String(values.get("avatarAccessory") || "none")),
      humorStyle: String(values.get("humorStyle") || "light"),
      answerLength: String(values.get("answerLength") || "balanced"),
      answerFormat: String(values.get("answerFormat") || "text"),
      interests: String(values.get("interests") || "").trim(),
      strengths: String(values.get("strengths") || "").trim(),
      growthAreas: String(values.get("growthAreas") || "").trim(),
      includePersonalContext: values.get("includePersonalContext") === "on",
    };
    save("agora-assistant-profile", assistantProfile);
    const greeting = assistantMessagesHistory.find((message) => message.isGreeting);
    if (greeting) greeting.text = assistantGreeting();
    closeModal();
    syncAssistantWidget();
    toast("Je assistentvoorkeuren zijn opgeslagen in deze browser.");
    return;
  }
  if (form.dataset.form === "wellbeing") {
    const mood = String(data.get("mood") || "");
    if (!["good", "okay", "stuck"].includes(mood)) {
      toast("Kies eerst hoe het vandaag met je gaat.");
      return;
    }
    wellbeingCheckin = { date: dateKey(new Date()), mood };
    save("agora-wellbeing-checkin", wellbeingCheckin);
    render();
    document.querySelector("#wellbeingTitle")?.focus({ preventScroll: true });
    toast("Je check-in is opgeslagen op dit apparaat.");
    return;
  }
  if (form.dataset.form === "weekly-goal") {
    weeklyGoal = String(data.get("goal") || "").trim().slice(0, 180);
    weeklyGoalConfigured = true;
    save("agora-weekly-goal", { week: dateKey(startOfWeek(new Date())), text: weeklyGoal });
    render();
    document.querySelector("#todayPlanTitle")?.focus({ preventScroll: true });
    toast(weeklyGoal ? "Je focusdoel voor deze week is opgeslagen." : "Je focusdoel is leeggemaakt.");
    return;
  }
  if (form.dataset.form === "focus-goal") {
    const targetMinutes = Number(data.get("targetMinutes"));
    if (normalizeFocusTarget(targetMinutes) !== targetMinutes) {
      toast(`Kies een focusduur van ${FOCUS_MIN_MINUTES} tot ${FOCUS_MAX_MINUTES} minuten, in stappen van ${FOCUS_STEP_MINUTES}.`);
      focusGoalInput.focus();
      return;
    }
    homeFocus = {
      date: dateKey(new Date()),
      startedAt: Date.now(),
      targetMinutes,
      pausedAt: 0,
      pausedMs: 0,
    };
    focusFeedback = `Je focusmoment van ${targetMinutes} minuten is gestart.`;
    focusCelebrationUntil = 0;
    saveFocusData();
    refreshFocusWidget();
    focusPauseButton.focus({ preventScroll: true });
    return;
  }
  if (form.dataset.form === "message") {
    await submitMessage(form);
    return;
  }

  if (form.dataset.form === "profile-settings") {
    const selectedDays = [...form.querySelectorAll('input[name="workdays"]:checked')]
      .map((input) => Number(input.value))
      .sort((a, b) => workdayOrder.indexOf(a) - workdayOrder.indexOf(b));
    if (!selectedDays.length) {
      form.querySelector("#profileWorkdaysError").hidden = false;
      form.querySelector('input[name="workdays"]').focus();
      return;
    }
    profileSettings = {
      workdays: selectedDays,
      defaultAgendaView: String(data.get("defaultAgendaView")),
      backgroundEverywhere: data.get("backgroundEverywhere") === "on",
      overlayPercent: setOverviewOverlay(Number(data.get("overlayPercent"))),
    };
    save("agora-profile-settings", profileSettings);
    localStorage.setItem("agora-overview-overlay", String(profileSettings.overlayPercent));
    agendaView = profileSettings.defaultAgendaView;
    applyProfileBackgroundSetting();
    closeModal();
    render();
    toast("Je profielinstellingen zijn opgeslagen.");
    return;
  }

  if (form.dataset.form === "agenda-edit") {
    const kind = form.dataset.kind;
    const date = form.dataset.date;
    const time = form.dataset.time;
    const index = Number(form.dataset.index);
    const task = kind === "task"
      ? agendaSlots.find((slot) => slot.date === date && slot.time === time)?.tasks[index]
      : null;
    const item = kind === "event" ? agendaItems[index] : task;
    if (!item) {
      toast("Dit agenda-item kon niet worden gevonden.");
      closeModal();
      render();
      return;
    }
    item.private = form.querySelector("[data-edit-agenda-privacy]").getAttribute("aria-pressed") === "true";
    if (kind === "task") {
      item.text = String(data.get("title")).trim();
      save("agora-agenda-slots", agendaSlots);
    } else {
      const startTime = String(data.get("time"));
      const endTime = String(data.get("endTime"));
      if (minutesForTime(endTime) <= minutesForTime(startTime)) {
        toast("De eindtijd moet na de begintijd liggen.");
        form.querySelector("#agenda-edit-end-time").focus();
        return;
      }
      item.title = String(data.get("title")).trim();
      item.date = String(data.get("date"));
      item.time = startTime;
      item.endTime = endTime;
      item.type = String(data.get("eventType"));
      item.reminder = data.has("reminder");
      save("agora-agenda", agendaItems);
      agendaDate = new Date(`${item.date}T12:00:00`);
      if (agendaView === "workweek" && !isWorkday(item.date)) agendaView = "day";
    }
    closeModal();
    render();
    const detailsSelector = kind === "task"
      ? `[data-action="agenda-item-details"][data-kind="task"][data-date="${date}"][data-time="${time}"][data-index="${index}"]`
      : `[data-action="agenda-item-details"][data-kind="event"][data-index="${index}"]`;
    document.querySelector(detailsSelector)?.focus();
    toast("Je agenda-item is bijgewerkt.");
    return;
  }

  if (form.dataset.form === "challenge") {
    const id = form.dataset.id;
    const old = challenges.find((challenge) => challenge.id === id);
    const steps = String(data.get("milestones")).split(/\r?\n/).map((step) => step.trim()).filter(Boolean);
    if (!data.getAll("worlds").length) {
      toast("Kies minimaal één Agora-wereld voor je voorbereiding.");
      return;
    }
    if (!steps.length) {
      toast("Voeg minimaal één stap toe aan je stappenplan.");
      return;
    }
    const locationKeys = [
      ["locationWorkplace", "workplace"],
      ["locationSchoolElsewhere", "schoolElsewhere"],
      ["locationOutside", "outside"],
      ["locationWorkField", "workField"],
    ];
    const locationValues = {};
    let locationEntryCount = 0;
    for (const [fieldName, key] of locationKeys) {
      const raw = String(data.get(fieldName) || "").trim();
      if (!raw) {
        locationValues[key] = null;
        continue;
      }
      const value = Number(raw);
      if (!Number.isInteger(value) || value < 0 || value > 100) {
        toast("Locatiepercentages moeten hele getallen tussen 0 en 100 zijn.");
        form.querySelector(`[name="${fieldName}"]`)?.focus();
        return;
      }
      locationValues[key] = value;
      locationEntryCount += 1;
    }
    if (locationEntryCount === 4) {
      const locationSum = Object.values(locationValues).reduce((sum, value) => sum + value, 0);
      if (locationSum !== 100) {
        toast("Wanneer alle locatiepercentages zijn ingevuld, moet hun som 100% zijn.");
        form.querySelector('[name="locationWorkplace"]')?.focus();
        return;
      }
    }
    const groupMembersRaw = String(data.get("otherGroupMembers") || "").trim();
    const otherGroupMembers = groupMembersRaw
      ? Number(groupMembersRaw)
      : null;
    if (otherGroupMembers !== null && (!Number.isInteger(otherGroupMembers) || otherGroupMembers < 0)) {
      toast("Het aantal andere groepsleden moet 0 of hoger zijn.");
      form.querySelector('[name="otherGroupMembers"]')?.focus();
      return;
    }
    const deadline = String(data.get("deadline") || "").trim();
    const challenge = {
      ...(old || {}),
      id: id || `challenge-${Date.now()}`,
      title: String(data.get("title")).trim(),
      description: String(data.get("why")).trim(),
      progress: old?.progress || 0,
      icon: old?.icon || "🌿",
      color: old?.color || "",
      imageData: selectedChallengeImage,
      status: old?.status || "In uitvoering",
      why: String(data.get("why")).trim(),
      learning: String(data.get("learning")).trim(),
      importance: String(data.get("importance") || "").trim(),
      how: String(data.get("how")).trim(),
      steps,
      selectedWorlds: data.getAll("worlds"),
      worldWhy: String(data.get("worldWhy") || "").trim(),
      milestones: steps.map((title) => {
        const previous = old?.milestones?.find((item) => item.title === title);
        return { title, done: previous?.done || false };
      }),
      participants: String(data.get("participants") || "").split(",").map((name) => name.trim()).filter(Boolean),
      otherGroupMembers,
      locationDistribution: locationEntryCount ? locationValues : null,
      coachFeedback: old?.coachFeedback || [],
      startFeedback: old?.startFeedback || "",
      reflection: old?.reflection || {},
      start: String(data.get("start")),
      deadline,
      end: deadline,
      logs: old?.logs || [],
    };
    if (challenge.deadline && new Date(`${challenge.deadline}T00:00:00`) < new Date(`${challenge.start}T00:00:00`)) {
      toast("De einddatum kan niet vóór de startdatum liggen.");
      return;
    }
    if (id) challenges = challenges.map((item) => item.id === id ? challenge : item);
    else challenges.unshift(challenge);
    save("agora-challenges", challenges);
    closeModal();
    setRoute(id ? `challenge:${id}` : "challenges");
    toast(id ? "Je challenge is bijgewerkt." : "Je challenge is opgeslagen.");
  }

  if (form.dataset.form === "event") {
    const time = String(data.get("time"));
    const endTime = String(data.get("endTime"));
    if (minutesForTime(endTime) <= minutesForTime(time)) {
      toast("De eindtijd moet na de begintijd liggen.");
      return;
    }
    const item = { date: String(data.get("date")), time, endTime, title: String(data.get("title")).trim(), type: String(data.get("type")), private: data.has("private"), done: false, reminder: data.has("reminder"), reminderRead: false };
    agendaItems.push(item);
    save("agora-agenda", agendaItems);
    if (item.type === "Coachgesprek") {
      notifications.unshift({ id: `session-${Date.now()}`, title: "Coachgesprek gepland", text: `${item.title} · ${safeDate(item.date, { day: "numeric", month: "short" })} om ${item.time}`, route: "coaching", read: false });
      save("agora-notifications", notifications);
    }
    closeModal();
    setRoute(item.type === "Coachgesprek" ? "coaching" : "agenda");
    toast(item.type === "Coachgesprek" ? "Je coachgesprek is ingepland." : "Je agenda-item is toegevoegd.");
  }

  if (form.dataset.form === "agenda-entry") {
    const date = form.dataset.date;
    const time = form.dataset.time;
    const title = String(data.get("title")).trim();
    const isPrivate = form.querySelector("[data-new-agenda-entry-privacy]").getAttribute("aria-pressed") === "true";
    if (data.get("kind") === "task") {
      addAgendaSlotTask(date, time, title, "", isPrivate);
      closeModal();
      render();
      document.querySelector(`[data-action="add-agenda-entry"][data-date="${date}"][data-time="${time}"]`)?.focus();
      toast("Taak aan je agenda toegevoegd.");
      return;
    }
    const endTime = String(data.get("endTime"));
    if (minutesForTime(endTime) <= minutesForTime(time)) {
      toast("De eindtijd moet na de begintijd liggen.");
      form.querySelector("#agenda-entry-end-time").focus();
      return;
    }
    const item = { date, time, endTime, title, type: String(data.get("eventType")), private: isPrivate, done: false, reminder: data.has("reminder"), reminderRead: false };
    agendaItems.push(item);
    save("agora-agenda", agendaItems);
    if (item.type === "Coachgesprek") {
      notifications.unshift({ id: `session-${Date.now()}`, title: "Coachgesprek gepland", text: `${item.title} · ${safeDate(item.date, { day: "numeric", month: "short" })} om ${item.time}`, route: "coaching", read: false });
      save("agora-notifications", notifications);
    }
    closeModal();
    setRoute(activeRoute === "coaching" && item.type === "Coachgesprek" ? "coaching" : "agenda");
    document.querySelector("#app")?.focus();
    toast(item.type === "Coachgesprek" ? "Je coachgesprek is ingepland." : "Je agenda-item is toegevoegd.");
    return;
  }

  if (form.dataset.form === "agenda-schedule-todo") {
    const todo = todos.find((item) => item.id === form.dataset.id);
    if (!todo || todo.done) {
      toast("Deze to-do is niet meer beschikbaar om in te plannen.");
      closeModal();
      render();
      return;
    }
    const date = String(data.get("date"));
    const time = String(data.get("time"));
    if (!isWorkday(date)) {
      toast("Taken kunnen alleen op een werkdag worden ingepland.");
      form.querySelector("#todo-schedule-date").focus();
      return;
    }
    addAgendaSlotTask(date, time, todo.text, todo.id, todo.private);
    todo.done = true;
    save("agora-todos", todos);
    closeModal();
    render();
    document.querySelector(`[data-action="add-agenda-entry"][data-date="${date}"][data-time="${time}"]`)?.focus();
    toast("Taak ingepland en afgevinkt bij Mijn to-do's.");
    return;
  }

  if (form.dataset.form === "agenda-move") {
    const kind = form.dataset.kind;
    const sourceDate = form.dataset.date;
    const sourceTime = form.dataset.time;
    const index = Number(form.dataset.index);
    const destinationDate = String(data.get("date"));
    const destinationTime = String(data.get("time"));
    if (kind === "task") {
      if (!isWorkday(destinationDate)) {
        toast("Taken kunnen alleen op een werkdag worden ingepland.");
        form.querySelector("#agenda-move-date").focus();
        return;
      }
      const sourceSlot = agendaSlots.find((slot) => slot.date === sourceDate && slot.time === sourceTime);
      const [task] = sourceSlot?.tasks.splice(index, 1) || [];
      if (!task) {
        toast("Deze taak kon niet worden gevonden.");
        closeModal();
        render();
        return;
      }
      let destinationSlot = agendaSlots.find((slot) => slot.date === destinationDate && slot.time === destinationTime);
      if (!destinationSlot) {
        destinationSlot = { date: destinationDate, time: destinationTime, tasks: [] };
        agendaSlots.push(destinationSlot);
      }
      destinationSlot.tasks.push(task);
      save("agora-agenda-slots", agendaSlots);
      closeModal();
      render();
      document.querySelector(`[data-action="add-agenda-entry"][data-date="${destinationDate}"][data-time="${destinationTime}"]`)?.focus();
      toast("Taak naar het gekozen moment verplaatst.");
      return;
    }
    const item = agendaItems[index];
    if (!item) {
      toast("Dit agenda-item kon niet worden gevonden.");
      closeModal();
      render();
      return;
    }
    if (item.type === "Workshop" && !confirmForCurrentUser(`Wil je de workshop "${item.title}" verplaatsen?`)) return;
    const duration = minutesForTime(agendaItemEndTime(item)) - minutesForTime(item.time);
    agendaItems[index] = { ...item, date: destinationDate, time: destinationTime, endTime: timeForMinutes(minutesForTime(destinationTime) + duration) };
    save("agora-agenda", agendaItems);
    closeModal();
    render();
    document.querySelector(`[data-action="agenda-item-details"][data-kind="event"][data-index="${index}"]`)?.focus();
    toast("Agenda-item naar het gekozen moment verplaatst.");
    return;
  }

  if (form.dataset.form === "todo") {
    const isPrivate = form.querySelector("[data-new-todo-privacy]").getAttribute("aria-pressed") === "true";
    todos.push({ id: `todo-${Date.now()}`, text: String(data.get("text")).trim(), done: false, private: isPrivate });
    save("agora-todos", todos);
    render();
    toast("Taak toegevoegd aan je persoonlijke lijst.");
  }

  if (form.dataset.form === "log") {
    const challenge = challenges.find((item) => item.id === form.dataset.id);
    if (!challenge) return;
    challenge.logs ||= [];
    challenge.logs.push({ date: safeDate(new Date().toISOString().slice(0, 10), { day: "numeric", month: "long" }), text: String(data.get("entry")).trim() });
    save("agora-challenges", challenges);
    render();
    toast("Je logboek-item is toegevoegd.");
  }

  if (form.dataset.form === "start-feedback") {
    const challenge = challenges.find((item) => item.id === form.dataset.id);
    if (!challenge) return;
    challenge.startFeedback = String(data.get("feedback") || "").trim();
    save("agora-challenges", challenges);
    render();
    toast("Feedback van het startgesprek is opgeslagen.");
  }

  if (form.dataset.form === "reflection") {
    const challenge = challenges.find((item) => item.id === form.dataset.id);
    if (!challenge) return;
    challenge.reflection = Object.fromEntries([...data.entries()].map(([key, value]) => [key, String(value).trim()]));
    save("agora-challenges", challenges);
    render();
    toast("Je reflectie is opgeslagen.");
  }

  if (form.dataset.form === "coach-feedback") {
    const challenge = challenges.find((item) => item.id === data.get("challengeId"));
    if (!challenge) return;
    const text = String(data.get("text")).trim();
    const date = safeDate(new Date().toISOString().slice(0, 10), { day: "numeric", month: "long" });
    challenge.coachFeedback ||= [];
    challenge.coachFeedback.push({ date, text });
    notifications.unshift({
      id: `feedback-${Date.now()}`,
      title: "Nieuwe feedback van Marit",
      text: `Een tip voor ${challenge.title}`,
      route: `challenge:${challenge.id}`,
      read: false,
    });
    save("agora-challenges", challenges);
    save("agora-notifications", notifications);
    render();
    toast("Coachfeedback is opgeslagen bij de challenge.");
  }

});

document.addEventListener("change", (event) => {
  if (event.target.matches('input[name="workdays"]')) {
    const form = event.target.closest('form[data-form="profile-settings"]');
    const error = form?.querySelector("#profileWorkdaysError");
    if (error && form.querySelector('input[name="workdays"]:checked')) error.hidden = true;
    return;
  }
  if (event.target.matches('input[name="kind"]') && event.target.closest('form[data-form="agenda-entry"]')) {
    const form = event.target.closest('form[data-form="agenda-entry"]');
    const isEvent = event.target.value === "event";
    form.querySelectorAll("[data-agenda-event-fields]").forEach((field) => {
      field.hidden = !isEvent;
    });
    const endTime = form.querySelector("#agenda-entry-end-time");
    endTime.required = isEvent;
    return;
  }
  if (event.target.matches("[data-agenda-slot-task]")) {
    const slot = agendaSlots.find((item) => item.date === event.target.dataset.agendaSlotDate && item.time === event.target.dataset.agendaSlotTime);
    const task = slot?.tasks[Number(event.target.dataset.agendaSlotTask)];
    if (!task) return;
    task.done = event.target.checked;
    if (event.target.checked) task.completedAt = new Date().toISOString();
    else delete task.completedAt;
    save("agora-agenda-slots", agendaSlots);
    render();
    return;
  }
  if (event.target.matches("[data-agenda-done]")) {
    const index = Number(event.target.dataset.agendaDone);
    if (!agendaItems[index]) return;
    agendaItems[index].done = event.target.checked;
    save("agora-agenda", agendaItems);
    render();
    toast(event.target.checked ? "Agenda-item afgevinkt als afgerond." : "Agenda-item staat weer open.");
  }
  if (event.target.matches("[data-todo]")) {
    const index = Number(event.target.dataset.todo);
    if (!todos[index]) return;
    todos[index].done = event.target.checked;
    if (event.target.checked) todos[index].completedAt = new Date().toISOString();
    else delete todos[index].completedAt;
    save("agora-todos", todos);
    render();
  }
  if (event.target.id === "challenge-image" && event.target.files?.[0]) {
    const file = event.target.files[0];
    compressChallengeImage(file).then((imageData) => {
      selectedChallengeImage = imageData;
      const preview = document.querySelector("#challengeImagePreview");
      preview.classList.remove("empty");
      preview.innerHTML = `<img src="${imageData}" alt="Voorbeeld van de challenge-afbeelding"><button class="small-button" type="button" data-action="remove-challenge-image">Afbeelding verwijderen</button>`;
    }).catch((error) => {
      console.error("Challenge-afbeelding uploaden is niet gelukt.", error);
      toast(error.message || "De afbeelding kon niet worden geladen.");
      event.target.value = "";
    });
  }
  if (event.target.matches("[data-rubric]")) {
    const label = event.target.dataset.rubric;
    document.querySelector(`#rubric-value-${CSS.escape(label)}`).textContent = `${event.target.value} / 4`;
  }
  if (event.target.matches("[data-milestone]")) {
    const challenge = challenges.find((item) => item.id === event.target.dataset.id);
    if (!challenge?.milestones?.[Number(event.target.dataset.milestone)]) return;
    challenge.milestones[Number(event.target.dataset.milestone)].done = event.target.checked;
    if (event.target.checked) challenge.milestones[Number(event.target.dataset.milestone)].completedAt = new Date().toISOString();
    else delete challenge.milestones[Number(event.target.dataset.milestone)].completedAt;
    const completed = challenge.milestones.filter((item) => item.done).length;
    challenge.progress = challenge.milestones.length ? Math.round((completed / challenge.milestones.length) * 100) : 0;
    event.target.closest(".milestone-item").classList.toggle("done", event.target.checked);
    const oldCount = document.querySelector("[data-milestone-count]");
    if (oldCount) oldCount.textContent = `${completed}/${challenge.milestones.length}`;
    const stepCount = document.querySelector(".challenge-step-count");
    if (stepCount) stepCount.textContent = `${completed}/${challenge.milestones.length}`;
    document.querySelector("[data-challenge-progress]").textContent = `${challenge.status} · ${challenge.progress}%`;
    const oldFill = document.querySelector("[data-progress-fill]");
    if (oldFill) oldFill.style.width = `${challenge.progress}%`;
    document.querySelectorAll("[data-progress-number]").forEach((element) => { element.textContent = `${challenge.progress}%`; });
    const ring = document.querySelector("[data-progress-ring]");
    if (ring) {
      ring.style.setProperty("--challenge-progress", `${challenge.progress * 3.6}deg`);
      ring.setAttribute("aria-label", `${challenge.progress}% voltooid`);
    }
    const next = challenge.milestones.find((item) => !item.done);
    const nextLabel = document.querySelector("[data-challenge-next]");
    if (nextLabel) nextLabel.textContent = next?.title || "Je challenge is afgerond";
    const completeButton = document.querySelector("[data-action='complete-challenge']");
    if (completeButton) completeButton.disabled = challenge.progress < 100 || !isPreparationComplete(challenge);
    save("agora-challenges", challenges);
    toast(challenge.progress === 100 ? "Alle stappen zijn afgevinkt. Je kunt de challenge afronden." : "Je voortgang is bijgewerkt.");
  }
});

function agendaMinuteAtClientY(clientY) {
  const rows = [...document.querySelectorAll(".workweek-row")];
  for (const row of rows) {
    const bounds = row.getBoundingClientRect();
    const start = minutesForTime(row.querySelector(".workweek-grid-time")?.textContent.trim());
    if (clientY <= bounds.bottom) {
      const progress = Math.max(0, Math.min(1, (clientY - bounds.top) / bounds.height));
      return start + progress * 30;
    }
  }
  const lastRow = rows[rows.length - 1];
  return lastRow
    ? minutesForTime(lastRow.querySelector(".workweek-grid-time")?.textContent.trim()) + 30
    : NaN;
}

function agendaClientYAtMinute(minute) {
  const rows = [...document.querySelectorAll(".workweek-row")];
  for (const row of rows) {
    const bounds = row.getBoundingClientRect();
    const start = minutesForTime(row.querySelector(".workweek-grid-time")?.textContent.trim());
    if (minute <= start + 30) {
      const progress = Math.max(0, Math.min(1, (minute - start) / 30));
      return bounds.top + progress * bounds.height;
    }
  }
  return rows.length ? rows[rows.length - 1].getBoundingClientRect().bottom : NaN;
}

function saveAgendaEventResize(index, startMinute, endMinute, edge) {
  const item = agendaItems[index];
  if (!item || startMinute < 0 || endMinute <= startMinute || endMinute > 24 * 60 - 15) return false;
  const startTime = timeForMinutes(startMinute);
  const endTime = timeForMinutes(endMinute);
  if (item.time === startTime && agendaItemEndTime(item) === endTime) return false;

  item.time = startTime;
  item.endTime = endTime;
  save("agora-agenda", agendaItems);

  const scroller = document.querySelector(".workweek-vertical-scroll");
  const scrollTop = scroller?.scrollTop || 0;
  const scrollLeft = scroller?.scrollLeft || 0;
  render();
  const newScroller = document.querySelector(".workweek-vertical-scroll");
  if (newScroller) {
    newScroller.scrollTop = scrollTop;
    newScroller.scrollLeft = scrollLeft;
  }
  document.querySelector(`[data-agenda-resize-edge="${edge}"][data-agenda-resize-index="${index}"]`)?.focus({ preventScroll: true });
  toast(`Gebeurtenis aangepast naar ${startTime}–${endTime}.`);
  return true;
}

document.addEventListener("pointerdown", (event) => {
  const handle = event.target.closest(".agenda-event-resize-handle");
  if (!handle || event.button !== 0 || agendaEventResize) return;
  const eventElement = handle.closest(".workweek-agenda-event");
  const parentCell = eventElement?.closest(".workweek-cell");
  const index = Number(handle.dataset.agendaResizeIndex);
  const item = agendaItems[index];
  if (!eventElement || !parentCell || !item) return;

  event.preventDefault();
  event.stopPropagation();
  const startMinute = minutesForTime(item.time);
  const endMinute = minutesForTime(agendaItemEndTime(item));
  agendaEventResize = {
    pointerId: event.pointerId,
    handle,
    eventElement,
    parentCell,
    index,
    edge: handle.dataset.agendaResizeEdge,
    startMinute,
    endMinute,
    nextStartMinute: startMinute,
    nextEndMinute: endMinute,
    originalStyle: eventElement.getAttribute("style"),
    originalDraggable: eventElement.getAttribute("draggable"),
  };
  eventElement.draggable = false;
  parentCell.classList.add("agenda-event-resize-active");
  handle.setPointerCapture(event.pointerId);
});

document.addEventListener("pointermove", (event) => {
  const resize = agendaEventResize;
  if (!resize || resize.pointerId !== event.pointerId) return;
  event.preventDefault();

  const pointerMinute = Math.round(agendaMinuteAtClientY(event.clientY) / 15) * 15;
  if (!Number.isFinite(pointerMinute)) return;
  if (resize.edge === "start") {
    resize.nextStartMinute = Math.max(0, Math.min(resize.endMinute - 15, pointerMinute));
  } else {
    resize.nextEndMinute = Math.max(resize.startMinute + 15, Math.min(24 * 60 - 15, pointerMinute));
  }

  const top = agendaClientYAtMinute(resize.nextStartMinute);
  const bottom = agendaClientYAtMinute(resize.nextEndMinute);
  if (!Number.isFinite(top) || !Number.isFinite(bottom)) return;
  const parentTop = resize.parentCell.getBoundingClientRect().top;
  resize.eventElement.style.top = `${top - parentTop}px`;
  resize.eventElement.style.height = `${Math.max(1, bottom - top)}px`;
  resize.eventElement.classList.add("agenda-event-resizing");
});

function finishAgendaEventResize(event, canceled = false) {
  const resize = agendaEventResize;
  if (!resize || resize.pointerId !== event.pointerId) return;
  agendaEventResize = null;
  resize.parentCell.classList.remove("agenda-event-resize-active");

  if (canceled || (resize.nextStartMinute === resize.startMinute && resize.nextEndMinute === resize.endMinute)) {
    if (resize.originalStyle === null) resize.eventElement.removeAttribute("style");
    else resize.eventElement.setAttribute("style", resize.originalStyle);
    if (resize.originalDraggable === null) resize.eventElement.removeAttribute("draggable");
    else resize.eventElement.setAttribute("draggable", resize.originalDraggable);
    resize.eventElement.classList.remove("agenda-event-resizing");
    return;
  }
  saveAgendaEventResize(resize.index, resize.nextStartMinute, resize.nextEndMinute, resize.edge);
}

document.addEventListener("pointerup", (event) => finishAgendaEventResize(event));
document.addEventListener("pointercancel", (event) => finishAgendaEventResize(event, true));

document.addEventListener("keydown", (event) => {
  const handle = event.target.closest(".agenda-event-resize-handle");
  if (!handle || !["ArrowUp", "ArrowDown"].includes(event.key)) return;
  const item = agendaItems[Number(handle.dataset.agendaResizeIndex)];
  if (!item) return;

  event.preventDefault();
  event.stopPropagation();
  const delta = event.key === "ArrowUp" ? -15 : 15;
  const start = minutesForTime(item.time);
  const end = minutesForTime(agendaItemEndTime(item));
  const nextStart = handle.dataset.agendaResizeEdge === "start"
    ? Math.max(0, Math.min(end - 15, start + delta))
    : start;
  const nextEnd = handle.dataset.agendaResizeEdge === "end"
    ? Math.max(start + 15, Math.min(24 * 60 - 15, end + delta))
    : end;
  saveAgendaEventResize(Number(handle.dataset.agendaResizeIndex), nextStart, nextEnd, handle.dataset.agendaResizeEdge);
});

document.addEventListener("dragstart", (event) => {
  if (agendaEventResize || event.target.closest(".agenda-event-resize-handle")) {
    event.preventDefault();
    return;
  }
  const todo = event.target.closest("[data-todo-drag]");
  const agendaTask = event.target.closest("[data-agenda-drag-task]");
  const agendaEvent = event.target.closest("[data-agenda-drag-event]");
  if (todo && !todo.classList.contains("done")) {
    event.dataTransfer.setData("application/x-agora-todo", todo.dataset.todoDrag);
    event.dataTransfer.effectAllowed = "move";
    todo.classList.add("dragging");
    todoDragActive = true;
    document.querySelector(".todo-panel")?.classList.add("todo-drag-active");
    const trash = document.querySelector("[data-todo-trash]");
    if (trash) trash.hidden = false;
  } else if (agendaTask) {
    event.dataTransfer.setData("application/x-agora-agenda-task", JSON.stringify({
      date: agendaTask.dataset.date,
      time: agendaTask.dataset.time,
      index: Number(agendaTask.dataset.agendaDragTask),
    }));
    event.dataTransfer.effectAllowed = "move";
    agendaTask.classList.add("dragging");
    todoDragActive = true;
    document.querySelector(".todo-panel")?.classList.add("todo-drag-active");
    const trash = document.querySelector("[data-todo-trash]");
    if (trash) trash.hidden = false;
  } else if (agendaEvent) {
    event.dataTransfer.setData("application/x-agora-agenda-event", agendaEvent.dataset.agendaDragEvent);
    event.dataTransfer.effectAllowed = "move";
    agendaEvent.classList.add("dragging");
  }
});

document.addEventListener("dragend", (event) => {
  event.target.closest("[draggable='true']")?.classList.remove("dragging");
  document.querySelectorAll(".drop-target").forEach((target) => target.classList.remove("drop-target"));
  todoDragActive = false;
  document.querySelector(".todo-panel")?.classList.remove("todo-drag-active", "trash-drop-target");
  const trash = document.querySelector("[data-todo-trash]");
  if (trash) trash.hidden = true;
});

function agendaDropTargetAtPoint(event) {
  const workweek = event.target.closest(".workweek-calendar");
  if (workweek) {
    const cell = [...workweek.querySelectorAll(".workweek-cell[data-agenda-drop-target]")]
      .find((target) => {
        const bounds = target.getBoundingClientRect();
        return event.clientX >= bounds.left && event.clientX < bounds.right
          && event.clientY >= bounds.top && event.clientY < bounds.bottom;
      });
    if (cell) return cell;
  }
  return event.target.closest(".workweek-cell[data-agenda-drop-target]") || event.target.closest("[data-agenda-drop-target]");
}

document.addEventListener("dragover", (event) => {
  const agendaTarget = agendaDropTargetAtPoint(event);
  const todoTarget = event.target.closest("[data-todo-drop]");
  const trashTarget = event.target.closest("[data-todo-trash]");
  const agendaDrag = event.dataTransfer.types.includes("application/x-agora-agenda-task");
  const todoDrag = event.dataTransfer.types.includes("application/x-agora-todo");
  const eventDrag = event.dataTransfer.types.includes("application/x-agora-agenda-event");
  if (trashTarget && (agendaDrag || todoDrag)) {
    event.preventDefault();
    event.dataTransfer.dropEffect = "move";
    trashTarget.classList.add("drop-target");
  } else if (agendaTarget && (agendaDrag || todoDrag || eventDrag)) {
    event.preventDefault();
    event.dataTransfer.dropEffect = "move";
    agendaTarget.classList.add("drop-target");
  } else if (todoTarget && agendaDrag) {
    event.preventDefault();
    event.dataTransfer.dropEffect = "move";
    todoTarget.classList.add("drop-target");
  }
});

document.addEventListener("dragleave", (event) => {
  const target = event.target.closest(".drop-target");
  if (target && !target.contains(event.relatedTarget)) target.classList.remove("drop-target");
});

document.addEventListener("drop", (event) => {
  const agendaTarget = agendaDropTargetAtPoint(event);
  const todoTarget = event.target.closest("[data-todo-drop]");
  const trashTarget = event.target.closest("[data-todo-trash]");
  if (trashTarget && event.dataTransfer.types.includes("application/x-agora-todo")) {
    event.preventDefault();
    const todoId = event.dataTransfer.getData("application/x-agora-todo");
    const count = todos.length;
    todos = todos.filter((item) => item.id !== todoId);
    if (todos.length === count) return;
    save("agora-todos", todos);
    render();
    toast("To-do verwijderd.");
    return;
  }
  if (trashTarget && event.dataTransfer.types.includes("application/x-agora-agenda-task")) {
    event.preventDefault();
    const source = JSON.parse(event.dataTransfer.getData("application/x-agora-agenda-task"));
    const sourceSlot = agendaSlots.find((slot) => slot.date === source.date && slot.time === source.time);
    const [task] = sourceSlot?.tasks.splice(source.index, 1) || [];
    if (!task) return;
    if (task.todoId) todos = todos.filter((todo) => todo.id !== task.todoId);
    save("agora-agenda-slots", agendaSlots);
    save("agora-todos", todos);
    render();
    toast("Taak uit de agenda verwijderd.");
    return;
  }
  if (agendaTarget && event.dataTransfer.types.includes("application/x-agora-todo")) {
    event.preventDefault();
    const todo = todos.find((item) => item.id === event.dataTransfer.getData("application/x-agora-todo"));
    if (!todo || todo.done) return;
    addAgendaSlotTask(agendaTarget.dataset.agendaDropTarget, agendaTarget.dataset.dropTime, todo.text, todo.id, todo.private);
    todo.done = true;
    save("agora-todos", todos);
    render();
    toast("Taak ingepland en afgevinkt bij Mijn to-do's.");
    return;
  }
  if (agendaTarget && event.dataTransfer.types.includes("application/x-agora-agenda-task")) {
    event.preventDefault();
    const source = JSON.parse(event.dataTransfer.getData("application/x-agora-agenda-task"));
    const sourceSlot = agendaSlots.find((slot) => slot.date === source.date && slot.time === source.time);
    const task = sourceSlot?.tasks[source.index];
    if (!task || (source.date === agendaTarget.dataset.agendaDropTarget && source.time === agendaTarget.dataset.dropTime)) return;
    sourceSlot.tasks.splice(source.index, 1);
    getAgendaSlot(agendaTarget.dataset.agendaDropTarget, agendaTarget.dataset.dropTime).tasks.push(task);
    save("agora-agenda-slots", agendaSlots);
    render();
    toast("Taak naar een ander agendamoment verplaatst.");
    return;
  }
  if (agendaTarget && event.dataTransfer.types.includes("application/x-agora-agenda-event")) {
    event.preventDefault();
    const index = Number(event.dataTransfer.getData("application/x-agora-agenda-event"));
    const item = agendaItems[index];
    const date = agendaTarget.dataset.agendaDropTarget;
    const time = agendaTarget.dataset.dropTime;
    if (!item || (item.date === date && item.time === time)) return;
    if (item.type === "Workshop" && !confirmForCurrentUser(`Weet je zeker dat je de workshop "${item.title}" wilt verplaatsen?`)) {
      toast("De workshop is niet verplaatst.");
      return;
    }
    const [movedItem] = agendaItems.splice(index, 1);
    const duration = minutesForTime(agendaItemEndTime(movedItem)) - minutesForTime(movedItem.time);
    movedItem.date = date;
    movedItem.time = time;
    movedItem.endTime = timeForMinutes(minutesForTime(time) + duration);
    agendaItems.push(movedItem);
    if (isWorkday(item.date) && !agendaItems.some((agendaItem) => agendaItem.date === item.date && agendaItem.time === item.time)) {
      getAgendaSlot(item.date, item.time);
      save("agora-agenda-slots", agendaSlots);
    }
    save("agora-agenda", agendaItems);
    render();
    toast("Agenda-item naar een ander moment verplaatst.");
    return;
  }
  if (todoTarget && event.dataTransfer.types.includes("application/x-agora-agenda-task")) {
    event.preventDefault();
    const source = JSON.parse(event.dataTransfer.getData("application/x-agora-agenda-task"));
    const sourceSlot = agendaSlots.find((slot) => slot.date === source.date && slot.time === source.time);
    const [task] = sourceSlot?.tasks.splice(source.index, 1) || [];
    if (!task) return;
    const matchingTodos = todos.filter((item) => item.id === task.todoId || item.text === task.text);
    const todo = matchingTodos[0];
    if (todo) {
      todo.done = false;
      todo.private = Boolean(task.private);
      todos = todos.filter((item) => item.id === todo.id || item.text !== task.text);
    } else {
      todos.push({ id: `todo-${Date.now()}`, text: task.text, done: false, private: Boolean(task.private) });
    }
    save("agora-agenda-slots", agendaSlots);
    save("agora-todos", todos);
    render();
    toast("Taak teruggezet in Mijn to-do's.");
  }
});

document.addEventListener("input", (event) => {
  if (event.target.id === "challengeSearch") {
    const query = event.target.value.trim().toLowerCase();
    document.querySelectorAll(".challenge-card").forEach((card) => {
      card.hidden = !card.dataset.search.includes(query);
    });
  }
});

document.addEventListener("click", (event) => {
  const filter = event.target.closest("[data-filter]");
  if (filter) {
    activeFilter = filter.dataset.filter;
    render();
  }
});

menuToggle.addEventListener("click", () => {
  const collapsed = appShell.classList.toggle("sidebar-collapsed");
  localStorage.setItem("agora-sidebar-collapsed", String(collapsed));
  syncNavigationMenu();
});
assistantToggle.addEventListener("click", () => {
  const opening = assistantPanel.hidden;
  assistantPanel.hidden = !opening;
  assistantToggle.setAttribute("aria-expanded", String(opening));
  syncAssistantToggleLabel();
  if (opening) {
    addAssistantGreeting();
    syncAssistantWidget();
    if (!assistantInput.disabled) assistantInput.focus({ preventScroll: true });
    else assistantPanel.querySelector('[data-action="assistant-personalize"]').focus({ preventScroll: true });
  }
});
mobileMenuToggle.addEventListener("click", () => {
  const opening = !sidebar.classList.contains("open");
  sidebar.classList.toggle("open", opening);
  syncNavigationMenu();
  if (opening) sidebar.querySelector(".nav-link.active")?.focus({ preventScroll: true });
  else mobileMenuToggle.focus({ preventScroll: true });
});
sidebarClose.addEventListener("click", () => {
  sidebar.classList.remove("open");
  syncNavigationMenu();
  mobileMenuToggle.focus({ preventScroll: true });
});
sidebarBackdrop.addEventListener("click", () => {
  sidebar.classList.remove("open");
  syncNavigationMenu();
  mobileMenuToggle.focus({ preventScroll: true });
});
window.addEventListener("resize", () => {
  if (!window.matchMedia("(max-width: 760px)").matches) sidebar.classList.remove("open");
  syncNavigationMenu();
});
document.addEventListener("keydown", (event) => {
  if (event.key !== "Escape" || !sidebar.classList.contains("open")) return;
  sidebar.classList.remove("open");
  syncNavigationMenu();
  mobileMenuToggle.focus({ preventScroll: true });
});
themeToggle.addEventListener("click", () => {
  const theme = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
  localStorage.setItem("agora-theme", theme);
  setTheme(theme);
});
demoProfileSelect.addEventListener("change", () => {
  const selectedProfile = findDemoProfile(demoProfileSelect.value);
  localStorage.setItem("agora-demo-profile", selectedProfile.id);
  powerPagesAccess = {
    ...powerPagesAccess,
    role: selectedProfile.role,
    displayName: selectedProfile.name,
    userName: selectedProfile.id,
    firstName: selectedProfile.firstName,
    lastName: selectedProfile.lastName,
    salutation: selectedProfile.salutation,
    grade: selectedProfile.grade,
  };
  window.location.reload();
});
document.addEventListener("keydown", (event) => {
  if (event.key !== "Escape" || !focusPanelOpen || modalRoot.querySelector('[role="dialog"]')) return;
  event.preventDefault();
  setFocusPanelOpen(false, true);
});
document.addEventListener("keydown", (event) => {
  if (event.key !== "Escape" || assistantPanel.hidden || modalRoot.querySelector('[role="dialog"]')) return;
  assistantPanel.hidden = true;
  assistantToggle.setAttribute("aria-expanded", "false");
syncAssistantToggleLabel();
  assistantToggle.focus({ preventScroll: true });
});
document.addEventListener("keydown", (event) => {
  const dialog = modalRoot.querySelector('[role="dialog"]');
  if (!dialog) return;
  if (event.key === "Enter" && event.target.matches("#challenge-wizard-members")) {
    event.preventDefault();
    const matches = challengeStudentSuggestions(event.target.value);
    if (matches.length === 1) event.target.value = matches[0].name;
    if (matches.length > 1) {
      modalRoot.querySelector("#challenge-members-status").textContent = "Kies een leerling uit de suggesties.";
      return;
    }
    addChallengeParticipant();
    return;
  }
  if (event.key === "Escape") {
    event.preventDefault();
    closeModal();
    return;
  }
  if (event.key !== "Tab") return;
  const focusable = [...dialog.querySelectorAll('a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])')]
    .filter((element) => !element.closest("[hidden]") && element.getClientRects().length);
  if (!focusable.length) {
    event.preventDefault();
    dialog.focus();
    return;
  }
  const first = focusable[0];
  const last = focusable[focusable.length - 1];
  if (event.shiftKey && (document.activeElement === first || !dialog.contains(document.activeElement))) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && (document.activeElement === last || !dialog.contains(document.activeElement))) {
    event.preventDefault();
    first.focus();
  }
});

async function initializeApp() {
  if (appInitializationPromise) return appInitializationPromise;
  appInitializationPromise = (async () => {
    powerPagesAccess = await initializePowerPagesAccess();
    if (powerPagesAccess.mode === "demo") {
      const storedProfileId = localStorage.getItem("agora-demo-profile");
      if (storedProfileId) {
        const selectedProfile = findDemoProfile(storedProfileId);
        powerPagesAccess = {
          ...powerPagesAccess,
          status: "ready",
          role: selectedProfile.role,
          displayName: selectedProfile.name,
          userName: selectedProfile.id,
          firstName: selectedProfile.firstName,
          lastName: selectedProfile.lastName,
          salutation: selectedProfile.salutation,
          grade: selectedProfile.grade,
        };
      } else {
        powerPagesAccess = {
          ...powerPagesAccess,
          status: "ready",
          role: "demo",
          displayName: "Kies een profiel",
          userName: "",
        };
      }
    }
    syncProfileLogin(powerPagesAccess);
    syncWorkshopAgendaFromSignups();
    syncDemoVersionNotice();
    syncAssistantWidget();
    render();
    window.setInterval(refreshFocusWidget, 1000);
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "visible") refreshFocusWidget();
    });
  })();
  return appInitializationPromise;
}

initializeApp();

})(window.Agora = window.Agora || {});
