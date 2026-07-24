import { NextResponse } from 'next/server';
import { getDBQuestionBank, getDBAllQuestionBanks } from '@/lib/server-db';
import { prisma } from '@/lib/prisma';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const courseTitle = searchParams.get('course');

  if (courseTitle) {
    const questions = await getDBQuestionBank(courseTitle);
    return NextResponse.json({ success: true, questions });
  }

  const questionBanks = await getDBAllQuestionBanks();
  return NextResponse.json({ success: true, questionBanks });
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { courseTitle, questions } = body;

    if (!courseTitle || !questions || !Array.isArray(questions)) {
      return NextResponse.json({ success: false, error: 'Course title and questions required' }, { status: 400 });
    }

    const course = await prisma.course.findUnique({
      where: { title: courseTitle },
    });

    if (!course) {
      return NextResponse.json({ success: false, error: 'Course not found' }, { status: 404 });
    }

    // Delete existing questions for course and recreate
    await prisma.question.deleteMany({
      where: { courseId: course.id },
    });

    await prisma.question.createMany({
      data: questions.map((q: any) => ({
        courseId: course.id,
        question: q.question,
        options: JSON.stringify(q.options),
        correctAnswer: q.correctAnswer,
        explanation: q.explanation || null,
        status: q.status || 'Approved',
        difficulty: q.difficulty || 'Medium',
        moduleTag: q.moduleTag || courseTitle,
      })),
    });

    const updatedBank = await getDBQuestionBank(courseTitle);
    return NextResponse.json({ success: true, questions: updatedBank });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: 'Failed to save question bank: ' + error.message }, { status: 400 });
  }
}
