import { NextResponse } from "next/server";
import { getActiveSessionUser } from "@/lib/auth";

export async function GET() {
  const user = await getActiveSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  }
  return NextResponse.json({
    user: {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      isActive: user.isActive,
      studentId: user.student?.id ?? null,
      studentCode: user.student?.studentCode ?? null,
      classId: user.student?.classId ?? null,
      teacherId: user.teacher?.id ?? null,
      teacherCode: user.teacher?.teacherCode ?? null,
      createdAt: user.createdAt,
    },
  });
}
