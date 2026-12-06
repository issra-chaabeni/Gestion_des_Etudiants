"use strict";

const FiliereRepository = require("../db/FiliereRepository");
const AppError = require("../utils/AppError");
const { assertObject, requiredText } = require("../utils/validation");

class FiliereService {
  constructor(repository = new FiliereRepository()) {
    this.repository = repository;
  }

  valider(valeur) {
    const data = typeof valeur === "string" ? { nom: valeur } : assertObject(valeur, "La filière");
    return requiredText(data.nom, "nom", "Le nom de la filière", 100);
  }

  async ajouter(valeur) {
    const nom = this.valider(valeur);
    if (nom === "À définir") {
      throw new AppError(400, "VALIDATION_ERROR", "Ce nom est réservé aux anciennes inscriptions sans filière.");
    }
    try {
      return await this.repository.ajouter(nom);
    } catch (error) {
      if (error.code === "23505") throw new AppError(409, "CONFLICT", "Cette filière existe déjà.");
      throw error;
    }
  }

  async supprimer(valeur) {
    const nom = this.valider(valeur);
    const actuelle = await this.repository.rechercher(nom);
    if (!actuelle) throw new AppError(404, "NOT_FOUND", "Filière introuvable.");
    if (await this.repository.estUtilisee(nom)) {
      throw new AppError(409, "CONFLICT", "Cette filière est encore utilisée par des étudiants.");
    }
    await this.repository.supprimer(nom);
  }

  async lister() {
    return this.repository.lister();
  }
}

module.exports = FiliereService;
