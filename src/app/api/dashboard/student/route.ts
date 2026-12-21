import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";
import { calculateGrade, handleApiError } from "@/lib/utils";

export async function GET() {
  try {
    const auth = await requireRole(["STUDENT", "ADMIN"]);
    if (!auth.ok) return auth.response;

    let studentId = auth.session.studentId;
    if (!studentId && auth.session.role === "STUDENT") {
      const s = await prisma.student.findUnique({
        where: { email: auth.session.email },
        select: { id: true },
      });
      studentId = s?.id ?? null;
    }

    if (!studentId) {
      return NextResponse.json({ student: null });
    }

    const student = await prisma.student.findUnique({
      where: { id: studentId },
      include: {
        class: {
          include: {
            homeroomTeacher: { select: { fullName: true, email: true } },
            subjects: {
              include: {
                subject: true,
                teacher: { select: { fullName: true } },
              },
            },
          },
        },
        attendances: {
          orderBy: { date: "desc" },
          take: 30,
        },
        examResults: {
          include: {
            examination: true,
            subject: true,
          },
          orderBy: { createdAt: "desc" },
        },
        fees: {
          include: {
            payments: { orderBy: { paymentDate: "desc" } },
          },
          orderBy: { dueDate: "asc" },
        },
      },
    });

    if (!student) {
      return NextResponse.json({ student: null });
    }

    // Attendance stats
    const totalDays = student.attendances.length;
    const presentDays = student.attendances.filter((a) => a.status === "PRESENT").length;
    const lateDays = student.attendances.filter((a) => a.status === "LATE").length;
    const absentDays = student.attendances.filter((a) => a.status === "ABSENT").length;
    const attendanceRate =
      totalDays > 0 ? Math.round(((presentDays + lateDays) / totalDays) * 100) : 0;

    // Academic summary
    const totalMarks = student.examResults.reduce((s, r) => s + r.marksObtained, 0);
    const totalMax = student.examResults.reduce((s, r) => s + r.maxMarks, 0);
    const overallPercentage =
      totalMax > 0 ? Math.round((totalMarks / totalMax) * 1000) / 10 : 0;
    const overallGrade = totalMax > 0 ? calculateGrade(overallPercentage) : "—";

    // Fees summary
    const totalFees = student.fees.reduce((s, f) => s + f.totalAmount, 0);
    const paidFees = student.fees.reduce((s, f) => s + f.paidAmount, 0);
    const pendingFees = Math.max(0, totalFees - paidFees);

    // Group results by subject for chart
    const subjectScores = student.examResults.map((r) => ({
      subject: r.subject.name,
      score: r.marksObtained,
      maxMarks: r.maxMarks,
      percentage: r.maxMarks > 0 ? Math.round((r.marksObtained / r.maxMarks) * 100) : 0,
      grade: r.grade,
      examName: r.examination.name,
    }));

    return NextResponse.json({
      student: {
        id: student.id,
        studentCode: student.studentCode,
        fullName: student.fullName,
        email: student.email,
        phone: student.phone,
        gender: student.gender,
        dateOfBirth: student.dateOfBirth,
        address: student.address,
        admissionDate: student.admissionDate,
        guardianName: student.guardianName,
        guardianPhone: student.guardianPhone,
        status: student.status,
        class: {
          id: student.class.id,
          name: student.class.name,
          section: student.class.section,
          roomNumber: student.class.roomNumber,
          academicYear: student.class.academicYear,
          homeroomTeacher: student.class.homeroomTeacher?.fullName ?? "Not assigned",
        },
        subjects: student.class.subjects.map((cs) => ({
          id: cs.subject.id,
          name: cs.subject.name,
          code: cs.subject.code,
          creditHours: cs.subject.creditHours,
          teacherName: cs.teacher?.fullName ?? "TBA",
        })),
      },
      stats: {
        attendanceRate,
        totalDays,
        presentDays,
        lateDays,
        absentDays,
        overallPercentage,
        overallGrade,
        totalExams: student.examResults.length,
        totalFees,
        paidFees,
        pendingFees,
      },
      recentAttendance: student.attendances.slice(0, 10),
      examResults: student.examResults,
      subjectScores,
      fees: student.fees,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
