"use strict";

const pool = require("../config/db");

function mapper(row) {
  if (!row) return null;
  return {
    idEtudiant: row.id,
    nom: row.nom,
    prenom: row.prenom,
    classe: row.classe,
    filiere: row.filiere,
    email: row.email,
    nomComplet: (row.nom + " " + row.prenom).trim()
  };
}

class EtudiantRepository {
  constructor(db = pool) {
    this.db = db;
  }

  async ajouter(etudiant) {
    const { rows } = await this.db.query(
      "INSERT INTO etudiants (nom, prenom, classe, filiere, email) VALUES ($1, $2, $3, $4, $5) RETURNING *",
      [etudiant.nom, etudiant.prenom, etudiant.classe, etudiant.filiere, etudiant.email]
    );
    return mapper(rows[0]);
  }

  async modifier(id, etudiant) {
    const { rows } = await this.db.query(
      "UPDATE etudiants SET nom = $1, prenom = $2, classe = $3, filiere = $4, email = $5 WHERE id = $6 RETURNING *",
      [etudiant.nom, etudiant.prenom, etudiant.classe, etudiant.filiere, etudiant.email, id]
    );
    return mapper(rows[0]);
  }

  async supprimer(id) {
    const { rowCount } = await this.db.query("DELETE FROM etudiants WHERE id = $1", [id]);
    return rowCount > 0;
  }

  async rechercher(id) {
    const { rows } = await this.db.query("SELECT * FROM etudiants WHERE id = $1", [id]);
    return mapper(rows[0]);
  }

  async lister() {
    const { rows } = await this.db.query("SELECT * FROM etudiants ORDER BY nom, prenom, id");
    return rows.map(mapper);
  }
}

module.exports = EtudiantRepository;
