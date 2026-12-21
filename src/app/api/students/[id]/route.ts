import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getTeacherAssignedClassIds, requireRole } from "@/lib/auth";
import { studentSchema } from "@/lib/validators";
import { calculateGrade, handleApiError, parseDateOnly } from "@/lib/utils";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await requireRole(["ADMIN", "TEACHER", "STUDENT"]);
    if (!auth.ok) return auth.response;

    const { id } = await context.params;

    const student = await prisma.student.findUnique({
      where: { id },
      include: {
        class: {
          include: {
            homeroomTeacher: { select: { id: true, fullName: true, email: true } },
            subjects: {
              include: {
                subject: true,
                teacher: { select: { id: true, fullName: true } },
              },
            },
          },
        },
        user: { select: { id: true, email: true, isActive: true } },
        attendances: { orderBy: { date: "desc" }, take: 60 },
        examResults: {
          include: { examination: true, subject: true },
          orderBy: { createdAt: "desc" },
        },
        fees: {
          include: { payments: { orderBy: { paymentDate: "desc" } } },
          orderBy: { dueDate: "asc" },
        },
      },
    });

    if (!student) {
      return NextResponse.json({ error: "Student not found" }, { status: 404 });
    }

    // RBAC checks
    if (auth.session.role === "STUDENT" && student.id !== auth.session.studentId) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    if (auth.session.role === "TEACHER") {
      const allowed = auth.session.teacherId
        ? await getTeacherAssignedClassIds(auth.session.teacherId)
        : [];
      if (!allowed.includes(student.classId)) {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 });
      }
    }

    const totalAtt = student.attendances.length;
    const present = student.attendances.filter((a) => a.status === "PRESENT").length;
    const late = student.attendances.filter((a) => a.status === "LATE").length;
    const absent = student.attendances.filter((a) => a.status === "ABSENT").length;
    const attendanceRate =
      totalAtt > 0 ? Math.round(((present + late) / totalAtt) * 100) : 0;

    const totalMarks = student.examResults.reduce((s, r) => s + r.marksObtained, 0);
    const totalMax = student.examResults.reduce((s, r) => s + r.maxMarks, 0);
    const averagePercentage =
      totalMax > 0 ? Math.round((totalMarks / totalMax) * 1000) / 10 : 0;

    const totalFees = student.fees.reduce((s, f) => s + f.totalAmount, 0);
    const paidFees = student.fees.reduce((s, f) => s + f.paidAmount, 0);

    return NextResponse.json({
      student,
      summary: {
        attendanceRate,
        totalAtt,
        present,
        late,
        absent,
        averagePercentage,
        overallGrade: totalMax > 0 ? calculateGrade(averagePercentage) : "—",
        totalFees,
        paidFees,
        pendingFees: Math.max(0, totalFees - paidFees),
      },
    });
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
    const data = studentSchema.parse(body);

    const updated = await prisma.student.update({
      where: { id },
      data: {
        studentCode: data.studentCode.toUpperCase(),
        fullName: data.fullName,
        email: data.email.toLowerCase(),
        phone: data.phone,
        gender: data.gender,
        dateOfBirth: parseDateOnly(data.dateOfBirth),
        address: data.address,
        classId: data.classId,
        admissionDate: parseDateOnly(data.admissionDate),
        guardianName: data.guardianName,
        guardianPhone: data.guardianPhone,
        status: data.status,
      },
      include: {
        class: { select: { id: true, name: true, section: true } },
      },
    });

    return NextResponse.json({ student: updated });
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
    const existing = await prisma.student.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "Student not found" }, { status: 404 });
    }

    await prisma.$transaction(async (tx) => {
      await tx.student.delete({ where: { id } });
      if (existing.userId) {
        await tx.user.delete({ where: { id: existing.userId } }).catch(() => null);
      }
    });

    return NextResponse.json({ message: "Student deleted successfully" });
  } catch (error) {
    return handleApiError(error);
  }
}
