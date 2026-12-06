import { soapArray, soapCall, soapResult } from "./soapClient";

const enseignantService = {
  async getAll(sessionToken) {
    const result = await soapCall("ListerEnseignants", { sessionToken });
    return soapResult(soapArray(result.enseignant));
  },
  async getById(idEnseignant, sessionToken) {
    return soapResult(await soapCall("RechercherEnseignant", { sessionToken, idEnseignant }));
  },
  async create(enseignant, sessionToken) {
    return soapResult(await soapCall("AjouterEnseignant", { sessionToken, ...enseignant }));
  },
  async update(idEnseignant, enseignant, sessionToken) {
    return soapResult(await soapCall("ModifierEnseignant", { sessionToken, idEnseignant, ...enseignant }));
  },
  async delete(idEnseignant, sessionToken) {
    return soapResult(await soapCall("SupprimerEnseignant", { sessionToken, idEnseignant }));
  },
};

export default enseignantService;
