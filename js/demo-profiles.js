(function (Agora) {
"use strict";
const demoProfiles = Object.freeze([
  Object.freeze({ id: "berend-botje", name: "Berend Botje", firstName: "Berend", lastName: "Botje", role: "admin", salutation: "meneer", avatar: "🦊" }),
  Object.freeze({ id: "jan-jansen", name: "Jan Jansen", firstName: "Jan", lastName: "Jansen", role: "coach", coachGroup: "OB", salutation: "meneer", avatar: "🦉" }),
  Object.freeze({ id: "lies-lensen", name: "Lies Lensen", firstName: "Lies", lastName: "Lensen", role: "coach", coachGroup: "OB", salutation: "mevrouw", avatar: "🐝" }),
  Object.freeze({ id: "joosje-joppen", name: "Joosje Joppen", firstName: "Joosje", lastName: "Joppen", role: "coach", coachGroup: "BB", salutation: "mevrouw", avatar: "🐢" }),
  Object.freeze({ id: "dana", name: "Dana de Vries", firstName: "Dana", lastName: "de Vries", role: "coach", coachGroup: "BB", grade: 1, level: "VWO", salutation: "", avatar: "🌻" }),
  Object.freeze({ id: "joost", name: "Joost Bakker", firstName: "Joost", lastName: "Bakker", role: "student", grade: 2, level: "Mavo", avatar: "🦁" }),
  Object.freeze({ id: "chelsey", name: "Chelsey Jansen", firstName: "Chelsey", lastName: "Jansen", role: "student", grade: 3, level: "Mavo", avatar: "🐬" }),
  Object.freeze({ id: "dilaylah", name: "Dilaylah Smit", firstName: "Dilaylah", lastName: "Smit", role: "student", grade: 4, level: "HAVO", avatar: "🦋" }),
  Object.freeze({ id: "destiny", name: "Destiny Visser", firstName: "Destiny", lastName: "Visser", role: "student", grade: 5, level: "HAVO", avatar: "🐼" }),
]);

function findDemoProfile(profileId) {
  return demoProfiles.find((profile) => profile.id === profileId) || demoProfiles[4];
}

window.Agora = window.Agora || {};
Object.assign(window.Agora, { demoProfiles, findDemoProfile });


})(window.Agora = window.Agora || {});
