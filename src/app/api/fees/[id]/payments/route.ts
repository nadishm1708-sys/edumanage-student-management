import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";
import { feePaymentSchema } from "@/lib/validators";
import { computeFeeStatus, handleApiError, parseDateOnly } from "@/lib/utils";

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await requireRole(["ADMIN"]);
    if (!auth.ok) return auth.response;

    const { id } = await context.params;
    const body = await request.json();
    const data = feePaymentSchema.parse(body);

    const fee = await prisma.fee.findUnique({ where: { id } });
    if (!fee) {
      return NextResponse.json({ error: "Fee record not found" }, { status: 404 });
    }

    const remaining = Math.max(0, fee.totalAmount - fee.paidAmount);
    if (remaining <= 0) {
      return NextResponse.json(
        { error: "This fee record is already fully paid." },
        { status: 400 }
      );
    }

    if (data.amount > remaining + 0.01) {
      return NextResponse.json(
        { error: `Payment amount exceeds remaining balance of $${remaining.toFixed(2)}.` },
        { status: 400 }
      );
    }

    const result = await prisma.$transaction(async (tx) => {
      const payment = await tx.feePayment.create({
        data: {
          feeId: id,
          amount: data.amount,
          paymentDate: parseDateOnly(data.paymentDate),
          paymentMethod: data.paymentMethod,
          referenceNumber: data.referenceNumber || `RCPT-${Date.now().toString().slice(-6)}`,
          notes: data.notes || null,
          recordedById: auth.session.userId,
        },
        include: { recordedBy: { select: { name: true } } },
      });

      const aggregate = await tx.feePayment.aggregate({
        where: { feeId: id },
        _sum: { amount: true },
      });
      const newPaidAmount = Math.min(fee.totalAmount, aggregate._sum.amount ?? 0);
      const newStatus = computeFeeStatus(fee.totalAmount, newPaidAmount);

      const updatedFee = await tx.fee.update({
        where: { id },
        data: {
          paidAmount: newPaidAmount,
          status: newStatus,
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
          payments: {
            orderBy: { paymentDate: "desc" },
            include: { recordedBy: { select: { name: true } } },
          },
        },
      });

      return { payment, fee: updatedFee };
    });

    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
