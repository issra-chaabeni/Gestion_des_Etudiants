import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  BookOpen,
  ClipboardCheck,
  GraduationCap,
  Sparkles,
  UsersRound,
} from "lucide-react";

import ClassroomScene from "../components/ClassroomScene";
import etudiantService from "../services/servicesETUDIANTS";
import enseignantService from "../services/servicesENSEIGNANTS";
import matiereService from "../services/serviceMATIERES";
import noteService from "../services/serviceNOTES";
import { useSession } from "../contexts/SessionContext";

const initialStats = { etudiants: 0, enseignants: 0, matieres: 0, notes: 0 };

export default function Dashboard() {
  const { sessionToken } = useSession();
  const [stats, setStats] = useState(initialStats);

  useEffect(() => {
    Promise.all([
      etudiantService.getAll(sessionToken), enseignantService.getAll(sessionToken),
      matiereService.getAll(sessionToken), noteService.getAll(sessionToken, "admin")
    ])
      .then(([etudiants, enseignants, matieres, notes]) => setStats({
        etudiants: etudiants.data.length,
        enseignants: enseignants.data.length,
        matieres: matieres.data.length,
        notes: notes.data.length,
      }))
      .catch(() => setStats(initialStats));
  }, []);

  const cards = [
    { label: "Étudiants inscrits", value: stats.etudiants, icon: UsersRound, tone: "mint", detail: "Votre communauté scolaire", path: "/etudiants" },
    { label: "Enseignants", value: stats.enseignants, icon: GraduationCap, tone: "lilac", detail: "Votre équipe pédagogique", path: "/enseignants" },
    { label: "Matières enseignées", value: stats.matieres, icon: BookOpen, tone: "peach", detail: "Au programme cette année", path: "/matieres" },
    { label: "Notes enregistrées", value: stats.notes, icon: ClipboardCheck, tone: "lilac", detail: "Suivi des apprentissages", path: "/notes" },
  ];

  return (
    <div className="dashboard-page">
      <div className="page-heading dashboard-heading">
        <div>
          <span className="eyebrow"><Sparkles size={14} /> BIENVENUE DANS VOTRE ESPACE</span>
          <h1>La classe prend vie.</h1>
          <p>Un regard clair sur votre établissement, jour après jour.</p>
        </div>
        <div className="heading-date"><span className="date-mark" /> PORTAIL SCOLAIRE</div>
      </div>

      <section className="classroom-hero" aria-label="Panorama animé d’une salle de classe">
        <ClassroomScene className="classroom-scene" />
        <div className="hero-vignette" />
        <div className="hero-copy">
          <span className="hero-label"><span className="hero-live-dot" /> UNE CLASSE, MILLE POSSIBILITÉS</span>
          <h2>Chaque jour,<br />une nouvelle leçon.</h2>
          <p>Accompagnez chaque élève dans son parcours et célébrez les progrès, petits et grands.</p>
          <Link className="hero-link" to="/etudiants">Découvrir ma classe <ArrowRight size={16} /></Link>
        </div>
        <div className="panorama-caption"><span className="caption-sun" /> L’AVENTURE D’APPRENDRE, ENSEMBLE</div>
      </section>

      <div className="section-heading stats-heading">
        <div><span className="eyebrow">VOTRE ÉTABLISSEMENT</span><h2>Les repères du jour</h2></div>
        <span className="overview-note">Une vue d’ensemble, en un instant</span>
      </div>

      <div className="stat-grid">
        {cards.map(({ label, value, icon: Icon, tone, detail, path }, index) => (
          <Link className={`stat-card stat-${tone}`} to={path} key={label} style={{ "--card-delay": `${index * 90}ms` }}>
            <span className="stat-icon"><Icon size={20} strokeWidth={1.8} /></span>
            <span className="stat-arrow"><ArrowRight size={16} /></span>
            <span className="stat-label">{label}</span>
            <strong className="stat-value">{value}</strong>
            <span className="stat-detail">{detail}</span>
          </Link>
        ))}
      </div>

      <div className="dashboard-lower">
        <section className="quick-panel">
          <div className="lower-heading"><div><span className="eyebrow">À PORTÉE DE MAIN</span><h2>Vos outils de classe</h2></div><GraduationCap size={24} /></div>
          <div className="quick-links">
            <Link to="/etudiants"><span className="quick-icon quick-mint"><UsersRound size={18} /></span><span><strong>Gérer les étudiants</strong><small>Suivre les parcours et inscriptions</small></span><ArrowRight size={16} /></Link>
            <Link to="/notes"><span className="quick-icon quick-peach"><ClipboardCheck size={18} /></span><span><strong>Suivre les évaluations</strong><small>Saisir et consulter les notes</small></span><ArrowRight size={16} /></Link>
            <Link to="/moyennes"><span className="quick-icon quick-lilac"><BookOpen size={18} /></span><span><strong>Voir les résultats</strong><small>Découvrir les moyennes de la classe</small></span><ArrowRight size={16} /></Link>
          </div>
        </section>
        <aside className="teacher-note">
          <div className="note-decoration"><span /><span /><span /><span /><span /></div>
          <span className="note-label">LE PETIT RAPPEL</span>
          <div className="note-quote">« L’éducation est l’arme la plus puissante pour changer le monde. »</div>
          <span className="note-author">NELSON MANDELA</span>
          <div className="note-rule" />
          <div className="note-footer"><span className="note-star"><Sparkles size={15} /></span><span>Une belle journée pour apprendre quelque chose de nouveau.</span></div>
        </aside>
      </div>
    </div>
  );
}
