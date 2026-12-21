import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getTeacherAssignedClassIds, requireRole } from "@/lib/auth";
import { handleApiError, todayUTC } from "@/lib/utils";

export async function GET() {
  try {
    const auth = await requireRole(["TEACHER", "ADMIN"]);
    if (!auth.ok) return auth.response;

    let teacherId = auth.session.teacherId;
    if (!teacherId && auth.session.role === "TEACHER") {
      const t = await prisma.teacher.findUnique({
        where: { email: auth.session.email },
        select: { id: true },
      });
      teacherId = t?.id ?? null;
    }

    if (!teacherId) {
      return NextResponse.json({
        teacher: null,
        stats: {
          assignedClasses: 0,
          assignedStudents: 0,
          todayAttendanceRate: 0,
          examsToGrade: 0,
        },
        classes: [],
        recentStudents: [],
        performanceByClass: [],
      });
    }

    const teacher = await prisma.teacher.findUnique({
      where: { id: teacherId },
      include: {
        homeroomClasses: {
          include: { _count: { select: { students: true } } },
        },
        classAssignments: {
          include: {
            class: { include: { _count: { select: { students: true } } } },
            subject: true,
          },
        },
      },
    });

    const classIds = await getTeacherAssignedClassIds(teacherId);
    const today = todayUTC();

    const [students, todayAttendance, exams, examResults] = await Promise.all([
      prisma.student.findMany({
        where: { classId: { in: classIds } },
        orderBy: { fullName: "asc" },
        include: { class: { select: { name: true, section: true } } },
      }),
      prisma.attendance.findMany({
        where: { classId: { in: classIds }, date: today },
      }),
      prisma.examination.findMany({
        where: { classId: { in: classIds } },
        include: {
          class: { select: { name: true, section: true } },
          examSubjects: { include: { subject: true } },
          _count: { select: { results: true } },
        },
        orderBy: { startDate: "desc" },
        take: 5,
      }),
      prisma.examResult.findMany({
        where: { student: { classId: { in: classIds } } },
        include: { student: { select: { classId: true } } },
      }),
    ]);

    const attended = todayAttendance.filter(
      (a) => a.status === "PRESENT" || a.status === "LATE"
    ).length;
    const todayAttendanceRate =
      todayAttendance.length > 0
        ? Math.round((attended / todayAttendance.length) * 100)
        : 0;

    // Combine class info with assigned subjects
    const classMap = new Map<
      string,
      {
        id: string;
        name: string;
        section: string;
        roomNumber: string | null;
        studentCount: number;
        isHomeroom: boolean;
        subjects: string[];
        todayRate: number;
      }
    >();

    for (const c of teacher?.homeroomClasses ?? []) {
      const clsAtt = todayAttendance.filter((a) => a.classId === c.id);
      const clsPresent = clsAtt.filter(
        (a) => a.status === "PRESENT" || a.status === "LATE"
      ).length;
      classMap.set(c.id, {
        id: c.id,
        name: c.name,
        section: c.section,
        roomNumber: c.roomNumber,
        studentCount: c._count.students,
        isHomeroom: true,
        subjects: [],
        todayRate: clsAtt.length > 0 ? Math.round((clsPresent / clsAtt.length) * 100) : 0,
      });
    }

    for (const a of teacher?.classAssignments ?? []) {
      const existing = classMap.get(a.classId);
      if (existing) {
        if (!existing.subjects.includes(a.subject.name)) {
          existing.subjects.push(a.subject.name);
        }
      } else {
        const clsAtt = todayAttendance.filter((att) => att.classId === a.classId);
        const clsPresent = clsAtt.filter(
          (att) => att.status === "PRESENT" || att.status === "LATE"
        ).length;
        classMap.set(a.classId, {
          id: a.class.id,
          name: a.class.name,
          section: a.class.section,
          roomNumber: a.class.roomNumber,
          studentCount: a.class._count.students,
          isHomeroom: false,
          subjects: [a.subject.name],
          todayRate: clsAtt.length > 0 ? Math.round((clsPresent / clsAtt.length) * 100) : 0,
        });
      }
    }

    const assignedClasses = Array.from(classMap.values());

    const perfMap = new Map<string, { sum: number; count: number }>();
    for (const r of examResults) {
      if (r.maxMarks <= 0) continue;
      const cur = perfMap.get(r.student.classId) ?? { sum: 0, count: 0 };
      cur.sum += (r.marksObtained / r.maxMarks) * 100;
      cur.count += 1;
      perfMap.set(r.student.classId, cur);
    }

    const performanceByClass = assignedClasses.map((c) => {
      const p = perfMap.get(c.id);
      return {
        label: `${c.name.replace("Grade ", "G")}-${c.section}`,
        fullName: `${c.name} ${c.section}`,
        average: p && p.count > 0 ? Math.round(p.sum / p.count) : 0,
        attendance: c.todayRate,
      };
    });

    return NextResponse.json({
      teacher: teacher
        ? {
            id: teacher.id,
            teacherCode: teacher.teacherCode,
            fullName: teacher.fullName,
            email: teacher.email,
            qualification: teacher.qualification,
            primarySubject: teacher.primarySubject,
          }
        : null,
      stats: {
        assignedClasses: assignedClasses.length,
        assignedStudents: students.length,
        todayAttendanceRate,
        markedToday: todayAttendance.length,
        examsCount: exams.length,
      },
      classes: assignedClasses,
      exams: exams.map((e) => ({
        id: e.id,
        name: e.name,
        term: e.term,
        className: `${e.class.name} - ${e.class.section}`,
        status: e.status,
        startDate: e.startDate,
        subjectsCount: e.examSubjects.length,
        resultsCount: e._count.results,
      })),
      recentStudents: students.slice(0, 8).map((s) => ({
        id: s.id,
        studentCode: s.studentCode,
        fullName: s.fullName,
        email: s.email,
        className: `${s.class.name} - ${s.class.section}`,
        guardianPhone: s.guardianPhone,
        status: s.status,
      })),
      performanceByClass,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
