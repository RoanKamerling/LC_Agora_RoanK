(function (Agora) {
"use strict";

const CHALLENGE_ROUTE_WORLDS = Object.freeze([
  "artistiek",
  "sociaal-ethisch",
  "maatschappelijk",
  "spiritueel",
  "wetenschappelijk",
]);

const directory = "backgrounds/Challenge-achtergronden/";
const CHALLENGE_ROUTE_LANDSCAPES = {
  modular: { young: null, older: null },
  complete: {
    young: {
      artistiek: {
        canvas: { width: 2483, height: 1080 },
        base: { src: `${directory}Artistiek · LJ 1–2.png`, alt: "Een pad langs een schildersezel en gitaar, door een zonnig bos naar een huisje." },
        path: { image: null, stops: [[53, 94], [62, 90], [61, 79], [54, 77], [47, 73], [42, 67], [47, 63], [44, 54]] },
      },
      wetenschappelijk: {
        canvas: { width: 2521, height: 1010 },
        base: { src: `${directory}Wetenschappelijk · LJ 1–2.png`, alt: "Een pad bij een kas en telescoop, met een sterrenwacht in de verte." },
        path: { image: null, stops: [[69, 95], [64, 91], [59, 87], [54, 83], [49, 79], [44, 76], [39, 72], [33, 69]] },
      },
      "artistiek+wetenschappelijk": {
        canvas: { width: 2424, height: 1080 },
        base: { src: `${directory}Artistiek + Wetenschappelijk · LJ 1–2.png`, alt: "Een kronkelend pad langs een boomhut en telescoop naar een kas, tussen bloemen en water." },
        path: { image: null, stops: [[64, 94], [58, 88], [53, 80], [51, 70], [57, 67], [65, 63], [72, 58], [67, 52]] },
      },
    },
    older: {
      artistiek: {
        canvas: { width: 1536, height: 1024 },
        base: { src: `${directory}Artistiek · LJ 3–6.png`, alt: "Een schildersezel en gitaar naast een slingerend pad, met bergen, watervallen en een kasteel." },
        path: { image: null, stops: [[45, 94], [55, 86], [65, 80], [65, 73], [52, 64], [59, 59], [49, 54], [39, 50]] },
      },
      wetenschappelijk: {
        canvas: { width: 1536, height: 1024 },
        base: { src: `${directory}Wetenschappelijk · LJ 3–6.png`, alt: "Een pad langs onderzoeksinstrumenten, door een berglandschap naar een sterrenwacht." },
        path: { image: null, stops: [[43, 94], [49, 86], [55, 78], [49, 70], [52, 63], [48, 57], [55, 51], [48, 46]] },
      },
      "artistiek+wetenschappelijk": {
        canvas: { width: 2424, height: 1080 },
        base: { src: `${directory}Artistiek + Wetenschappelijk · LJ 3–6.png`, alt: "Een slingerend pad naar een sterrenwacht met gekleurde ramen, tussen bergen en watervallen." },
        path: { image: null, stops: [[50, 94], [44, 89], [38, 81], [40, 72], [48, 69], [57, 65], [65, 61], [59, 55]] },
      },
    },
  },
};

function validateLandscape(landscape) {
  const { canvas, base, path, worldLayers } = landscape;
  const localAsset = (src) => typeof src === "string" && src.startsWith("backgrounds/") &&
    !src.split("/").includes("..") && !src.includes("\\");
  if (!Number.isSafeInteger(canvas?.width) || canvas.width <= 0 ||
      !Number.isSafeInteger(canvas?.height) || canvas.height <= 0 ||
      !localAsset(base?.src) || typeof base.alt !== "string" || !base.alt.trim() ||
      !Array.isArray(path?.stops) || path.stops.length !== 8 ||
      path.stops.some((stop) => !Array.isArray(stop) || stop.length !== 2 ||
        stop.some((value) => !Number.isFinite(value) || value < 0 || value > 100)) ||
      new Set(path.stops.map((stop) => stop.join(","))).size !== 8 ||
      !worldLayers.every(localAsset) ||
      (path.image !== null && path.image !== undefined && !localAsset(path.image))) {
    throw new TypeError("Ongeldige landschapscatalogus: controleer beeldvlak, lokale assets en acht halteposities.");
  }
  return landscape;
}

function resolveChallengeRouteLandscape(style, selectedWorlds, catalog = CHALLENGE_ROUTE_LANDSCAPES) {
  if (!["young", "older"].includes(style)) throw new RangeError("Onbekende leerjaarstijl.");
  if (!Array.isArray(selectedWorlds) || selectedWorlds.length === 0 ||
      selectedWorlds.some((world) => !CHALLENGE_ROUTE_WORLDS.includes(world)) ||
      new Set(selectedWorlds).size !== selectedWorlds.length) {
    throw new TypeError("Kies één of meer verschillende, bekende Agora-werelden.");
  }
  const worlds = CHALLENGE_ROUTE_WORLDS.filter((world) => selectedWorlds.includes(world));
  const modular = catalog.modular[style];
  if (modular?.base && modular.path && worlds.every((world) => modular.worldLayers?.[world])) {
    return validateLandscape({
      available: true,
      source: "modular",
      canvas: modular.canvas,
      base: modular.base,
      worldLayers: worlds.map((world) => modular.worldLayers[world]),
      path: modular.path,
    });
  }
  const complete = catalog.complete[style][worlds.join("+")];
  if (!complete) return { available: false, worlds };
  return validateLandscape({ available: true, source: "complete", ...complete, worldLayers: [] });
}

Object.assign(Agora, {
  CHALLENGE_ROUTE_WORLDS,
  CHALLENGE_ROUTE_LANDSCAPES,
  resolveChallengeRouteLandscape,
});
})(window.Agora = window.Agora || {});
