(function (Agora) {
"use strict";
const demoProfiles = Object.freeze([
  Object.freeze({ id: "berend-botje", name: "Berend Botje", firstName: "Berend", lastName: "Botje", role: "admin", salutation: "meneer" }),
  Object.freeze({ id: "jan-jansen", name: "Jan Jansen", firstName: "Jan", lastName: "Jansen", role: "coach", salutation: "meneer" }),
  Object.freeze({ id: "lies-lensen", name: "Lies Lensen", firstName: "Lies", lastName: "Lensen", role: "coach", salutation: "mevrouw" }),
  Object.freeze({ id: "joosje-joppen", name: "Joosje Joppen", firstName: "Joosje", lastName: "Joppen", role: "coach", salutation: "mevrouw" }),
  Object.freeze({ id: "dana", name: "Dana", firstName: "Dana", role: "student" }),
  Object.freeze({ id: "joost", name: "Joost", firstName: "Joost", role: "student" }),
  Object.freeze({ id: "chelsey", name: "Chelsey", firstName: "Chelsey", role: "student" }),
  Object.freeze({ id: "dilaylah", name: "Dilaylah", firstName: "Dilaylah", role: "student" }),
  Object.freeze({ id: "destiny", name: "Destiny", firstName: "Destiny", role: "student" }),
]);

function findDemoProfile(profileId) {
  return demoProfiles.find((profile) => profile.id === profileId) || demoProfiles[4];
}

window.Agora = window.Agora || {};
Object.assign(window.Agora, { demoProfiles, findDemoProfile });


})(window.Agora = window.Agora || {});
