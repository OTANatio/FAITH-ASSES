import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getDBCourses } from '@/lib/server-db';

export async function GET() {
  const courses = await getDBCourses();
  return NextResponse.json({ success: true, courses });
}

export async function POST(request: Request) {
  try {
    const body = await request.json();

    const { title, lecturerName, courseCode, category, lessons } = body;
    if (!title) {
      return NextResponse.json({ success: false, error: 'Course title is required' }, { status: 400 });
    }

    const id = courseCode || `CRS-${Math.floor(105 + Math.random() * 850)}`;

    const newCourse = await prisma.course.upsert({
      where: { title: title.trim() },
      update: {
        lecturerName: lecturerName || 'Faculty Lecturer',
        courseCode: courseCode || id,
        category: category || 'Ministry Core',
        lessons: lessons || 10,
      },
      create: {
        id,
        title: title.trim(),
        lecturerName: lecturerName || 'Faculty Lecturer',
        courseCode: courseCode || id,
        category: category || 'Ministry Core',
        lessons: lessons || 10,
        questionsCount: 100,
        status: 'Active',
      },
    });

    const courses = await getDBCourses();
    return NextResponse.json({ success: true, course: newCourse, courses }, { status: 201 });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: 'Failed to save course: ' + error.message }, { status: 400 });
  }
}
