import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";
import { classSchema } from "@/lib/validators";
import { handleApiError } from "@/lib/utils";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await requireRole(["ADMIN", "TEACHER"]);
    if (!auth.ok) return auth.response;

    const { id } = await context.params;
    const cls = await prisma.class.findUnique({
      where: { id },
      include: {
        homeroomTeacher: { select: { id: true, fullName: true, email: true } },
        students: { orderBy: { fullName: "asc" } },
        subjects: {
          include: {
            subject: true,
            teacher: { select: { id: true, fullName: true } },
          },
        },
      },
    });

    if (!cls) {
      return NextResponse.json({ error: "Class not found" }, { status: 404 });
    }
    return NextResponse.json({ class: cls });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PUT(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await requireRole(["ADMIN"]);
    if (!auth.ok) return auth.response;

    const { id } = await context.params;
    const body = await request.json();
    const data = classSchema.parse(body);

    const updated = await prisma.class.update({
      where: { id },
      data: {
        name: data.name,
        section: data.section.toUpperCase(),
        gradeLevel: data.gradeLevel,
        roomNumber: data.roomNumber || null,
        academicYear: data.academicYear,
        capacity: data.capacity,
        teacherId: data.teacherId || null,
      },
      include: {
        homeroomTeacher: { select: { id: true, fullName: true } },
        _count: { select: { students: true, subjects: true } },
      },
    });

    return NextResponse.json({ class: updated });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await requireRole(["ADMIN"]);
    if (!auth.ok) return auth.response;

    const { id } = await context.params;
    const count = await prisma.student.count({ where: { classId: id } });
    if (count > 0) {
      return NextResponse.json(
        {
          error: `Cannot delete class with ${count} enrolled student(s). Reassign them first.`,
        },
        { status: 409 }
      );
    }

    await prisma.class.delete({ where: { id } });
    return NextResponse.json({ message: "Class deleted successfully" });
  } catch (error) {
    return handleApiError(error);
  }
}
