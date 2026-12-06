import { soapArray, soapCall, soapResult } from "./soapClient";

const noteService = {
  async getAll(sessionToken, role) {
    const operation = role === "enseignant" ? "ListerNotesEnseignant" : "ListerToutesNotes";
    const result = await soapCall(operation, { sessionToken });
    return soapResult(soapArray(result.note));
  },
  async getByEtudiant(idEtudiant, sessionToken) {
    const result = await soapCall("ListerNotesEtudiant", { sessionToken, idEtudiant });
    return soapResult(soapArray(result.note));
  },
  async create(note, sessionToken) {
    return soapResult(await soapCall("AjouterNote", { sessionToken, ...note }));
  },
  async update(idNote, note, sessionToken) {
    return soapResult(await soapCall("ModifierNote", { sessionToken, idNote, ...note }));
  },
  async delete(idNote, sessionToken) {
    return soapResult(await soapCall("SupprimerNote", { sessionToken, idNote }));
  },
};

export default noteService;
