"use strict";

const EtudiantService = require("../services/EtudiantService");
const EnseignantService = require("../services/EnseignantService");
const MatiereService = require("../services/MatiereService");
const NoteService = require("../services/NoteService");
const FiliereService = require("../services/FiliereService");
const AuthService = require("../services/AuthService");
const AppError = require("../utils/AppError");
const { versSoapFault } = require("../utils/soapFault");

const etudiants = new EtudiantService();
const enseignants = new EnseignantService();
const matieres = new MatiereService();
const notes = new NoteService();
const filieres = new FiliereService();
const auth = new AuthService();

function operation(handler) {
  return async function executer(args = {}) {
    try {
      return await handler(args || {});
    } catch (error) {
      throw versSoapFault(error);
    }
  };
}

function secured(roles, handler) {
  return operation(async (args) => {
    const user = await auth.userFromToken(args.sessionToken);
    if (!roles.includes(user.role)) {
      throw new AppError(403, "FORBIDDEN", "Votre rôle ne permet pas cette opération.");
    }
    const data = { ...args };
    delete data.sessionToken;
    return handler(data, user);
  });
}

function forbidden(message) {
  throw new AppError(403, "FORBIDDEN", message);
}

function resultatSuppression(roles, message, supprimer) {
  return secured(roles, async (args, user) => {
    await supprimer(args, user);
    return { success: true, message };
  });
}

const admin = ["admin"];
const adminAndTeacher = ["admin", "enseignant"];
const adminAndStudent = ["admin", "etudiant"];

const gestionEtudiantsPort = {
  SeConnecter: operation(async (args) => {
    const { user, token } = await auth.login(args);
    return { sessionToken: token, utilisateur: user };
  }),
  SeDeconnecter: operation(async (args) => {
    await auth.userFromToken(args.sessionToken);
    await auth.logout(args.sessionToken);
    return { success: true, message: "Session fermée." };
  }),
  InscrireEtudiant: operation(async (args) => etudiants.ajouter(args)),
  ListerFilieres: operation(async () => ({ filiere: (await filieres.lister()).filter((filiere) => filiere.nom !== "À définir") })),
  AjouterFiliere: secured(admin, async (args) => filieres.ajouter(args)),
  SupprimerFiliere: resultatSuppression(admin, "Filière supprimée.", (args) => filieres.supprimer(args.nom)),
  ListerEtudiants: secured(adminAndTeacher, async () => ({ etudiant: await etudiants.lister() })),
  RechercherEtudiant: secured(admin, async (args) => etudiants.rechercher(args.idEtudiant)),
  AjouterEtudiant: secured(admin, async (args) => etudiants.ajouter(args)),
  ModifierEtudiant: secured(admin, async (args) => etudiants.modifier(args)),
  SupprimerEtudiant: resultatSuppression(admin, "Étudiant et notes associées supprimés.", (args) => etudiants.supprimer(args.idEtudiant)),

  ListerEnseignants: secured(admin, async () => ({ enseignant: await enseignants.lister() })),
  RechercherEnseignant: secured(admin, async (args) => enseignants.rechercher(args.idEnseignant)),
  AjouterEnseignant: secured(admin, async (args) => enseignants.ajouter(args)),
  ModifierEnseignant: secured(admin, async (args) => enseignants.modifier(args)),
  SupprimerEnseignant: resultatSuppression(admin, "Enseignant supprimé.", (args) => enseignants.supprimer(args.idEnseignant)),

  ListerMatieres: secured(adminAndTeacher, async (_args, user) => {
    const liste = await matieres.lister();
    return { matiere: user.role === "enseignant" ? liste.filter((matiere) => Number(matiere.idEnseignant) === Number(user.idEnseignant)) : liste };
  }),
  RechercherMatiere: secured(admin, async (args) => matieres.rechercher(args.idMatiere)),
  AjouterMatiere: secured(admin, async (args) => matieres.ajouter(args)),
  ModifierMatiere: secured(admin, async (args) => matieres.modifier(args)),
  SupprimerMatiere: resultatSuppression(admin, "Matière supprimée.", (args) => matieres.supprimer(args.idMatiere)),

  ListerNotesEtudiant: secured(adminAndStudent, async (args, user) => {
    if (user.role === "etudiant" && Number(args.idEtudiant) !== Number(user.idEtudiant)) {
      forbidden("Un étudiant ne peut consulter que ses propres notes.");
    }
    return { note: await notes.listerParEtudiant(args.idEtudiant) };
  }),
  ListerNotesEnseignant: secured(["enseignant"], async (_args, user) => ({
    note: await notes.listerPourEnseignant(user.idEnseignant)
  })),
  ListerToutesNotes: secured(admin, async () => ({ note: await notes.lister() })),
  AjouterNote: secured(adminAndTeacher, async (args, user) => notes.ajouter(
    user.role === "enseignant" ? { ...args, idEnseignant: user.idEnseignant } : args
  )),
  ModifierNote: secured(adminAndTeacher, async (args, user) => notes.modifier(
    user.role === "enseignant" ? { ...args, idEnseignant: user.idEnseignant } : args
  )),
  SupprimerNote: resultatSuppression(adminAndTeacher, "Note supprimée.", (args, user) =>
    notes.supprimer(args.idNote, user.role === "enseignant" ? user.idEnseignant : undefined)
  ),
  ObtenirMoyenneEtudiant: secured(adminAndStudent, async (args, user) => {
    if (user.role === "etudiant" && Number(args.idEtudiant) !== Number(user.idEtudiant)) {
      forbidden("Un étudiant ne peut consulter que sa propre moyenne.");
    }
    return notes.moyenneGenerale(args.idEtudiant);
  }),
  ListerMoyennesGenerales: secured(admin, async () => ({ moyenne: await notes.listerMoyennes() }))
};

module.exports = {
  GestionEtudiantsService: {
    GestionEtudiantsSoapPort: gestionEtudiantsPort
  }
};
