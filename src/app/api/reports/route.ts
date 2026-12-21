import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";
import { buildCsv, calculateGrade, formatDate, handleApiError } from "@/lib/utils";

export async function GET(request: NextRequest) {
  try {
    const auth = await requireRole(["ADMIN"]);
    if (!auth.ok) return auth.response;

    const { searchParams } = new URL(request.url);
    const type = searchParams.get("type") || "enrollment";
    const format = searchParams.get("format") || "json";

    if (type === "enrollment") {
      const students = await prisma.student.findMany({
        include: { class: { select: { name: true, section: true } } },
        orderBy: [{ class: { gradeLevel: "asc" } }, { fullName: "asc" }],
      });

      if (format === "csv") {
        const csv = buildCsv(
          ["Student ID", "Full Name", "Email", "Class", "Gender", "Phone", "Guardian", "Guardian Phone", "Admission Date", "Status"],
          students.map((s) => [
            s.studentCode,
            s.fullName,
            s.email,
            `${s.class.name} - ${s.class.section}`,
            s.gender,
            s.phone,
            s.guardianName,
            s.guardianPhone,
            formatDate(s.admissionDate),
            s.status,
          ])
        );
        return new NextResponse(csv, {
          headers: {
            "Content-Type": "text/csv; charset=utf-8",
            "Content-Disposition": 'attachment; filename="student-enrollment-report.csv"',
          },
        });
      }

      const byClass = new Map<string, number>();
      let male = 0;
      let female = 0;
      for (const s of students) {
        const label = `${s.class.name} - ${s.class.section}`;
        byClass.set(label, (byClass.get(label) ?? 0) + 1);
        if (s.gender === "MALE") male++;
        else if (s.gender === "FEMALE") female++;
      }

      return NextResponse.json({
        type,
        summary: {
          total: students.length,
          active: students.filter((s) => s.status === "ACTIVE").length,
          male,
          female,
        },
        chartData: Array.from(byClass.entries()).map(([name, count]) => ({ name, count })),
        rows: students.map((s) => ({
          id: s.id,
          studentCode: s.studentCode,
          fullName: s.fullName,
          email: s.email,
          className: `${s.class.name} - ${s.class.section}`,
          gender: s.gender,
          guardianName: s.guardianName,
          admissionDate: s.admissionDate,
          status: s.status,
        })),
      });
    }

    if (type === "teachers") {
      const teachers = await prisma.teacher.findMany({
        include: {
          homeroomClasses: { select: { name: true, section: true } },
          classAssignments: {
            include: { class: { select: { name: true, section: true } }, subject: { select: { name: true } } },
          },
        },
        orderBy: { fullName: "asc" },
      });

      if (format === "csv") {
        const csv = buildCsv(
          ["Teacher ID", "Full Name", "Email", "Phone", "Qualification", "Primary Subject", "Assigned Classes", "Status"],
          teachers.map((t) => [
            t.teacherCode,
            t.fullName,
            t.email,
            t.phone,
            t.qualification,
            t.primarySubject,
            t.homeroomClasses.map((c) => `${c.name}-${c.section}`).join("; "),
            t.status,
          ])
        );
        return new NextResponse(csv, {
          headers: {
            "Content-Type": "text/csv; charset=utf-8",
            "Content-Disposition": 'attachment; filename="teacher-details-report.csv"',
          },
        });
      }

      return NextResponse.json({
        type,
        summary: {
          total: teachers.length,
          active: teachers.filter((t) => t.status === "ACTIVE").length,
          totalAssignments: teachers.reduce((s, t) => s + t.classAssignments.length, 0),
        },
        rows: teachers.map((t) => ({
          id: t.id,
          teacherCode: t.teacherCode,
          fullName: t.fullName,
          email: t.email,
          phone: t.phone,
          qualification: t.qualification,
          primarySubject: t.primarySubject,
          homeroom: t.homeroomClasses.map((c) => `${c.name} ${c.section}`).join(", ") || "—",
          assignmentsCount: t.classAssignments.length,
          status: t.status,
        })),
      });
    }

    if (type === "attendance") {
      const classes = await prisma.class.findMany({
        include: {
          students: { select: { id: true } },
          attendances: { select: { status: true } },
        },
        orderBy: [{ gradeLevel: "asc" }, { section: "asc" }],
      });

      const rows = classes.map((cls) => {
        const total = cls.attendances.length;
        const present = cls.attendances.filter((a) => a.status === "PRESENT").length;
        const late = cls.attendances.filter((a) => a.status === "LATE").length;
        const absent = cls.attendances.filter((a) => a.status === "ABSENT").length;
        return {
          classId: cls.id,
          className: `${cls.name} - ${cls.section}`,
          students: cls.students.length,
          totalRecords: total,
          present,
          late,
          absent,
          rate: total > 0 ? Math.round(((present + late) / total) * 100) : 0,
        };
      });

      if (format === "csv") {
        const csv = buildCsv(
          ["Class", "Enrolled Students", "Total Records", "Present", "Late", "Absent", "Attendance %"],
          rows.map((r) => [r.className, r.students, r.totalRecords, r.present, r.late, r.absent, `${r.rate}%`])
        );
        return new NextResponse(csv, {
          headers: {
            "Content-Type": "text/csv; charset=utf-8",
            "Content-Disposition": 'attachment; filename="attendance-report.csv"',
          },
        });
      }

      const totalRecs = rows.reduce((s, r) => s + r.totalRecords, 0);
      const totalAttended = rows.reduce((s, r) => s + r.present + r.late, 0);

      return NextResponse.json({
        type,
        summary: {
          totalRecords: totalRecs,
          overallRate: totalRecs > 0 ? Math.round((totalAttended / totalRecs) * 100) : 0,
          totalPresent: rows.reduce((s, r) => s + r.present, 0),
          totalAbsent: rows.reduce((s, r) => s + r.absent, 0),
        },
        chartData: rows.map((r) => ({ name: r.className, rate: r.rate })),
        rows,
      });
    }

    if (type === "examinations") {
      const results = await prisma.examResult.findMany({
        include: {
          subject: { select: { name: true } },
          student: { select: { fullName: true, studentCode: true, class: { select: { name: true, section: true } } } },
          examination: { select: { name: true, term: true } },
        },
      });

      const bySubject = new Map<string, { sum: number; count: number; pass: number }>();
      for (const r of results) {
        const pct = r.maxMarks > 0 ? (r.marksObtained / r.maxMarks) * 100 : 0;
        const cur = bySubject.get(r.subject.name) ?? { sum: 0, count: 0, pass: 0 };
        cur.sum += pct;
        cur.count += 1;
        if (pct >= 40) cur.pass += 1;
        bySubject.set(r.subject.name, cur);
      }

      const subjectStats = Array.from(bySubject.entries()).map(([subject, s]) => {
        const average = s.count > 0 ? Math.round(s.sum / s.count) : 0;
        return {
          subject,
          entries: s.count,
          average,
          passRate: s.count > 0 ? Math.round((s.pass / s.count) * 100) : 0,
          grade: calculateGrade(average),
        };
      });

      if (format === "csv") {
        const csv = buildCsv(
          ["Student ID", "Student Name", "Class", "Examination", "Subject", "Marks Obtained", "Max Marks", "Grade"],
          results.map((r) => [
            r.student.studentCode,
            r.student.fullName,
            `${r.student.class.name} - ${r.student.class.section}`,
            r.examination.name,
            r.subject.name,
            r.marksObtained,
            r.maxMarks,
            r.grade,
          ])
        );
        return new NextResponse(csv, {
          headers: {
            "Content-Type": "text/csv; charset=utf-8",
            "Content-Disposition": 'attachment; filename="examination-performance-report.csv"',
          },
        });
      }

      const avgAll =
        results.length > 0
          ? Math.round(
              results.reduce((s, r) => s + (r.maxMarks > 0 ? (r.marksObtained / r.maxMarks) * 100 : 0), 0) /
                results.length
            )
          : 0;

      return NextResponse.json({
        type,
        summary: {
          totalEntries: results.length,
          overallAverage: avgAll,
          overallGrade: results.length > 0 ? calculateGrade(avgAll) : "—",
          subjectsEvaluated: subjectStats.length,
        },
        chartData: subjectStats.map((s) => ({ name: s.subject, average: s.average })),
        rows: subjectStats,
      });
    }

    if (type === "fees") {
      const fees = await prisma.fee.findMany({
        include: {
          student: { select: { studentCode: true, fullName: true, class: { select: { name: true, section: true } } } },
        },
        orderBy: { dueDate: "asc" },
      });

      if (format === "csv") {
        const csv = buildCsv(
          ["Student ID", "Student Name", "Class", "Fee Title", "Category", "Total Amount", "Paid Amount", "Pending Amount", "Due Date", "Status"],
          fees.map((f) => [
            f.student.studentCode,
            f.student.fullName,
            `${f.student.class.name} - ${f.student.class.section}`,
            f.title,
            f.category,
            f.totalAmount,
            f.paidAmount,
            Math.max(0, f.totalAmount - f.paidAmount),
            formatDate(f.dueDate),
            f.status,
          ])
        );
        return new NextResponse(csv, {
          headers: {
            "Content-Type": "text/csv; charset=utf-8",
            "Content-Disposition": 'attachment; filename="fee-collection-report.csv"',
          },
        });
      }

      const totalAmount = fees.reduce((s, f) => s + f.totalAmount, 0);
      const collected = fees.reduce((s, f) => s + f.paidAmount, 0);
      const pending = Math.max(0, totalAmount - collected);

      return NextResponse.json({
        type,
        summary: {
          totalAmount,
          collected,
          pending,
          collectionRate: totalAmount > 0 ? Math.round((collected / totalAmount) * 100) : 0,
        },
        chartData: [
          { name: "Collected", value: collected },
          { name: "Pending", value: pending },
        ],
        rows: fees.map((f) => ({
          id: f.id,
          studentCode: f.student.studentCode,
          studentName: f.student.fullName,
          className: `${f.student.class.name} - ${f.student.class.section}`,
          title: f.title,
          category: f.category,
          totalAmount: f.totalAmount,
          paidAmount: f.paidAmount,
          pendingAmount: Math.max(0, f.totalAmount - f.paidAmount),
          dueDate: f.dueDate,
          status: f.status,
        })),
      });
    }

    return NextResponse.json({ error: "Invalid report type" }, { status: 400 });
  } catch (error) {
    return handleApiError(error);
  }
}
