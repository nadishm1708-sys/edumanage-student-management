import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";
import { teacherSchema } from "@/lib/validators";
import { handleApiError, parseDateOnly } from "@/lib/utils";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await requireRole(["ADMIN", "TEACHER"]);
    if (!auth.ok) return auth.response;

    const { id } = await context.params;
    const teacher = await prisma.teacher.findUnique({
      where: { id },
      include: {
        homeroomClasses: {
          include: { _count: { select: { students: true } } },
        },
        classAssignments: {
          include: {
            class: { select: { id: true, name: true, section: true } },
            subject: { select: { id: true, name: true, code: true } },
          },
        },
        user: { select: { id: true, email: true, isActive: true } },
      },
    });

    if (!teacher) {
      return NextResponse.json({ error: "Teacher not found" }, { status: 404 });
    }
    return NextResponse.json({ teacher });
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
    const data = teacherSchema.parse(body);

    const updated = await prisma.$transaction(async (tx) => {
      await tx.teacher.update({
        where: { id },
        data: {
          teacherCode: data.teacherCode.toUpperCase(),
          fullName: data.fullName,
          email: data.email.toLowerCase(),
          phone: data.phone,
          qualification: data.qualification,
          primarySubject: data.primarySubject,
          joiningDate: data.joiningDate ? parseDateOnly(data.joiningDate) : undefined,
          status: data.status,
        },
      });

      if (data.homeroomClassId) {
        await tx.class.update({
          where: { id: data.homeroomClassId },
          data: { teacherId: id },
        });
      }

      return tx.teacher.findUnique({
        where: { id },
        include: {
          homeroomClasses: { select: { id: true, name: true, section: true } },
          classAssignments: {
            include: {
              class: { select: { id: true, name: true, section: true } },
              subject: { select: { id: true, name: true, code: true } },
            },
          },
        },
      });
    });

    return NextResponse.json({ teacher: updated });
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
    const existing = await prisma.teacher.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "Teacher not found" }, { status: 404 });
    }

    await prisma.$transaction(async (tx) => {
      await tx.teacher.delete({ where: { id } });
      if (existing.userId) {
        await tx.user.delete({ where: { id: existing.userId } }).catch(() => null);
      }
    });

    return NextResponse.json({ message: "Teacher deleted successfully" });
  } catch (error) {
    return handleApiError(error);
  }
}
