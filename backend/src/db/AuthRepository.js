"use strict";

const pool = require("../config/db");
const { hashPassword } = require("../utils/password");

function mapper(row) {
  if (!row) return null;
  return {
    id: row.id,
    name: row.display_name,
    email: row.email,
    passwordHash: row.password_hash,
    role: row.role,
    idEnseignant: row.id_enseignant ?? null,
    idEtudiant: row.id_etudiant ?? null
  };
}

class AuthRepository {
  constructor(db = pool) {
    this.db = db;
  }

  async findByEmail(email) {
    const { rows } = await this.db.query("SELECT * FROM app_users WHERE email = $1", [email]);
    return mapper(rows[0]);
  }

  async createInitialAdmin({ name, email, password }) {
    const existing = await this.findByEmail(email);
    if (existing) return false;

    const passwordHash = await hashPassword(password);
    await this.db.query(
      "INSERT INTO app_users (display_name, email, password_hash, role) VALUES ($1, $2, $3, 'admin') ON CONFLICT (email) DO NOTHING",
      [name, email, passwordHash]
    );
    return true;
  }

  async upsertProfileAccount({ role, profileId, name, email, password }) {
    const profileColumn = role === "enseignant" ? "id_enseignant" : "id_etudiant";
    const { rows } = await this.db.query(
      `SELECT * FROM app_users WHERE ${profileColumn} = $1`,
      [profileId]
    );
    const existing = mapper(rows[0]);
    if (!existing && !password) return false;

    const passwordHash = password ? await hashPassword(password) : existing.passwordHash;
    if (existing) {
      await this.db.query(
        "UPDATE app_users SET display_name = $1, email = $2, password_hash = $3 WHERE id = $4",
        [name, email, passwordHash, existing.id]
      );
      return true;
    }

    const idEnseignant = role === "enseignant" ? profileId : null;
    const idEtudiant = role === "etudiant" ? profileId : null;
    await this.db.query(
      "INSERT INTO app_users (display_name, email, password_hash, role, id_enseignant, id_etudiant) VALUES ($1, $2, $3, $4, $5, $6)",
      [name, email, passwordHash, role, idEnseignant, idEtudiant]
    );
    return true;
  }

  async createSession(userId, tokenHash, expiresAt) {
    await this.db.query("DELETE FROM app_sessions WHERE expires_at <= NOW()");
    await this.db.query(
      "INSERT INTO app_sessions (user_id, token_hash, expires_at) VALUES ($1, $2, $3)",
      [userId, tokenHash, expiresAt]
    );
  }

  async findUserBySession(tokenHash) {
    const { rows } = await this.db.query(
      "SELECT u.* FROM app_sessions s JOIN app_users u ON u.id = s.user_id " +
        "WHERE s.token_hash = $1 AND s.expires_at > NOW()",
      [tokenHash]
    );
    return mapper(rows[0]);
  }

  async deleteSession(tokenHash) {
    await this.db.query("DELETE FROM app_sessions WHERE token_hash = $1", [tokenHash]);
  }
}

module.exports = AuthRepository;
