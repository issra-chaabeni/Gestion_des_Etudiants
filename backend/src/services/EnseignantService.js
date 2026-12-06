"use strict";

const EnseignantRepository = require("../db/EnseignantRepository");
const AuthRepository = require("../db/AuthRepository");
const AppError = require("../utils/AppError");
const { assertObject, requiredText, requiredEmail, positiveId } = require("../utils/validation");
const { TYPES_CONTRAT } = require("../config/constants");

class EnseignantService {
  constructor(repository = new EnseignantRepository(), authRepository = new AuthRepository()) {
    this.repository = repository;
    this.authRepository = authRepository;
  }

  valider(enseignant) {
    const data = assertObject(enseignant, "Les informations de l'enseignant");
    const typeContrat = data.typeContrat ?? "contractuel";
    if (!TYPES_CONTRAT.includes(typeContrat)) {
      throw new AppError(400, "VALIDATION_ERROR", "Le type de contrat doit être maître assistant, vacataire ou contractuel.");
    }
    return {
      nom: requiredText(data.nom, "nom", "Le nom", 100),
      prenom: requiredText(data.prenom, "prenom", "Le prénom", 100),
      email: requiredEmail(data.email),
      typeContrat
    };
  }

  async ajouter(enseignant) {
    const data = assertObject(enseignant, "Les informations de l'enseignant");
    const created = await this.repository.ajouter(this.valider(data));
    try {
      await this.synchroniserCompte(created, data.motDePasse);
      return created;
    } catch (error) {
      await this.repository.supprimer(created.idEnseignant);
      throw error;
    }
  }

  async modifier(enseignant) {
    const data = assertObject(enseignant, "Les informations de l'enseignant");
    const id = positiveId(data.idEnseignant, "L'identifiant de l'enseignant");
    const actuel = await this.rechercher(id);
    const updated = await this.repository.modifier(id, this.valider({ ...data, typeContrat: data.typeContrat ?? actuel.typeContrat }));
    await this.synchroniserCompte(updated, data.motDePasse);
    return updated;
  }

  async synchroniserCompte(enseignant, motDePasse) {
    if (motDePasse !== undefined && motDePasse !== "" && (typeof motDePasse !== "string" || motDePasse.length < 12 || motDePasse.length > 200)) {
      throw new AppError(400, "VALIDATION_ERROR", "Le mot de passe du compte enseignant doit contenir au moins 12 caractères.");
    }
    await this.authRepository.upsertProfileAccount({
      role: "enseignant",
      profileId: enseignant.idEnseignant,
      name: enseignant.nomComplet,
      email: enseignant.email,
      password: motDePasse || undefined
    });
  }

  async supprimer(id) {
    const identifiant = positiveId(id, "L'identifiant de l'enseignant");
    await this.rechercher(identifiant);
    await this.repository.supprimer(identifiant);
  }

  async rechercher(id) {
    const identifiant = positiveId(id, "L'identifiant de l'enseignant");
    const enseignant = await this.repository.rechercher(identifiant);
    if (!enseignant) {
      throw new AppError(404, "NOT_FOUND", "Enseignant introuvable.");
    }
    return enseignant;
  }

  async lister() {
    return this.repository.lister();
  }
}

module.exports = EnseignantService;
