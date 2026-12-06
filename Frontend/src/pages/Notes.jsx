import { useEffect, useMemo, useState } from "react";
import { ClipboardCheck, Filter, Plus, Search, X } from "lucide-react";
import noteService from "../services/serviceNOTES";
import etudiantService from "../services/servicesETUDIANTS";
import matiereService from "../services/serviceMATIERES";
import { arr, id } from "../utils";
import { useSession } from "../contexts/SessionContext";

const initialForm = { idEtudiant: "", idMatiere: "", valeur: "", type: "EXAMEN" };
const apiMessage = (error, fallback) => error?.message || fallback;

export default function Notes() {
  const { sessionToken, user } = useSession();
  const [notes, setNotes] = useState([]);
  const [etudiants, setEtudiants] = useState([]);
  const [matieres, setMatieres] = useState([]);
  const [form, setForm] = useState(initialForm);
  const [edition, setEdition] = useState(null);
  const [filters, setFilters] = useState({ filiere: "", classe: "", query: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  async function load() {
    setLoading(true);
    try {
      const [rNotes, rEtudiants, rMatieres] = await Promise.all([
        noteService.getAll(sessionToken, user.role),
        etudiantService.getAll(sessionToken),
        matiereService.getAll(sessionToken)
      ]);
      setNotes(arr(rNotes.data)); setEtudiants(arr(rEtudiants.data)); setMatieres(arr(rMatieres.data)); setError("");
    } catch (e) {
      setError(apiMessage(e, "Impossible de charger les notes, les étudiants ou les matières."));
    } finally { setLoading(false); }
  }

  useEffect(() => { load(); }, []);

  const filieres = useMemo(() => [...new Set(etudiants.map((e) => e.filiere).filter(Boolean))].sort(), [etudiants]);
  const classes = useMemo(() => [...new Set(etudiants.filter((e) => !filters.filiere || e.filiere === filters.filiere).map((e) => e.classe).filter(Boolean))].sort(), [etudiants, filters.filiere]);
  const etudiantsFiltres = useMemo(() => etudiants.filter((e) => (!filters.filiere || e.filiere === filters.filiere) && (!filters.classe || e.classe === filters.classe)), [etudiants, filters.filiere, filters.classe]);
  const notesFiltrees = useMemo(() => notes.filter((n) => {
    const etudiant = etudiants.find((e) => String(id(e)) === String(n.idEtudiant));
    const nom = `${etudiant?.prenom || ""} ${etudiant?.nom || ""}`.toLocaleLowerCase("fr");
    return (!filters.filiere || etudiant?.filiere === filters.filiere)
      && (!filters.classe || etudiant?.classe === filters.classe)
      && (!filters.query || nom.includes(filters.query.toLocaleLowerCase("fr")));
  }), [notes, etudiants, filters]);

  function choisirFiltre(cle, valeur) {
    setFilters((current) => ({ ...current, [cle]: valeur, ...(cle === "filiere" ? { classe: "" } : {}) }));
    setForm(initialForm);
    setEdition(null);
  }

  function annuler() { setForm(initialForm); setEdition(null); setError(""); }

  async function submit(event) {
    event.preventDefault(); setSaving(true); setError("");
    try {
      const note = { idEtudiant: Number(form.idEtudiant), idMatiere: Number(form.idMatiere), valeur: Number(form.valeur), type: form.type, filiere: filters.filiere, classe: filters.classe };
      if (edition !== null) await noteService.update(edition, { valeur: note.valeur, type: note.type }, sessionToken);
      else await noteService.create(note, sessionToken);
      annuler(); await load();
    } catch (e) { setError(apiMessage(e, "Enregistrement impossible. Vérifiez la note et les associations.")); }
    finally { setSaving(false); }
  }

  async function supprimer(note) {
    if (!window.confirm("Supprimer cette note ?")) return;
    try { await noteService.delete(id(note), sessionToken); await load(); }
    catch (e) { setError(apiMessage(e, "Suppression impossible.")); }
  }

  const nomEtudiant = (studentId) => { const e = etudiants.find((x) => String(id(x)) === String(studentId)); return e ? `${e.prenom} ${e.nom}` : "Étudiant inconnu"; };
  const nomMatiere = (subjectId) => matieres.find((x) => String(id(x)) === String(subjectId))?.intitule || "Matière inconnue";

  return (
    <div className="management-page">
      <div className="page-heading"><div><span className="eyebrow">ÉVALUATIONS & SUIVI</span><h1>Notes</h1><p>{user.role === "enseignant" ? "Les matières disponibles sont limitées à vos affectations." : "La saisie est limitée aux étudiants de la filière et de la classe sélectionnées."}</p></div><span className="heading-icon"><ClipboardCheck size={21} /></span></div>

      <section className="student-list-panel management-form-panel">
        <div className="student-list-heading"><div><h2>{edition ? "Modifier une note" : "Saisir une note"}</h2><p>Choisissez d’abord le groupe, puis l’étudiant concerné.</p></div>{edition && <button className="quiet-button" type="button" onClick={annuler}><X size={15} /> Annuler</button>}</div>
        <div className="filter-bar grade-filters">
          <label><span>Filière</span><select value={filters.filiere} onChange={(e) => choisirFiltre("filiere", e.target.value)}><option value="">Toutes les filières</option>{filieres.map((x) => <option key={x}>{x}</option>)}</select></label>
          <label><span>Classe</span><select value={filters.classe} onChange={(e) => choisirFiltre("classe", e.target.value)}><option value="">Toutes les classes</option>{classes.map((x) => <option key={x}>{x}</option>)}</select></label>
          <span className="filter-result"><Filter size={14} /> {etudiantsFiltres.length} étudiant{etudiantsFiltres.length === 1 ? "" : "s"} sélectionnable{etudiantsFiltres.length === 1 ? "" : "s"}</span>
        </div>
        <form className="form grade-form" onSubmit={submit}>
          <label>Étudiant<select required value={form.idEtudiant} disabled={edition !== null || etudiantsFiltres.length === 0 || !filters.filiere || !filters.classe} onChange={(e) => setForm({ ...form, idEtudiant: e.target.value })}><option value="">{!filters.filiere || !filters.classe ? "Choisir une filière et une classe" : "Choisir un étudiant"}</option>{etudiantsFiltres.map((e) => <option key={id(e)} value={id(e)}>{e.prenom} {e.nom} · {e.classe}</option>)}</select></label>
          <label>Matière<select required value={form.idMatiere} disabled={edition !== null} onChange={(e) => setForm({ ...form, idMatiere: e.target.value })}><option value="">Choisir une matière</option>{matieres.map((m) => <option key={id(m)} value={id(m)}>{m.intitule}</option>)}</select></label>
          <label>Note sur 20<input type="number" min="0" max="20" step="0.01" required placeholder="Ex. 14,5" value={form.valeur} onChange={(e) => setForm({ ...form, valeur: e.target.value })} /></label>
          <label>Évaluation<select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}><option value="DS">Devoir surveillé</option><option value="EXAMEN">Examen</option><option value="TP">Travaux pratiques</option></select></label>
          <button disabled={saving || !matieres.length || !etudiantsFiltres.length || (!edition && (!filters.filiere || !filters.classe))}><Plus size={16} /> {saving ? "Enregistrement…" : edition ? "Enregistrer" : "Ajouter la note"}</button>
        </form>
        {(!filters.filiere || !filters.classe) && !edition && <p className="filter-hint">Sélectionnez une filière et une classe pour limiter la saisie à ce groupe.</p>}
        {error && <p className="error" role="alert">{error}</p>}
      </section>

      <section className="student-list-panel student-directory">
        <div className="student-list-heading"><div><h2>Notes enregistrées</h2><p>{notesFiltrees.length} résultat{notesFiltrees.length === 1 ? "" : "s"}</p></div><label className="search-field compact-search"><Search size={15} /><input placeholder="Rechercher un étudiant" value={filters.query} onChange={(e) => setFilters({ ...filters, query: e.target.value })} /></label></div>
        {loading ? <div className="empty-classroom"><strong>Chargement des notes…</strong></div> : <div className="table-wrap"><table><thead><tr><th>Étudiant</th><th>Filière</th><th>Classe</th><th>Matière</th><th>Évaluation</th><th>Note</th><th>Actions</th></tr></thead><tbody>
          {notesFiltrees.map((note) => { const etudiant = etudiants.find((e) => String(id(e)) === String(note.idEtudiant)); return <tr key={id(note)}><td>{nomEtudiant(note.idEtudiant)}</td><td>{etudiant?.filiere || "—"}</td><td>{etudiant?.classe || "—"}</td><td>{nomMatiere(note.idMatiere)}</td><td>{note.type}</td><td><strong className="grade-value">{Number(note.valeur).toLocaleString("fr-FR", { maximumFractionDigits: 2 })}/20</strong></td><td className="actions-cell"><button type="button" onClick={() => { setEdition(id(note)); setForm({ idEtudiant: String(note.idEtudiant), idMatiere: String(note.idMatiere), valeur: String(note.valeur), type: note.type }); }}>Modifier</button><button type="button" className="danger-button" onClick={() => supprimer(note)}>Supprimer</button></td></tr>; })}
          {!notesFiltrees.length && <tr><td colSpan="7" className="table-empty">{notes.length ? "Aucune note ne correspond aux filtres." : "Aucune note enregistrée."}</td></tr>}
        </tbody></table></div>}
      </section>
    </div>
  );
}
