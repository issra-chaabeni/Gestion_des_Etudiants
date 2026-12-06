import { useState } from "react";
import { ArrowRight, Eye, EyeOff, GraduationCap, LockKeyhole, Mail, Sparkles } from "lucide-react";
import { Link, useSearchParams } from "react-router-dom";

import ClassroomScene from "../components/ClassroomScene";
import authService from "../services/serviceAUTH";

export default function Login({ onLogin }) {
  const [searchParams] = useSearchParams();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState("admin");
  const [error, setError] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleLogin = async (event) => {
    event.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const session = await authService.login({ email: email.trim(), password, role });
      onLogin(session);
    } catch (requestError) {
      setError(requestError?.message || "Connexion impossible. Vérifiez le service SOAP et vos identifiants.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="login-page">
      <section className="login-showcase" aria-label="La vie dans notre salle de classe">
        <ClassroomScene className="login-scene" />
        <div className="login-showcase-shade" />
        <div className="login-brand">
          <span className="brand-icon"><GraduationCap size={24} /></span>
          <span className="brand-copy"><strong>EduManager</strong><small>ESPACE ÉDUCATIF</small></span>
        </div>
        <div className="login-story">
          <span className="hero-label"><Sparkles size={14} /> APPRENDRE, GRANDIR, S’ÉPANOUIR</span>
          <h1>Le plaisir<br />d’apprendre<br /><em>ensemble.</em></h1>
          <p>Chaque parcours est unique. Donnons à chaque élève l’espace pour révéler son potentiel.</p>
        </div>
        <div className="login-showcase-footer"><span>ÉDUQUER AVEC ATTENTION</span><span className="footer-separator" /><span>INSPIRER CHAQUE JOUR</span></div>
      </section>

      <section className="login-form-panel">
        <div className="login-form-wrap">
          <span className="login-mobile-brand"><span className="brand-icon"><GraduationCap size={22} /></span><strong>EduManager</strong></span>
          <div className="login-welcome-mark"><LockKeyhole size={19} /></div>
          <span className="eyebrow">VOTRE ESPACE DE GESTION</span>
          <h2>Ravi de vous revoir.</h2>
          <p className="login-subtitle">Connectez-vous pour retrouver votre classe.</p>
          {searchParams.get("inscription") === "ok" && <p className="signup-success" role="status">Votre compte étudiant est créé. Connectez-vous pour continuer.</p>}

          <form onSubmit={handleLogin}>
            <label htmlFor="login-role">Se connecter en tant que</label>
            <div className="login-input-wrap login-select-wrap">
              <GraduationCap size={18} aria-hidden="true" />
              <select id="login-role" value={role} onChange={(event) => setRole(event.target.value)}>
                <option value="admin">Administrateur</option>
                <option value="enseignant">Enseignant</option>
                <option value="etudiant">Étudiant</option>
              </select>
            </div>

            <label htmlFor="login-email">Adresse e-mail</label>
            <div className="login-input-wrap">
              <Mail size={18} aria-hidden="true" />
              <input
                id="login-email"
                type="email"
                placeholder="nom@etablissement.fr"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                autoComplete="username"
                required
              />
            </div>

            <label htmlFor="login-password">Mot de passe</label>
            <div className="login-input-wrap">
              <LockKeyhole size={18} aria-hidden="true" />
              <input
                id="login-password"
                type={showPassword ? "text" : "password"}
                placeholder="Saisissez votre mot de passe"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                autoComplete="current-password"
                required
              />
              <button
                type="button"
                className="password-toggle"
                onClick={() => setShowPassword((visible) => !visible)}
                aria-label={showPassword ? "Masquer le mot de passe" : "Afficher le mot de passe"}
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>

            {error && <p className="login-error" role="alert">{error}</p>}
            <button className="login-button" type="submit" disabled={submitting}>{submitting ? "Connexion…" : "Entrer dans mon espace"} <ArrowRight size={17} /></button>
          </form>

          <p className="signup-login-link">Pas encore de compte étudiant ? <Link to="/inscription">Créer un compte</Link></p>
          <div className="login-form-footer"><span className="footer-dot" /> Connexion sécurisée <span>·</span> EduManager © 2026</div>
        </div>
      </section>
    </main>
  );
}
