"use strict";

const AppError = require("./AppError");

function invalid(champ, message) {
  throw new AppError(400, "VALIDATION_ERROR", message, [{ champ, message }]);
}

function assertObject(value, description = "Les données reçues") {
  if (value === null || typeof value !== "object" || Array.isArray(value)) {
    invalid("requete", description + " doivent être fournies.");
  }
  return value;
}

function requiredText(value, champ, label, maxLength) {
  if (typeof value !== "string" || value.trim().length === 0) {
    invalid(champ, label + " est obligatoire.");
  }
  const texte = value.trim();
  if (texte.length > maxLength) {
    invalid(champ, label + " ne peut pas dépasser " + maxLength + " caractères.");
  }
  return texte;
}

function requiredEmail(value) {
  const email = requiredText(value, "email", "L'adresse e-mail", 254).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/u.test(email)) {
    invalid("email", "L'adresse e-mail doit être valide.");
  }
  return email;
}

function positiveId(value, label) {
  if (value === undefined || value === null || value === "") {
    invalid("id", label + " doit être un entier positif.");
  }
  const id = Number(value);
  if (!Number.isSafeInteger(id) || id < 1) {
    invalid("id", label + " doit être un entier positif.");
  }
  return id;
}

function positiveNumber(value, label) {
  if (value === undefined || value === null || value === "") {
    invalid("coefficient", label + " doit être strictement positif.");
  }
  const nombre = Number(value);
  if (!Number.isFinite(nombre) || nombre <= 0) {
    invalid("coefficient", label + " doit être strictement positif.");
  }
  return nombre;
}

function boundedNumber(value, label, min, max, decimalPlaces = 2) {
  if (value === undefined || value === null || value === "") {
    invalid("valeur", label + " doit être un nombre entre " + min + " et " + max + ".");
  }
  const nombre = Number(value);
  if (!Number.isFinite(nombre) || nombre < min || nombre > max) {
    invalid("valeur", label + " doit être comprise entre " + min + " et " + max + ".");
  }
  const facteur = 10 ** decimalPlaces;
  if (Math.abs(nombre * facteur - Math.round(nombre * facteur)) > 1e-8) {
    invalid("valeur", label + " doit comporter au maximum deux chiffres après la virgule.");
  }
  return nombre;
}

module.exports = {
  assertObject,
  requiredText,
  requiredEmail,
  positiveId,
  positiveNumber,
  boundedNumber
};
