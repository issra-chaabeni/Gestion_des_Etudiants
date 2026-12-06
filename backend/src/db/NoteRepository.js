"use strict";

const pool = require("../config/db");

function mapper(row) {
  if (!row) return null;
  return {
    idNote: row.id,
    idEtudiant: row.id_etudiant,
    idMatiere: row.id_matiere,
    valeur: Number(row.valeur),
    type: row.type
  };
}

class NoteRepository {
  constructor(db = pool) {
    this.db = db;
  }

  async ajouter(note) {
    const { rows } = await this.db.query(
      "INSERT INTO notes (id_etudiant, id_matiere, valeur, type) VALUES ($1, $2, $3, $4) RETURNING *",
      [note.idEtudiant, note.idMatiere, note.valeur, note.type]
    );
    return mapper(rows[0]);
  }

  async modifier(id, modifications) {
    const colonnes = [];
    const valeurs = [];
    if (Object.prototype.hasOwnProperty.call(modifications, "valeur")) {
      valeurs.push(modifications.valeur);
      colonnes.push("valeur = $" + valeurs.length);
    }
    if (Object.prototype.hasOwnProperty.call(modifications, "type")) {
      valeurs.push(modifications.type);
      colonnes.push("type = $" + valeurs.length);
    }
    valeurs.push(id);
    const { rows } = await this.db.query(
      "UPDATE notes SET " + colonnes.join(", ") + " WHERE id = $" + valeurs.length + " RETURNING *",
      valeurs
    );
    return mapper(rows[0]);
  }

  async supprimer(id) {
    const { rowCount } = await this.db.query("DELETE FROM notes WHERE id = $1", [id]);
    return rowCount > 0;
  }

  async rechercher(id) {
    const { rows } = await this.db.query("SELECT * FROM notes WHERE id = $1", [id]);
    return mapper(rows[0]);
  }

  async lister() {
    const { rows } = await this.db.query(
      "SELECT * FROM notes ORDER BY id DESC"
    );
    return rows.map(mapper);
  }

  async listerPourEnseignant(idEnseignant) {
    const { rows } = await this.db.query(
      "SELECT n.* FROM notes n JOIN matieres m ON m.id = n.id_matiere " +
        "WHERE m.id_enseignant = $1 ORDER BY n.id DESC",
      [idEnseignant]
    );
    return rows.map(mapper);
  }

  async listerParEtudiant(idEtudiant) {
    const { rows } = await this.db.query(
      "SELECT n.*, m.intitule AS matiere_intitule, m.coefficient AS matiere_coefficient " +
        "FROM notes n JOIN matieres m ON m.id = n.id_matiere " +
        "WHERE n.id_etudiant = $1 ORDER BY m.intitule, n.type, n.id",
      [idEtudiant]
    );
    return rows.map((row) => ({
      ...mapper(row),
      matiere: {
        idMatiere: row.id_matiere,
        intitule: row.matiere_intitule,
        coefficient: Number(row.matiere_coefficient)
      }
    }));
  }

  async listerParEtudiantEtMatiere(idEtudiant, idMatiere) {
    const { rows } = await this.db.query(
      "SELECT valeur FROM notes WHERE id_etudiant = $1 AND id_matiere = $2 ORDER BY id",
      [idEtudiant, idMatiere]
    );
    return rows.map((row) => Number(row.valeur));
  }

  async listerPourMoyenne(idEtudiant) {
    const { rows } = await this.db.query(
      "SELECT n.id_matiere, m.intitule, m.coefficient, n.valeur " +
        "FROM notes n JOIN matieres m ON m.id = n.id_matiere " +
        "WHERE n.id_etudiant = $1 ORDER BY m.intitule, n.id",
      [idEtudiant]
    );
    return rows.map((row) => ({
      idMatiere: row.id_matiere,
      intitule: row.intitule,
      coefficient: Number(row.coefficient),
      valeur: Number(row.valeur)
    }));
  }

  async listerToutesPourMoyenne() {
    const { rows } = await this.db.query(
      "SELECT n.id_etudiant, n.id_matiere, m.intitule, m.coefficient, n.valeur " +
        "FROM notes n JOIN matieres m ON m.id = n.id_matiere " +
        "ORDER BY n.id_etudiant, m.intitule, n.id"
    );
    return rows.map((row) => ({
      idEtudiant: Number(row.id_etudiant),
      idMatiere: row.id_matiere,
      intitule: row.intitule,
      coefficient: Number(row.coefficient),
      valeur: Number(row.valeur)
    }));
  }
}

module.exports = NoteRepository;
