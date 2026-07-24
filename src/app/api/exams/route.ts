import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getDBExams } from '@/lib/server-db';

export async function GET() {
  const exams = await getDBExams();
  return NextResponse.json({ success: true, exams });
}

export async function POST(request: Request) {
  try {
    const body = await request.json();

    const { title, description, courses, duration, questions, passingScorePct, startDate, endDate, status } = body;

    const selectedCourses: string[] = Array.isArray(courses) ? courses : typeof courses === 'string' ? [courses] : [];
    const courseTitleSummary = selectedCourses.join(', ') || 'All Courses';
    const id = `EXM-${Math.floor(205 + Math.random() * 800)}`;

    const configObj = {
      passingScorePct: passingScorePct || 70,
      shuffleQuestions: true,
      shuffleOptions: true,
      randomizeSelection: true,
      allowReview: true,
      allowBack: true,
      autoSubmit: true,
      startDate: startDate || '2026-07-22',
      endDate: endDate || '2026-12-31',
      active: status !== 'Closed',
      generateCert: true,
    };

    const newExam = await prisma.exam.create({
      data: {
        id,
        title: title || 'New Multi-Course CBT Examination',
        description: description || '',
        course: courseTitleSummary,
        courses: JSON.stringify(selectedCourses),
        duration: duration ? (typeof duration === 'number' ? `${duration} mins` : duration) : '60 mins',
        questions: questions || 100,
        passRate: '100%',
        status: status || 'Active',
        config: JSON.stringify(configObj),
      },
    });

    const exams = await getDBExams();
    return NextResponse.json({ success: true, exam: newExam, exams }, { status: 201 });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: 'Failed to create exam: ' + error.message }, { status: 400 });
  }
}
