"use strict";

require("dotenv").config();
const fs = require("node:fs/promises");
const path = require("node:path");
const pool = require("../config/db");
const AuthRepository = require("../db/AuthRepository");
const { requiredEmail, requiredText } = require("../utils/validation");
const { FILIERES_INITIALES } = require("../config/constants");

async function main() {
  const requestedAction = process.argv[2] || "schema";
  if (requestedAction !== "schema") {
    throw new Error("Action inconnue. Utilisez : schema.");
  }

  const schemaPath = path.join(__dirname, "..", "db", "schema.sql");
  const schema = await fs.readFile(schemaPath, "utf8");
  await pool.query(schema);
  for (const nom of FILIERES_INITIALES) {
    await pool.query("INSERT INTO filieres (nom) VALUES ($1) ON CONFLICT (nom) DO NOTHING", [nom]);
  }
  const admin = {
    name: requiredText(process.env.ADMIN_NAME || "Administrateur", "ADMIN_NAME", "Le nom administrateur", 150),
    email: requiredEmail(process.env.ADMIN_EMAIL),
    password: process.env.ADMIN_PASSWORD
  };
  if (typeof admin.password !== "string" || admin.password.length < 12) {
    throw new Error("ADMIN_PASSWORD doit contenir au moins 12 caractères. Définissez-le dans backend/.env.");
  }
  const created = await new AuthRepository().createInitialAdmin(admin);
  console.log(created ? "Schéma créé et compte administrateur initial ajouté." : "Schéma mis à jour ; le compte administrateur existe déjà, aucun mot de passe n'a été remplacé.");
}

main()
  .catch((error) => {
    console.error("Initialisation de la base impossible :", error.message);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
