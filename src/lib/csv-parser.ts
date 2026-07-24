import { QuestionItem } from './api-client';

export interface CSVValidationResult {
  isValid: boolean;
  questions: QuestionItem[];
  errors: string[];
  totalParsed: number;
}

/**
 * Auto-detects the CSV delimiter (comma, semicolon, tab, pipe).
 */
export function detectDelimiter(csvText: string): string {
  const firstLine = csvText.split(/\r\n|\r|\n/)[0] || '';
  const commaCount = (firstLine.match(/,/g) || []).length;
  const semiCount = (firstLine.match(/;/g) || []).length;
  const tabCount = (firstLine.match(/\t/g) || []).length;
  const pipeCount = (firstLine.match(/\|/g) || []).length;

  if (semiCount > commaCount && semiCount > tabCount && semiCount > pipeCount) return ';';
  if (tabCount > commaCount && tabCount > semiCount && tabCount > pipeCount) return '\t';
  if (pipeCount > commaCount && pipeCount > semiCount && pipeCount > tabCount) return '|';
  return ',';
}

/**
 * Robust CSV parser handling delimiters, quotes, escaped quotes, brackets, and linebreaks.
 */
export function parseCSVLines(csvText: string, customDelimiter?: string): string[][] {
  const delimiter = customDelimiter || detectDelimiter(csvText);
  const lines: string[][] = [];
  let currentRow: string[] = [];
  let currentCell = '';
  let inQuotes = false;

  const text = csvText.replace(/\r\n/g, '\n').replace(/\r/g, '\n');

  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    const nextChar = text[i + 1];

    if (inQuotes) {
      if (char === '"') {
        if (nextChar === '"') {
          currentCell += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        currentCell += char;
      }
    } else {
      if (char === '"') {
        inQuotes = true;
      } else if (char === delimiter) {
        currentRow.push(cleanCellValue(currentCell));
        currentCell = '';
      } else if (char === '\n') {
        currentRow.push(cleanCellValue(currentCell));
        if (currentRow.some(c => c.length > 0)) {
          lines.push(currentRow);
        }
        currentRow = [];
        currentCell = '';
      } else {
        currentCell += char;
      }
    }
  }

  if (currentCell.length > 0 || currentRow.length > 0) {
    currentRow.push(cleanCellValue(currentCell));
    if (currentRow.some(c => c.length > 0)) {
      lines.push(currentRow);
    }
  }

  return lines;
}

/**
 * Cleans individual cell values, stripping enclosing brackets `[` `]` or stray quotes.
 */
function cleanCellValue(val: string): string {
  let cleaned = val.trim();
  // Strip enclosing square brackets if present (e.g., [Question, Answer A, ...])
  if (cleaned.startsWith('[') && cleaned.endsWith(']')) {
    cleaned = cleaned.slice(1, -1).trim();
  }
  return cleaned;
}

/**
 * Normalizes header names for flexible matching.
 * e.g., "Answer A" -> "answera", "Option A" -> "optiona", "Correct Answer" -> "correctanswer"
 */
function normalizeHeaderName(name: string): string {
  return name.toLowerCase().replace(/[^a-z0-9]/g, '');
}

/**
 * Validates an uploaded CSV text for course question bank import.
 * Supports schemas:
 * - [Question, Answer A, Answer B, Answer C, Answer D, Correct Answer]
 * - [Question, Option A, Option B, Option C, Option D, Correct Answer]
 * - Flexible headers and delimiters.
 */
export function parseAndValidateCSV(csvText: string): CSVValidationResult {
  const errors: string[] = [];
  const questions: QuestionItem[] = [];

  const rawRows = parseCSVLines(csvText);

  if (rawRows.length === 0) {
    return {
      isValid: false,
      questions: [],
      errors: ['The uploaded CSV file is empty.'],
      totalParsed: 0,
    };
  }

  // Header detection with flexible matching
  const rawHeader = rawRows[0];
  const normalizedHeader = rawHeader.map(normalizeHeaderName);

  const questionIdx = normalizedHeader.findIndex(h =>
    h === 'question' || h === 'questions' || h === 'q' || h === 'statement' || h.includes('question')
  );

  const optAIdx = normalizedHeader.findIndex(h =>
    h === 'answera' || h === 'optiona' || h === 'choicea' || h === 'a'
  );

  const optBIdx = normalizedHeader.findIndex(h =>
    h === 'answerb' || h === 'optionb' || h === 'choiceb' || h === 'b'
  );

  const optCIdx = normalizedHeader.findIndex(h =>
    h === 'answerc' || h === 'optionc' || h === 'choicec' || h === 'c'
  );

  const optDIdx = normalizedHeader.findIndex(h =>
    h === 'answerd' || h === 'optiond' || h === 'choiced' || h === 'd'
  );

  const correctIdx = normalizedHeader.findIndex(h =>
    h === 'correctanswer' || h === 'correct' || h === 'answer' || h === 'correctoption' || h === 'key' || h === 'ans'
  );

  const hasHeader =
    questionIdx !== -1 && optAIdx !== -1 && optBIdx !== -1 && optCIdx !== -1 && optDIdx !== -1 && correctIdx !== -1;

  let dataRows = rawRows;
  let qCol = 0, aCol = 1, bCol = 2, cCol = 3, dCol = 4, ansCol = 5;

  if (hasHeader) {
    dataRows = rawRows.slice(1);
    qCol = questionIdx;
    aCol = optAIdx;
    bCol = optBIdx;
    cCol = optCIdx;
    dCol = optDIdx;
    ansCol = correctIdx;
  } else {
    // If line 0 is not a recognized header string, check if line 0 looks like a header (e.g. contains words like "question")
    const isFirstLineHeader = rawHeader.some(h => {
      const norm = normalizeHeaderName(h);
      return norm.includes('question') || norm.includes('answer') || norm.includes('option');
    });

    if (isFirstLineHeader) {
      dataRows = rawRows.slice(1);
    }
  }

  // Validate Total Questions Count (Must be exactly 100 questions)
  if (dataRows.length !== 100) {
    errors.push(
      `Requirement Violation: Each course must have exactly 100 questions in its question bank. (Found ${dataRows.length} question rows)`
    );
  }

  const seenQuestions = new Set<string>();

  dataRows.forEach((row, rowIdx) => {
    const rowNum = hasHeader ? rowIdx + 2 : rowIdx + 1;

    if (row.length < 6) {
      errors.push(`Row ${rowNum}: Malformed row. Missing columns (expected at least 6 columns, got ${row.length}).`);
      return;
    }

    const questionText = row[qCol]?.trim() || '';
    const optA = row[aCol]?.trim() || '';
    const optB = row[bCol]?.trim() || '';
    const optC = row[cCol]?.trim() || '';
    const optD = row[dCol]?.trim() || '';
    const rawAnswer = row[ansCol]?.trim() || '';

    // Check Question Text
    if (!questionText) {
      errors.push(`Row ${rowNum}: Question text cannot be empty.`);
    } else {
      const normalizedQ = questionText.toLowerCase().replace(/\s+/g, ' ');
      if (seenQuestions.has(normalizedQ)) {
        errors.push(`Row ${rowNum}: Duplicate question detected — "${questionText.substring(0, 45)}..."`);
      } else {
        seenQuestions.add(normalizedQ);
      }
    }

    // Check Options
    if (!optA) errors.push(`Row ${rowNum}: Option A / Answer A cannot be empty.`);
    if (!optB) errors.push(`Row ${rowNum}: Option B / Answer B cannot be empty.`);
    if (!optC) errors.push(`Row ${rowNum}: Option C / Answer C cannot be empty.`);
    if (!optD) errors.push(`Row ${rowNum}: Option D / Answer D cannot be empty.`);

    // Determine Correct Answer Index (0 = A, 1 = B, 2 = C, 3 = D)
    let correctIndex = -1;
    const cleanAns = rawAnswer.toUpperCase().trim();

    if (cleanAns === 'A' || cleanAns === 'OPTION A' || cleanAns === 'ANSWER A' || cleanAns === '1') correctIndex = 0;
    else if (cleanAns === 'B' || cleanAns === 'OPTION B' || cleanAns === 'ANSWER B' || cleanAns === '2') correctIndex = 1;
    else if (cleanAns === 'C' || cleanAns === 'OPTION C' || cleanAns === 'ANSWER C' || cleanAns === '3') correctIndex = 2;
    else if (cleanAns === 'D' || cleanAns === 'OPTION D' || cleanAns === 'ANSWER D' || cleanAns === '4') correctIndex = 3;
    else if (rawAnswer === optA) correctIndex = 0;
    else if (rawAnswer === optB) correctIndex = 1;
    else if (rawAnswer === optC) correctIndex = 2;
    else if (rawAnswer === optD) correctIndex = 3;

    if (correctIndex === -1) {
      errors.push(`Row ${rowNum}: Invalid Correct Answer "${rawAnswer}". Must be A, B, C, or D.`);
    }

    if (questionText && optA && optB && optC && optD && correctIndex !== -1) {
      questions.push({
        id: rowIdx + 1,
        question: questionText,
        options: [optA, optB, optC, optD],
        correctAnswer: correctIndex,
        status: 'Approved',
        difficulty: rowIdx % 3 === 0 ? 'Easy' : rowIdx % 3 === 1 ? 'Medium' : 'Hard',
        moduleTag: `Module ${Math.floor(rowIdx / 25) + 1}`,
      });
    }
  });

  return {
    isValid: errors.length === 0 && questions.length === 100,
    questions,
    errors,
    totalParsed: dataRows.length,
  };
}

/**
 * Generates a valid sample 100-question CSV string with standard headers.
 */
export function generateSample100QuestionCSV(courseTitle: string = 'Christian Doctrine'): string {
  const headers = ['Question', 'Answer A', 'Answer B', 'Answer C', 'Answer D', 'Correct Answer'];
  const rows: string[] = [headers.join(',')];

  const templates = [
    { q: "What is the primary foundation of divine revelation in {course}?", a: "Scriptural Authority & Inspiration", b: "Human Speculation", c: "Political Directives", d: "Secular Philosophy", ans: "A" },
    { q: "Which key virtue is highlighted in {course} regarding Christian ethics?", a: "Selfishness", b: "Love, Truth, and Integrity", c: "Deception", d: "Pride", ans: "B" },
    { q: "According to {course}, what is the role of spiritual discipline?", a: "Personal vanity", b: "Financial accumulation", c: "Fostering growth in Christlikeness and faith", d: "Public display", ans: "C" },
    { q: "What does Christian stewardship teach in {course}?", a: "Faithful management of all resources entrusted by God", b: "Hoarding resources", c: "Impulsive spending", d: "Neglecting ministry duties", ans: "A" },
    { q: "How should leaders approach ministry challenges in {course}?", a: "With anger", b: "Through prayer, wisdom, and biblical counsel", c: "By blaming others", d: "By abandoning responsibility", ans: "B" },
  ];

  for (let i = 1; i <= 100; i++) {
    const t = templates[(i - 1) % templates.length];
    const qText = `${t.q.replace('{course}', courseTitle)} - Question #${i}`;

    const escapeCSV = (str: string) => (str.includes(',') ? `"${str.replace(/"/g, '""')}"` : str);

    rows.push([
      escapeCSV(qText),
      escapeCSV(t.a),
      escapeCSV(t.b),
      escapeCSV(t.c),
      escapeCSV(t.d),
      t.ans
    ].join(','));
  }

  return rows.join('\n');
}
