import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getDBResults } from '@/lib/server-db';

export async function GET() {
  const results = await getDBResults();
  return NextResponse.json({ success: true, results });
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { studentName, studentId, email, examTitle, score, timeTaken, examId } = body;

    const cleanStudentId = (studentId || 'STD-8840').trim();
    const cleanEmail = (email || 'student@faith.org').trim().toLowerCase();
    const cleanName = (studentName || 'Samuel Okafor').trim();

    // 1. Ensure Student record exists in Student domain
    let student = await prisma.student.findFirst({
      where: {
        OR: [
          { studentId: cleanStudentId },
          { email: cleanEmail },
        ],
      },
    });

    if (!student) {
      student = await prisma.student.create({
        data: {
          studentId: cleanStudentId,
          name: cleanName,
          email: cleanEmail,
          password: 'student123',
        },
      });
    }

    const id = body.id || `RES-${Math.floor(500 + Math.random() * 800)}`;
    const now = new Date().toISOString().replace('T', ' ').slice(0, 16);
    const scoreVal = typeof score === 'number' ? score : 0;
    const outcome = scoreVal >= 70 ? 'Passed' : 'Failed';

    // 2. Save Result linked to Student domain & Exam domain
    const newResult = await prisma.result.create({
      data: {
        id,
        studentName: student.name,
        studentId: student.studentId,
        email: student.email,
        examTitle: examTitle || 'Unified CBT Assessment',
        score: scoreVal,
        status: outcome,
        submittedAt: now,
        timeTaken: timeTaken || '30 mins',
        examId: examId || null,
      },
    });

    return NextResponse.json({ success: true, result: newResult }, { status: 201 });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: 'Failed to save result: ' + error.message }, { status: 400 });
  }
}
