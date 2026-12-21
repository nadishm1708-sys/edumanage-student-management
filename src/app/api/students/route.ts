import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getTeacherAssignedClassIds, hashPassword, requireRole } from "@/lib/auth";
import { studentSchema } from "@/lib/validators";
import { handleApiError, parseDateOnly } from "@/lib/utils";
import { Prisma } from "@prisma/client";

export async function GET(request: NextRequest) {
  try {
    const auth = await requireRole(["ADMIN", "TEACHER"]);
    if (!auth.ok) return auth.response;

    const { searchParams } = new URL(request.url);
    const search = searchParams.get("search")?.trim() || "";
    const classId = searchParams.get("classId")?.trim() || "";
    const status = searchParams.get("status")?.trim() || "";

    const where: Prisma.StudentWhereInput = {};

    if (auth.session.role === "TEACHER") {
      if (!auth.session.teacherId) {
        return NextResponse.json({ students: [], total: 0 });
      }
      const allowedClassIds = await getTeacherAssignedClassIds(auth.session.teacherId);
      if (classId && !allowedClassIds.includes(classId)) {
        return NextResponse.json({ students: [], total: 0 });
      }
      where.classId = classId ? classId : { in: allowedClassIds };
    } else if (classId) {
      where.classId = classId;
    }

    if (status && ["ACTIVE", "INACTIVE", "GRADUATED"].includes(status)) {
      where.status = status as "ACTIVE" | "INACTIVE" | "GRADUATED";
    }

    if (search) {
      where.OR = [
        { fullName: { contains: search, mode: "insensitive" } },
        { studentCode: { contains: search, mode: "insensitive" } },
        { email: { contains: search, mode: "insensitive" } },
        { guardianName: { contains: search, mode: "insensitive" } },
      ];
    }

    const students = await prisma.student.findMany({
      where,
      include: {
        class: { select: { id: true, name: true, section: true } },
        user: { select: { id: true, email: true, isActive: true } },
      },
      orderBy: [{ createdAt: "desc" }],
    });

    return NextResponse.json({
      students,
      total: students.length,
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const auth = await requireRole(["ADMIN"]);
    if (!auth.ok) return auth.response;

    const body = await request.json();
    const data = studentSchema.parse(body);

    const created = await prisma.$transaction(async (tx) => {
      let userId: string | undefined;

      if (data.createAccount) {
        const pwd = data.password && data.password.length >= 6 ? data.password : "Student@123";
        const passwordHash = await hashPassword(pwd);
        const user = await tx.user.create({
          data: {
            email: data.email.toLowerCase(),
            name: data.fullName,
            passwordHash,
            role: "STUDENT",
            isActive: true,
          },
        });
        userId = user.id;
      }

      return tx.student.create({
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
          userId,
        },
        include: {
          class: { select: { id: true, name: true, section: true } },
        },
      });
    });

    return NextResponse.json({ student: created }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
