import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";
import { classSubjectSchema } from "@/lib/validators";
import { handleApiError } from "@/lib/utils";

export async function GET(request: NextRequest) {
  try {
    const auth = await requireRole(["ADMIN", "TEACHER"]);
    if (!auth.ok) return auth.response;

    const { searchParams } = new URL(request.url);
    const classId = searchParams.get("classId") || undefined;

    const assignments = await prisma.classSubject.findMany({
      where: classId ? { classId } : undefined,
      include: {
        class: { select: { id: true, name: true, section: true } },
        subject: true,
        teacher: { select: { id: true, fullName: true, teacherCode: true } },
      },
      orderBy: [{ class: { gradeLevel: "asc" } }, { subject: { name: "asc" } }],
    });

    return NextResponse.json({ assignments });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const auth = await requireRole(["ADMIN"]);
    if (!auth.ok) return auth.response;

    const body = await request.json();
    const data = classSubjectSchema.parse(body);

    const assignment = await prisma.classSubject.upsert({
      where: {
        classId_subjectId: {
          classId: data.classId,
          subjectId: data.subjectId,
        },
      },
      update: { teacherId: data.teacherId || null },
      create: {
        classId: data.classId,
        subjectId: data.subjectId,
        teacherId: data.teacherId || null,
      },
      include: {
        class: { select: { id: true, name: true, section: true } },
        subject: true,
        teacher: { select: { id: true, fullName: true } },
      },
    });

    return NextResponse.json({ assignment }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const auth = await requireRole(["ADMIN"]);
    if (!auth.ok) return auth.response;

    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");
    if (!id) {
      return NextResponse.json({ error: "Assignment id is required" }, { status: 400 });
    }

    await prisma.classSubject.delete({ where: { id } });
    return NextResponse.json({ message: "Subject assignment removed" });
  } catch (error) {
    return handleApiError(error);
  }
}
