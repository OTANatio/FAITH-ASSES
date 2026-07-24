import { parseAndValidateCSV } from './csv-parser';

export interface Course {
  id: string;
  title: string;
  lecturerName?: string;
  courseCode?: string;
  category: string;
  lessons: number;
  students: number;
  status: 'Active' | 'Draft' | 'Archived';
  sourceFile?: string;
  syllabusSummary?: string;
  questionsCount?: number;
}

export interface ExamConfig {
  passingScorePct: number;
  shuffleQuestions: boolean;
  shuffleOptions: boolean;
  randomizeSelection: boolean;
  allowReview: boolean;
  allowBack: boolean;
  autoSubmit: boolean;
  startDate: string;
  endDate: string;
  active: boolean;
  generateCert: boolean;
}

export interface Exam {
  id: string;
  title: string;
  description?: string;
  course: string; // Title or comma separated titles
  courses?: string[]; // Array of selected course titles
  duration: string;
  questions: number; // Total exam questions, default 100
  passRate: string;
  status: 'Active' | 'Scheduled' | 'Closed';
  config?: ExamConfig;
}

export interface Result {
  id: string;
  studentName: string;
  studentId: string;
  email: string;
  examTitle: string;
  score: number;
  status: 'Passed' | 'Failed';
  submittedAt: string;
  timeTaken?: string;
}

export interface QuestionItem {
  id: number;
  question: string;
  options: string[];
  correctAnswer: number;
  explanation?: string;
  status: 'Pending Review' | 'Approved' | 'Rejected';
  difficulty: 'Easy' | 'Medium' | 'Hard';
  moduleTag?: string;
}

/**
 * Calculates equal distribution of exam questions across N courses (T ÷ N).
 * Handles remainders fairly.
 * Example 8 courses for T=100 -> 4 courses get 13 questions, 4 get 12 questions (Total = 100).
 */
export function calculateQuestionDistribution(courseTitles: string[], targetTotal: number = 100): Record<string, number> {
  const n = courseTitles.length;
  if (n === 0) return {};
  const base = Math.floor(targetTotal / n);
  const remainder = targetTotal % n;

  const distribution: Record<string, number> = {};
  courseTitles.forEach((title, idx) => {
    distribution[title] = base + (idx < remainder ? 1 : 0);
  });
  return distribution;
}

/**
 * Randomly samples questions from each course's Question Bank according to the T ÷ N distribution.
 * Returns a unified shuffled question paper for student CBT attempt.
 */
export function generateExamPaperForAttempt(
  selectedCourseTitles: string[],
  targetTotal: number = 100,
  questionBanks: Record<string, QuestionItem[]>
): QuestionItem[] {
  if (!selectedCourseTitles || selectedCourseTitles.length === 0) return [];

  const distribution = calculateQuestionDistribution(selectedCourseTitles, targetTotal);
  const combinedPool: QuestionItem[] = [];

  Object.entries(distribution).forEach(([courseTitle, count]) => {
    const bank = questionBanks[courseTitle] || [];
    const approvedBank = bank.filter(q => q.status === 'Approved' || !q.status);
    const poolToUse = approvedBank.length >= count ? approvedBank : bank;

    // Shuffle copy of bank to pick random questions without replacement
    const shuffledBank = [...poolToUse].sort(() => Math.random() - 0.5);
    const selected = shuffledBank.slice(0, Math.min(count, shuffledBank.length));

    selected.forEach(q => {
      combinedPool.push({
        ...q,
        moduleTag: courseTitle,
      });
    });
  });

  // Shuffle final combined question list for the student
  const finalShuffled = [...combinedPool].sort(() => Math.random() - 0.5);

  return finalShuffled.map((q, idx) => ({
    ...q,
    id: idx + 1,
  }));
}

export const apiClient = {
  // 1. Authentication API
  async login(username: string, password: string) {
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
      });
      if (res.ok) {
        const data = await res.json();
        if (data.success && data.user) {
          localStorage.setItem('faithassess_session', JSON.stringify(data.user));
          return { success: true, user: data.user };
        }
      }
    } catch (e) {
      // Fallback
    }

    if ((username === 'admin@faith.org' || username === 'admin') && password === 'admin123') {
      const user = { role: 'admin', name: 'Administrator', email: 'admin@faith.org' };
      localStorage.setItem('faithassess_session', JSON.stringify(user));
      return { success: true, user };
    }
    if ((username === 'student@faith.org' || username === 'student' || username === 'STD-8840') && password === 'student123') {
      const user = { role: 'student', name: 'Samuel Okafor', email: 'student@faith.org', studentId: 'STD-8840' };
      localStorage.setItem('faithassess_session', JSON.stringify(user));
      return { success: true, user };
    }
    return { success: false, error: 'Invalid credentials provided.' };
  },

  // 2. Courses API
  async getCourses(): Promise<Course[]> {
    try {
      const res = await fetch('/api/courses');
      if (res.ok) {
        const data = await res.json();
        if (data.success && data.courses) {
          localStorage.setItem('faithassess_courses', JSON.stringify(data.courses));
          return data.courses;
        }
      }
    } catch (e) {
      // Fallback
    }
    const local = localStorage.getItem('faithassess_courses');
    return local ? JSON.parse(local) : [];
  },

  async saveCourses(courses: Course[]) {
    localStorage.setItem('faithassess_courses', JSON.stringify(courses));
    try {
      await fetch('/api/courses', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ courses }),
      });
    } catch (e) {
      // Client sync
    }
  },

  // 3. Exams API
  async getExams(): Promise<Exam[]> {
    try {
      const res = await fetch('/api/exams');
      if (res.ok) {
        const data = await res.json();
        if (data.success && data.exams) {
          localStorage.setItem('faithassess_exams', JSON.stringify(data.exams));
          return data.exams;
        }
      }
    } catch (e) {
      // Fallback
    }
    const local = localStorage.getItem('faithassess_exams');
    return local ? JSON.parse(local) : [];
  },

  async saveExams(exams: Exam[]) {
    localStorage.setItem('faithassess_exams', JSON.stringify(exams));
    try {
      await fetch('/api/exams', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ exams }),
      });
    } catch (e) {
      // Client sync
    }
  },

  // 4. Results API
  async getResults(): Promise<Result[]> {
    try {
      const res = await fetch('/api/results');
      if (res.ok) {
        const data = await res.json();
        if (data.success && data.results) {
          localStorage.setItem('faithassess_results', JSON.stringify(data.results));
          return data.results;
        }
      }
    } catch (e) {
      // Fallback
    }
    const local = localStorage.getItem('faithassess_results');
    return local ? JSON.parse(local) : [];
  },

  async submitResult(resultData: Partial<Result>): Promise<Result> {
    const now = new Date().toISOString().replace('T', ' ').slice(0, 16);
    const newResult: Result = {
      id: resultData.id || `RES-${Math.floor(500 + Math.random() * 800)}`,
      studentName: resultData.studentName || 'Samuel Okafor',
      studentId: resultData.studentId || 'STD-8840',
      email: resultData.email || 'student@faith.org',
      examTitle: resultData.examTitle || 'CBT Assessment',
      score: resultData.score ?? 90,
      status: (resultData.score ?? 90) >= 70 ? 'Passed' : 'Failed',
      submittedAt: now,
      timeTaken: resultData.timeTaken || '30 mins',
    };

    const currentResults = await this.getResults();
    const updatedResults = [newResult, ...currentResults];
    localStorage.setItem('faithassess_results', JSON.stringify(updatedResults));

    try {
      await fetch('/api/results', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newResult),
      });
    } catch (e) {
      // Local sync
    }

    return newResult;
  },

  // 5. CSV Question Bank Upload & Course Creation
  async uploadCourseCSV(
    title: string,
    lecturerName: string,
    courseCode: string,
    file: File
  ): Promise<{ success: boolean; course?: Course; questions?: QuestionItem[]; errors?: string[] }> {
    try {
      const formData = new FormData();
      formData.append('title', title);
      formData.append('lecturerName', lecturerName);
      formData.append('courseCode', courseCode || '');
      formData.append('file', file);

      const res = await fetch('/api/upload', {
        method: 'POST',
        body: formData,
      });

      const data = await res.json();
      if (res.ok && data.success && data.course && data.questions) {
        this.updateQuestionBank(data.course.title, data.questions);
        const currentCourses = await this.getCourses();
        await this.saveCourses([data.course, ...currentCourses]);
        return { success: true, course: data.course, questions: data.questions };
      } else {
        return { success: false, errors: data.errors || [data.error || 'CSV validation failed'] };
      }
    } catch (e: any) {
      return { success: false, errors: [e.message || 'Failed to upload CSV file'] };
    }
  },

  // 6. Question Bank Helpers
  getQuestionsForCourse(courseTitle: string): QuestionItem[] {
    try {
      const rawBank = localStorage.getItem('faithassess_question_banks');
      if (rawBank) {
        const banks = JSON.parse(rawBank);
        if (banks[courseTitle] && banks[courseTitle].length > 0) {
          return banks[courseTitle];
        }
      }
    } catch (e) {
      // Fallthrough
    }

    return [];
  },

  updateQuestionBank(courseTitle: string, questions: QuestionItem[]) {
    try {
      const rawBank = localStorage.getItem('faithassess_question_banks');
      const banks = rawBank ? JSON.parse(rawBank) : {};
      banks[courseTitle] = questions;
      localStorage.setItem('faithassess_question_banks', JSON.stringify(banks));

      fetch('/api/questions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ courseTitle, questions }),
      }).catch(() => {});
    } catch (e) {
      // Ignore
    }
  },

  getAllQuestionBanks(): Record<string, QuestionItem[]> {
    try {
      const rawBank = localStorage.getItem('faithassess_question_banks');
      if (rawBank) {
        return JSON.parse(rawBank);
      }
    } catch (e) {
      // Fallback
    }
    return {};
  },

  getApprovedQuestions(courseTitle: string): QuestionItem[] {
    const all = this.getQuestionsForCourse(courseTitle);
    return all.filter(q => q.status === 'Approved' || !q.status);
  },

  approveQuestion(courseTitle: string, questionId: number) {
    const questions = this.getQuestionsForCourse(courseTitle);
    const updated = questions.map(q => (q.id === questionId ? { ...q, status: 'Approved' as const } : q));
    this.updateQuestionBank(courseTitle, updated);
  },

  rejectQuestion(courseTitle: string, questionId: number) {
    const questions = this.getQuestionsForCourse(courseTitle);
    const updated = questions.map(q => (q.id === questionId ? { ...q, status: 'Rejected' as const } : q));
    this.updateQuestionBank(courseTitle, updated);
  },

  editQuestion(courseTitle: string, updatedQuestion: QuestionItem) {
    const questions = this.getQuestionsForCourse(courseTitle);
    const updated = questions.map(q => (q.id === updatedQuestion.id ? updatedQuestion : q));
    this.updateQuestionBank(courseTitle, updated);
  },

  addManualQuestion(courseTitle: string, newQ: Omit<QuestionItem, 'id'>) {
    const questions = this.getQuestionsForCourse(courseTitle);
    const questionToAdd: QuestionItem = {
      ...newQ,
      id: questions.length + 1,
      status: 'Approved',
    };
    this.updateQuestionBank(courseTitle, [questionToAdd, ...questions]);
  },

  generateExamPaperForAttempt(selectedCourseTitles: string[], targetTotal: number, questionBanks: Record<string, QuestionItem[]>) {
    return generateExamPaperForAttempt(selectedCourseTitles, targetTotal, questionBanks);
  },
};
