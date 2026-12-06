"use strict";

const { BAREME_MENTIONS, SEUIL_ADMISSION } = require("../config/constants");

function moyenneMatiere(notes) {
  if (!Array.isArray(notes) || notes.length === 0) return null;
  const total = notes.reduce((somme, note) => {
    const valeur = typeof note === "number" ? note : Number(note.valeur);
    return somme + valeur;
  }, 0);
  return total / notes.length;
}

function moyenneGenerale(matieres) {
  if (!Array.isArray(matieres) || matieres.length === 0) return null;
  const denominateur = matieres.reduce((somme, matiere) => somme + Number(matiere.coefficient), 0);
  if (denominateur <= 0) return null;
  const numerateur = matieres.reduce(
    (somme, matiere) => somme + Number(matiere.moyenne) * Number(matiere.coefficient),
    0
  );
  return numerateur / denominateur;
}

function mention(moyenne) {
  if (moyenne === null || moyenne === undefined || Number.isNaN(Number(moyenne))) return null;
  const bareme = BAREME_MENTIONS.find((regle) => Number(moyenne) >= regle.seuil);
  return bareme ? bareme.mention : null;
}

function statut(moyenne) {
  if (moyenne === null || moyenne === undefined || Number.isNaN(Number(moyenne))) return null;
  return Number(moyenne) >= SEUIL_ADMISSION ? "admis" : "ajourné";
}

function arrondirDeuxDecimales(valeur) {
  if (valeur === null || valeur === undefined) return null;
  return Number(Number(valeur).toFixed(2));
}

module.exports = { moyenneMatiere, moyenneGenerale, mention, statut, arrondirDeuxDecimales };
