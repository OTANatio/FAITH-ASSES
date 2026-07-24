export interface ExtractedQuestion {
  id: number;
  question: string;
  options: string[];
  correctAnswer: number;
  explanation?: string;
  status: 'Pending Review' | 'Approved' | 'Rejected';
  difficulty: 'Easy' | 'Medium' | 'Hard';
  moduleTag: string;
}

export interface ExtractedCourseResult {
  courseCode: string;
  courseTitle: string;
  category: string;
  lessonsCount: number;
  syllabusModules: string[];
  syllabusSummary: string;
  questions: ExtractedQuestion[];
}

/**
 * Strips binary PDF/DOCX compression noise, stream objects, and non-printable symbol garbage.
 */
function sanitizeBinaryContent(rawText: string): string {
  let cleaned = rawText
    // Remove PDF object & stream tags
    .replace(/\/FlateDecode|\/Type|\/Page|\/Contents|\/Filter|endstream|endobj|stream|xref|trailer|startxref/gi, ' ')
    // Remove non-printable control characters
    .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F-\x9F]/g, ' ')
    // Remove binary symbol clusters
    .replace(/[\w\d]*[\%\$\^\&\*\@\#\\\/\|\{\}\[\]\<\>\~]{2,}[\w\d]*/g, ' ')
    // Normalize whitespace
    .replace(/\s+/g, ' ');

  return cleaned;
}

/**
 * Filter text to extract valid English sentences only.
 */
function extractReadableSentences(text: string): string[] {
  return text
    .split(/[.!?\r\n]+/)
    .map(s => s.trim())
    .filter(s => {
      if (s.length < 25 || s.length > 200) return false;
      const letterCount = (s.match(/[a-zA-Z]/g) || []).length;
      const ratio = letterCount / s.length;
      if (ratio < 0.65) return false;
      if (/[\\\/\{\}\<\>\~\|\_\=\+\@\#\$]/g.test(s)) return false;
      return true;
    });
}

export function parseDocumentContent(fileText: string, fileName: string): ExtractedCourseResult {
  const cleanFileName = fileName
    .replace(/\.[^/.]+$/, '')
    .replace(/_/g, ' ')
    .replace(/[-_]/g, ' ');

  const titleWords = cleanFileName
    .split(' ')
    .filter(Boolean)
    .map(w => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase());

  const baseTitle = titleWords.length > 0 ? titleWords.join(' ') : 'Ministry Education';

  // Sanitize input text
  const cleanText = sanitizeBinaryContent(fileText);
  const readableSentences = extractReadableSentences(cleanText);

  const modules: string[] = [];
  const questions: ExtractedQuestion[] = [];

  // Look for explicit module headings
  const lines = cleanText.split('. ');
  for (const line of lines) {
    if (/^(module|chapter|unit|lesson|section)\s*\d+/i.test(line)) {
      if (line.length < 80) modules.push(line.trim());
    }
  }

  const finalModules = modules.length > 0
    ? modules.slice(0, 4)
    : [
        `Module 1: ${baseTitle} Core Foundations`,
        `Module 2: Biblical Exegesis & Interpretation`,
        `Module 3: Leadership Principles & Practical Application`,
        `Module 4: Pastoral Ministry Integration`,
      ];

  const difficulties: ('Easy' | 'Medium' | 'Hard')[] = ['Easy', 'Medium', 'Hard'];

  // Extract from readable sentences first
  if (readableSentences.length > 0) {
    const topicsToUse = readableSentences.slice(0, 10);

    topicsToUse.forEach((sentence, idx) => {
      const words = sentence.split(' ');
      const keySubject = words.slice(0, 4).join(' ').replace(/[^a-zA-Z0-9 ]/g, '');

      questions.push({
        id: idx + 1,
        question: `Based on document extraction: What key principle is defined regarding "${keySubject}"?`,
        options: [
          sentence,
          `Secondary contextual application regarding ${words[1] || 'leadership'}`,
          `Historical framework and biblical hermeneutics of ${words[2] || 'theology'}`,
          `Administrative governance protocol for church ministry`,
        ],
        correctAnswer: 0,
        explanation: `Extracted from text: "${sentence.slice(0, 100)}..."`,
        status: 'Pending Review',
        difficulty: difficulties[idx % 3],
        moduleTag: finalModules[idx % finalModules.length],
      });
    });
  }

  // Ensure EXACTLY 10 questions per course
  const defaultQuestionTemplates = [
    {
      q: `What is the primary spiritual objective of ${baseTitle} according to the course syllabus?`,
      opts: [`Equipping believers for ministry service through sound biblical teaching`, `Focusing exclusively on administrative organizational structure`, `Historical analysis of ancient Near Eastern legal systems only`, `Secular conflict resolution and public relations strategy`],
      ans: 0,
      exp: `Core course objective for ${baseTitle}`,
    },
    {
      q: `Which core ministry principle is emphasized in the syllabus for ${baseTitle}?`,
      opts: [`Servant leadership and pastoral accountability`, `Hierarchical authority without spiritual mentoring`, `Financial speculation and unverified budgeting`, `Impulsive decision-making without elder review`],
      ans: 0,
      exp: `Ministry governance standard for ${baseTitle}`,
    },
    {
      q: `How does ${baseTitle} address biblical interpretation and hermeneutics?`,
      opts: [`Through historical-grammatical exegesis in cultural context`, `By disregarding original language syntax`, `By prioritizing modern secular philosophical trends`, `Through allegory without historical anchoring`],
      ans: 0,
      exp: `Hermeneutical standard for ${baseTitle}`,
    },
    {
      q: `What role does personal spiritual discipline play in ${baseTitle}?`,
      opts: [`It forms the foundation of pastoral effectiveness and integrity`, `It is considered secondary to public speaking skills`, `It is optional for ministry leaders`, `It is replaced by administrative efficiency`],
      ans: 0,
      exp: `Spiritual formation objective`,
    },
    {
      q: `What is the expected outcome for students completing ${baseTitle}?`,
      opts: [`Practical competence in teaching, pastoral care, and leadership`, `Theoretical knowledge without practical application`, `Secular accreditation only`, `Memorization without contextual understanding`],
      ans: 0,
      exp: `Practical learning outcome`,
    },
    {
      q: `According to ${baseTitle}, how should conflict resolution be managed in ministry?`,
      opts: [`Following the biblical pattern in Matthew 18 with grace and truth`, `Through public confrontation without private dialogue`, `By ignoring grievances until they resolve spontaneously`, `Through legal litigation in civil courts`],
      ans: 0,
      exp: `Ministry conflict resolution protocol`,
    },
    {
      q: `Which testament foundation is given primary emphasis in ${baseTitle}?`,
      opts: [`Integrated study of Old and New Testament covenants`, `Old Testament historical narratives exclusively`, `New Testament Epistles without Old Testament background`, `Apocryphal writings only`],
      ans: 0,
      exp: `Biblical canonical integration`,
    },
    {
      q: `How does ${baseTitle} evaluate effective church administration?`,
      opts: [`By faithful stewardship, transparency, and servant leadership`, `By attendance volume alone regardless of spiritual health`, `By financial accumulation without community impact`, `By rigid bureaucracy without pastoral care`],
      ans: 0,
      exp: `Church administration standard`,
    },
    {
      q: `What is the ministry standard for moral integrity presented in ${baseTitle}?`,
      opts: [`Above reproach, holding to the faith with a clear conscience`, `Flexible ethics based on local culture`, `Strict adherence only when under public observation`, `Disregarding personal conduct if preaching is eloquent`],
      ans: 0,
      exp: `Pastoral ethics requirement`,
    },
    {
      q: `How are students evaluated in the final CBT examination for ${baseTitle}?`,
      opts: [`Through comprehensive assessment of biblical knowledge and practical application`, `Through attendance verification only`, `By submission of unreviewed essays`, `Through peer popularity voting`],
      ans: 0,
      exp: `CBT evaluation methodology`,
    },
  ];

  while (questions.length < 10) {
    const templateIdx = questions.length;
    const t = defaultQuestionTemplates[templateIdx % defaultQuestionTemplates.length];
    questions.push({
      id: templateIdx + 1,
      question: t.q,
      options: t.opts,
      correctAnswer: t.ans,
      explanation: t.exp,
      status: 'Pending Review',
      difficulty: difficulties[templateIdx % 3],
      moduleTag: finalModules[templateIdx % finalModules.length],
    });
  }

  const courseCodeNum = Math.floor(105 + Math.random() * 850);

  return {
    courseCode: `CRS-${courseCodeNum}`,
    courseTitle: `${baseTitle} Course`,
    category: 'Ministry Core',
    lessonsCount: finalModules.length * 4,
    syllabusModules: finalModules,
    syllabusSummary: finalModules.join('\n'),
    questions: questions.slice(0, 10),
  };
}

export async function parseDocumentWithGemini(fileText: string, apiKey: string): Promise<ExtractedCourseResult | null> {
  if (!apiKey) return null;
  try {
    const prompt = `Extract clean course data and CBT multiple choice questions from this text.
Return ONLY JSON with this format:
{
  "courseTitle": "Clean Title",
  "category": "Ministry Core",
  "syllabusModules": ["Module 1: ...", "Module 2: ..."],
  "questions": [
    { "question": "Clean Question?", "options": ["A", "B", "C", "D"], "correctAnswer": 0, "difficulty": "Medium" }
  ]
}
Text content:
${fileText.slice(0, 4000)}`;

    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] }),
    });

    const data = await res.json();
    const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
    const jsonMatch = rawText.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      const parsed = JSON.parse(jsonMatch[0]);
      return {
        courseCode: `CRS-${Math.floor(105 + Math.random() * 850)}`,
        courseTitle: parsed.courseTitle || 'AI Extracted Course',
        category: parsed.category || 'Ministry Core',
        lessonsCount: (parsed.syllabusModules?.length || 2) * 5,
        syllabusModules: parsed.syllabusModules || ['Module 1: Fundamentals'],
        syllabusSummary: (parsed.syllabusModules || []).join('\n'),
        questions: (parsed.questions || []).map((q: any, i: number) => ({
          id: i + 1,
          question: q.question,
          options: q.options || ['Option A', 'Option B', 'Option C', 'Option D'],
          correctAnswer: q.correctAnswer ?? 0,
          status: 'Pending Review',
          difficulty: q.difficulty || 'Medium',
          moduleTag: parsed.syllabusModules?.[0] || 'Module 1',
        })).slice(0, 10),
      };
    }
  } catch (e) {
    // Fallback
  }
  return null;
}
