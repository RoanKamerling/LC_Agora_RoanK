(function (Agora) {
"use strict";
const powerPagesMessagingConfig = Object.freeze({
  contactEntitySet: "contacts",
  directTypeValue: "direct",
  groupTypeValue: "group",
  classTypeValue: "class",
  conversations: Object.freeze({
    entitySet: "",
    idColumn: "",
    nameColumn: "",
    typeColumn: "",
    creatorNavigation: "",
  }),
  participants: Object.freeze({
    entitySet: "",
    idColumn: "",
    conversationLookup: "",
    contactLookup: "",
    invitedByLookup: "",
    conversationNavigation: "",
    contactNavigation: "",
    invitedByNavigation: "",
  }),
  messages: Object.freeze({
    entitySet: "",
    idColumn: "",
    conversationLookup: "",
    senderLookup: "",
    bodyColumn: "",
    createdOnColumn: "",
    conversationNavigation: "",
    senderNavigation: "",
  }),
  directory: Object.freeze({
    entitySet: "",
    contactLookup: "",
    displayNameColumn: "",
    roleColumn: "",
  }),
});

window.Agora = window.Agora || {};
window.Agora.powerPagesMessagingConfig = powerPagesMessagingConfig;

})(window.Agora = window.Agora || {});
