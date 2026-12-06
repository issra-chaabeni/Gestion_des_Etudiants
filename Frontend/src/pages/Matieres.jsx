import { useEffect, useState } from "react";
import { BookOpen, Plus, X } from "lucide-react";
import matiereService from "../services/serviceMATIERES";
import enseignantService from "../services/servicesENSEIGNANTS";
import { arr, id } from "../utils";
import { useSession } from "../contexts/SessionContext";

const initialForm = { intitule: "", coefficient: "1", idEnseignant: "" };
const apiMessage = (error, fallback) => error?.message || fallback;

export default function Matieres() {
  const { sessionToken } = useSession();
  const [matieres, setMatieres] = useState([]);
  const [enseignants, setEnseignants] = useState([]);
  const [form, setForm] = useState(initialForm);
  const [edition, setEdition] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  async function load() {
    setLoading(true);
    try {
      const [rMatieres, rEnseignants] = await Promise.all([matiereService.getAll(sessionToken), enseignantService.getAll(sessionToken)]);
      setMatieres(arr(rMatieres.data)); setEnseignants(arr(rEnseignants.data)); setError("");
    } catch (e) { setError(apiMessage(e, "Impossible de charger les matières et enseignants.")); }
    finally { setLoading(false); }
  }

  useEffect(() => { load(); }, []);

  function annuler() { setEdition(null); setForm(initialForm); setError(""); }

  async function submit(event) {
    event.preventDefault(); setSaving(true); setError("");
    try {
      const payload = { ...form, coefficient: Number(form.coefficient), idEnseignant: Number(form.idEnseignant) };
      if (edition !== null) await matiereService.update(edition, payload, sessionToken);
      else await matiereService.create(payload, sessionToken);
      annuler(); await load();
    } catch (e) { setError(apiMessage(e, "Enregistrement impossible. Vérifiez l’intitulé et l’enseignant.")); }
    finally { setSaving(false); }
  }

  async function supprimer(matiere) {
    if (!window.confirm(`Supprimer la matière « ${matiere.intitule} » ?`)) return;
    try { await matiereService.delete(id(matiere), sessionToken); await load(); }
    catch (e) { setError(apiMessage(e, "Suppression impossible : des notes utilisent peut-être cette matière.")); }
  }

  return (
    <div className="management-page">
      <div className="page-heading"><div><span className="eyebrow">PROGRAMME PÉDAGOGIQUE</span><h1>Matières</h1><p>Gérer les matières, les coefficients et les enseignants responsables.</p></div><span className="heading-icon"><BookOpen size={21} /></span></div>
      <section className="student-list-panel management-form-panel">
        <div className="student-list-heading"><div><h2>{edition ? "Modifier une matière" : "Ajouter une matière"}</h2><p>Chaque matière est affectée à un enseignant.</p></div>{edition && <button type="button" className="quiet-button" onClick={annuler}><X size={15} /> Annuler</button>}</div>
        <form className="form student-form subject-form" onSubmit={submit}>
          <label>Intitulé<input placeholder="Ex. Mathématiques" value={form.intitule} onChange={(e) => setForm({ ...form, intitule: e.target.value })} required maxLength={150} /></label>
          <label>Coefficient<input type="number" min="0.01" step="0.01" value={form.coefficient} onChange={(e) => setForm({ ...form, coefficient: e.target.value })} required /></label>
          <label>Enseignant responsable<select required value={form.idEnseignant} disabled={!enseignants.length} onChange={(e) => setForm({ ...form, idEnseignant: e.target.value })}><option value="">Choisir un enseignant</option>{enseignants.map((e) => <option key={id(e)} value={id(e)}>{e.prenom} {e.nom}</option>)}</select></label>
          <button disabled={saving || !enseignants.length}><Plus size={16} /> {saving ? "Enregistrement…" : edition ? "Enregistrer les modifications" : "Ajouter la matière"}</button>
        </form>
        {!enseignants.length && !loading && <p className="notice">Ajoutez un enseignant avant de créer une matière.</p>}
        {error && <p className="error" role="alert">{error}</p>}
      </section>
      <section className="student-list-panel student-directory">
        <div className="student-list-heading"><div><h2>Catalogue des matières</h2><p>{matieres.length} matière{matieres.length === 1 ? "" : "s"}</p></div><span className="student-count"><BookOpen size={15} /> {matieres.length} au programme</span></div>
        {loading ? <div className="empty-classroom"><strong>Chargement des matières…</strong></div> : <div className="table-wrap"><table><thead><tr><th>Intitulé</th><th>Coefficient</th><th>Enseignant responsable</th><th>Actions</th></tr></thead><tbody>
          {matieres.map((m) => { const teacher = enseignants.find((e) => String(id(e)) === String(m.idEnseignant)); return <tr key={id(m)}><td><strong>{m.intitule}</strong></td><td>{m.coefficient}</td><td>{teacher ? `${teacher.prenom} ${teacher.nom}` : "Enseignant introuvable"}</td><td className="actions-cell"><button type="button" onClick={() => { setEdition(id(m)); setForm({ intitule: m.intitule, coefficient: String(m.coefficient), idEnseignant: String(m.idEnseignant) }); window.scrollTo({ top: 0, behavior: "smooth" }); }}>Modifier</button><button type="button" className="danger-button" onClick={() => supprimer(m)}>Supprimer</button></td></tr>; })}
          {!matieres.length && <tr><td colSpan="4" className="table-empty">Aucune matière créée.</td></tr>}
        </tbody></table></div>}
      </section>
    </div>
  );
}
