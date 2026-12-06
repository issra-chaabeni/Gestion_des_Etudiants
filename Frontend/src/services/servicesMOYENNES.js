import { soapArray, soapCall, soapResult } from "./soapClient";

const moyenneService = {
  async getAll(sessionToken) {
    const result = await soapCall("ListerMoyennesGenerales", { sessionToken });
    return soapResult(soapArray(result.moyenne));
  },
  async getByEtudiant(idEtudiant, sessionToken) {
    return soapResult(await soapCall("ObtenirMoyenneEtudiant", { sessionToken, idEtudiant }));
  },
};

export default moyenneService;
