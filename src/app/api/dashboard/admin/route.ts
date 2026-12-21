import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";
import { handleApiError, todayUTC } from "@/lib/utils";

export async function GET() {
  try {
    const auth = await requireRole(["ADMIN"]);
    if (!auth.ok) return auth.response;

    const today = todayUTC();

    const [
      totalStudents,
      activeStudents,
      totalTeachers,
      activeTeachers,
      totalClasses,
      totalUsers,
      adminCount,
      todayAttendance,
      recentStudents,
      classes,
      fees,
      recentExamResults,
      scheduledExams,
    ] = await Promise.all([
      prisma.student.count(),
      prisma.student.count({ where: { status: "ACTIVE" } }),
      prisma.teacher.count(),
      prisma.teacher.count({ where: { status: "ACTIVE" } }),
      prisma.class.count(),
      prisma.user.count(),
      prisma.user.count({ where: { role: "ADMIN" } }),
      prisma.attendance.findMany({
        where: { date: today },
        select: { status: true, classId: true },
      }),
      prisma.student.findMany({
        take: 6,
        orderBy: { createdAt: "desc" },
        include: {
          class: { select: { name: true, section: true } },
        },
      }),
      prisma.class.findMany({
        orderBy: [{ gradeLevel: "asc" }, { section: "asc" }],
        include: {
          _count: { select: { students: true, subjects: true } },
          homeroomTeacher: { select: { fullName: true } },
        },
      }),
      prisma.fee.findMany({
        select: {
          id: true,
          totalAmount: true,
          paidAmount: true,
          status: true,
          dueDate: true,
        },
      }),
      prisma.examResult.findMany({
        include: {
          student: { select: { classId: true } },
          subject: { select: { name: true } },
        },
      }),
      prisma.examination.count({ where: { status: "SCHEDULED" } }),
    ]);

    // Today's attendance summary
    let presentToday = 0;
    let lateToday = 0;
    let absentToday = 0;
    for (const a of todayAttendance) {
      if (a.status === "PRESENT") presentToday++;
      else if (a.status === "LATE") lateToday++;
      else absentToday++;
    }
    const totalMarkedToday = todayAttendance.length;
    const attendanceRateToday =
      totalMarkedToday > 0
        ? Math.round(((presentToday + lateToday) / totalMarkedToday) * 100)
        : 0;

    // Attendance by class (today, falling back to latest day per class if today is empty)
    const attendanceByClass = classes.map((cls) => {
      const clsAtt = todayAttendance.filter((a) => a.classId === cls.id);
      const attended = clsAtt.filter(
        (a) => a.status === "PRESENT" || a.status === "LATE"
      ).length;
      const rate = clsAtt.length > 0 ? Math.round((attended / clsAtt.length) * 100) : 0;
      return {
        classId: cls.id,
        label: `${cls.name.replace("Grade ", "G")}-${cls.section}`,
        fullName: `${cls.name} ${cls.section}`,
        present: attended,
        absent: clsAtt.length - attended,
        total: clsAtt.length,
        rate,
        studentCount: cls._count.students,
      };
    });

    // Fee summary
    let totalFeeAmount = 0;
    let totalCollected = 0;
    let pendingFeeRecords = 0;
    let overdueFeeRecords = 0;
    for (const f of fees) {
      totalFeeAmount += f.totalAmount;
      totalCollected += f.paidAmount;
      if (f.status !== "PAID") {
        pendingFeeRecords++;
        if (new Date(f.dueDate) < today) {
          overdueFeeRecords++;
        }
      }
    }
    const totalPendingAmount = Math.max(0, totalFeeAmount - totalCollected);

    // Academic performance by class & subject
    const classPerfMap = new Map<string, { sum: number; count: number }>();
    for (const r of recentExamResults) {
      if (r.maxMarks <= 0) continue;
      const pct = (r.marksObtained / r.maxMarks) * 100;
      const cur = classPerfMap.get(r.student.classId) ?? { sum: 0, count: 0 };
      cur.sum += pct;
      cur.count += 1;
      classPerfMap.set(r.student.classId, cur);
    }

    const academicPerformance = classes.map((cls) => {
      const entry = classPerfMap.get(cls.id);
      const avg = entry && entry.count > 0 ? Math.round(entry.sum / entry.count) : 0;
      return {
        label: `${cls.name.replace("Grade ", "G")}-${cls.section}`,
        fullName: `${cls.name} ${cls.section}`,
        average: avg,
        resultsCount: entry?.count ?? 0,
      };
    });

    // Low attendance classes (< 85% and has records)
    const lowAttendanceClasses = attendanceByClass.filter(
      (c) => c.total > 0 && c.rate < 85
    );

    // 7-day attendance trend
    const pastAttendance = await prisma.attendance.findMany({
      where: {
        date: {
          gte: new Date(today.getTime() - 14 * 24 * 60 * 60 * 1000),
        },
      },
      select: { date: true, status: true },
      orderBy: { date: "asc" },
    });

    const trendMap = new Map<string, { present: number; absent: number; late: number }>();
    for (const a of pastAttendance) {
      const key = a.date.toISOString().slice(0, 10);
      const entry = trendMap.get(key) ?? { present: 0, absent: 0, late: 0 };
      if (a.status === "PRESENT") entry.present++;
      else if (a.status === "LATE") entry.late++;
      else entry.absent++;
      trendMap.set(key, entry);
    }

    const attendanceTrend = Array.from(trendMap.entries())
      .slice(-7)
      .map(([date, counts]) => {
        const total = counts.present + counts.absent + counts.late;
        return {
          date,
          label: new Date(date + "T00:00:00Z").toLocaleDateString("en-US", {
            month: "short",
            day: "numeric",
            timeZone: "UTC",
          }),
          present: counts.present,
          late: counts.late,
          absent: counts.absent,
          rate: total > 0 ? Math.round(((counts.present + counts.late) / total) * 100) : 0,
        };
      });

    return NextResponse.json({
      stats: {
        totalStudents,
        activeStudents,
        totalTeachers,
        activeTeachers,
        totalClasses,
        totalUsers,
        adminCount,
        staffCount: totalUsers - adminCount,
        presentToday,
        lateToday,
        absentToday,
        totalMarkedToday,
        attendanceRateToday,
        pendingFeeRecords,
        overdueFeeRecords,
        totalFeeAmount,
        totalCollected,
        totalPendingAmount,
        scheduledExams,
      },
      attendanceByClass,
      attendanceTrend,
      academicPerformance,
      alerts: [
        {
          id: "unpaid-fees",
          type: overdueFeeRecords > 0 ? "danger" : "warning",
          title: `${pendingFeeRecords} Pending Fee Records`,
          description:
            overdueFeeRecords > 0
              ? `${overdueFeeRecords} overdue records require follow-up`
              : `${totalPendingAmount.toLocaleString("en-US", { style: "currency", currency: "USD" })} pending collection`,
          actionLabel: "REVIEW",
          href: "/fees?status=PENDING",
        },
        {
          id: "low-attendance",
          type: lowAttendanceClasses.length > 0 ? "warning" : "info",
          title:
            lowAttendanceClasses.length > 0
              ? `${lowAttendanceClasses.length} Class Below 85% Today`
              : "Healthy Attendance Today",
          description:
            lowAttendanceClasses.length > 0
              ? `${lowAttendanceClasses.map((c) => c.fullName).join(", ")} need attention`
              : `${attendanceRateToday}% overall attendance across marked classes`,
          actionLabel: "VIEW",
          href: "/attendance",
        },
        {
          id: "upcoming-exams",
          type: "info",
          title: `${scheduledExams} Upcoming Examination${scheduledExams === 1 ? "" : "s"}`,
          description: "Manage subjects, schedules, and marks entry",
          actionLabel: "MANAGE",
          href: "/examinations",
        },
      ],
      recentStudents: recentStudents.map((s) => ({
        id: s.id,
        studentCode: s.studentCode,
        fullName: s.fullName,
        email: s.email,
        className: `${s.class.name} - ${s.class.section}`,
        admissionDate: s.admissionDate,
        status: s.status,
      })),
    });
  } catch (error) {
    return handleApiError(error);
  }
}
