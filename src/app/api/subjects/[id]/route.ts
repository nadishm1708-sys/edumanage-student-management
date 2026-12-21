import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";
import { subjectSchema } from "@/lib/validators";
import { handleApiError } from "@/lib/utils";

export async function PUT(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await requireRole(["ADMIN"]);
    if (!auth.ok) return auth.response;

    const { id } = await context.params;
    const body = await request.json();
    const data = subjectSchema.parse(body);

    const subject = await prisma.subject.update({
      where: { id },
      data: {
        name: data.name,
        code: data.code.toUpperCase(),
        creditHours: data.creditHours,
        description: data.description || null,
      },
    });

    return NextResponse.json({ subject });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await requireRole(["ADMIN"]);
    if (!auth.ok) return auth.response;

    const { id } = await context.params;
    await prisma.subject.delete({ where: { id } });
    return NextResponse.json({ message: "Subject deleted successfully" });
  } catch (error) {
    return handleApiError(error);
  }
}
