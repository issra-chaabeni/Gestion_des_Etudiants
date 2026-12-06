import { soapCall } from "./soapClient";

const authService = {
  async login({ email, password, role }) {
    const result = await soapCall("SeConnecter", { email, password, role });
    return { user: result.utilisateur, sessionToken: result.sessionToken };
  },
  register: (etudiant) => soapCall("InscrireEtudiant", etudiant),
  logout: (sessionToken) => soapCall("SeDeconnecter", { sessionToken }),
};

export default authService;
