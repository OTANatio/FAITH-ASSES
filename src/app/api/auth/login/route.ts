import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { username, password } = body;

    const cleanInput = (username || '').trim().toLowerCase();

    // 1. Admin Authentication Check (Admin Domain)
    if (cleanInput === 'admin@faith.org' || cleanInput === 'admin') {
      if (password === 'admin123') {
        // Ensure Admin record exists in AdminUser table
        let admin = await prisma.adminUser.findFirst({
          where: { username: 'admin' },
        });

        if (!admin) {
          admin = await prisma.adminUser.create({
            data: {
              username: 'admin',
              email: 'admin@faith.org',
              name: 'Administrator',
              password: 'admin123',
            },
          });
        }

        return NextResponse.json({
          success: true,
          user: {
            id: admin.id,
            role: 'admin',
            name: admin.name,
            email: admin.email,
            token: `token_admin_${admin.id.slice(0, 8)}`,
          },
        });
      }
    }

    // 2. Student Authentication Check (Student Domain)
    if (
      cleanInput === 'student@faith.org' ||
      cleanInput === 'student' ||
      cleanInput === 'std-8840'
    ) {
      if (password === 'student123') {
        // Ensure Student record exists in Student table
        let student = await prisma.student.findUnique({
          where: { studentId: 'STD-8840' },
        });

        if (!student) {
          student = await prisma.student.create({
            data: {
              studentId: 'STD-8840',
              name: 'Samuel Okafor',
              email: 'student@faith.org',
              password: 'student123',
            },
          });
        }

        return NextResponse.json({
          success: true,
          user: {
            id: student.id,
            role: 'student',
            name: student.name,
            email: student.email,
            studentId: student.studentId,
            token: `token_student_${student.studentId}`,
          },
        });
      }
    }

    // Dynamic Student Login Lookup from Student DB
    const student = await prisma.student.findFirst({
      where: {
        OR: [
          { email: cleanInput },
          { studentId: (username || '').trim() },
        ],
      },
    });

    if (student && student.password === password) {
      return NextResponse.json({
        success: true,
        user: {
          id: student.id,
          role: 'student',
          name: student.name,
          email: student.email,
          studentId: student.studentId,
          token: `token_student_${student.studentId}`,
        },
      });
    }

    return NextResponse.json(
      { success: false, error: 'Invalid credentials provided. Check email/student ID and password.' },
      { status: 401 }
    );
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: 'Internal server error processing login: ' + error.message },
      { status: 500 }
    );
  }
}
