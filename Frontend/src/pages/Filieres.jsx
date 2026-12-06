import { useEffect, useState } from "react";
import { BookOpen, GraduationCap, Plus, Trash2 } from "lucide-react";
import filiereService from "../services/serviceFILIERES";
import { arr } from "../utils";
import { useSession } from "../contexts/SessionContext";

export default function Filieres() {
  const { sessionToken } = useSession();
  const [filieres, setFilieres] = useState([]);
  const [nom, setNom] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  async function load() {
    setLoading(true);
    try {
      const response = await filiereService.getAll(sessionToken);
      setFilieres(arr(response.data));
      setError("");
    } catch (requestError) {
      setError(requestError?.message || "Impossible de charger les filières.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let active = true;
    filiereService.getAll(sessionToken).then((response) => {
      if (active) setFilieres(arr(response.data));
    }).catch((requestError) => {
      if (active) setError(requestError?.message || "Impossible de charger les filières.");
    }).finally(() => {
      if (active) setLoading(false);
    });
    return () => { active = false; };
  }, [sessionToken]);

  async function submit(event) {
    event.preventDefault();
    setSaving(true);
    setError("");
    try {
      await filiereService.create(nom.trim(), sessionToken);
      setNom("");
      await load();
    } catch (requestError) {
      setError(requestError?.message || "Impossible d’ajouter cette filière.");
    } finally {
      setSaving(false);
    }
  }

  async function supprimer(filiere) {
    if (!window.confirm(`Supprimer la filière « ${filiere.nom} » ?`)) return;
    setError("");
    try {
      await filiereService.delete(filiere.nom, sessionToken);
      await load();
    } catch (requestError) {
      setError(requestError?.message || "Impossible de supprimer cette filière.");
    }
  }

  return (
    <div className="management-page">
      <div className="page-heading">
        <div><span className="eyebrow">PARCOURS DE FORMATION</span><h1>Filières</h1><p>Ajoutez les formations disponibles pour les étudiants et leurs inscriptions.</p></div>
        <span className="heading-icon"><GraduationCap size={21} /></span>
      </div>

      <section className="student-list-panel management-form-panel">
        <div className="student-list-heading"><div><h2>Ajouter une filière</h2><p>Les nouvelles filières apparaîtront dans les formulaires d’inscription.</p></div></div>
        <form className="form student-form filiere-form" onSubmit={submit}>
          <label>Nom de la filière<input placeholder="Ex. Informatique de gestion" value={nom} onChange={(event) => setNom(event.target.value)} required maxLength={100} /></label>
          <button disabled={saving}><Plus size={16} /> {saving ? "Ajout…" : "Ajouter la filière"}</button>
        </form>
        {error && <p className="error" role="alert">{error}</p>}
      </section>

      <section className="student-list-panel student-directory">
        <div className="student-list-heading"><div><h2>Filières disponibles</h2><p>{filieres.length} formation{filieres.length === 1 ? "" : "s"}</p></div><span className="student-count"><BookOpen size={15} /> Catalogue des parcours</span></div>
        {loading ? <div className="empty-classroom"><strong>Chargement des filières…</strong></div> : (
          <div className="table-wrap"><table><thead><tr><th>Filière</th><th>Actions</th></tr></thead><tbody>
            {filieres.map((filiere) => <tr key={filiere.nom}><td><span className="soft-tag"><GraduationCap size={13} /> {filiere.nom}</span></td><td className="actions-cell"><button type="button" className="danger-button" onClick={() => supprimer(filiere)}><Trash2 size={13} /> Supprimer</button></td></tr>)}
            {!filieres.length && <tr><td colSpan="2" className="table-empty">Aucune filière n’a été ajoutée.</td></tr>}
          </tbody></table></div>
        )}
      </section>
    </div>
  );
}
