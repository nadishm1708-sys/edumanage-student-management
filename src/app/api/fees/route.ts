import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";
import { feeSchema } from "@/lib/validators";
import { computeFeeStatus, handleApiError, parseDateOnly } from "@/lib/utils";
import { Prisma } from "@prisma/client";

export async function GET(request: NextRequest) {
  try {
    const auth = await requireRole(["ADMIN", "STUDENT"]);
    if (!auth.ok) return auth.response;

    const { searchParams } = new URL(request.url);
    const status = searchParams.get("status")?.trim() || "";
    const search = searchParams.get("search")?.trim() || "";
    const studentId = searchParams.get("studentId")?.trim() || "";

    const where: Prisma.FeeWhereInput = {};

    if (auth.session.role === "STUDENT") {
      if (!auth.session.studentId) {
        return NextResponse.json({
          fees: [],
          summary: { totalAmount: 0, paidAmount: 0, pendingAmount: 0, count: 0, paidCount: 0, partialCount: 0, pendingCount: 0 },
        });
      }
      where.studentId = auth.session.studentId;
    } else {
      if (studentId) where.studentId = studentId;
      if (status && ["PAID", "PENDING", "PARTIALLY_PAID"].includes(status)) {
        where.status = status as "PAID" | "PENDING" | "PARTIALLY_PAID";
      }
      if (search) {
        where.OR = [
          { title: { contains: search, mode: "insensitive" } },
          { student: { fullName: { contains: search, mode: "insensitive" } } },
          { student: { studentCode: { contains: search, mode: "insensitive" } } },
        ];
      }
    }

    const fees = await prisma.fee.findMany({
      where,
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
      orderBy: [{ dueDate: "asc" }, { createdAt: "desc" }],
    });

    const totalAmount = fees.reduce((s, f) => s + f.totalAmount, 0);
    const paidAmount = fees.reduce((s, f) => s + f.paidAmount, 0);
    const pendingAmount = Math.max(0, totalAmount - paidAmount);

    return NextResponse.json({
      fees,
      summary: {
        count: fees.length,
        totalAmount,
        paidAmount,
        pendingAmount,
        paidCount: fees.filter((f) => f.status === "PAID").length,
        partialCount: fees.filter((f) => f.status === "PARTIALLY_PAID").length,
        pendingCount: fees.filter((f) => f.status === "PENDING").length,
      },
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
    const data = feeSchema.parse(body);

    const paidAmount = Math.min(data.paidAmount, data.totalAmount);
    const status = computeFeeStatus(data.totalAmount, paidAmount);

    const created = await prisma.$transaction(async (tx) => {
      const fee = await tx.fee.create({
        data: {
          studentId: data.studentId,
          title: data.title,
          academicYear: data.academicYear,
          category: data.category,
          totalAmount: data.totalAmount,
          paidAmount,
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
        },
      });

      if (paidAmount > 0) {
        await tx.feePayment.create({
          data: {
            feeId: fee.id,
            amount: paidAmount,
            paymentDate: new Date(),
            paymentMethod: "CASH",
            referenceNumber: `INIT-${Date.now().toString().slice(-6)}`,
            notes: "Initial payment recorded on fee creation",
            recordedById: auth.session.userId,
          },
        });
      }

      return fee;
    });

    return NextResponse.json({ fee: created }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
