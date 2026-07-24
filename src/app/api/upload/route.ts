import { NextResponse } from 'next/server';
import { parseAndValidateCSV } from '@/lib/csv-parser';
import { prisma } from '@/lib/prisma';
import { getDBCourses } from '@/lib/server-db';

export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const title = (formData.get('title') as string) || '';
    const lecturerName = (formData.get('lecturerName') as string) || '';
    const courseCodeInput = (formData.get('courseCode') as string) || '';
    const file = formData.get('file') as File | null;

    if (!title.trim()) {
      return NextResponse.json({ success: false, error: 'Course Title is required' }, { status: 400 });
    }

    if (!lecturerName.trim()) {
      return NextResponse.json({ success: false, error: 'Lecturer Name is required' }, { status: 400 });
    }

    if (!file) {
      return NextResponse.json({ success: false, error: 'CSV file upload is required' }, { status: 400 });
    }

    const fileText = await file.text();
    const validation = parseAndValidateCSV(fileText);

    if (!validation.isValid) {
      return NextResponse.json(
        {
          success: false,
          error: 'CSV validation failed',
          errors: validation.errors,
          totalParsed: validation.totalParsed,
        },
        { status: 400 }
      );
    }

    const courseCode = courseCodeInput.trim() || `CRS-${Math.floor(100 + Math.random() * 900)}`;
    const courseTitleClean = title.trim();

    // Delete existing course with same title if overwriting/re-uploading
    const existingCourse = await prisma.course.findUnique({
      where: { title: courseTitleClean },
    });

    if (existingCourse) {
      await prisma.course.delete({
        where: { id: existingCourse.id },
      });
    }

    // Save Course and Questions in Prisma Transaction
    const course = await prisma.course.create({
      data: {
        id: courseCode,
        title: courseTitleClean,
        lecturerName: lecturerName.trim(),
        courseCode,
        category: 'Ministry Core',
        lessons: 10,
        students: 0,
        status: 'Active',
        sourceFile: file.name,
        questionsCount: validation.questions.length,
        questions: {
          create: validation.questions.map(q => ({
            question: q.question,
            options: JSON.stringify(q.options),
            correctAnswer: q.correctAnswer,
            difficulty: q.difficulty || 'Medium',
            moduleTag: q.moduleTag || courseTitleClean,
            status: 'Approved',
          })),
        },
      },
      include: {
        questions: true,
      },
    });

    const courses = await getDBCourses();

    return NextResponse.json({
      success: true,
      course: {
        id: course.id,
        title: course.title,
        lecturerName: course.lecturerName,
        courseCode: course.courseCode,
        category: course.category,
        lessons: course.lessons,
        students: course.students,
        status: course.status,
        sourceFile: course.sourceFile,
        questionsCount: course.questions.length,
      },
      courses,
      questions: validation.questions,
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: 'CSV import failed: ' + error.message }, { status: 500 });
  }
}
