import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getTeacherAssignedClassIds, requireRole } from "@/lib/auth";
import { examinationSchema } from "@/lib/validators";
import { handleApiError, parseDateOnly } from "@/lib/utils";

export async function GET(request: NextRequest) {
  try {
    const auth = await requireRole(["ADMIN", "TEACHER", "STUDENT"]);
    if (!auth.ok) return auth.response;

    const { searchParams } = new URL(request.url);
    const classId = searchParams.get("classId")?.trim() || "";

    const where: Record<string, unknown> = {};
    if (auth.session.role === "STUDENT") {
      if (!auth.session.studentId) {
        return NextResponse.json({ examinations: [] });
      }
      const student = await prisma.student.findUnique({
        where: { id: auth.session.studentId },
        select: { classId: true },
      });
      where.classId = student?.classId ?? "__none__";
    } else if (auth.session.role === "TEACHER" && auth.session.teacherId) {
      const allowed = await getTeacherAssignedClassIds(auth.session.teacherId);
      where.classId = classId && allowed.includes(classId) ? classId : { in: allowed };
    } else if (classId) {
      where.classId = classId;
    }

    const examinations = await prisma.examination.findMany({
      where,
      include: {
        class: { select: { id: true, name: true, section: true, _count: { select: { students: true } } } },
        examSubjects: {
          include: { subject: { select: { id: true, name: true, code: true } } },
          orderBy: { subject: { name: "asc" } },
        },
        _count: { select: { results: true } },
      },
      orderBy: [{ startDate: "desc" }],
    });

    return NextResponse.json({ examinations });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const auth = await requireRole(["ADMIN", "TEACHER"]);
    if (!auth.ok) return auth.response;

    const body = await request.json();
    const data = examinationSchema.parse(body);

    if (auth.session.role === "TEACHER" && auth.session.teacherId) {
      const allowed = await getTeacherAssignedClassIds(auth.session.teacherId);
      if (!allowed.includes(data.classId)) {
        return NextResponse.json(
          { error: "You are not assigned to this class" },
          { status: 403 }
        );
      }
    }

    const created = await prisma.examination.create({
      data: {
        name: data.name,
        term: data.term,
        academicYear: data.academicYear,
        classId: data.classId,
        startDate: parseDateOnly(data.startDate),
        endDate: parseDateOnly(data.endDate),
        description: data.description || null,
        status: data.status,
        examSubjects:
          data.subjects && data.subjects.length > 0
            ? {
                create: data.subjects.map((sub) => ({
                  subjectId: sub.subjectId,
                  maxMarks: sub.maxMarks,
                  passingMarks: sub.passingMarks,
                  examDate: sub.examDate ? parseDateOnly(sub.examDate) : null,
                })),
              }
            : undefined,
      },
      include: {
        class: { select: { id: true, name: true, section: true } },
        examSubjects: { include: { subject: true } },
      },
    });

    return NextResponse.json({ examination: created }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
