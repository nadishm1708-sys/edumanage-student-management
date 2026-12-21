"use client";

import React, { useEffect, useState } from "react";
import { CreditCard, CheckCircle2, AlertCircle } from "lucide-react";
import { Badge, Card, EmptyState, LoadingState, PageHeader, StatCard } from "@/components/ui/Primitives";
import { formatCurrency, formatDate } from "@/lib/utils";

interface FeeItem {
  id: string;
  title: string;
  category: string;
  totalAmount: number;
  paidAmount: number;
  dueDate: string;
  status: "PAID" | "PARTIALLY_PAID" | "PENDING";
  payments: Array<{
    id: string;
    amount: number;
    paymentDate: string;
    paymentMethod: string;
    referenceNumber: string | null;
  }>;
}

export default function StudentFeesPage() {
  const [fees, setFees] = useState<FeeItem[]>([]);
  const [summary, setSummary] = useState({ totalAmount: 0, paidAmount: 0, pendingAmount: 0 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/fees")
      .then((r) => r.json())
      .then((d) => {
        setFees(d.fees || []);
        if (d.summary) setSummary(d.summary);
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingState label="Loading fee records..." />;

  return (
    <div className="space-y-5">
      <PageHeader title="My Fee Records" subtitle="View your tuition & activity fees, due dates, and payment history." />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard label="Total Fees" value={formatCurrency(summary.totalAmount)} icon={<CreditCard className="w-5 h-5" />} />
        <StatCard label="Total Paid" value={formatCurrency(summary.paidAmount)} icon={<CheckCircle2 className="w-5 h-5" />} iconBg="bg-emerald-50 text-emerald-600" />
        <StatCard label="Balance Due" value={formatCurrency(summary.pendingAmount)} icon={<AlertCircle className="w-5 h-5" />} iconBg={summary.pendingAmount > 0 ? "bg-rose-50 text-rose-600" : "bg-emerald-50 text-emerald-600"} />
      </div>

      {fees.length === 0 ? (
        <Card>
          <EmptyState
            icon={<CreditCard className="w-6 h-6" />}
            title="No fee records found"
            description="Assigned fees will appear here."
          />
        </Card>
      ) : (
        <div className="space-y-4">
          {fees.map((f) => (
            <Card key={f.id} className="p-5 space-y-3">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h3 className="text-base font-bold text-slate-900">{f.title}</h3>
                  <p className="text-xs text-slate-500">
                    {f.category} · Due {formatDate(f.dueDate)}
                  </p>
                </div>
                <Badge variant={f.status === "PAID" ? "green" : f.status === "PARTIALLY_PAID" ? "amber" : "red"}>
                  {f.status.replace("_", " ")}
                </Badge>
              </div>
              <div className="grid grid-cols-3 gap-4 rounded-xl bg-slate-50 p-3.5 text-sm">
                <div>
                  <p className="text-xs text-slate-400">Total</p>
                  <p className="font-bold text-slate-900">{formatCurrency(f.totalAmount)}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-400">Paid</p>
                  <p className="font-bold text-emerald-700">{formatCurrency(f.paidAmount)}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-400">Pending</p>
                  <p className="font-bold text-rose-600">{formatCurrency(Math.max(0, f.totalAmount - f.paidAmount))}</p>
                </div>
              </div>
              {f.payments.length > 0 && (
                <div className="pt-2 space-y-1.5">
                  <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Payment History</p>
                  {f.payments.map((p) => (
                    <div key={p.id} className="flex items-center justify-between text-xs border-t border-slate-100 pt-1.5">
                      <span className="text-slate-600">
                        {formatDate(p.paymentDate)} · {p.paymentMethod.replace("_", " ")} · Ref: {p.referenceNumber || "—"}
                      </span>
                      <span className="font-semibold text-emerald-700">{formatCurrency(p.amount)}</span>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
