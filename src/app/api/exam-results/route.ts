import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getTeacherAssignedClassIds, requireRole } from "@/lib/auth";
import { examResultsBulkSchema } from "@/lib/validators";
import { calculateGrade, handleApiError } from "@/lib/utils";

export async function GET(request: NextRequest) {
  try {
    const auth = await requireRole(["ADMIN", "TEACHER", "STUDENT"]);
    if (!auth.ok) return auth.response;

    const { searchParams } = new URL(request.url);
    const studentId = searchParams.get("studentId")?.trim() || "";
    const examinationId = searchParams.get("examinationId")?.trim() || "";

    const where: Record<string, unknown> = {};
    if (auth.session.role === "STUDENT") {
      if (!auth.session.studentId) {
        return NextResponse.json({ results: [] });
      }
      where.studentId = auth.session.studentId;
    } else if (studentId) {
      where.studentId = studentId;
    }
    if (examinationId) {
      where.examinationId = examinationId;
    }

    const results = await prisma.examResult.findMany({
      where,
      include: {
        examination: { include: { class: { select: { name: true, section: true } } } },
        subject: { select: { id: true, name: true, code: true } },
        student: { select: { id: true, studentCode: true, fullName: true } },
      },
      orderBy: [{ examination: { startDate: "desc" } }, { subject: { name: "asc" } }],
    });

    return NextResponse.json({ results });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const auth = await requireRole(["ADMIN", "TEACHER"]);
    if (!auth.ok) return auth.response;

    const body = await request.json();
    const data = examResultsBulkSchema.parse(body);

    const exam = await prisma.examination.findUnique({
      where: { id: data.examinationId },
      select: { id: true, classId: true },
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

    for (const r of data.results) {
      if (r.marksObtained > data.maxMarks) {
        return NextResponse.json(
          { error: `Marks obtained (${r.marksObtained}) cannot exceed max marks (${data.maxMarks})` },
          { status: 400 }
        );
      }
    }

    const saved = await prisma.$transaction(
      data.results.map((r) => {
        const pct = data.maxMarks > 0 ? (r.marksObtained / data.maxMarks) * 100 : 0;
        const grade = calculateGrade(pct);
        return prisma.examResult.upsert({
          where: {
            examinationId_studentId_subjectId: {
              examinationId: data.examinationId,
              studentId: r.studentId,
              subjectId: data.subjectId,
            },
          },
          update: {
            marksObtained: r.marksObtained,
            maxMarks: data.maxMarks,
            grade,
            remarks: r.remarks || null,
            enteredById: auth.session.userId,
          },
          create: {
            examinationId: data.examinationId,
            studentId: r.studentId,
            subjectId: data.subjectId,
            marksObtained: r.marksObtained,
            maxMarks: data.maxMarks,
            grade,
            remarks: r.remarks || null,
            enteredById: auth.session.userId,
          },
        });
      })
    );

    return NextResponse.json({
      message: `Saved ${saved.length} examination result(s).`,
      count: saved.length,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
