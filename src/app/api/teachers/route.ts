import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { hashPassword, requireRole } from "@/lib/auth";
import { teacherSchema } from "@/lib/validators";
import { handleApiError, parseDateOnly } from "@/lib/utils";
import { Prisma } from "@prisma/client";

export async function GET(request: NextRequest) {
  try {
    const auth = await requireRole(["ADMIN", "TEACHER"]);
    if (!auth.ok) return auth.response;

    const { searchParams } = new URL(request.url);
    const search = searchParams.get("search")?.trim() || "";
    const status = searchParams.get("status")?.trim() || "";

    const where: Prisma.TeacherWhereInput = {};
    if (status && ["ACTIVE", "INACTIVE"].includes(status)) {
      where.status = status as "ACTIVE" | "INACTIVE";
    }
    if (search) {
      where.OR = [
        { fullName: { contains: search, mode: "insensitive" } },
        { teacherCode: { contains: search, mode: "insensitive" } },
        { email: { contains: search, mode: "insensitive" } },
        { primarySubject: { contains: search, mode: "insensitive" } },
      ];
    }

    const teachers = await prisma.teacher.findMany({
      where,
      include: {
        homeroomClasses: {
          select: { id: true, name: true, section: true },
        },
        classAssignments: {
          include: {
            class: { select: { id: true, name: true, section: true } },
            subject: { select: { id: true, name: true, code: true } },
          },
        },
        user: { select: { id: true, email: true, isActive: true } },
      },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json({ teachers, total: teachers.length });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const auth = await requireRole(["ADMIN"]);
    if (!auth.ok) return auth.response;

    const body = await request.json();
    const data = teacherSchema.parse(body);

    const created = await prisma.$transaction(async (tx) => {
      let userId: string | undefined;
      if (data.createAccount) {
        const pwd = data.password && data.password.length >= 6 ? data.password : "Teacher@123";
        const passwordHash = await hashPassword(pwd);
        const user = await tx.user.create({
          data: {
            email: data.email.toLowerCase(),
            name: data.fullName,
            passwordHash,
            role: "TEACHER",
            isActive: true,
          },
        });
        userId = user.id;
      }

      const teacher = await tx.teacher.create({
        data: {
          teacherCode: data.teacherCode.toUpperCase(),
          fullName: data.fullName,
          email: data.email.toLowerCase(),
          phone: data.phone,
          qualification: data.qualification,
          primarySubject: data.primarySubject,
          joiningDate: data.joiningDate ? parseDateOnly(data.joiningDate) : new Date(),
          status: data.status,
          userId,
        },
      });

      if (data.homeroomClassId) {
        await tx.class.update({
          where: { id: data.homeroomClassId },
          data: { teacherId: teacher.id },
        });
      }

      return tx.teacher.findUnique({
        where: { id: teacher.id },
        include: {
          homeroomClasses: { select: { id: true, name: true, section: true } },
          classAssignments: {
            include: {
              class: { select: { id: true, name: true, section: true } },
              subject: { select: { id: true, name: true, code: true } },
            },
          },
        },
      });
    });

    return NextResponse.json({ teacher: created }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
