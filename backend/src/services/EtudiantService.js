"use strict";

const EtudiantRepository = require("../db/EtudiantRepository");
const AuthRepository = require("../db/AuthRepository");
const FiliereRepository = require("../db/FiliereRepository");
const AppError = require("../utils/AppError");
const { assertObject, requiredText, requiredEmail, positiveId } = require("../utils/validation");

class EtudiantService {
  constructor(repository = new EtudiantRepository(), authRepository = new AuthRepository(), filiereRepository = new FiliereRepository()) {
    this.repository = repository;
    this.authRepository = authRepository;
    this.filiereRepository = filiereRepository;
  }

  valider(e) {
    const data = assertObject(e, "Les informations de l'étudiant");
    return {
      nom: requiredText(data.nom, "nom", "Le nom", 100),
      prenom: requiredText(data.prenom, "prenom", "Le prénom", 100),
      classe: requiredText(data.classe, "classe", "La classe", 100),
      filiere: requiredText(data.filiere ?? "À définir", "filiere", "La filière", 100),
      email: requiredEmail(data.email)
    };
  }

  async ajouter(e) {
    const data = assertObject(e, "Les informations de l'étudiant");
    const valeurs = this.valider(data);
    await this.validerFiliere(valeurs.filiere);
    const etudiant = await this.repository.ajouter(valeurs);
    try {
      await this.synchroniserCompte(etudiant, data.motDePasse);
      return etudiant;
    } catch (error) {
      await this.repository.supprimer(etudiant.idEtudiant);
      throw error;
    }
  }

  async modifier(e) {
    const data = assertObject(e, "Les informations de l'étudiant");
    const id = positiveId(data.idEtudiant, "L'identifiant de l'étudiant");
    const actuel = await this.rechercher(id);
    const valeurs = this.valider({ ...data, filiere: data.filiere ?? actuel.filiere });
    await this.validerFiliere(valeurs.filiere);
    const etudiant = await this.repository.modifier(id, valeurs);
    await this.synchroniserCompte(etudiant, data.motDePasse);
    return etudiant;
  }

  async synchroniserCompte(etudiant, motDePasse) {
    if (motDePasse !== undefined && motDePasse !== "" && (typeof motDePasse !== "string" || motDePasse.length < 12 || motDePasse.length > 200)) {
      throw new AppError(400, "VALIDATION_ERROR", "Le mot de passe du compte étudiant doit contenir au moins 12 caractères.");
    }
    await this.authRepository.upsertProfileAccount({
      role: "etudiant",
      profileId: etudiant.idEtudiant,
      name: etudiant.nomComplet,
      email: etudiant.email,
      password: motDePasse || undefined
    });
  }

  async validerFiliere(nom) {
    if (!(await this.filiereRepository.rechercher(nom))) {
      throw new AppError(400, "VALIDATION_ERROR", "Choisissez une filière existante.");
    }
  }

  async supprimer(id) {
    const identifiant = positiveId(id, "L'identifiant de l'étudiant");
    await this.rechercher(identifiant);
    await this.repository.supprimer(identifiant);
  }

  async rechercher(id) {
    const identifiant = positiveId(id, "L'identifiant de l'étudiant");
    const etudiant = await this.repository.rechercher(identifiant);
    if (!etudiant) {
      throw new AppError(404, "NOT_FOUND", "Étudiant introuvable.");
    }
    return etudiant;
  }

  async lister() {
    return this.repository.lister();
  }
}

module.exports = EtudiantService;
