"use strict";

const TYPES_NOTE = Object.freeze(["DS", "EXAMEN", "TP"]);
const TYPES_CONTRAT = Object.freeze(["maitre_assistant", "vacataire", "contractuel"]);
const FILIERES_INITIALES = Object.freeze([
  "Informatique de gestion",
  "Gestion des entreprises",
  "Comptabilité et finance",
  "Marketing et communication",
  "Ressources humaines",
  "Logistique et transport",
  "Sciences économiques"
]);

// Barème modifiable selon les règles de l'établissement.
const BAREME_MENTIONS = Object.freeze([
  { seuil: 16, mention: "très bien" },
  { seuil: 14, mention: "bien" },
  { seuil: 12, mention: "assez bien" },
  { seuil: 10, mention: "passable" }
]);

const SEUIL_ADMISSION = 10;

module.exports = { TYPES_NOTE, TYPES_CONTRAT, FILIERES_INITIALES, BAREME_MENTIONS, SEUIL_ADMISSION };
