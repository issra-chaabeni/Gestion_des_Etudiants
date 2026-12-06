import { soapArray, soapCall, soapResult } from "./soapClient";

const filiereService = {
  async getAll(sessionToken) {
    const result = await soapCall("ListerFilieres", sessionToken ? { sessionToken } : {});
    return soapResult(soapArray(result.filiere));
  },
  async create(nom, sessionToken) {
    return soapResult(await soapCall("AjouterFiliere", { sessionToken, nom }));
  },
  async delete(nom, sessionToken) {
    return soapResult(await soapCall("SupprimerFiliere", { sessionToken, nom }));
  },
};

export default filiereService;
