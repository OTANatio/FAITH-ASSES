import { NextResponse } from 'next/server';

export async function PUT(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const courseId = params.id;
    const body = await request.json();

    return NextResponse.json({
      success: true,
      message: `Course ${courseId} updated successfully`,
      updatedFields: body,
    });
  } catch (error) {
    return NextResponse.json({ success: false, error: 'Failed to update course' }, { status: 400 });
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: { id: string } }
) {
  const courseId = params.id;
  return NextResponse.json({
    success: true,
    message: `Course ${courseId} deleted successfully`,
    deletedId: courseId,
  });
}
