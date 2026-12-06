import { useEffect, useMemo, useState } from "react";
import { Award, ChartNoAxesColumn, Search } from "lucide-react";
import moyenneService from "../services/servicesMOYENNES";
import noteService from "../services/serviceNOTES";
import etudiantService from "../services/servicesETUDIANTS";
import matiereService from "../services/serviceMATIERES";
import { arr, id } from "../utils";
import { useSession } from "../contexts/SessionContext";

const apiMessage = (error) => error?.message || "Impossible de charger les moyennes. Vérifiez le service SOAP.";
const mention = (value) => value >= 16 ? "Très bien" : value >= 14 ? "Bien" : value >= 12 ? "Assez bien" : value >= 10 ? "Passable" : "Insuffisant";

export default function Moyennes() {
  const { sessionToken, user } = useSession();
  const [resultats, setResultats] = useState([]);
  const [etudiants, setEtudiants] = useState([]);
  const [matieres, setMatieres] = useState([]);
  const [notes, setNotes] = useState([]);
  const [filters, setFilters] = useState({ filiere: "", classe: "", query: "", idMatiere: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadAdmin = async () => setResultats(arr((await moyenneService.getAll(sessionToken)).data));
    const loadTeacher = async () => {
      const [studentsResponse, subjectsResponse, notesResponse] = await Promise.all([
        etudiantService.getAll(sessionToken), matiereService.getAll(sessionToken), noteService.getAll(sessionToken, "enseignant")
      ]);
      setEtudiants(arr(studentsResponse.data)); setMatieres(arr(subjectsResponse.data)); setNotes(arr(notesResponse.data));
      if (subjectsResponse.data.length === 1) setFilters((current) => ({ ...current, idMatiere: String(id(subjectsResponse.data[0])) }));
    };
    (user.role === "admin" ? loadAdmin() : loadTeacher()).catch((e) => setError(apiMessage(e))).finally(() => setLoading(false));
  }, [sessionToken, user.role]);

  const sourceStudents = user.role === "admin" ? resultats : etudiants;
  const filieres = useMemo(() => [...new Set(sourceStudents.map((student) => student.filiere).filter(Boolean))].sort(), [sourceStudents]);
  const classes = useMemo(() => [...new Set(sourceStudents.filter((student) => !filters.filiere || student.filiere === filters.filiere).map((student) => student.classe).filter(Boolean))].sort(), [sourceStudents, filters.filiere]);

  const moyennes = useMemo(() => {
    if (user.role === "admin") return resultats;
    const selectedSubject = filters.idMatiere;
    if (!selectedSubject) return [];
    return etudiants.map((student) => {
      const studentNotes = notes.filter((note) => String(note.idEtudiant) === String(id(student)) && String(note.idMatiere) === String(selectedSubject));
      const average = studentNotes.length ? studentNotes.reduce((sum, note) => sum + Number(note.valeur), 0) / studentNotes.length : null;
      return {
        ...student,
        moyenneGenerale: average === null ? null : Number(average.toFixed(2)),
        mention: average === null ? null : mention(average),
        statut: average === null ? null : average >= 10 ? "admis" : "ajourné"
      };
    });
  }, [user.role, resultats, etudiants, notes, filters.idMatiere]);

  const classement = useMemo(() => {
    const selection = moyennes.filter((student) => {
      const name = `${student.prenom || ""} ${student.nom || ""}`.toLocaleLowerCase("fr");
      return (!filters.filiere || student.filiere === filters.filiere)
        && (!filters.classe || student.classe === filters.classe)
        && (!filters.query || name.includes(filters.query.toLocaleLowerCase("fr")));
    }).sort((a, b) => {
      const averageA = a.moyenneGenerale ?? -1;
      const averageB = b.moyenneGenerale ?? -1;
      return averageB - averageA || (a.nom || "").localeCompare(b.nom || "", "fr") || (a.prenom || "").localeCompare(b.prenom || "", "fr");
    });
    let rank = 0;
    let previous = null;
    return selection.map((student, index) => {
      if (student.moyenneGenerale !== null && student.moyenneGenerale !== undefined) {
        if (previous === null || Number(student.moyenneGenerale) !== previous) rank = index + 1;
        previous = Number(student.moyenneGenerale);
      }
      return { ...student, rang: student.moyenneGenerale == null ? null : rank };
    });
  }, [moyennes, filters]);

  const moyennesRenseignees = classement.filter((student) => student.moyenneGenerale != null);
  const moyenneGroupe = moyennesRenseignees.length ? moyennesRenseignees.reduce((sum, student) => sum + Number(student.moyenneGenerale), 0) / moyennesRenseignees.length : null;
  const selectedSubject = matieres.find((subject) => String(id(subject)) === String(filters.idMatiere));

  return (
    <div className="management-page">
      <div className="page-heading"><div><span className="eyebrow">RÉSULTATS & CLASSEMENT</span><h1>Moyennes</h1><p>{user.role === "admin" ? "Classement général filtrable par filière et classe." : "Moyennes calculées uniquement pour vos matières."}</p></div><span className="heading-icon"><ChartNoAxesColumn size={21} /></span></div>

      <section className="student-list-panel results-panel">
        <div className="student-list-heading"><div><h2>{user.role === "admin" ? "Classement général" : "Classement par matière"}</h2><p>{user.role === "admin" ? "Les ex æquo partagent le même rang." : "Les notes et moyennes visibles sont limitées à la matière choisie."}</p></div><span className="student-count"><Award size={15} /> {moyennesRenseignees.length} moyenne{moyennesRenseignees.length === 1 ? "" : "s"}</span></div>
        <div className="filter-bar results-filters">
          {user.role === "enseignant" && <select aria-label="Matière enseignée" value={filters.idMatiere} onChange={(e) => setFilters({ ...filters, idMatiere: e.target.value })}><option value="">Choisir une matière</option>{matieres.map((subject) => <option key={id(subject)} value={id(subject)}>{subject.intitule}</option>)}</select>}
          <select aria-label="Filtrer par filière" value={filters.filiere} onChange={(e) => setFilters({ ...filters, filiere: e.target.value, classe: "" })}><option value="">Toutes les filières</option>{filieres.map((value) => <option key={value}>{value}</option>)}</select>
          <select aria-label="Filtrer par classe" value={filters.classe} onChange={(e) => setFilters({ ...filters, classe: e.target.value })}><option value="">Toutes les classes</option>{classes.map((value) => <option key={value}>{value}</option>)}</select>
          <label className="search-field"><Search size={16} /><input placeholder="Rechercher un étudiant" value={filters.query} onChange={(e) => setFilters({ ...filters, query: e.target.value })} /></label>
          <span className="average-summary">Moyenne du groupe <strong>{moyenneGroupe === null ? "—" : `${moyenneGroupe.toFixed(2)}/20`}</strong></span>
        </div>
        <p className="notice">{user.role === "admin" ? "Moyenne générale pondérée par le coefficient de chaque matière. L’admission est accordée à partir de 10/20." : `Moyenne arithmétique des notes de ${selectedSubject?.intitule || "la matière choisie"}. L’admission à la matière est accordée à partir de 10/20.`}</p>
        {error && <p className="error" role="alert">{error}</p>}
        {loading ? <div className="empty-classroom"><strong>Calcul des moyennes…</strong></div> : user.role === "enseignant" && !filters.idMatiere ? <div className="assignment-empty">Choisissez une matière pour afficher son classement.</div> : <div className="table-wrap"><table><thead><tr><th>Rang</th><th>Étudiant</th><th>Filière</th><th>Classe</th><th>{user.role === "admin" ? "Moyenne générale" : "Moyenne matière"}</th><th>Mention</th><th>Statut</th></tr></thead><tbody>
          {classement.map((student) => <tr key={id(student)}><td><span className={`rank-chip${student.rang === 1 ? " rank-first" : ""}`}>{student.rang ? `#${student.rang}` : "—"}</span></td><td><strong>{student.prenom} {student.nom}</strong></td><td>{student.filiere || "—"}</td><td>{student.classe || "—"}</td><td><strong className={student.moyenneGenerale >= 10 ? "average-good" : ""}>{student.moyenneGenerale == null ? "—" : `${Number(student.moyenneGenerale).toFixed(2)}/20`}</strong></td><td>{student.mention ? <span className="soft-tag">{student.mention}</span> : "—"}</td><td>{student.statut ? <span className={`status-tag${student.statut === "admis" ? " status-pass" : " status-fail"}`}>{student.statut}</span> : <span className="status-tag status-waiting">En attente</span>}</td></tr>)}
          {!classement.length && <tr><td colSpan="7" className="table-empty">Aucun résultat pour les filtres choisis.</td></tr>}
        </tbody></table></div>}
      </section>
    </div>
  );
}
