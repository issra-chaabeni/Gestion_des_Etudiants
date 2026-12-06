import { useEffect, useState } from "react";
import { BookOpen, BriefcaseBusiness, Plus, UsersRound, X } from "lucide-react";
import enseignantService from "../services/servicesENSEIGNANTS";
import matiereService from "../services/serviceMATIERES";
import { arr, id } from "../utils";
import { useSession } from "../contexts/SessionContext";

const contrats = [
  { value: "maitre_assistant", label: "Maître assistant" },
  { value: "vacataire", label: "Vacataire" },
  { value: "contractuel", label: "Contractuel" },
];
const initialForm = { nom: "", prenom: "", email: "", typeContrat: "contractuel", motDePasse: "" };
const apiMessage = (error, fallback) => error?.message || fallback;

export default function Enseignants() {
  const { sessionToken } = useSession();
  const [enseignants, setEnseignants] = useState([]);
  const [matieres, setMatieres] = useState([]);
  const [assignations, setAssignations] = useState({});
  const [form, setForm] = useState(initialForm);
  const [edition, setEdition] = useState(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  async function load() {
    setLoading(true);
    try {
      const [rEnseignants, rMatieres] = await Promise.all([enseignantService.getAll(sessionToken), matiereService.getAll(sessionToken)]);
      const subjects = arr(rMatieres.data);
      setEnseignants(arr(rEnseignants.data)); setMatieres(subjects);
      setAssignations(Object.fromEntries(subjects.map((m) => [id(m), String(m.idEnseignant)])));
      setError("");
    } catch (e) { setError(apiMessage(e, "Impossible de charger les enseignants et leurs matières.")); }
    finally { setLoading(false); }
  }

  useEffect(() => { load(); }, []);

  function annuler() { setEdition(null); setForm(initialForm); setError(""); }

  async function submit(event) {
    event.preventDefault(); setSaving(true); setError(""); setNotice("");
    try {
      if (edition !== null) await enseignantService.update(edition, form, sessionToken);
      else await enseignantService.create(form, sessionToken);
      annuler(); setNotice("La fiche enseignant a été enregistrée."); await load();
    } catch (e) { setError(apiMessage(e, "Enregistrement impossible. Vérifiez les informations et l’adresse e-mail.")); }
    finally { setSaving(false); }
  }

  async function supprimer(enseignant) {
    if (!window.confirm(`Supprimer ${enseignant.prenom} ${enseignant.nom} ?`)) return;
    try { await enseignantService.delete(id(enseignant), sessionToken); await load(); if (String(edition) === String(id(enseignant))) annuler(); }
    catch (e) { setError(apiMessage(e, "Suppression impossible. Réaffectez d’abord les matières de cet enseignant.")); }
  }

  async function affecter(matiere) {
    const idEnseignant = Number(assignations[id(matiere)]);
    if (!idEnseignant) { setError("Sélectionnez un enseignant pour cette matière."); return; }
    try {
      await matiereService.update(id(matiere), { intitule: matiere.intitule, coefficient: matiere.coefficient, idEnseignant }, sessionToken);
      setNotice(`La matière « ${matiere.intitule} » a été affectée.`); setError(""); await load();
    } catch (e) { setError(apiMessage(e, "Affectation de la matière impossible.")); }
  }

  const matieresParEnseignant = (teacherId) => matieres.filter((m) => String(m.idEnseignant) === String(teacherId));

  return (
    <div className="management-page">
      <div className="page-heading"><div><span className="eyebrow">ÉQUIPE PÉDAGOGIQUE</span><h1>Enseignants</h1><p>Gérer les fiches, les contrats et l’affectation des matières.</p></div><span className="heading-icon"><UsersRound size={21} /></span></div>

      <section className="student-list-panel management-form-panel">
        <div className="student-list-heading"><div><h2>{edition ? "Modifier un enseignant" : "Ajouter un enseignant"}</h2><p>Le type de contrat est enregistré dans le dossier enseignant.</p></div>{edition && <button className="quiet-button" type="button" onClick={annuler}><X size={15} /> Annuler</button>}</div>
        <form className="form student-form teacher-form" onSubmit={submit}>
          <label>Nom<input autoComplete="family-name" value={form.nom} onChange={(e) => setForm({ ...form, nom: e.target.value })} required maxLength={100} /></label>
          <label>Prénom<input autoComplete="given-name" value={form.prenom} onChange={(e) => setForm({ ...form, prenom: e.target.value })} required maxLength={100} /></label>
          <label>Adresse e-mail<input type="email" autoComplete="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required maxLength={254} /></label>
          <label>Type de contrat<select value={form.typeContrat} onChange={(e) => setForm({ ...form, typeContrat: e.target.value })}>{contrats.map((x) => <option value={x.value} key={x.value}>{x.label}</option>)}</select></label>
          <label>{edition ? "Nouveau mot de passe (facultatif)" : "Mot de passe de connexion"}<input type="password" autoComplete="new-password" value={form.motDePasse} onChange={(e) => setForm({ ...form, motDePasse: e.target.value })} required={!edition} minLength={12} maxLength={200} /></label>
          <button disabled={saving}><Plus size={16} /> {saving ? "Enregistrement…" : edition ? "Enregistrer les modifications" : "Ajouter l’enseignant"}</button>
        </form>
        {error && <p className="error" role="alert">{error}</p>}{notice && <p className="success-message" role="status">{notice}</p>}
      </section>

      <section className="student-list-panel student-directory">
        <div className="student-list-heading"><div><h2>Équipe enseignante</h2><p>{enseignants.length} enseignant{enseignants.length === 1 ? "" : "s"} enregistré{enseignants.length === 1 ? "" : "s"}</p></div><span className="student-count"><UsersRound size={15} /> {enseignants.length} profil{enseignants.length === 1 ? "" : "s"}</span></div>
        {loading ? <div className="empty-classroom"><strong>Chargement de l’équipe…</strong></div> : <div className="table-wrap"><table><thead><tr><th>Enseignant</th><th>E-mail</th><th>Contrat</th><th>Matières affectées</th><th>Actions</th></tr></thead><tbody>
          {enseignants.map((teacher, index) => { const assigned = matieresParEnseignant(id(teacher)); return <tr key={id(teacher)}><td><div className="table-person"><span className={`student-avatar avatar-${index % 5}`}>{`${teacher.prenom?.[0] || "E"}${teacher.nom?.[0] || ""}`.toUpperCase()}</span><span><strong>{teacher.prenom} {teacher.nom}</strong><small>Enseignant</small></span></div></td><td>{teacher.email}</td><td><span className="soft-tag"><BriefcaseBusiness size={13} /> {contrats.find((c) => c.value === teacher.typeContrat)?.label || "Contractuel"}</span></td><td>{assigned.length ? <span className="subject-list">{assigned.map((m) => m.intitule).join(", ")}</span> : <span className="muted-text">Aucune matière</span>}</td><td className="actions-cell"><button type="button" onClick={() => { setEdition(id(teacher)); setForm({ nom: teacher.nom, prenom: teacher.prenom, email: teacher.email, typeContrat: teacher.typeContrat || "contractuel", motDePasse: "" }); window.scrollTo({ top: 0, behavior: "smooth" }); }}>Modifier</button><button type="button" className="danger-button" onClick={() => supprimer(teacher)}>Supprimer</button></td></tr>; })}
          {!enseignants.length && <tr><td colSpan="5" className="table-empty">Aucun enseignant enregistré.</td></tr>}
        </tbody></table></div>}
      </section>

      <section className="student-list-panel student-directory assignment-panel">
        <div className="student-list-heading"><div><h2>Affecter les matières</h2><p>Chaque matière est rattachée à un enseignant responsable.</p></div><span className="heading-icon small-heading-icon"><BookOpen size={18} /></span></div>
        {!enseignants.length ? <div className="assignment-empty">Ajoutez d’abord un enseignant pour pouvoir affecter les matières.</div> : matieres.length ? <div className="assignment-list">{matieres.map((m) => <div className="assignment-row" key={id(m)}><div><strong>{m.intitule}</strong><small>Coefficient {m.coefficient}</small></div><select aria-label={`Enseignant pour ${m.intitule}`} value={assignations[id(m)] || ""} onChange={(e) => setAssignations({ ...assignations, [id(m)]: e.target.value })}>{enseignants.map((e) => <option key={id(e)} value={id(e)}>{e.prenom} {e.nom}</option>)}</select><button type="button" onClick={() => affecter(m)}>Enregistrer l’affectation</button></div>)}</div> : <div className="assignment-empty">Aucune matière à affecter. Créez d’abord les matières dans l’interface Matières.</div>}
      </section>
    </div>
  );
}
