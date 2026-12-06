-- Schéma PostgreSQL pour le service SOAP de gestion des étudiants et des notes.

CREATE TABLE IF NOT EXISTS enseignants (
  id SERIAL PRIMARY KEY,
  nom VARCHAR(100) NOT NULL,
  prenom VARCHAR(100) NOT NULL,
  email VARCHAR(254) NOT NULL UNIQUE,
  type_contrat VARCHAR(30) NOT NULL DEFAULT 'contractuel'
    CHECK (type_contrat IN ('maitre_assistant', 'vacataire', 'contractuel'))
);

CREATE TABLE IF NOT EXISTS app_users (
  id SERIAL PRIMARY KEY,
  display_name VARCHAR(150) NOT NULL,
  email VARCHAR(254) NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role VARCHAR(20) NOT NULL DEFAULT 'admin',
  id_enseignant INTEGER,
  id_etudiant INTEGER,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE app_users ADD COLUMN IF NOT EXISTS id_enseignant INTEGER;
ALTER TABLE app_users ADD COLUMN IF NOT EXISTS id_etudiant INTEGER;
ALTER TABLE app_users DROP CONSTRAINT IF EXISTS app_users_role_check;
ALTER TABLE app_users ADD CONSTRAINT app_users_role_check
  CHECK (role IN ('admin', 'enseignant', 'etudiant'));
ALTER TABLE app_users DROP CONSTRAINT IF EXISTS app_users_profile_link_check;
ALTER TABLE app_users ADD CONSTRAINT app_users_profile_link_check CHECK (
  (role = 'admin' AND id_enseignant IS NULL AND id_etudiant IS NULL) OR
  (role = 'enseignant' AND id_enseignant IS NOT NULL AND id_etudiant IS NULL) OR
  (role = 'etudiant' AND id_etudiant IS NOT NULL AND id_enseignant IS NULL)
);

CREATE TABLE IF NOT EXISTS app_sessions (
  id BIGSERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES app_users(id) ON DELETE CASCADE,
  token_hash CHAR(64) NOT NULL UNIQUE,
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_app_sessions_expires_at ON app_sessions(expires_at);

CREATE TABLE IF NOT EXISTS filieres (
  nom VARCHAR(100) PRIMARY KEY,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS etudiants (
  id SERIAL PRIMARY KEY,
  nom VARCHAR(100) NOT NULL,
  prenom VARCHAR(100) NOT NULL,
  classe VARCHAR(100) NOT NULL,
  filiere VARCHAR(100) NOT NULL DEFAULT 'À définir',
  email VARCHAR(254) NOT NULL UNIQUE
);

-- Migrations sans perte pour les bases déjà initialisées avec l'ancien schéma.
ALTER TABLE enseignants
  ADD COLUMN IF NOT EXISTS type_contrat VARCHAR(30) NOT NULL DEFAULT 'contractuel';
ALTER TABLE etudiants
  ADD COLUMN IF NOT EXISTS filiere VARCHAR(100) NOT NULL DEFAULT 'À définir';

-- Keep existing student programmes and preserve their names during migration.
INSERT INTO filieres (nom)
SELECT DISTINCT filiere FROM etudiants
ON CONFLICT (nom) DO NOTHING;
INSERT INTO filieres (nom) VALUES ('À définir') ON CONFLICT (nom) DO NOTHING;

DO $$ BEGIN
  ALTER TABLE etudiants ADD CONSTRAINT etudiants_filiere_fkey
    FOREIGN KEY (filiere) REFERENCES filieres(nom) ON UPDATE CASCADE ON DELETE RESTRICT;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  ALTER TABLE enseignants ADD CONSTRAINT enseignants_type_contrat_check
    CHECK (type_contrat IN ('maitre_assistant', 'vacataire', 'contractuel'));
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  ALTER TABLE app_users ADD CONSTRAINT app_users_id_enseignant_fkey
    FOREIGN KEY (id_enseignant) REFERENCES enseignants(id) ON DELETE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
DO $$ BEGIN
  ALTER TABLE app_users ADD CONSTRAINT app_users_id_etudiant_fkey
    FOREIGN KEY (id_etudiant) REFERENCES etudiants(id) ON DELETE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
CREATE UNIQUE INDEX IF NOT EXISTS idx_app_users_enseignant ON app_users(id_enseignant) WHERE id_enseignant IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS idx_app_users_etudiant ON app_users(id_etudiant) WHERE id_etudiant IS NOT NULL;

CREATE TABLE IF NOT EXISTS matieres (
  id SERIAL PRIMARY KEY,
  intitule VARCHAR(150) NOT NULL UNIQUE,
  coefficient NUMERIC NOT NULL CHECK (coefficient > 0),
  id_enseignant INTEGER NOT NULL REFERENCES enseignants(id) ON DELETE RESTRICT
);

CREATE TABLE IF NOT EXISTS notes (
  id SERIAL PRIMARY KEY,
  id_etudiant INTEGER NOT NULL REFERENCES etudiants(id) ON DELETE CASCADE,
  id_matiere INTEGER NOT NULL REFERENCES matieres(id) ON DELETE RESTRICT,
  valeur NUMERIC(4, 2) NOT NULL CHECK (valeur >= 0 AND valeur <= 20),
  type VARCHAR(10) NOT NULL CHECK (type IN ('DS', 'EXAMEN', 'TP'))
);

CREATE INDEX IF NOT EXISTS idx_matieres_id_enseignant ON matieres(id_enseignant);
CREATE INDEX IF NOT EXISTS idx_notes_id_etudiant ON notes(id_etudiant);
CREATE INDEX IF NOT EXISTS idx_notes_id_matiere ON notes(id_matiere);
CREATE INDEX IF NOT EXISTS idx_notes_etudiant_matiere ON notes(id_etudiant, id_matiere);
