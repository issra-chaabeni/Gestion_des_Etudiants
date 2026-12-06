"use strict";

require("dotenv").config();
const app = require("./app");
const pool = require("./config/db");

const port = Number(process.env.PORT) || 3000;
const server = app.listen(port, () => {
  console.log("Service SOAP de gestion scolaire démarré sur le port " + port + ".");
});

async function arreter(signal) {
  console.log("Arrêt demandé (" + signal + ").");
  server.close(async () => {
    try {
      await pool.end();
      process.exitCode = 0;
    } catch (error) {
      console.error("Erreur pendant la fermeture de PostgreSQL :", error.message);
      process.exitCode = 1;
    }
  });
}

process.on("SIGINT", () => arreter("SIGINT"));
process.on("SIGTERM", () => arreter("SIGTERM"));

module.exports = server;
