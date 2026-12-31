import test from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { loadClassicScripts } from "./test/classic-script-loader.mjs";

const { Agora, restore } = loadClassicScripts(["challenge-route-landscapes.js"]);
const { CHALLENGE_ROUTE_WORLDS: worlds, CHALLENGE_ROUTE_LANDSCAPES: catalog, resolveChallengeRouteLandscape: resolve } = Agora;
restore();

const originalStops = {
  young: {
    artistiek: [[53, 94], [62, 90], [61, 79], [54, 77], [47, 73], [42, 67], [47, 63], [44, 54]],
    wetenschappelijk: [[69, 95], [64, 91], [59, 87], [54, 83], [49, 79], [44, 76], [39, 72], [33, 69]],
    "artistiek+wetenschappelijk": [[64, 94], [58, 88], [53, 80], [51, 70], [57, 67], [65, 63], [72, 58], [67, 52]],
  },
  older: {
    artistiek: [[45, 94], [55, 86], [65, 80], [65, 73], [52, 64], [59, 59], [49, 54], [39, 50]],
    wetenschappelijk: [[43, 94], [49, 86], [55, 78], [49, 70], [52, 63], [48, 57], [55, 51], [48, 46]],
    "artistiek+wetenschappelijk": [[50, 94], [44, 89], [38, 81], [40, 72], [48, 69], [57, 65], [65, 61], [59, 55]],
  },
};

function modularCatalog(style, availableWorlds = worlds) {
  return {
    complete: catalog.complete,
    modular: {
      [style]: {
        canvas: { width: 1200, height: 800 },
        base: { src: "backgrounds/basis.png", alt: "Voorbeeldlandschap" },
        worldLayers: Object.fromEntries(availableWorlds.map((world) => [world, `backgrounds/${world}.png`])),
        path: { image: "backgrounds/pad.png", stops: originalStops.young.artistiek },
      },
    },
  };
}

test("keeps all six complete landscapes and their original stop coordinates", () => {
  for (const style of ["young", "older"]) {
    for (const [key, stops] of Object.entries(originalStops[style])) {
      const landscape = resolve(style, key.split("+").reverse());
      assert.equal(landscape.source, "complete");
      assert.deepEqual(landscape.path.stops, stops);
      assert.deepEqual(landscape.worldLayers, []);
      assert.ok(existsSync(new URL(landscape.base.src, import.meta.url)), landscape.base.src);
    }
  }
});

test("composes any selection of the five worlds in a stable order for both styles", () => {
  for (const style of ["young", "older"]) {
    const config = modularCatalog(style);
    for (let mask = 1; mask < 32; mask++) {
      const selection = worlds.filter((_, index) => mask & (1 << index));
      const landscape = resolve(style, [...selection].reverse(), config);
      assert.equal(landscape.source, "modular");
      assert.deepEqual(landscape.worldLayers, selection.map((world) => `backgrounds/${world}.png`));
      assert.equal(landscape.path.image, "backgrounds/pad.png");
    }
  }
});

test("uses an exact complete fallback rather than a partial or unrelated composition", () => {
  const config = modularCatalog("young", ["artistiek"]);
  const fallback = resolve("young", ["wetenschappelijk", "artistiek"], config);
  assert.equal(fallback.source, "complete");
  assert.match(fallback.base.src, /Artistiek \+ Wetenschappelijk/);
  const unavailable = resolve("young", ["artistiek", "spiritueel"], config);
  assert.equal(unavailable.available, false);
  assert.deepEqual(unavailable.worlds, ["artistiek", "spiritueel"]);
});

test("rejects invalid selections and misconfigured or external image layers", () => {
  assert.throws(() => resolve("unknown", ["artistiek"]), RangeError);
  assert.throws(() => resolve("young", []), TypeError);
  assert.throws(() => resolve("young", ["artistiek", "artistiek"]), TypeError);
  assert.throws(() => resolve("young", ["onbekend"]), TypeError);
  const config = modularCatalog("young");
  config.modular.young.worldLayers.artistiek = "https://example.invalid/layer.png";
  assert.throws(() => resolve("young", ["artistiek"], config), TypeError);
  config.modular.young.worldLayers.artistiek = "backgrounds/artistiek.png";
  config.modular.young.path = { stops: [[50, 50]] };
  assert.throws(() => resolve("young", ["artistiek"], config), TypeError);
});
