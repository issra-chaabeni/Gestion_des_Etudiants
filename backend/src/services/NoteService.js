"use strict";

const NoteRepository = require("../db/NoteRepository");
const EtudiantRepository = require("../db/EtudiantRepository");
const MatiereRepository = require("../db/MatiereRepository");
const AppError = require("../utils/AppError");
const calculs = require("../utils/calculs");
const { TYPES_NOTE } = require("../config/constants");
const { assertObject, positiveId, boundedNumber, requiredText } = require("../utils/validation");

function idDepuis(value, cle) {
  return typeof value === "object" && value !== null ? value[cle] : value;
}

function construireMoyenneGenerale(etudiant, lignes) {
  if (lignes.length === 0) {
    return {
      idEtudiant: etudiant.idEtudiant,
      nom: etudiant.nom,
      prenom: etudiant.prenom,
      classe: etudiant.classe,
      filiere: etudiant.filiere,
      nomComplet: etudiant.nomComplet,
      detailParMatiere: [],
      message: "Aucune note n'est enregistrée pour cet étudiant."
    };
  }

  const groupes = new Map();
  for (const ligne of lignes) {
    if (!groupes.has(ligne.idMatiere)) {
      groupes.set(ligne.idMatiere, {
        idMatiere: ligne.idMatiere,
        intitule: ligne.intitule,
        coefficient: ligne.coefficient,
        notes: []
      });
    }
    groupes.get(ligne.idMatiere).notes.push(ligne.valeur);
  }

  const matieres = Array.from(groupes.values()).map((groupe) => ({
    idMatiere: groupe.idMatiere,
    intitule: groupe.intitule,
    coefficient: groupe.coefficient,
    moyenne: calculs.moyenneMatiere(groupe.notes),
    nbNotes: groupe.notes.length
  }));
  const moyenneBrute = calculs.moyenneGenerale(matieres);

  return {
    idEtudiant: etudiant.idEtudiant,
    nom: etudiant.nom,
    prenom: etudiant.prenom,
    classe: etudiant.classe,
    filiere: etudiant.filiere,
    nomComplet: etudiant.nomComplet,
    moyenneGenerale: calculs.arrondirDeuxDecimales(moyenneBrute),
    mention: calculs.mention(moyenneBrute),
    statut: calculs.statut(moyenneBrute),
    detailParMatiere: matieres.map((matiere) => ({
      ...matiere,
      moyenne: calculs.arrondirDeuxDecimales(matiere.moyenne)
    }))
  };
}

class NoteService {
  constructor(
    repository = new NoteRepository(),
    etudiantRepository = new EtudiantRepository(),
    matiereRepository = new MatiereRepository()
  ) {
    this.repository = repository;
    this.etudiantRepository = etudiantRepository;
    this.matiereRepository = matiereRepository;
  }

  validerNote(note) {
    const data = assertObject(note, "Les informations de la note");
    const valeur = boundedNumber(data.valeur, "La note", 0, 20);
    const type = requiredText(data.type, "type", "Le type de note", 10);
    if (!TYPES_NOTE.includes(type)) {
      throw new AppError(
        400,
        "VALIDATION_ERROR",
        "Le type de note doit être DS, EXAMEN ou TP.",
        [{ champ: "type", message: "Le type de note doit être DS, EXAMEN ou TP." }]
      );
    }
    return { valeur, type };
  }

  async validerAssociations(note) {
    const etudiant = await this.etudiantRepository.rechercher(note.idEtudiant);
    if (!etudiant) {
      throw new AppError(404, "NOT_FOUND", "L'étudiant indiqué n'existe pas.");
    }
    if (note.filiere !== undefined && (note.filiere !== etudiant.filiere || note.classe !== etudiant.classe)) {
      throw new AppError(400, "VALIDATION_ERROR", "L'étudiant ne correspond pas à la filière et à la classe sélectionnées.");
    }
    const matiere = await this.matiereRepository.rechercher(note.idMatiere);
    if (!matiere) {
      throw new AppError(404, "NOT_FOUND", "La matière indiquée n'existe pas.");
    }
    if (note.idEnseignant !== undefined && Number(matiere.idEnseignant) !== Number(note.idEnseignant)) {
      throw new AppError(403, "FORBIDDEN", "Vous ne pouvez saisir des notes que pour vos matières.");
    }
  }

  async ajouter(note) {
    const data = assertObject(note, "Les informations de la note");
    const saisie = this.validerNote(data);
    const nouvelleNote = {
      idEtudiant: positiveId(data.idEtudiant, "L'identifiant de l'étudiant"),
      idMatiere: positiveId(data.idMatiere, "L'identifiant de la matière"),
      ...(data.idEnseignant === undefined ? {} : { idEnseignant: positiveId(data.idEnseignant, "L'identifiant de l'enseignant") }),
      ...saisie
    };
    const groupe = {};
    if (data.filiere !== undefined || data.classe !== undefined) {
      if (data.filiere === undefined || data.classe === undefined) {
        throw new AppError(400, "VALIDATION_ERROR", "La filière et la classe doivent être fournies ensemble.");
      }
      groupe.filiere = requiredText(data.filiere, "filiere", "La filière", 100);
      groupe.classe = requiredText(data.classe, "classe", "La classe", 100);
    }
    await this.validerAssociations({ ...nouvelleNote, ...groupe });
    return this.repository.ajouter(nouvelleNote);
  }

  async modifier(note) {
    const data = assertObject(note, "Les informations de la note");
    const idNote = positiveId(data.idNote, "L'identifiant de la note");
    if (data.valeur === undefined && data.type === undefined) {
      throw new AppError(
        400,
        "VALIDATION_ERROR",
        "Indiquez la valeur et/ou le type à modifier.",
        [{ champ: "note", message: "Indiquez la valeur et/ou le type à modifier." }]
      );
    }
    const actuelle = await this.repository.rechercher(idNote);
    if (!actuelle) {
      throw new AppError(404, "NOT_FOUND", "Note introuvable.");
    }
    if (data.idEnseignant !== undefined) {
      await this.verifierEnseignantMatiere(actuelle.idMatiere, data.idEnseignant);
    }

    const valeurs = this.validerNote({ ...actuelle, ...data });
    const modifications = {};
    if (data.valeur !== undefined) modifications.valeur = valeurs.valeur;
    if (data.type !== undefined) modifications.type = valeurs.type;
    return this.repository.modifier(idNote, modifications);
  }

  async supprimer(id, idEnseignant) {
    const idNote = positiveId(id, "L'identifiant de la note");
    const actuelle = await this.repository.rechercher(idNote);
    if (!actuelle) {
      throw new AppError(404, "NOT_FOUND", "Note introuvable.");
    }
    if (idEnseignant !== undefined) await this.verifierEnseignantMatiere(actuelle.idMatiere, idEnseignant);
    await this.repository.supprimer(idNote);
  }

  async verifierEnseignantMatiere(idMatiere, idEnseignant) {
    const matiere = await this.matiereRepository.rechercher(idMatiere);
    if (!matiere || Number(matiere.idEnseignant) !== Number(idEnseignant)) {
      throw new AppError(403, "FORBIDDEN", "Vous ne pouvez gérer que les notes de vos matières.");
    }
  }

  async listerParEtudiant(idEtudiant) {
    const id = positiveId(idEtudiant, "L'identifiant de l'étudiant");
    if (!(await this.etudiantRepository.rechercher(id))) {
      throw new AppError(404, "NOT_FOUND", "Étudiant introuvable.");
    }
    return this.repository.listerParEtudiant(id);
  }

  async lister() {
    return this.repository.lister();
  }

  async listerPourEnseignant(idEnseignant) {
    const id = positiveId(idEnseignant, "L'identifiant de l'enseignant");
    return this.repository.listerPourEnseignant(id);
  }

  async moyenneMatiere(e, m) {
    const idEtudiant = positiveId(idDepuis(e, "idEtudiant"), "L'identifiant de l'étudiant");
    const idMatiere = positiveId(idDepuis(m, "idMatiere"), "L'identifiant de la matière");
    if (!(await this.etudiantRepository.rechercher(idEtudiant))) {
      throw new AppError(404, "NOT_FOUND", "Étudiant introuvable.");
    }
    if (!(await this.matiereRepository.rechercher(idMatiere))) {
      throw new AppError(404, "NOT_FOUND", "Matière introuvable.");
    }
    const notes = await this.repository.listerParEtudiantEtMatiere(idEtudiant, idMatiere);
    return calculs.moyenneMatiere(notes);
  }

  async moyenneGenerale(e) {
    const idEtudiant = positiveId(idDepuis(e, "idEtudiant"), "L'identifiant de l'étudiant");
    const etudiant = await this.etudiantRepository.rechercher(idEtudiant);
    if (!etudiant) {
      throw new AppError(404, "NOT_FOUND", "Étudiant introuvable.");
    }

    const lignes = await this.repository.listerPourMoyenne(idEtudiant);
    return construireMoyenneGenerale(etudiant, lignes);
  }

  async listerMoyennes() {
    const [listeEtudiants, lignes] = await Promise.all([
      this.etudiantRepository.lister(),
      this.repository.listerToutesPourMoyenne()
    ]);
    const notesParEtudiant = new Map();
    for (const ligne of lignes) {
      if (!notesParEtudiant.has(ligne.idEtudiant)) notesParEtudiant.set(ligne.idEtudiant, []);
      notesParEtudiant.get(ligne.idEtudiant).push(ligne);
    }
    return listeEtudiants.map((etudiant) => ({
      ...etudiant,
      ...construireMoyenneGenerale(etudiant, notesParEtudiant.get(etudiant.idEtudiant) || [])
    }));
  }
}

module.exports = NoteService;
