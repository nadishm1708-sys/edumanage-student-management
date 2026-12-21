import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getTeacherAssignedClassIds, requireRole } from "@/lib/auth";
import { attendanceBulkSchema } from "@/lib/validators";
import { handleApiError, parseDateOnly } from "@/lib/utils";

export async function GET(request: NextRequest) {
  try {
    const auth = await requireRole(["ADMIN", "TEACHER", "STUDENT"]);
    if (!auth.ok) return auth.response;

    const { searchParams } = new URL(request.url);
    const classId = searchParams.get("classId")?.trim() || "";
    const dateStr = searchParams.get("date")?.trim() || "";
    const studentId = searchParams.get("studentId")?.trim() || "";
    const startDateStr = searchParams.get("startDate")?.trim() || "";
    const endDateStr = searchParams.get("endDate")?.trim() || "";

    // Student can only query their own attendance
    if (auth.session.role === "STUDENT") {
      if (!auth.session.studentId) {
        return NextResponse.json({ records: [], summary: { total: 0, present: 0, absent: 0, late: 0, rate: 0 } });
      }
      const records = await prisma.attendance.findMany({
        where: { studentId: auth.session.studentId },
        include: { class: { select: { name: true, section: true } } },
        orderBy: { date: "desc" },
      });
      const present = records.filter((r) => r.status === "PRESENT").length;
      const late = records.filter((r) => r.status === "LATE").length;
      const absent = records.filter((r) => r.status === "ABSENT").length;
      const total = records.length;
      return NextResponse.json({
        records,
        summary: {
          total,
          present,
          late,
          absent,
          rate: total > 0 ? Math.round(((present + late) / total) * 100) : 0,
        },
      });
    }

    // Individual student history (Admin/Teacher)
    if (studentId) {
      if (auth.session.role === "TEACHER" && auth.session.teacherId) {
        const student = await prisma.student.findUnique({ where: { id: studentId }, select: { classId: true } });
        const allowed = await getTeacherAssignedClassIds(auth.session.teacherId);
        if (!student || !allowed.includes(student.classId)) {
          return NextResponse.json({ error: "Forbidden" }, { status: 403 });
        }
      }
      const records = await prisma.attendance.findMany({
        where: { studentId },
        include: {
          student: { select: { fullName: true, studentCode: true } },
          class: { select: { name: true, section: true } },
        },
        orderBy: { date: "desc" },
      });
      const present = records.filter((r) => r.status === "PRESENT").length;
      const late = records.filter((r) => r.status === "LATE").length;
      const absent = records.filter((r) => r.status === "ABSENT").length;
      const total = records.length;
      return NextResponse.json({
        records,
        summary: {
          total,
          present,
          late,
          absent,
          rate: total > 0 ? Math.round(((present + late) / total) * 100) : 0,
        },
      });
    }

    // Class + Date daily marking view
    if (classId && dateStr) {
      if (auth.session.role === "TEACHER" && auth.session.teacherId) {
        const allowed = await getTeacherAssignedClassIds(auth.session.teacherId);
        if (!allowed.includes(classId)) {
          return NextResponse.json({ error: "You are not assigned to this class" }, { status: 403 });
        }
      }

      const targetDate = parseDateOnly(dateStr);
      const [students, existingRecords] = await Promise.all([
        prisma.student.findMany({
          where: { classId, status: "ACTIVE" },
          orderBy: { fullName: "asc" },
          select: { id: true, studentCode: true, fullName: true, email: true },
        }),
        prisma.attendance.findMany({
          where: { classId, date: targetDate },
        }),
      ]);

      const recordMap = new Map(existingRecords.map((r) => [r.studentId, r]));
      const roster = students.map((s) => {
        const rec = recordMap.get(s.id);
        return {
          studentId: s.id,
          studentCode: s.studentCode,
          fullName: s.fullName,
          email: s.email,
          status: rec?.status ?? null,
          remarks: rec?.remarks ?? "",
          attendanceId: rec?.id ?? null,
        };
      });

      const present = existingRecords.filter((r) => r.status === "PRESENT").length;
      const late = existingRecords.filter((r) => r.status === "LATE").length;
      const absent = existingRecords.filter((r) => r.status === "ABSENT").length;

      return NextResponse.json({
        classId,
        date: dateStr,
        alreadyMarked: existingRecords.length > 0,
        roster,
        summary: {
          total: students.length,
          marked: existingRecords.length,
          present,
          late,
          absent,
          rate:
            existingRecords.length > 0
              ? Math.round(((present + late) / existingRecords.length) * 100)
              : 0,
        },
      });
    }

    // General attendance log/report
    const where: Record<string, unknown> = {};
    if (auth.session.role === "TEACHER" && auth.session.teacherId) {
      const allowed = await getTeacherAssignedClassIds(auth.session.teacherId);
      where.classId = classId && allowed.includes(classId) ? classId : { in: allowed };
    } else if (classId) {
      where.classId = classId;
    }

    if (startDateStr || endDateStr) {
      where.date = {
        ...(startDateStr ? { gte: parseDateOnly(startDateStr) } : {}),
        ...(endDateStr ? { lte: parseDateOnly(endDateStr) } : {}),
      };
    } else if (dateStr) {
      where.date = parseDateOnly(dateStr);
    }

    const records = await prisma.attendance.findMany({
      where,
      take: 200,
      include: {
        student: { select: { id: true, studentCode: true, fullName: true } },
        class: { select: { id: true, name: true, section: true } },
        markedBy: { select: { name: true } },
      },
      orderBy: [{ date: "desc" }, { student: { fullName: "asc" } }],
    });

    const present = records.filter((r) => r.status === "PRESENT").length;
    const late = records.filter((r) => r.status === "LATE").length;
    const absent = records.filter((r) => r.status === "ABSENT").length;
    const total = records.length;

    return NextResponse.json({
      records,
      summary: {
        total,
        present,
        late,
        absent,
        rate: total > 0 ? Math.round(((present + late) / total) * 100) : 0,
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const auth = await requireRole(["ADMIN", "TEACHER"]);
    if (!auth.ok) return auth.response;

    const body = await request.json();
    const data = attendanceBulkSchema.parse(body);

    if (auth.session.role === "TEACHER" && auth.session.teacherId) {
      const allowed = await getTeacherAssignedClassIds(auth.session.teacherId);
      if (!allowed.includes(data.classId)) {
        return NextResponse.json(
          { error: "You are not authorized to mark attendance for this class" },
          { status: 403 }
        );
      }
    }

    const targetDate = parseDateOnly(data.date);

    // Prevent duplicates via atomic upsert on unique (studentId, date)
    const results = await prisma.$transaction(
      data.records.map((rec) =>
        prisma.attendance.upsert({
          where: {
            studentId_date: {
              studentId: rec.studentId,
              date: targetDate,
            },
          },
          update: {
            status: rec.status,
            remarks: rec.remarks || null,
            classId: data.classId,
            markedById: auth.session.userId,
          },
          create: {
            studentId: rec.studentId,
            classId: data.classId,
            date: targetDate,
            status: rec.status,
            remarks: rec.remarks || null,
            markedById: auth.session.userId,
          },
        })
      )
    );

    return NextResponse.json({
      message: `Saved attendance for ${results.length} student(s).`,
      count: results.length,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
