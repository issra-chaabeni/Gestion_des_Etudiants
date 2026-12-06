"use strict";

const pool = require("../config/db");

class FiliereRepository {
  constructor(db = pool) {
    this.db = db;
  }

  async ajouter(nom) {
    const { rows } = await this.db.query(
      "INSERT INTO filieres (nom) VALUES ($1) RETURNING nom",
      [nom]
    );
    return rows[0];
  }

  async supprimer(nom) {
    const { rowCount } = await this.db.query("DELETE FROM filieres WHERE nom = $1", [nom]);
    return rowCount > 0;
  }

  async rechercher(nom) {
    const { rows } = await this.db.query("SELECT nom FROM filieres WHERE nom = $1", [nom]);
    return rows[0] || null;
  }

  async estUtilisee(nom) {
    const { rowCount } = await this.db.query("SELECT 1 FROM etudiants WHERE filiere = $1 LIMIT 1", [nom]);
    return rowCount > 0;
  }

  async lister() {
    const { rows } = await this.db.query("SELECT nom FROM filieres ORDER BY nom");
    return rows;
  }
}

module.exports = FiliereRepository;
