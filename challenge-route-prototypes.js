(function () {
"use strict";

const selections = {
  art: ["artistiek"],
  science: ["wetenschappelijk"],
  "art-science": ["artistiek", "wetenschappelijk"],
};
const phases = window.Agora.CHALLENGE_PHASES;
const resolveLandscape = window.Agora.resolveChallengeRouteLandscape;
const worldSelect = document.querySelector("#prototypeWorld");
const ageSelect = document.querySelector("#prototypeAge");
const view = document.querySelector("#prototypeView");
const empty = document.querySelector("#prototypeEmpty");
const map = document.querySelector("#prototypeMap");
const art = document.querySelector("#prototypeArt");
const worldLayers = document.querySelector("#prototypeWorldLayers");
const pathLayer = document.querySelector("#prototypePathLayer");
const imageError = document.querySelector("#prototypeImageError");
const routeStops = document.querySelector("#routeStops");
const phaseList = document.querySelector("#phaseList");
const routeFrame = document.querySelector(".route-scroll");
let selectedPhase = 1;
let currentDesign = null;

function positionMap() {
  if (!currentDesign) return;
  const { stops } = currentDesign.path;
  const { width, height } = currentDesign.canvas;
  const stopSize = window.matchMedia("(max-width: 900px)").matches ? 28 : 40;
  let minimumWidth = 0;
  stops.forEach(([x, y], index) => {
    stops.slice(index + 1).forEach(([otherX, otherY]) => {
      const separation = Math.max(Math.abs(x - otherX), Math.abs(y - otherY) * height / width) / 100;
      minimumWidth = Math.max(minimumWidth, (stopSize + 2) / separation);
    });
  });
  map.style.setProperty("--minimum-width", `${Math.ceil(minimumWidth)}px`);
  const mapWidth = map.getBoundingClientRect().width;
  const frameWidth = routeFrame.clientWidth;
  const xs = stops.map(([x]) => x);
  const center = (Math.min(...xs) + Math.max(...xs)) / 200;
  const left = Math.max(frameWidth - mapWidth, Math.min(0, frameWidth / 2 - mapWidth * center));
  map.style.left = `${left}px`;
}

function choosePhase(id) {
  const phase = phases.find((item) => item.id === id);
  selectedPhase = id;
  document.querySelector("#prototypePhaseName").textContent = `${phase.id}. ${phase.name}`;
  document.querySelector("#prototypeNextAction").textContent = phase.action;
  document.querySelectorAll("[data-phase]").forEach((button) => {
    button.setAttribute("aria-pressed", String(Number(button.dataset.phase) === id));
  });
  map.style.setProperty("--light", String((id - 1) * 0.008));
}

function renderDesign() {
  let design;
  try {
    design = ageSelect.value ? resolveLandscape(ageSelect.value, selections[worldSelect.value]) : null;
  } catch (error) {
    if (!(error instanceof TypeError || error instanceof RangeError)) throw error;
    currentDesign = null;
    view.hidden = true;
    empty.hidden = false;
    empty.querySelector("h2").textContent = "Ontwerp kan niet worden weergegeven";
    empty.querySelector("p").textContent = error.message;
    console.error(error);
    return;
  }
  currentDesign = design?.available ? design : null;
  view.hidden = !currentDesign;
  empty.hidden = Boolean(currentDesign);
  if (!design) {
    empty.querySelector("h2").textContent = "Kies eerst een ontwerp";
    empty.querySelector("p").textContent = "Het leerjaar is niet bekend. Kies hierboven zelf welke wereld je wilt bekijken.";
    return;
  }
  if (!currentDesign) {
    empty.querySelector("h2").textContent = "Ontwerp nog niet beschikbaar";
    empty.querySelector("p").textContent = "Voor deze combinatie zijn nog geen passende afbeeldingen beschikbaar.";
    return;
  }

  document.querySelector("#prototypeViewTitle").textContent =
    `${worldSelect.selectedOptions[0].textContent} · ${ageSelect.selectedOptions[0].textContent}`;
  map.style.setProperty("--ratio", `${design.canvas.width} / ${design.canvas.height}`);
  map.style.setProperty("--avatar-x", `${design.path.stops[0][0]}%`);
  map.style.setProperty("--avatar-y", `${design.path.stops[0][1]}%`);
  art.alt = design.base.alt;
  imageError.hidden = true;
  art.src = design.base.src;
  worldLayers.replaceChildren(...design.worldLayers.map((src) => createImageLayer(src, design)));
  pathLayer.replaceChildren(...(design.path.image ? [createImageLayer(design.path.image, design)] : []));
  if (design.source === "modular") checkImageDimensions(art, design);
  routeStops.replaceChildren();
  phaseList.replaceChildren();
  phases.forEach((phase, index) => {
    const marker = document.createElement("button");
    marker.type = "button";
    marker.className = "route-stop";
    marker.dataset.phase = phase.id;
    marker.style.setProperty("--x", `${design.path.stops[index][0]}%`);
    marker.style.setProperty("--y", `${design.path.stops[index][1]}%`);
    marker.textContent = phase.id;
    marker.setAttribute("aria-label", `Bekijk fase ${phase.id}: ${phase.name}`);
    marker.addEventListener("click", () => choosePhase(phase.id));
    routeStops.append(marker);

    const item = document.createElement("li");
    const button = document.createElement("button");
    button.type = "button";
    button.dataset.phase = phase.id;
    button.textContent = `${phase.id}. ${phase.name}`;
    button.addEventListener("click", () => choosePhase(phase.id));
    item.append(button);
    phaseList.append(item);
  });
  positionMap();
  choosePhase(selectedPhase);
}

function reportImageError(message) {
  imageError.textContent = message;
  imageError.hidden = false;
}

function checkImageDimensions(image, design) {
  const check = () => {
    if (currentDesign !== design) return;
    if (image.naturalWidth !== design.canvas.width || image.naturalHeight !== design.canvas.height) {
      reportImageError("Een afbeeldingslaag heeft niet de afgesproken afmetingen. Controleer de lagen van dit ontwerp.");
    }
  };
  if (image.complete && image.naturalWidth) check();
  else image.addEventListener("load", check, { once: true });
}

function createImageLayer(src, design) {
  const image = document.createElement("img");
  image.className = "route-image-layer";
  image.alt = "";
  image.addEventListener("error", () => {
    if (currentDesign === design) reportImageError("Een afbeeldingslaag kon niet worden geladen. Controleer de lagen van dit ontwerp.");
  });
  checkImageDimensions(image, design);
  image.src = src;
  return image;
}

art.addEventListener("error", () => {
  reportImageError("De afbeelding kon niet worden geladen. Controleer de afbeeldingen van dit ontwerp.");
});
worldSelect.addEventListener("change", renderDesign);
ageSelect.addEventListener("change", renderDesign);
new ResizeObserver(positionMap).observe(routeFrame);
})();
