import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";
import { feeSchema } from "@/lib/validators";
import { computeFeeStatus, handleApiError, parseDateOnly } from "@/lib/utils";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await requireRole(["ADMIN", "STUDENT"]);
    if (!auth.ok) return auth.response;

    const { id } = await context.params;
    const fee = await prisma.fee.findUnique({
      where: { id },
      include: {
        student: {
          include: { class: { select: { name: true, section: true } } },
        },
        payments: {
          orderBy: { paymentDate: "desc" },
          include: { recordedBy: { select: { name: true } } },
        },
      },
    });

    if (!fee) {
      return NextResponse.json({ error: "Fee record not found" }, { status: 404 });
    }
    if (auth.session.role === "STUDENT" && fee.studentId !== auth.session.studentId) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    return NextResponse.json({ fee });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PUT(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await requireRole(["ADMIN"]);
    if (!auth.ok) return auth.response;

    const { id } = await context.params;
    const body = await request.json();
    const data = feeSchema.parse(body);

    const existing = await prisma.fee.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "Fee record not found" }, { status: 404 });
    }

    const paidAmount = existing.paidAmount;
    const status = computeFeeStatus(data.totalAmount, paidAmount);

    const updated = await prisma.fee.update({
      where: { id },
      data: {
        studentId: data.studentId,
        title: data.title,
        academicYear: data.academicYear,
        category: data.category,
        totalAmount: data.totalAmount,
        dueDate: parseDateOnly(data.dueDate),
        status,
        notes: data.notes || null,
      },
      include: {
        student: {
          select: {
            id: true,
            studentCode: true,
            fullName: true,
            class: { select: { name: true, section: true } },
          },
        },
        payments: { orderBy: { paymentDate: "desc" } },
      },
    });

    return NextResponse.json({ fee: updated });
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
    await prisma.fee.delete({ where: { id } });
    return NextResponse.json({ message: "Fee record deleted" });
  } catch (error) {
    return handleApiError(error);
  }
}
