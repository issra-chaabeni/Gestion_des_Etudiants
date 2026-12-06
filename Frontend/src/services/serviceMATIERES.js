import { soapArray, soapCall, soapResult } from "./soapClient";

const matiereService = {
  async getAll(sessionToken) {
    const result = await soapCall("ListerMatieres", { sessionToken });
    return soapResult(soapArray(result.matiere));
  },
  async getById(idMatiere, sessionToken) {
    return soapResult(await soapCall("RechercherMatiere", { sessionToken, idMatiere }));
  },
  async create(matiere, sessionToken) {
    return soapResult(await soapCall("AjouterMatiere", { sessionToken, ...matiere }));
  },
  async update(idMatiere, matiere, sessionToken) {
    return soapResult(await soapCall("ModifierMatiere", { sessionToken, idMatiere, ...matiere }));
  },
  async delete(idMatiere, sessionToken) {
    return soapResult(await soapCall("SupprimerMatiere", { sessionToken, idMatiere }));
  },
};

export default matiereService;
