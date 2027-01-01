import test from "node:test";
import assert from "node:assert/strict";
import { loadClassicScripts } from "./test/classic-script-loader.mjs";

const { Agora } = loadClassicScripts(["demo-profiles.js"]);
const { demoProfiles, findDemoProfile } = Agora;

test("provides the requested demo profile roles", () => {
  assert.equal(demoProfiles.length, 9);
  assert.deepEqual(demoProfiles.filter((profile) => profile.role === "admin").map((profile) => profile.name), ["Berend Botje"]);
  assert.deepEqual(demoProfiles.filter((profile) => profile.role === "coach").map((profile) => profile.name), ["Jan Jansen", "Lies Lensen", "Joosje Joppen", "Dana de Vries"]);
  assert.deepEqual(demoProfiles.filter((profile) => profile.role === "student").map((profile) => profile.name), ["Joost Bakker", "Chelsey Jansen", "Dilaylah Smit", "Destiny Visser"]);
});

test("falls back to a named learner profile for unknown demo selections", () => {
  assert.equal(findDemoProfile("unknown").name, "Dana de Vries");
  assert.equal(findDemoProfile("jan-jansen").role, "coach");
  assert.equal(findDemoProfile("berend-botje").role, "admin");
});

test("provides the requested learner year for each student profile", () => {
  assert.deepEqual(
    demoProfiles.filter((profile) => profile.role === "student").map((profile) => [profile.name, profile.grade]),
    [
      ["Joost Bakker", 2],
      ["Chelsey Jansen", 3],
      ["Dilaylah Smit", 4],
      ["Destiny Visser", 5],
    ],
  );
});

test("provides coach groups and student levels", () => {
  assert.deepEqual(demoProfiles.filter((profile) => profile.role === "coach").map((profile) => [profile.name, profile.coachGroup]), [
    ["Jan Jansen", "OB"], ["Lies Lensen", "OB"], ["Joosje Joppen", "BB"], ["Dana de Vries", "BB"],
  ]);
  assert.deepEqual(demoProfiles.filter((profile) => profile.role === "student").map((profile) => [profile.name, `${profile.grade} ${profile.level}`]), [
    ["Joost Bakker", "2 Mavo"], ["Chelsey Jansen", "3 Mavo"], ["Dilaylah Smit", "4 HAVO"], ["Destiny Visser", "5 HAVO"],
  ]);
  assert.deepEqual([findDemoProfile("dana").grade, findDemoProfile("dana").level], [1, "VWO"]);
});
