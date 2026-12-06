import { useEffect, useState } from "react";
import { ArrowRight, BookOpen, GraduationCap, LockKeyhole, Mail, UserRound } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import ClassroomScene from "../components/ClassroomScene";
import authService from "../services/serviceAUTH";
import filiereService from "../services/serviceFILIERES";
import { arr } from "../utils";

const initialForm = { nom: "", prenom: "", email: "", classe: "", filiere: "", motDePasse: "", confirmation: "" };

export default function Inscription() {
  const navigate = useNavigate();
  const [filieres, setFilieres] = useState([]);
  const [form, setForm] = useState(initialForm);
  const [error, setError] = useState("");
  const [loadingFilieres, setLoadingFilieres] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let active = true;
    filiereService.getAll().then(({ data }) => {
      if (active) setFilieres(arr(data).map((filiere) => filiere.nom).filter(Boolean));
    }).catch((requestError) => {
      if (active) setError(requestError?.message || "Impossible de charger les filières disponibles.");
    }).finally(() => { if (active) setLoadingFilieres(false); });
    return () => { active = false; };
  }, []);

  async function submit(event) {
    event.preventDefault();
    setError("");
    if (form.motDePasse !== form.confirmation) {
      setError("Les deux mots de passe ne correspondent pas.");
      return;
    }
    setSubmitting(true);
    try {
      await authService.register({
        nom: form.nom.trim(),
        prenom: form.prenom.trim(),
        email: form.email.trim(),
        classe: form.classe.trim(),
        filiere: form.filiere,
        motDePasse: form.motDePasse,
      });
      navigate("/login?inscription=ok", { replace: true });
    } catch (requestError) {
      setError(requestError?.message || "La création du compte a échoué. Vérifiez les informations saisies.");
    } finally {
      setSubmitting(false);
    }
  }

  const change = (field) => (event) => setForm((current) => ({ ...current, [field]: event.target.value }));

  return (
    <main className="login-page signup-page">
      <section className="login-showcase" aria-label="EduManager, espace éducatif">
        <ClassroomScene className="login-scene" />
        <div className="login-showcase-shade" />
        <div className="login-brand">
          <span className="brand-icon"><GraduationCap size={24} /></span>
          <span className="brand-copy"><strong>EduManager</strong><small>ESPACE ÉDUCATIF</small></span>
        </div>
        <div className="login-story">
          <span className="hero-label"><BookOpen size={14} /> UNE NOUVELLE ANNÉE, UN NOUVEAU DÉPART</span>
          <h1>Votre parcours<br />commence <em>ici.</em></h1>
          <p>Créez votre espace étudiant pour retrouver vos résultats et suivre votre progression.</p>
        </div>
        <div className="login-showcase-footer"><span>UN ESPACE POUR CHAQUE PARCOURS</span><span className="footer-separator" /><span>EDUMANAGER</span></div>
      </section>

      <section className="login-form-panel signup-form-panel">
        <div className="login-form-wrap signup-form-wrap">
          <span className="login-mobile-brand"><span className="brand-icon"><GraduationCap size={22} /></span><strong>EduManager</strong></span>
          <div className="login-welcome-mark"><UserRound size={19} /></div>
          <span className="eyebrow">VOTRE ESPACE ÉTUDIANT</span>
          <h2>Créer mon compte.</h2>
          <p className="login-subtitle">Inscrivez-vous pour accéder à vos résultats.</p>

          <form className="signup-form" onSubmit={submit}>
            <div className="signup-fields-row">
              <label>Prénom<div className="login-input-wrap"><UserRound size={16} aria-hidden="true" /><input autoComplete="given-name" value={form.prenom} onChange={change("prenom")} required maxLength={100} /></div></label>
              <label>Nom<div className="login-input-wrap"><input autoComplete="family-name" value={form.nom} onChange={change("nom")} required maxLength={100} /></div></label>
            </div>
            <label>Adresse e-mail<div className="login-input-wrap"><Mail size={16} aria-hidden="true" /><input type="email" autoComplete="email" placeholder="nom@etablissement.fr" value={form.email} onChange={change("email")} required maxLength={254} /></div></label>
            <div className="signup-fields-row">
              <label>Filière<div className="login-input-wrap login-select-wrap"><GraduationCap size={16} aria-hidden="true" /><select value={form.filiere} onChange={change("filiere")} required disabled={loadingFilieres || !filieres.length}><option value="">{loadingFilieres ? "Chargement…" : filieres.length ? "Choisir une filière" : "Aucune filière disponible"}</option>{filieres.map((filiere) => <option key={filiere} value={filiere}>{filiere}</option>)}</select></div></label>
              <label>Classe<div className="login-input-wrap"><BookOpen size={16} aria-hidden="true" /><input placeholder="Ex. L1" value={form.classe} onChange={change("classe")} required maxLength={100} /></div></label>
            </div>
            {!loadingFilieres && !filieres.length && <p className="signup-help">Aucune filière n’a été créée. Contactez l’administration de votre établissement.</p>}
            <label>Mot de passe<div className="login-input-wrap"><LockKeyhole size={16} aria-hidden="true" /><input type="password" autoComplete="new-password" value={form.motDePasse} onChange={change("motDePasse")} required minLength={12} maxLength={200} /></div></label>
            <label>Confirmer le mot de passe<div className="login-input-wrap"><LockKeyhole size={16} aria-hidden="true" /><input type="password" autoComplete="new-password" value={form.confirmation} onChange={change("confirmation")} required minLength={12} maxLength={200} /></div></label>
            <p className="signup-help">Utilisez au moins 12 caractères pour sécuriser votre compte.</p>
            {error && <p className="login-error" role="alert">{error}</p>}
            <button className="login-button" type="submit" disabled={submitting || loadingFilieres || !filieres.length}>{submitting ? "Création du compte…" : "Créer mon compte étudiant"} <ArrowRight size={17} /></button>
          </form>

          <p className="signup-login-link">Vous avez déjà un compte ? <Link to="/login">Se connecter</Link></p>
          <div className="login-form-footer"><span className="footer-dot" /> Inscription sécurisée <span>·</span> EduManager © 2026</div>
        </div>
      </section>
    </main>
  );
}
