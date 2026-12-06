import { useEffect, useState } from "react";
import { Award, BookOpenCheck, Download, GraduationCap } from "lucide-react";
import noteService from "../services/serviceNOTES";
import moyenneService from "../services/servicesMOYENNES";
import { arr, id } from "../utils";
import { useSession } from "../contexts/SessionContext";
import { downloadTranscriptPdf } from "../utils/transcriptPdf";

const mention = (value) => value >= 16 ? "Très bien" : value >= 14 ? "Bien" : value >= 12 ? "Assez bien" : value >= 10 ? "Passable" : "Insuffisant";
const groupesNotes = [
  { type: "TP", label: "Travaux pratiques", className: "result-grade-tp" },
  { type: "DS", label: "Devoirs surveillés", className: "result-grade-ds" },
  { type: "EXAMEN", label: "Examens", className: "result-grade-exam" },
];

export default function MesResultats() {
  const { sessionToken, user } = useSession();
  const [notes, setNotes] = useState([]);
  const [moyenne, setMoyenne] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    Promise.all([
      noteService.getByEtudiant(user.idEtudiant, sessionToken),
      moyenneService.getByEtudiant(user.idEtudiant, sessionToken)
    ]).then(([notesResponse, moyenneResponse]) => {
      if (!active) return;
      setNotes(arr(notesResponse.data));
      setMoyenne(moyenneResponse.data);
    }).catch((requestError) => {
      if (active) setError(requestError?.message || "Impossible de charger vos résultats. Vérifiez le service SOAP.");
    }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [sessionToken, user.idEtudiant]);

  const average = moyenne?.moyenneGenerale == null ? null : Number(moyenne.moyenneGenerale);
  const admitted = average !== null && average >= 10;

  return (
    <div className="management-page results-page">
      <div className="page-heading">
        <div><span className="eyebrow">VOTRE PARCOURS SCOLAIRE</span><h1>Mes résultats</h1><p>Bonjour {user.name}, consultez vos notes et votre moyenne générale.</p></div>
        <div className="results-heading-actions"><button type="button" className="download-button" onClick={() => downloadTranscriptPdf({ student: user, notes, moyenne })} disabled={loading || Boolean(error)}><Download size={16} /> Télécharger le relevé PDF</button><span className="heading-icon"><GraduationCap size={21} /></span></div>
      </div>

      {error && <p className="error" role="alert">{error}</p>}
      {loading ? <div className="empty-classroom"><strong>Chargement de vos résultats…</strong></div> : <>
        <section className="student-list-panel student-result-summary">
          <div className="result-summary-icon"><Award size={23} /></div>
          <div className="result-summary-copy"><span className="eyebrow">MOYENNE GÉNÉRALE</span><strong>{average === null ? "—" : `${average.toFixed(2)}/20`}</strong><span>{average === null ? "Aucune note n’est encore enregistrée." : moyenne.mention || mention(average)}</span></div>
          <div className={`admission-card${admitted ? " admitted" : average === null ? " pending" : " not-admitted"}`}>
            <span>Décision</span>
            <strong>{average === null ? "En attente" : admitted ? "Admis" : "Ajourné"}</strong>
            <small>{average === null ? "Vos résultats apparaîtront ici." : admitted ? "Moyenne supérieure ou égale à 10/20" : "Moyenne inférieure à 10/20"}</small>
          </div>
        </section>

        {groupesNotes.map(({ type, label, className }) => {
          const notesDuType = notes.filter((note) => note.type === type);
          return <section className={`student-list-panel student-directory result-grade-group ${className}`} key={type}>
            <div className="student-list-heading"><div><span className="eyebrow">NOTES {type}</span><h2>{label}</h2><p>{notesDuType.length} évaluation{notesDuType.length === 1 ? "" : "s"}</p></div><span className="student-count"><BookOpenCheck size={15} /> {notesDuType.length} note{notesDuType.length === 1 ? "" : "s"}</span></div>
            {notesDuType.length ? <div className="table-wrap"><table><thead><tr><th>Matière</th><th>Coefficient</th><th>Note sur 20</th></tr></thead><tbody>
              {notesDuType.map((note) => <tr key={id(note)}><td><strong>{note.matiere?.intitule || "Matière"}</strong></td><td>{note.matiere?.coefficient ?? "—"}</td><td><strong className="grade-value">{Number(note.valeur).toLocaleString("fr-FR", { maximumFractionDigits: 2 })}/20</strong></td></tr>)}
            </tbody></table></div> : <div className="assignment-empty">Aucune note de type {type} n’est disponible pour le moment.</div>}
          </section>;
        })}

        {arr(moyenne?.detailParMatiere).length > 0 && <section className="student-list-panel student-directory">
          <div className="student-list-heading"><div><h2>Moyennes par matière</h2><p>La moyenne générale tient compte des coefficients.</p></div></div>
          <div className="table-wrap"><table><thead><tr><th>Matière</th><th>Coefficient</th><th>Notes saisies</th><th>Moyenne</th></tr></thead><tbody>
            {arr(moyenne.detailParMatiere).map((subject) => <tr key={subject.idMatiere}><td><strong>{subject.intitule}</strong></td><td>{subject.coefficient}</td><td>{subject.nbNotes}</td><td><strong className={Number(subject.moyenne) >= 10 ? "average-good" : ""}>{Number(subject.moyenne).toFixed(2)}/20</strong></td></tr>)}
          </tbody></table></div>
        </section>}
      </>}
    </div>
  );
}
