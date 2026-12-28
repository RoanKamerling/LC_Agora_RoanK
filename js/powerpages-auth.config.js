(function (Agora) {
"use strict";
const powerPagesAuthConfig = Object.freeze({
  profileEntitySet: "",
  roleColumn: "",
  contactColumn: "",
  studentRoleValue: "Leerling",
  coachRoleValue: "Coach",
  adminRoleValue: "Beheerder",
});

window.Agora = window.Agora || {};
window.Agora.powerPagesAuthConfig = powerPagesAuthConfig;

})(window.Agora = window.Agora || {});
