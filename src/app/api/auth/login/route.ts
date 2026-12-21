import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { setSessionCookie, verifyPassword } from "@/lib/auth";
import { getDashboardPathForRole } from "@/lib/session-token";
import { loginSchema } from "@/lib/validators";
import { handleApiError } from "@/lib/utils";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { email, password } = loginSchema.parse(body);

    const user = await prisma.user.findUnique({
      where: { email: email.toLowerCase() },
      include: {
        student: { select: { id: true, studentCode: true } },
        teacher: { select: { id: true, teacherCode: true } },
      },
    });

    if (!user) {
      return NextResponse.json(
        { error: "Invalid email or password" },
        { status: 401 }
      );
    }

    if (!user.isActive) {
      return NextResponse.json(
        { error: "This account has been deactivated. Please contact an administrator." },
        { status: 403 }
      );
    }

    const valid = await verifyPassword(password, user.passwordHash);
    if (!valid) {
      return NextResponse.json(
        { error: "Invalid email or password" },
        { status: 401 }
      );
    }

    const response = NextResponse.json({
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        studentId: user.student?.id ?? null,
        teacherId: user.teacher?.id ?? null,
      },
      redirectTo: getDashboardPathForRole(user.role),
    });

    await setSessionCookie(response, {
      userId: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      studentId: user.student?.id ?? null,
      teacherId: user.teacher?.id ?? null,
    });

    return response;
  } catch (error) {
    return handleApiError(error);
  }
}
