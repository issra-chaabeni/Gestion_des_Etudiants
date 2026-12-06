"use strict";

const crypto = require("node:crypto");
const AuthRepository = require("../db/AuthRepository");
const AppError = require("../utils/AppError");
const { assertObject, requiredEmail } = require("../utils/validation");
const { verifyPassword } = require("../utils/password");

const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7;

function publicUser(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    ...(user.idEnseignant == null ? {} : { idEnseignant: user.idEnseignant }),
    ...(user.idEtudiant == null ? {} : { idEtudiant: user.idEtudiant })
  };
}

class AuthService {
  constructor(repository = new AuthRepository()) {
    this.repository = repository;
  }

  async login(credentials) {
    const data = assertObject(credentials, "Les identifiants de connexion");
    const email = requiredEmail(data.email);
    const role = data.role;
    if (!["admin", "enseignant", "etudiant"].includes(role)) {
      throw new AppError(400, "VALIDATION_ERROR", "Choisissez un rôle de connexion valide.");
    }
    if (typeof data.password !== "string" || data.password.length === 0 || data.password.length > 200) {
      throw new AppError(400, "VALIDATION_ERROR", "Le mot de passe est obligatoire.");
    }
    const password = data.password;
    const account = await this.repository.findByEmail(email);
    if (!account || account.role !== role || !(await verifyPassword(password, account.passwordHash))) {
      throw new AppError(401, "INVALID_CREDENTIALS", "Adresse e-mail ou mot de passe incorrect.");
    }

    const user = publicUser(account);
    const token = crypto.randomBytes(32).toString("base64url");
    const expiresAt = new Date(Date.now() + SESSION_TTL_SECONDS * 1000);
    await this.repository.createSession(user.id, this.hashToken(token), expiresAt);
    return { user, token };
  }

  hashToken(token) {
    return crypto.createHash("sha256").update(token).digest("hex");
  }

  async userFromToken(token) {
    if (typeof token !== "string") {
      throw new AppError(401, "UNAUTHENTICATED", "Session expirée. Connectez-vous à nouveau.");
    }
    if (!/^[A-Za-z0-9_-]{40,60}$/u.test(token)) {
      throw new AppError(401, "UNAUTHENTICATED", "Session invalide. Connectez-vous à nouveau.");
    }
    const user = await this.repository.findUserBySession(this.hashToken(token));
    if (!user) {
      throw new AppError(401, "UNAUTHENTICATED", "Session expirée. Connectez-vous à nouveau.");
    }
    return publicUser(user);
  }

  async logout(token) {
    if (typeof token === "string" && /^[A-Za-z0-9_-]{40,60}$/u.test(token)) {
      await this.repository.deleteSession(this.hashToken(token));
    }
  }
}

AuthService.SESSION_TTL_SECONDS = SESSION_TTL_SECONDS;

module.exports = AuthService;
