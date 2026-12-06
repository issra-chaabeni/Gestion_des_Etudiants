import { soapArray, soapCall, soapResult } from "./soapClient";

const etudiantService = {
  async getAll(sessionToken) {
    const result = await soapCall("ListerEtudiants", { sessionToken });
    return soapResult(soapArray(result.etudiant));
  },
  async getById(idEtudiant, sessionToken) {
    return soapResult(await soapCall("RechercherEtudiant", { sessionToken, idEtudiant }));
  },
  async create(etudiant, sessionToken) {
    return soapResult(await soapCall("AjouterEtudiant", { sessionToken, ...etudiant }));
  },
  async update(idEtudiant, etudiant, sessionToken) {
    return soapResult(await soapCall("ModifierEtudiant", { sessionToken, idEtudiant, ...etudiant }));
  },
  async delete(idEtudiant, sessionToken) {
    return soapResult(await soapCall("SupprimerEtudiant", { sessionToken, idEtudiant }));
  },
};

export default etudiantService;
