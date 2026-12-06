const encoder = new TextEncoder();
const PAGE_WIDTH = 595;
const MARGIN = 32;
const TABLE_WIDTH = PAGE_WIDTH - MARGIN * 2;
const COLUMNS = [
  { label: "Matiere", width: 171, align: "left" },
  { label: "DS", width: 58, align: "center" },
  { label: "TP", width: 58, align: "center" },
  { label: "Examen", width: 64, align: "center" },
  { label: "Moyenne /20", width: 72, align: "center" },
  { label: "Coef.", width: 44, align: "center" },
  { label: "Resultat", width: 64, align: "center" },
];

const COLORS = {
  ink: "0.15 0.22 0.20",
  green: "0.12 0.29 0.24",
  greenLight: "0.91 0.95 0.90",
  canvas: "0.97 0.98 0.95",
  line: "0.82 0.86 0.82",
  muted: "0.43 0.50 0.45",
  watermark: "0.94 0.95 0.92",
  white: "1 1 1",
  admitted: "0.20 0.43 0.29",
  pending: "0.49 0.48 0.36",
  rejected: "0.60 0.30 0.23",
};

function pdfText(value) {
  return String(value ?? "")
    .replaceAll("œ", "oe").replaceAll("Œ", "OE")
    .replaceAll("æ", "ae").replaceAll("Æ", "AE")
    .replaceAll("—", "-").replaceAll("–", "-").replaceAll("’", "'")
    .normalize("NFD").replace(/[\u0300-\u036f]/gu, "")
    .replace(/[^\x20-\x7E]/gu, "?");
}

function escapePdf(value) {
  return pdfText(value).replaceAll("\\", "\\\\").replaceAll("(", "\\(").replaceAll(")", "\\)");
}

function asArray(value) {
  return value == null ? [] : Array.isArray(value) ? value : [value];
}

function formatScore(value) {
  const score = Number(value);
  return Number.isFinite(score) ? score.toLocaleString("fr-FR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : "—";
}

function fitText(value, maxCharacters) {
  const text = pdfText(value);
  return text.length > maxCharacters ? text.slice(0, maxCharacters - 3) + "..." : text;
}

function wrapText(value, maxCharacters) {
  const text = pdfText(value).trim();
  if (!text) return [""];
  const lines = [];
  let line = "";
  for (const originalWord of text.split(/\s+/u)) {
    let word = originalWord;
    while (word.length > maxCharacters) {
      if (line) {
        lines.push(line);
        line = "";
      }
      lines.push(word.slice(0, maxCharacters));
      word = word.slice(maxCharacters);
    }
    const candidate = line ? line + " " + word : word;
    if (candidate.length > maxCharacters && line) {
      lines.push(line);
      line = word;
    } else {
      line = candidate;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function textCommand(commands, value, x, y, options = {}) {
  const size = options.size || 9;
  const font = options.bold ? "F2" : "F1";
  const color = options.color || COLORS.ink;
  const text = pdfText(value);
  const estimatedWidth = text.length * size * (options.bold ? 0.54 : 0.5);
  const left = options.align === "center" ? x - estimatedWidth / 2
    : options.align === "right" ? x - estimatedWidth : x;
  commands.push("BT /" + font + " " + size + " Tf " + color + " rg " + left.toFixed(2) + " " + y.toFixed(2) + " Td (" + escapePdf(text) + ") Tj ET");
}

function rect(commands, x, y, width, height, options = {}) {
  if (options.fill) commands.push(options.fill + " rg " + x + " " + y + " " + width + " " + height + " re f");
  if (options.stroke) commands.push((options.strokeWidth || 0.7) + " w " + options.stroke + " RG " + x + " " + y + " " + width + " " + height + " re S");
}

function line(commands, x1, y1, x2, y2, color = COLORS.line, width = 0.7) {
  commands.push(width + " w " + color + " RG " + x1 + " " + y1 + " m " + x2 + " " + y2 + " l S");
}

function subjectRows(notes, moyenne) {
  const details = asArray(moyenne?.detailParMatiere);
  const bySubject = new Map();
  for (const note of notes || []) {
    const key = String(note.idMatiere ?? note.matiere?.idMatiere ?? note.matiere?.intitule ?? "");
    if (!bySubject.has(key)) bySubject.set(key, []);
    bySubject.get(key).push(note);
  }

  const subjects = [...details];
  const known = new Set(subjects.map((subject) => String(subject.idMatiere ?? subject.intitule)));
  for (const note of notes || []) {
    const key = String(note.idMatiere ?? note.matiere?.idMatiere ?? note.matiere?.intitule ?? "");
    if (!known.has(key)) {
      subjects.push({
        idMatiere: note.idMatiere ?? note.matiere?.idMatiere,
        intitule: note.matiere?.intitule || "Matiere",
        coefficient: note.matiere?.coefficient,
      });
      known.add(key);
    }
  }

  return subjects.map((subject) => {
    const key = String(subject.idMatiere ?? subject.intitule);
    const subjectNotes = bySubject.get(key) || [];
    const valuesFor = (type) => subjectNotes
      .filter((note) => note.type === type)
      .map((note) => formatScore(note.valeur))
      .join(", ") || "—";
    const score = subject.moyenne == null ? null : Number(subject.moyenne);
    const result = score == null || !Number.isFinite(score) ? "En attente" : score >= 10 ? "Acquis" : "Ajourne";
    const cells = [
      subject.intitule || "Matiere",
      valuesFor("DS"),
      valuesFor("TP"),
      valuesFor("EXAMEN"),
      score == null || !Number.isFinite(score) ? "—" : formatScore(score),
      subject.coefficient == null ? "—" : String(subject.coefficient),
      result,
    ];
    const cellLines = cells.map((value, index) => wrapText(value, Math.max(5, Math.floor((COLUMNS[index].width - 8) / 4.25))));
    const height = Math.max(25, Math.max(...cellLines.map((values) => values.length)) * 9 + 10);
    return { cells, cellLines, height };
  });
}

function drawWatermark(commands) {
  commands.push("q " + COLORS.watermark + " rg 0.87 0.50 -0.50 0.87 155 350 cm BT /F2 48 Tf 0 0 Td (EDUMANAGER) Tj ET Q");
}

function drawBrandHeader(commands, pageNumber, pageCount, dateLabel, continuation) {
  drawWatermark(commands);
  rect(commands, 0, 826, PAGE_WIDTH, 16, { fill: COLORS.green });
  textCommand(commands, "EDUMANAGER  |  REGISTRE SCOLAIRE", MARGIN, 810, { size: 8, bold: true, color: COLORS.green });
  textCommand(commands, "ANNEE SCOLAIRE 2026-2027", PAGE_WIDTH - MARGIN, 810, { size: 8, bold: true, color: COLORS.green, align: "right" });
  line(commands, MARGIN, 800, PAGE_WIDTH - MARGIN, 800, COLORS.line, 0.8);

  if (!continuation) {
    rect(commands, 115, 759, 365, 31, { fill: COLORS.canvas, stroke: COLORS.green, strokeWidth: 1 });
    textCommand(commands, "RELEVE DE NOTES ET RESULTATS", PAGE_WIDTH / 2, 770, { size: 13, bold: true, color: COLORS.green, align: "center" });
    textCommand(commands, "Edité le " + dateLabel, MARGIN, 742, { size: 8, color: COLORS.muted });
    textCommand(commands, "Page " + pageNumber + " / " + pageCount, PAGE_WIDTH - MARGIN, 742, { size: 8, color: COLORS.muted, align: "right" });
  } else {
    textCommand(commands, "RELEVE DE NOTES ET RESULTATS  -  SUITE", PAGE_WIDTH / 2, 772, { size: 12, bold: true, color: COLORS.green, align: "center" });
    textCommand(commands, "Edité le " + dateLabel, MARGIN, 742, { size: 8, color: COLORS.muted });
    textCommand(commands, "Page " + pageNumber + " / " + pageCount, PAGE_WIDTH - MARGIN, 742, { size: 8, color: COLORS.muted, align: "right" });
  }
}

function drawStudentCard(commands, student, moyenne) {
  const x = MARGIN;
  const y = 646;
  const height = 84;
  rect(commands, x, y, TABLE_WIDTH, height, { fill: COLORS.white, stroke: COLORS.line });
  rect(commands, x, y + height - 16, TABLE_WIDTH, 16, { fill: COLORS.greenLight });
  textCommand(commands, "INFORMATIONS DE L'ETUDIANT", x + 11, y + height - 11, { size: 7, bold: true, color: COLORS.green });

  const left = x + 12;
  const right = x + 276;
  const identity = student?.name || [moyenne?.prenom, moyenne?.nom].filter(Boolean).join(" ") || "Etudiant";
  const fields = [
    { label: "ETUDIANT", value: fitText(identity, 46), x: left, labelY: 701, valueY: 687 },
    { label: "N° ETUDIANT", value: student?.idEtudiant == null ? "—" : String(student.idEtudiant), x: right, labelY: 701, valueY: 687 },
    { label: "FILIERE", value: fitText(moyenne?.filiere || "Non renseignee", 46), x: left, labelY: 671, valueY: 657 },
    { label: "CLASSE", value: fitText(moyenne?.classe || "Non renseignee", 46), x: right, labelY: 671, valueY: 657 },
  ];
  for (const field of fields) {
    textCommand(commands, field.label, field.x, field.labelY, { size: 6.5, bold: true, color: COLORS.muted });
    textCommand(commands, field.value, field.x, field.valueY, { size: 9, bold: true, color: COLORS.ink });
  }
}

function drawCompactStudentCard(commands, student, moyenne) {
  rect(commands, MARGIN, 694, TABLE_WIDTH, 39, { fill: COLORS.canvas, stroke: COLORS.line });
  textCommand(commands, "ETUDIANT", MARGIN + 10, 718, { size: 6.5, bold: true, color: COLORS.muted });
  textCommand(commands, fitText(student?.name || [moyenne?.prenom, moyenne?.nom].filter(Boolean).join(" ") || "Etudiant", 44), MARGIN + 10, 702, { size: 9, bold: true });
  textCommand(commands, "FILIERE / CLASSE", MARGIN + 282, 718, { size: 6.5, bold: true, color: COLORS.muted });
  textCommand(commands, fitText((moyenne?.filiere || "Non renseignee") + "  |  " + (moyenne?.classe || "Non renseignee"), 50), MARGIN + 282, 702, { size: 8, bold: true });
}

function drawTableHeader(commands, top) {
  const groupHeight = 17;
  const columnHeight = 33;
  rect(commands, MARGIN, top - groupHeight, TABLE_WIDTH, groupHeight, { fill: COLORS.green });
  textCommand(commands, "NOTES ET RESULTATS", PAGE_WIDTH / 2, top - 12, { size: 7, bold: true, color: COLORS.white, align: "center" });

  let x = MARGIN;
  const columnTop = top - groupHeight;
  for (const column of COLUMNS) {
    rect(commands, x, columnTop - columnHeight, column.width, columnHeight, { fill: COLORS.greenLight, stroke: COLORS.line, strokeWidth: 0.55 });
    const labelLines = wrapText(column.label, Math.max(6, Math.floor((column.width - 8) / 4)));
    const baseline = columnTop - 17 - (labelLines.length - 1) * 8;
    labelLines.forEach((label, index) => {
      textCommand(commands, label, column.align === "left" ? x + 6 : x + column.width / 2, baseline + index * 8, {
        size: 7,
        bold: true,
        color: COLORS.green,
        align: column.align === "left" ? "left" : "center",
      });
    });
    x += column.width;
  }
  return top - groupHeight - columnHeight;
}

function drawTableRow(commands, row, top, index) {
  if (row.empty) {
    rect(commands, MARGIN, top - row.height, TABLE_WIDTH, row.height, { fill: COLORS.white, stroke: COLORS.line, strokeWidth: 0.55 });
    textCommand(commands, row.cells[0], MARGIN + TABLE_WIDTH / 2, top - 18, { size: 8, color: COLORS.muted, align: "center" });
    return top - row.height;
  }

  rect(commands, MARGIN, top - row.height, TABLE_WIDTH, row.height, { fill: index % 2 === 0 ? COLORS.white : COLORS.canvas, stroke: COLORS.line, strokeWidth: 0.55 });
  let x = MARGIN;
  row.cells.forEach((value, cellIndex) => {
    const column = COLUMNS[cellIndex];
    if (cellIndex > 0) line(commands, x, top, x, top - row.height, COLORS.line, 0.45);
    const lines = row.cellLines[cellIndex];
    const firstY = top - Math.max(12, (row.height - (lines.length - 1) * 9) / 2 + 2);
    lines.forEach((cellLine, lineIndex) => {
      const statusColor = cellIndex === 6
        ? value === "Acquis" ? COLORS.admitted : value === "Ajourne" ? COLORS.rejected : COLORS.pending
        : COLORS.ink;
      textCommand(commands, cellLine, column.align === "left" ? x + 6 : x + column.width / 2, firstY - lineIndex * 9, {
        size: cellIndex === 0 ? 7.7 : 7.2,
        bold: cellIndex === 0 || cellIndex === 4 || cellIndex === 6,
        color: statusColor,
        align: column.align,
      });
    });
    x += column.width;
  });
  return top - row.height;
}

function drawSummary(commands, bottom, moyenne, rows, notes) {
  const height = 49;
  const y = bottom - height;
  const gap = 7;
  const boxWidth = (TABLE_WIDTH - gap * 2) / 3;
  const average = moyenne?.moyenneGenerale == null ? null : Number(moyenne.moyenneGenerale);
  const decision = average === null ? "En attente" : average >= 10 ? "Admis" : "Ajourne";
  const decisionColor = average === null ? COLORS.pending : average >= 10 ? COLORS.admitted : COLORS.rejected;
  const subjectCount = rows.filter((row) => !row.empty).length;
  const values = [
    { label: "MOYENNE GENERALE", value: average === null ? "—" : formatScore(average) + " / 20", color: COLORS.green },
    { label: "RESULTAT D'ADMISSION", value: decision, color: decisionColor },
    { label: "MATIERES  |  EVALUATIONS", value: subjectCount + "  |  " + (notes || []).length, color: COLORS.green },
  ];

  values.forEach((item, index) => {
    const x = MARGIN + index * (boxWidth + gap);
    rect(commands, x, y, boxWidth, height, { fill: index === 1 ? COLORS.greenLight : COLORS.canvas, stroke: COLORS.line });
    textCommand(commands, item.label, x + 9, y + 32, { size: 6.2, bold: true, color: COLORS.muted });
    textCommand(commands, item.value, x + 9, y + 12, { size: 11, bold: true, color: item.color });
  });
  textCommand(commands, "Document genere depuis les notes enregistrees. Contactez l'administration pour toute correction.", MARGIN, y - 15, {
    size: 6.5,
    color: COLORS.muted,
  });
  return y;
}

function drawFooter(commands, pageNumber, pageCount, dateLabel) {
  line(commands, MARGIN, 53, PAGE_WIDTH - MARGIN, 53, COLORS.line, 0.75);
  rect(commands, MARGIN, 23, 25, 22, { fill: COLORS.green });
  textCommand(commands, "EM", MARGIN + 12.5, 31, { size: 8, bold: true, color: COLORS.white, align: "center" });
  textCommand(commands, "Document genere le " + dateLabel + "  |  Consultation personnelle", MARGIN + 34, 31, { size: 6.5, color: COLORS.muted });
  textCommand(commands, "Page " + pageNumber + " / " + pageCount, PAGE_WIDTH - MARGIN, 31, { size: 7, bold: true, color: COLORS.green, align: "right" });
}

function paginateRows(rows) {
  const pages = [{ rows: [], first: true, top: 578, bottom: 163 }];
  let page = pages[0];
  let cursor = page.top;
  for (const row of rows) {
    if (cursor - row.height < page.bottom && page.rows.length) {
      page = { rows: [], first: false, top: 625, bottom: 163 };
      pages.push(page);
      cursor = page.top;
    }
    page.rows.push(row);
    cursor -= row.height;
  }
  page.end = cursor;
  return pages;
}

function pageContent(page, index, pageCount, dateLabel, student, moyenne, notes, overallRows) {
  const commands = [];
  drawBrandHeader(commands, index + 1, pageCount, dateLabel, !page.first);
  if (page.first) drawStudentCard(commands, student, moyenne);
  else drawCompactStudentCard(commands, student, moyenne);
  const top = drawTableHeader(commands, page.first ? 628 : 675);
  let cursor = top;
  page.rows.forEach((row, rowIndex) => {
    cursor = drawTableRow(commands, row, cursor, rowIndex);
  });
  if (index === pageCount - 1) drawSummary(commands, cursor - 11, moyenne, overallRows, notes);
  drawFooter(commands, index + 1, pageCount, dateLabel);
  return commands.join("\n");
}

export function downloadTranscriptPdf({ student, notes, moyenne }) {
  const evaluations = notes || [];
  let rows = subjectRows(evaluations, moyenne);
  if (!rows.length) {
    rows = [{ empty: true, cells: ["Aucune evaluation n'est disponible pour le moment."], height: 29 }];
  }
  const pages = paginateRows(rows);
  const dateLabel = new Date().toLocaleDateString("fr-FR");
  const objects = new Map([
    [1, "<< /Type /Catalog /Pages 2 0 R >>"],
    [3, "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>"],
    [4, "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>"],
  ]);

  const pageReferences = pages.map((_, index) => (5 + index * 2) + " 0 R").join(" ");
  objects.set(2, "<< /Type /Pages /Kids [" + pageReferences + "] /Count " + pages.length + " >>");
  pages.forEach((page, index) => {
    const pageObject = 5 + index * 2;
    const streamObject = pageObject + 1;
    const stream = pageContent(page, index, pages.length, dateLabel, student, moyenne, evaluations, rows);
    objects.set(pageObject, "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents " + streamObject + " 0 R >>");
    objects.set(streamObject, "<< /Length " + encoder.encode(stream).length + " >>\nstream\n" + stream + "\nendstream");
  });

  let pdfDocument = "%PDF-1.4\n";
  const offsets = [0];
  for (let objectId = 1; objectId <= objects.size; objectId += 1) {
    offsets.push(encoder.encode(pdfDocument).length);
    pdfDocument += objectId + " 0 obj\n" + objects.get(objectId) + "\nendobj\n";
  }
  const xrefOffset = encoder.encode(pdfDocument).length;
  pdfDocument += "xref\n0 " + (objects.size + 1) + "\n0000000000 65535 f \n";
  for (let objectId = 1; objectId <= objects.size; objectId += 1) {
    pdfDocument += String(offsets[objectId]).padStart(10, "0") + " 00000 n \n";
  }
  pdfDocument += "trailer\n<< /Size " + (objects.size + 1) + " /Root 1 0 R >>\nstartxref\n" + xrefOffset + "\n%%EOF";

  const blob = new Blob([encoder.encode(pdfDocument)], { type: "application/pdf" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  const safeName = pdfText(student?.name || "etudiant").toLowerCase().replace(/[^a-z0-9]+/gu, "-").replace(/^-|-$/gu, "") || "etudiant";
  link.href = url;
  link.download = "releve-notes-" + safeName + ".pdf";
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
