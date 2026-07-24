import { prisma } from './prisma';
import { Course, Exam, Result, QuestionItem } from './api-client';

/**
 * Clean database helper methods powered by Prisma ORM.
 * No dummy initial data - starts 100% clean for admin CSV question bank creation.
 */

export async function getDBCourses(): Promise<Course[]> {
  try {
    const records = await prisma.course.findMany({
      orderBy: { createdAt: 'desc' },
      include: {
        _count: {
          select: { questions: true }
        }
      }
    });

    return records.map(r => ({
      id: r.id,
      title: r.title,
      lecturerName: r.lecturerName || 'Faculty Lecturer',
      courseCode: r.courseCode || r.id,
      category: r.category,
      lessons: r.lessons,
      students: r.students,
      status: r.status as 'Active' | 'Draft' | 'Archived',
      sourceFile: r.sourceFile || undefined,
      questionsCount: r._count.questions || r.questionsCount || 0,
    }));
  } catch (e) {
    console.error('Error fetching courses from Prisma:', e);
    return [];
  }
}

export async function getDBExams(): Promise<Exam[]> {
  try {
    const records = await prisma.exam.findMany({
      orderBy: { createdAt: 'desc' },
    });

    return records.map(r => {
      let parsedCourses: string[] = [];
      let parsedConfig = undefined;

      try {
        if (r.courses) parsedCourses = JSON.parse(r.courses);
      } catch (e) {}

      try {
        if (r.config) parsedConfig = JSON.parse(r.config);
      } catch (e) {}

      return {
        id: r.id,
        title: r.title,
        description: r.description || undefined,
        course: r.course,
        courses: parsedCourses,
        duration: r.duration,
        questions: r.questions,
        passRate: r.passRate,
        status: r.status as 'Active' | 'Scheduled' | 'Closed',
        config: parsedConfig,
      };
    });
  } catch (e) {
    console.error('Error fetching exams from Prisma:', e);
    return [];
  }
}

export async function getDBResults(): Promise<Result[]> {
  try {
    const records = await prisma.result.findMany({
      orderBy: { createdAt: 'desc' },
    });

    return records.map(r => ({
      id: r.id,
      studentName: r.studentName,
      studentId: r.studentId,
      email: r.email,
      examTitle: r.examTitle,
      score: r.score,
      status: r.status as 'Passed' | 'Failed',
      submittedAt: r.submittedAt,
      timeTaken: r.timeTaken || undefined,
    }));
  } catch (e) {
    console.error('Error fetching results from Prisma:', e);
    return [];
  }
}

export async function getDBQuestionBank(courseTitle: string): Promise<QuestionItem[]> {
  try {
    const course = await prisma.course.findUnique({
      where: { title: courseTitle },
      include: {
        questions: {
          orderBy: { id: 'asc' },
        },
      },
    });

    if (!course) return [];

    return course.questions.map(q => {
      let parsedOpts: string[] = [];
      try {
        parsedOpts = JSON.parse(q.options);
      } catch (e) {
        parsedOpts = ['Option A', 'Option B', 'Option C', 'Option D'];
      }

      return {
        id: q.id,
        question: q.question,
        options: parsedOpts,
        correctAnswer: q.correctAnswer,
        explanation: q.explanation || undefined,
        status: q.status as 'Pending Review' | 'Approved' | 'Rejected',
        difficulty: q.difficulty as 'Easy' | 'Medium' | 'Hard',
        moduleTag: q.moduleTag || courseTitle,
      };
    });
  } catch (e) {
    console.error('Error fetching question bank from Prisma:', e);
    return [];
  }
}

export async function getDBAllQuestionBanks(): Promise<Record<string, QuestionItem[]>> {
  try {
    const courses = await prisma.course.findMany({
      include: {
        questions: {
          orderBy: { id: 'asc' },
        },
      },
    });

    const result: Record<string, QuestionItem[]> = {};

    courses.forEach(c => {
      result[c.title] = c.questions.map(q => {
        let parsedOpts: string[] = [];
        try {
          parsedOpts = JSON.parse(q.options);
        } catch (e) {
          parsedOpts = ['Option A', 'Option B', 'Option C', 'Option D'];
        }

        return {
          id: q.id,
          question: q.question,
          options: parsedOpts,
          correctAnswer: q.correctAnswer,
          explanation: q.explanation || undefined,
          status: q.status as 'Pending Review' | 'Approved' | 'Rejected',
          difficulty: q.difficulty as 'Easy' | 'Medium' | 'Hard',
          moduleTag: q.moduleTag || c.title,
        };
      });
    });

    return result;
  } catch (e) {
    console.error('Error fetching all question banks from Prisma:', e);
    return {};
  }
}
