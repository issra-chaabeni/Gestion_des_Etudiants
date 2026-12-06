"use strict";

const MatiereRepository = require("../db/MatiereRepository");
const EnseignantRepository = require("../db/EnseignantRepository");
const AppError = require("../utils/AppError");
const { assertObject, requiredText, positiveId, positiveNumber } = require("../utils/validation");

class MatiereService {
  constructor(
    repository = new MatiereRepository(),
    enseignantRepository = new EnseignantRepository()
  ) {
    this.repository = repository;
    this.enseignantRepository = enseignantRepository;
  }

  async validerEnseignant(idEnseignant) {
    const id = positiveId(idEnseignant, "L'identifiant de l'enseignant");
    if (!(await this.enseignantRepository.rechercher(id))) {
      throw new AppError(404, "NOT_FOUND", "L'enseignant indiqué n'existe pas.");
    }
  }

  valider(m) {
    const data = assertObject(m, "Les informations de la matière");
    return {
      intitule: requiredText(data.intitule, "intitule", "L'intitulé", 150),
      coefficient: positiveNumber(data.coefficient, "Le coefficient"),
      idEnseignant: positiveId(data.idEnseignant, "L'identifiant de l'enseignant")
    };
  }

  async ajouter(m) {
    const matiere = this.valider(m);
    await this.validerEnseignant(matiere.idEnseignant);
    return this.repository.ajouter(matiere);
  }

  async modifier(m) {
    const data = assertObject(m, "Les informations de la matière");
    const id = positiveId(data.idMatiere, "L'identifiant de la matière");
    await this.rechercher(id);
    const matiere = this.valider(data);
    await this.validerEnseignant(matiere.idEnseignant);
    return this.repository.modifier(id, matiere);
  }

  async supprimer(id) {
    const identifiant = positiveId(id, "L'identifiant de la matière");
    await this.rechercher(identifiant);
    await this.repository.supprimer(identifiant);
  }

  async rechercher(id) {
    const identifiant = positiveId(id, "L'identifiant de la matière");
    const matiere = await this.repository.rechercher(identifiant);
    if (!matiere) {
      throw new AppError(404, "NOT_FOUND", "Matière introuvable.");
    }
    return matiere;
  }

  async lister() {
    return this.repository.lister();
  }
}

module.exports = MatiereService;
