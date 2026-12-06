export const arr=d=>Array.isArray(d)?d:Array.isArray(d?.data)?d.data:[];
export const id=x=>x?.id??x?.idEtudiant??x?.idEnseignant??x?.idMatiere??x?.idNote??x?.id_etudiant??x?.id_matiere??x?.id_note;
export const mention=n=>n>=16?"Très bien":n>=14?"Bien":n>=12?"Assez bien":n>=10?"Passable":"Insuffisant";
