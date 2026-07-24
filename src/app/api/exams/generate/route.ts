import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getDBExams, getDBAllQuestionBanks } from '@/lib/server-db';
import { generateExamPaperForAttempt } from '@/lib/api-client';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const examId = searchParams.get('examId');

    const exams = await getDBExams();
    let targetExam = exams[0];

    if (examId) {
      const found = exams.find(e => e.id === examId);
      if (found) targetExam = found;
    }

    if (!targetExam) {
      return NextResponse.json({ success: false, error: 'No active exams found in database' }, { status: 404 });
    }

    let selectedCourses: string[] = targetExam.courses || [];
    if (selectedCourses.length === 0 && targetExam.course) {
      selectedCourses = targetExam.course.split(',').map(s => s.trim()).filter(Boolean);
    }

    const allQuestionBanks = await getDBAllQuestionBanks();
    if (selectedCourses.length === 0) {
      selectedCourses = Object.keys(allQuestionBanks);
    }

    const totalQuestions = targetExam.questions || 100;

    const generatedQuestions = generateExamPaperForAttempt(
      selectedCourses,
      totalQuestions,
      allQuestionBanks
    );

    return NextResponse.json({
      success: true,
      exam: targetExam,
      selectedCourses,
      totalQuestions: generatedQuestions.length,
      questions: generatedQuestions,
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: 'Failed to generate exam: ' + error.message }, { status: 500 });
  }
}
