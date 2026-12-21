import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";
import { subjectSchema } from "@/lib/validators";
import { handleApiError } from "@/lib/utils";

export async function GET() {
  try {
    const auth = await requireRole(["ADMIN", "TEACHER", "STUDENT"]);
    if (!auth.ok) return auth.response;

    const subjects = await prisma.subject.findMany({
      include: {
        _count: { select: { classes: true, examResults: true } },
      },
      orderBy: { name: "asc" },
    });

    return NextResponse.json({ subjects });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const auth = await requireRole(["ADMIN"]);
    if (!auth.ok) return auth.response;

    const body = await request.json();
    const data = subjectSchema.parse(body);

    const subject = await prisma.subject.create({
      data: {
        name: data.name,
        code: data.code.toUpperCase(),
        creditHours: data.creditHours,
        description: data.description || null,
      },
    });

    return NextResponse.json({ subject }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
