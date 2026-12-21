import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { hashPassword, setSessionCookie } from "@/lib/auth";
import { getDashboardPathForRole } from "@/lib/session-token";
import { registerSchema } from "@/lib/validators";
import { handleApiError } from "@/lib/utils";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const data = registerSchema.parse(body);
    const email = data.email.toLowerCase();

    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return NextResponse.json(
        { error: "An account with this email already exists." },
        { status: 409 }
      );
    }

    // Enforce authorization codes for privileged role registration
    if (data.role === "ADMIN") {
      const expected = process.env.REGISTRATION_ADMIN_CODE || "EDU-ADMIN-2026";
      if (!data.authorizationCode || data.authorizationCode !== expected) {
        return NextResponse.json(
          { error: "A valid Admin Authorization Code is required." },
          { status: 403 }
        );
      }
    } else if (data.role === "TEACHER") {
      const expected = process.env.REGISTRATION_TEACHER_CODE || "EDU-TEACH-2026";
      if (!data.authorizationCode || data.authorizationCode !== expected) {
        return NextResponse.json(
          { error: "A valid Teacher Authorization Code is required." },
          { status: 403 }
        );
      }
    }

    const passwordHash = await hashPassword(data.password);

    const created = await prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          name: data.name,
          email,
          passwordHash,
          role: data.role,
          isActive: true,
        },
      });

      let studentId: string | null = null;
      let teacherId: string | null = null;

      if (data.role === "STUDENT") {
        // Link to existing Student record with same email if unlinked
        const existingStudent = await tx.student.findUnique({
          where: { email },
        });
        if (existingStudent && !existingStudent.userId) {
          await tx.student.update({
            where: { id: existingStudent.id },
            data: { userId: user.id },
          });
          studentId = existingStudent.id;
        }
      } else if (data.role === "TEACHER") {
        const existingTeacher = await tx.teacher.findUnique({
          where: { email },
        });
        if (existingTeacher && !existingTeacher.userId) {
          await tx.teacher.update({
            where: { id: existingTeacher.id },
            data: { userId: user.id },
          });
          teacherId = existingTeacher.id;
        } else if (!existingTeacher) {
          const code = `TCH-${String(Math.floor(1000 + Math.random() * 9000))}`;
          const t = await tx.teacher.create({
            data: {
              teacherCode: code,
              userId: user.id,
              fullName: data.name,
              email,
              phone: data.phone || "Not provided",
              qualification: "Pending Update",
              primarySubject: "General",
            },
          });
          teacherId = t.id;
        }
      }

      return { user, studentId, teacherId };
    });

    const response = NextResponse.json(
      {
        user: {
          id: created.user.id,
          email: created.user.email,
          name: created.user.name,
          role: created.user.role,
          studentId: created.studentId,
          teacherId: created.teacherId,
        },
        redirectTo: getDashboardPathForRole(created.user.role),
      },
      { status: 201 }
    );

    await setSessionCookie(response, {
      userId: created.user.id,
      email: created.user.email,
      name: created.user.name,
      role: created.user.role,
      studentId: created.studentId,
      teacherId: created.teacherId,
    });

    return response;
  } catch (error) {
    return handleApiError(error);
  }
}
