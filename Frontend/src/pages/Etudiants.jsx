import { useCallback, useEffect, useMemo, useState } from "react";
import { GraduationCap, Plus, Search, UsersRound, X } from "lucide-react";
import etudiantService from "../services/servicesETUDIANTS";
import filiereService from "../services/serviceFILIERES";
import { useSession } from "../contexts/SessionContext";
import { arr, id } from "../utils";

const initialForm = { nom: "", prenom: "", email: "", filiere: "", classe: "", motDePasse: "" };
const apiMessage = (error, fallback) => error?.message || fallback;

export default function Etudiants() {
  const { sessionToken } = useSession();
  const [etudiants, setEtudiants] = useState([]);
  const [filieres, setFilieres] = useState([]);
  const [form, setForm] = useState(initialForm);
  const [edition, setEdition] = useState(null);
  const [filters, setFilters] = useState({ query: "", filiere: "", classe: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const fetchData = useCallback(async () => {
    const [rEtudiants, rFilieres] = await Promise.all([etudiantService.getAll(sessionToken), filiereService.getAll(sessionToken)]);
    return {
      etudiants: arr(rEtudiants.data),
      filieres: arr(rFilieres.data).map((filiere) => filiere.nom).filter(Boolean)
    };
  }, [sessionToken]);

  async function load() {
    setLoading(true);
    try {
      const data = await fetchData();
      setEtudiants(data.etudiants);
      setFilieres(data.filieres);
      setError("");
    } catch (e) {
      setError(apiMessage(e, "Impossible de charger les étudiants. Vérifiez que le backend SOAP et la base sont disponibles."));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let active = true;
    fetchData().then((data) => {
      if (!active) return;
      setEtudiants(data.etudiants);
      setFilieres(data.filieres);
      setError("");
    }).catch((requestError) => {
      if (active) setError(apiMessage(requestError, "Impossible de charger les étudiants et filières."));
    }).finally(() => {
      if (active) setLoading(false);
    });
    return () => { active = false; };
  }, [fetchData]);

  const legacyFiliere = edition && form.filiere && !filieres.includes(form.filiere) ? form.filiere : "";
  const classes = useMemo(() => [...new Set(etudiants.filter((e) => !filters.filiere || e.filiere === filters.filiere).map((e) => e.classe).filter(Boolean))].sort(), [etudiants, filters.filiere]);
  const visibles = useMemo(() => etudiants.filter((e) => {
    const texte = `${e.nom} ${e.prenom} ${e.email}`.toLocaleLowerCase("fr");
    return (!filters.query || texte.includes(filters.query.toLocaleLowerCase("fr")))
      && (!filters.filiere || e.filiere === filters.filiere)
      && (!filters.classe || e.classe === filters.classe);
  }), [etudiants, filters]);

  function annulerEdition() {
    setEdition(null);
    setForm(initialForm);
    setError("");
  }

  async function submit(event) {
    event.preventDefault();
    setSaving(true);
    setError("");
    try {
      if (edition !== null) await etudiantService.update(edition, form, sessionToken);
      else await etudiantService.create(form, sessionToken);
      annulerEdition();
      await load();
    } catch (e) {
      setError(apiMessage(e, "Enregistrement impossible. Vérifiez les informations et l’adresse e-mail."));
    } finally {
      setSaving(false);
    }
  }

  async function supprimer(etudiant) {
    if (!window.confirm(`Supprimer ${etudiant.prenom} ${etudiant.nom} et ses notes ?`)) return;
    try {
      await etudiantService.delete(id(etudiant), sessionToken);
      await load();
      if (String(edition) === String(id(etudiant))) annulerEdition();
    } catch (e) {
      setError(apiMessage(e, "Suppression impossible."));
    }
  }

  return (
    <div className="management-page student-page">
      <div className="page-heading">
        <div><span className="eyebrow">INSCRIPTIONS & PARCOURS</span><h1>Les étudiants</h1><p>Créer, modifier et classer les étudiants par filière et par classe.</p></div>
        <span className="heading-icon"><UsersRound size={21} /></span>
      </div>

      <section className="student-list-panel management-form-panel">
        <div className="student-list-heading">
          <div><h2>{edition ? "Modifier un étudiant" : "Nouvelle inscription"}</h2><p>Les informations de classe servent aussi au filtrage des notes et des moyennes.</p></div>
          {edition && <button type="button" className="quiet-button" onClick={annulerEdition}><X size={15} /> Annuler</button>}
        </div>
        <form className="form student-form" onSubmit={submit}>
          <label>Nom<input autoComplete="family-name" value={form.nom} onChange={(e) => setForm({ ...form, nom: e.target.value })} required maxLength={100} /></label>
          <label>Prénom<input autoComplete="given-name" value={form.prenom} onChange={(e) => setForm({ ...form, prenom: e.target.value })} required maxLength={100} /></label>
          <label>Adresse e-mail<input type="email" autoComplete="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required maxLength={254} /></label>
          <label>Filière<select value={form.filiere} onChange={(e) => setForm({ ...form, filiere: e.target.value })} required disabled={!filieres.length && !legacyFiliere}><option value="">Choisir une filière</option>{legacyFiliere && <option value={legacyFiliere}>{legacyFiliere} · ancienne inscription</option>}{filieres.map((filiere) => <option key={filiere} value={filiere}>{filiere}</option>)}</select></label>
          <label>Classe<input placeholder="Ex. L2" value={form.classe} onChange={(e) => setForm({ ...form, classe: e.target.value })} required maxLength={100} /></label>
          <label>{edition ? "Nouveau mot de passe (facultatif)" : "Mot de passe de connexion"}<input type="password" autoComplete={edition ? "new-password" : "new-password"} value={form.motDePasse} onChange={(e) => setForm({ ...form, motDePasse: e.target.value })} required={!edition} minLength={12} maxLength={200} /></label>
          <button disabled={saving || (!filieres.length && !legacyFiliere)}><Plus size={16} /> {saving ? "Enregistrement…" : edition ? "Enregistrer les modifications" : "Ajouter l’étudiant"}</button>
        </form>
        {!filieres.length && !loading && <p className="notice">Ajoutez une filière dans la page « Filières » avant de créer un étudiant.</p>}
        {error && <p className="error" role="alert">{error}</p>}
      </section>

      <section className="student-list-panel student-directory">
        <div className="student-list-heading">
          <div><h2>Répertoire des étudiants</h2><p>{visibles.length} résultat{visibles.length === 1 ? "" : "s"} sur {etudiants.length}</p></div>
          <span className="student-count"><UsersRound size={15} /> {etudiants.length} inscrit{etudiants.length === 1 ? "" : "s"}</span>
        </div>
        <div className="filter-bar student-filters">
          <label className="search-field"><Search size={16} /><input placeholder="Rechercher un nom ou un e-mail" value={filters.query} onChange={(e) => setFilters({ ...filters, query: e.target.value })} /></label>
          <select aria-label="Filtrer par filière" value={filters.filiere} onChange={(e) => setFilters({ ...filters, filiere: e.target.value, classe: "" })}>
            <option value="">Toutes les filières</option>{filieres.map((x) => <option key={x}>{x}</option>)}
          </select>
          <select aria-label="Filtrer par classe" value={filters.classe} onChange={(e) => setFilters({ ...filters, classe: e.target.value })}>
            <option value="">Toutes les classes</option>{classes.map((x) => <option key={x}>{x}</option>)}
          </select>
        </div>
        {loading ? <div className="empty-classroom"><strong>Chargement des étudiants…</strong></div> : visibles.length ? (
          <div className="table-wrap"><table><thead><tr><th>Étudiant</th><th>Filière</th><th>Classe</th><th>E-mail</th><th>Actions</th></tr></thead>
            <tbody>{visibles.map((etudiant, index) => <tr key={id(etudiant)}>
              <td><div className="table-person"><span className={`student-avatar avatar-${index % 5}`}>{`${etudiant.prenom?.[0] || "É"}${etudiant.nom?.[0] || ""}`.toUpperCase()}</span><span><strong>{etudiant.prenom} {etudiant.nom}</strong><small>Étudiant</small></span></div></td>
              <td><span className="soft-tag"><GraduationCap size={13} /> {etudiant.filiere || "À définir"}</span></td>
              <td>{etudiant.classe}</td><td>{etudiant.email}</td>
              <td className="actions-cell"><button type="button" onClick={() => { setEdition(id(etudiant)); setForm({ nom: etudiant.nom, prenom: etudiant.prenom, email: etudiant.email, filiere: etudiant.filiere || "", classe: etudiant.classe, motDePasse: "" }); window.scrollTo({ top: 0, behavior: "smooth" }); }}>Modifier</button><button type="button" className="danger-button" onClick={() => supprimer(etudiant)}>Supprimer</button></td>
            </tr>)}</tbody>
          </table></div>
        ) : <div className="empty-classroom"><span className="empty-icon"><UsersRound size={22} /></span><strong>{etudiants.length ? "Aucun étudiant pour ces filtres" : "Aucune inscription pour le moment"}</strong><p>Ajoutez un étudiant ou modifiez les filtres de recherche.</p></div>}
      </section>
    </div>
  );
}
