import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getTeacherAssignedClassIds, requireRole } from "@/lib/auth";
import { classSchema } from "@/lib/validators";
import { handleApiError } from "@/lib/utils";

export async function GET(request: NextRequest) {
  try {
    const auth = await requireRole(["ADMIN", "TEACHER", "STUDENT"]);
    if (!auth.ok) return auth.response;

    const { searchParams } = new URL(request.url);
    const scope = searchParams.get("scope");

    let where = {};
    if (auth.session.role === "TEACHER" && scope !== "all" && auth.session.teacherId) {
      const assignedIds = await getTeacherAssignedClassIds(auth.session.teacherId);
      where = { id: { in: assignedIds } };
    }

    const classes = await prisma.class.findMany({
      where,
      include: {
        homeroomTeacher: { select: { id: true, fullName: true, teacherCode: true } },
        subjects: {
          include: {
            subject: true,
            teacher: { select: { id: true, fullName: true } },
          },
          orderBy: { subject: { name: "asc" } },
        },
        _count: {
          select: { students: true, subjects: true, examinations: true },
        },
      },
      orderBy: [{ gradeLevel: "asc" }, { section: "asc" }],
    });

    return NextResponse.json({ classes });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const auth = await requireRole(["ADMIN"]);
    if (!auth.ok) return auth.response;

    const body = await request.json();
    const data = classSchema.parse(body);

    const created = await prisma.class.create({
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

    return NextResponse.json({ class: created }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
