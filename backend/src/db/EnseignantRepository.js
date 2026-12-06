"use strict";

const pool = require("../config/db");

function mapper(row) {
  if (!row) return null;
  return {
    idEnseignant: row.id,
    nom: row.nom,
    prenom: row.prenom,
    email: row.email,
    typeContrat: row.type_contrat,
    nomComplet: (row.nom + " " + row.prenom).trim()
  };
}

class EnseignantRepository {
  constructor(db = pool) {
    this.db = db;
  }

  async ajouter(enseignant) {
    const { rows } = await this.db.query(
      "INSERT INTO enseignants (nom, prenom, email, type_contrat) VALUES ($1, $2, $3, $4) RETURNING *",
      [enseignant.nom, enseignant.prenom, enseignant.email, enseignant.typeContrat]
    );
    return mapper(rows[0]);
  }

  async modifier(id, enseignant) {
    const { rows } = await this.db.query(
      "UPDATE enseignants SET nom = $1, prenom = $2, email = $3, type_contrat = $4 WHERE id = $5 RETURNING *",
      [enseignant.nom, enseignant.prenom, enseignant.email, enseignant.typeContrat, id]
    );
    return mapper(rows[0]);
  }

  async supprimer(id) {
    const { rowCount } = await this.db.query("DELETE FROM enseignants WHERE id = $1", [id]);
    return rowCount > 0;
  }

  async rechercher(id) {
    const { rows } = await this.db.query("SELECT * FROM enseignants WHERE id = $1", [id]);
    return mapper(rows[0]);
  }

  async lister() {
    const { rows } = await this.db.query("SELECT * FROM enseignants ORDER BY nom, prenom, id");
    return rows.map(mapper);
  }
}

module.exports = EnseignantRepository;
