import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getTeacherAssignedClassIds, requireRole } from "@/lib/auth";
import { examinationSchema } from "@/lib/validators";
import { calculateGrade, handleApiError, parseDateOnly } from "@/lib/utils";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await requireRole(["ADMIN", "TEACHER", "STUDENT"]);
    if (!auth.ok) return auth.response;

    const { id } = await context.params;
    const exam = await prisma.examination.findUnique({
      where: { id },
      include: {
        class: {
          include: {
            students: { orderBy: { fullName: "asc" } },
          },
        },
        examSubjects: {
          include: { subject: true },
          orderBy: { subject: { name: "asc" } },
        },
        results: {
          include: {
            student: { select: { id: true, studentCode: true, fullName: true } },
            subject: { select: { id: true, name: true, code: true } },
          },
        },
      },
    });

    if (!exam) {
      return NextResponse.json({ error: "Examination not found" }, { status: 404 });
    }

    if (auth.session.role === "TEACHER" && auth.session.teacherId) {
      const allowed = await getTeacherAssignedClassIds(auth.session.teacherId);
      if (!allowed.includes(exam.classId)) {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 });
      }
    }

    // Build student result summaries (total marks, percentage, grade)
    const studentSummaries = exam.class.students
      .filter((s) =>
        auth.session.role === "STUDENT" ? s.id === auth.session.studentId : true
      )
      .map((student) => {
        const studentResults = exam.results.filter((r) => r.studentId === student.id);
        const totalObtained = studentResults.reduce((s, r) => s + r.marksObtained, 0);
        const totalMax = studentResults.reduce((s, r) => s + r.maxMarks, 0);
        const percentage =
          totalMax > 0 ? Math.round((totalObtained / totalMax) * 1000) / 10 : 0;
        return {
          studentId: student.id,
          studentCode: student.studentCode,
          fullName: student.fullName,
          subjectsCount: studentResults.length,
          totalObtained,
          totalMax,
          percentage,
          grade: totalMax > 0 ? calculateGrade(percentage) : "—",
          bySubject: Object.fromEntries(
            studentResults.map((r) => [
              r.subjectId,
              {
                marksObtained: r.marksObtained,
                maxMarks: r.maxMarks,
                grade: r.grade,
                remarks: r.remarks,
              },
            ])
          ),
        };
      });

    return NextResponse.json({ examination: exam, studentSummaries });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PUT(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await requireRole(["ADMIN", "TEACHER"]);
    if (!auth.ok) return auth.response;

    const { id } = await context.params;
    const body = await request.json();
    const data = examinationSchema.parse(body);

    const updated = await prisma.examination.update({
      where: { id },
      data: {
        name: data.name,
        term: data.term,
        academicYear: data.academicYear,
        classId: data.classId,
        startDate: parseDateOnly(data.startDate),
        endDate: parseDateOnly(data.endDate),
        description: data.description || null,
        status: data.status,
      },
      include: {
        class: { select: { id: true, name: true, section: true } },
        examSubjects: { include: { subject: true } },
      },
    });

    return NextResponse.json({ examination: updated });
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
    await prisma.examination.delete({ where: { id } });
    return NextResponse.json({ message: "Examination deleted successfully" });
  } catch (error) {
    return handleApiError(error);
  }
}
