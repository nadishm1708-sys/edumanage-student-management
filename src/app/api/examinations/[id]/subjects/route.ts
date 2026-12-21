import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";
import { examSubjectSchema } from "@/lib/validators";
import { handleApiError, parseDateOnly } from "@/lib/utils";

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await requireRole(["ADMIN", "TEACHER"]);
    if (!auth.ok) return auth.response;

    const { id } = await context.params;
    const body = await request.json();
    const data = examSubjectSchema.parse(body);

    const examSubject = await prisma.examSubject.upsert({
      where: {
        examinationId_subjectId: {
          examinationId: id,
          subjectId: data.subjectId,
        },
      },
      update: {
        maxMarks: data.maxMarks,
        passingMarks: data.passingMarks,
        examDate: data.examDate ? parseDateOnly(data.examDate) : null,
      },
      create: {
        examinationId: id,
        subjectId: data.subjectId,
        maxMarks: data.maxMarks,
        passingMarks: data.passingMarks,
        examDate: data.examDate ? parseDateOnly(data.examDate) : null,
      },
      include: { subject: true },
    });

    return NextResponse.json({ examSubject }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await requireRole(["ADMIN", "TEACHER"]);
    if (!auth.ok) return auth.response;

    const { id } = await context.params;
    const { searchParams } = new URL(request.url);
    const subjectId = searchParams.get("subjectId");
    if (!subjectId) {
      return NextResponse.json({ error: "subjectId is required" }, { status: 400 });
    }

    await prisma.examSubject.delete({
      where: {
        examinationId_subjectId: {
          examinationId: id,
          subjectId,
        },
      },
    });
    return NextResponse.json({ message: "Subject removed from examination" });
  } catch (error) {
    return handleApiError(error);
  }
}
