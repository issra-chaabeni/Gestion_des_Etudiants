"use strict";

const pool = require("../config/db");

function mapper(row) {
  if (!row) return null;
  return {
    idMatiere: row.id,
    intitule: row.intitule,
    coefficient: Number(row.coefficient),
    idEnseignant: row.id_enseignant,
    enseignant: row.enseignant_id
      ? {
          idEnseignant: row.enseignant_id,
          nomComplet: (row.enseignant_nom + " " + row.enseignant_prenom).trim(),
          email: row.enseignant_email
        }
      : undefined
  };
}

const SELECT_MATIERES =
  "SELECT m.*, e.id AS enseignant_id, e.nom AS enseignant_nom, " +
  "e.prenom AS enseignant_prenom, e.email AS enseignant_email " +
  "FROM matieres m JOIN enseignants e ON e.id = m.id_enseignant";

class MatiereRepository {
  constructor(db = pool) {
    this.db = db;
  }

  async ajouter(matiere) {
    const { rows } = await this.db.query(
      "INSERT INTO matieres (intitule, coefficient, id_enseignant) VALUES ($1, $2, $3) RETURNING id",
      [matiere.intitule, matiere.coefficient, matiere.idEnseignant]
    );
    return this.rechercher(rows[0].id);
  }

  async modifier(id, matiere) {
    const { rows } = await this.db.query(
      "UPDATE matieres SET intitule = $1, coefficient = $2, id_enseignant = $3 WHERE id = $4 RETURNING id",
      [matiere.intitule, matiere.coefficient, matiere.idEnseignant, id]
    );
    return rows[0] ? this.rechercher(rows[0].id) : null;
  }

  async supprimer(id) {
    const { rowCount } = await this.db.query("DELETE FROM matieres WHERE id = $1", [id]);
    return rowCount > 0;
  }

  async rechercher(id) {
    const { rows } = await this.db.query(SELECT_MATIERES + " WHERE m.id = $1", [id]);
    return mapper(rows[0]);
  }

  async lister() {
    const { rows } = await this.db.query(SELECT_MATIERES + " ORDER BY m.intitule, m.id");
    return rows.map(mapper);
  }
}

module.exports = MatiereRepository;
