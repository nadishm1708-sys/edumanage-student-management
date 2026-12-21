"use client";

import React, { Suspense, useCallback, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  Plus,
  Search,
  CreditCard,
  CheckCircle2,
  AlertCircle,
  Clock,
  DollarSign,
  History,
  Trash2,
  Download,
} from "lucide-react";
import {
  Badge,
  Button,
  Card,
  ConfirmModal,
  EmptyState,
  FormField,
  Input,
  LoadingState,
  Modal,
  PageHeader,
  Select,
  StatCard,
  Textarea,
} from "@/components/ui/Primitives";
import { formatCurrency, formatDate } from "@/lib/utils";
import { useToast } from "@/components/ui/Toast";

interface FeePaymentItem {
  id: string;
  amount: number;
  paymentDate: string;
  paymentMethod: string;
  referenceNumber: string | null;
  notes: string | null;
  recordedBy: { name: string } | null;
}

interface FeeRow {
  id: string;
  studentId: string;
  title: string;
  academicYear: string;
  category: string;
  totalAmount: number;
  paidAmount: number;
  dueDate: string;
  status: "PAID" | "PENDING" | "PARTIALLY_PAID";
  notes: string | null;
  student: {
    id: string;
    studentCode: string;
    fullName: string;
    class: { name: string; section: string };
  };
  payments: FeePaymentItem[];
}

function FeesContent() {
  const toast = useToast();
  const searchParams = useSearchParams();

  const [fees, setFees] = useState<FeeRow[]>([]);
  const [students, setStudents] = useState<
    Array<{ id: string; studentCode: string; fullName: string }>
  >([]);
  const [summary, setSummary] = useState({
    count: 0,
    totalAmount: 0,
    paidAmount: 0,
    pendingAmount: 0,
    paidCount: 0,
    partialCount: 0,
    pendingCount: 0,
  });
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState(searchParams.get("status") || "");

  // Create Fee modal
  const [createOpen, setCreateOpen] = useState(false);
  const [feeForm, setFeeForm] = useState({
    studentId: "",
    title: "Tuition Fee - Term 2",
    academicYear: "2025-2026",
    category: "Tuition",
    totalAmount: 2400,
    paidAmount: 0,
    dueDate: new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10),
    notes: "",
  });
  const [savingFee, setSavingFee] = useState(false);

  // Record Payment modal
  const [payTarget, setPayTarget] = useState<FeeRow | null>(null);
  const [payForm, setPayForm] = useState({
    amount: 0,
    paymentDate: new Date().toISOString().slice(0, 10),
    paymentMethod: "BANK_TRANSFER",
    referenceNumber: "",
    notes: "",
  });
  const [savingPay, setSavingPay] = useState(false);

  // History modal
  const [historyTarget, setHistoryTarget] = useState<FeeRow | null>(null);

  // Delete modal
  const [deleteTarget, setDeleteTarget] = useState<FeeRow | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams();
      if (statusFilter) qs.set("status", statusFilter);
      if (search.trim()) qs.set("search", search.trim());

      const [feeRes, stuRes] = await Promise.all([
        fetch(`/api/fees?${qs.toString()}`),
        fetch("/api/students"),
      ]);
      if (feeRes.ok) {
        const d = await feeRes.json();
        setFees(d.fees || []);
        setSummary(d.summary);
      }
      if (stuRes.ok) {
        const s = await stuRes.json();
        setStudents(s.students || []);
      }
    } finally {
      setLoading(false);
    }
  }, [statusFilter, search]);

  useEffect(() => {
    const t = setTimeout(loadData, 200);
    return () => clearTimeout(t);
  }, [loadData]);

  const handleCreateFee = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingFee(true);
    try {
      const res = await fetch("/api/fees", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(feeForm),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Could not create fee record");
        return;
      }
      toast.success("Fee record created");
      setCreateOpen(false);
      loadData();
    } finally {
      setSavingFee(false);
    }
  };

  const openPayModal = (fee: FeeRow) => {
    const remaining = Math.max(0, fee.totalAmount - fee.paidAmount);
    setPayTarget(fee);
    setPayForm({
      amount: remaining,
      paymentDate: new Date().toISOString().slice(0, 10),
      paymentMethod: "BANK_TRANSFER",
      referenceNumber: `PAY-${Date.now().toString().slice(-6)}`,
      notes: "",
    });
  };

  const handleRecordPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!payTarget) return;
    setSavingPay(true);
    try {
      const res = await fetch(`/api/fees/${payTarget.id}/payments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payForm),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Payment failed");
        return;
      }
      toast.success("Payment recorded & status updated!");
      setPayTarget(null);
      loadData();
    } finally {
      setSavingPay(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/fees/${deleteTarget.id}`, { method: "DELETE" });
      if (res.ok) {
        toast.success("Fee record deleted");
        setDeleteTarget(null);
        loadData();
      }
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Fee Management"
        subtitle="Manage student fee records, installments, payment histories, and statuses."
        actions={
          <>
            <Button
              variant="outline"
              onClick={() => {
                window.location.href = "/api/reports?type=fees&format=csv";
              }}
            >
              <Download className="w-4 h-4" />
              Export CSV
            </Button>
            <Button
              onClick={() => {
                setFeeForm((prev) => ({
                  ...prev,
                  studentId: students[0]?.id || "",
                }));
                setCreateOpen(true);
              }}
            >
              <Plus className="w-4 h-4" />
              Create Fee Record
            </Button>
          </>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="Total Fees Billed"
          value={formatCurrency(summary.totalAmount)}
          icon={<DollarSign className="w-5 h-5" />}
          iconBg="bg-blue-50 text-[#1d4ed8]"
          subLeft={`${summary.count} total records`}
        />
        <StatCard
          label="Total Collected"
          value={formatCurrency(summary.paidAmount)}
          icon={<CheckCircle2 className="w-5 h-5" />}
          iconBg="bg-emerald-50 text-emerald-600"
          subLeft={`${summary.paidCount} fully paid`}
        />
        <StatCard
          label="Total Pending"
          value={formatCurrency(summary.pendingAmount)}
          icon={<AlertCircle className="w-5 h-5" />}
          iconBg="bg-rose-50 text-rose-600"
          subLeft={`${summary.pendingCount} unpaid`}
        />
        <StatCard
          label="Partially Paid"
          value={summary.partialCount}
          icon={<Clock className="w-5 h-5" />}
          iconBg="bg-amber-50 text-amber-600"
          subLeft="Installments active"
        />
      </div>

      <Card className="p-4">
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
          <div className="sm:col-span-8 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <Input
              placeholder="Search by student name, ID, or fee title..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9"
            />
          </div>
          <div className="sm:col-span-4">
            <Select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="">All Statuses</option>
              <option value="PAID">Paid</option>
              <option value="PARTIALLY_PAID">Partially Paid</option>
              <option value="PENDING">Pending</option>
            </Select>
          </div>
        </div>
      </Card>

      <Card className="overflow-hidden">
        {loading ? (
          <LoadingState label="Loading fee records..." />
        ) : fees.length === 0 ? (
          <EmptyState
            icon={<CreditCard className="w-6 h-6" />}
            title="No fee records found"
            description="Adjust filters or create a new fee record for a student."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50/80 text-xs font-semibold uppercase text-slate-500 border-b border-slate-100">
                <tr>
                  <th className="text-left px-5 py-3.5">Student</th>
                  <th className="text-left px-5 py-3.5">Fee Title</th>
                  <th className="text-right px-5 py-3.5">Total</th>
                  <th className="text-right px-5 py-3.5">Paid</th>
                  <th className="text-right px-5 py-3.5">Pending</th>
                  <th className="text-left px-5 py-3.5">Due Date</th>
                  <th className="text-left px-5 py-3.5">Status</th>
                  <th className="text-right px-5 py-3.5">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {fees.map((f) => {
                  const pending = Math.max(0, f.totalAmount - f.paidAmount);
                  return (
                    <tr key={f.id} className="hover:bg-slate-50/70">
                      <td className="px-5 py-3.5">
                        <p className="font-semibold text-slate-900">
                          {f.student.fullName}
                        </p>
                        <p className="text-xs text-slate-400">
                          {f.student.studentCode} · {f.student.class.name}-
                          {f.student.class.section}
                        </p>
                      </td>
                      <td className="px-5 py-3.5">
                        <p className="font-medium text-slate-800">{f.title}</p>
                        <p className="text-xs text-slate-400">{f.category}</p>
                      </td>
                      <td className="px-5 py-3.5 text-right font-medium text-slate-900">
                        {formatCurrency(f.totalAmount)}
                      </td>
                      <td className="px-5 py-3.5 text-right font-medium text-emerald-700">
                        {formatCurrency(f.paidAmount)}
                      </td>
                      <td className="px-5 py-3.5 text-right font-semibold text-rose-600">
                        {formatCurrency(pending)}
                      </td>
                      <td className="px-5 py-3.5 text-xs text-slate-500">
                        {formatDate(f.dueDate)}
                      </td>
                      <td className="px-5 py-3.5">
                        <Badge
                          variant={
                            f.status === "PAID"
                              ? "green"
                              : f.status === "PARTIALLY_PAID"
                              ? "amber"
                              : "red"
                          }
                        >
                          {f.status.replace("_", " ")}
                        </Badge>
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          {pending > 0 && (
                            <Button
                              size="sm"
                              variant="secondary"
                              onClick={() => openPayModal(f)}
                            >
                              Record Payment
                            </Button>
                          )}
                          <button
                            onClick={() => setHistoryTarget(f)}
                            className="p-1.5 rounded-lg text-slate-500 hover:text-[#1d4ed8] hover:bg-blue-50 cursor-pointer"
                            title="Payment history"
                          >
                            <History className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => setDeleteTarget(f)}
                            className="p-1.5 rounded-lg text-slate-500 hover:text-red-600 hover:bg-red-50 cursor-pointer"
                            title="Delete fee"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* Create Fee Modal */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Create Fee Record"
        size="md"
      >
        <form onSubmit={handleCreateFee} className="space-y-4">
          <FormField label="Student" required>
            <Select
              required
              value={feeForm.studentId}
              onChange={(e) => setFeeForm({ ...feeForm, studentId: e.target.value })}
            >
              <option value="">Select student...</option>
              {students.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.fullName} ({s.studentCode})
                </option>
              ))}
            </Select>
          </FormField>
          <div className="grid sm:grid-cols-2 gap-4">
            <FormField label="Fee Title" required>
              <Input
                required
                value={feeForm.title}
                onChange={(e) => setFeeForm({ ...feeForm, title: e.target.value })}
              />
            </FormField>
            <FormField label="Category" required>
              <Select
                value={feeForm.category}
                onChange={(e) => setFeeForm({ ...feeForm, category: e.target.value })}
              >
                <option value="Tuition">Tuition</option>
                <option value="Laboratory">Laboratory</option>
                <option value="Library">Library</option>
                <option value="Transport">Transport</option>
                <option value="Examination">Examination</option>
                <option value="Other">Other</option>
              </Select>
            </FormField>
            <FormField label="Total Amount ($)" required>
              <Input
                type="number"
                min={1}
                step="0.01"
                required
                value={feeForm.totalAmount}
                onChange={(e) =>
                  setFeeForm({ ...feeForm, totalAmount: Number(e.target.value) })
                }
              />
            </FormField>
            <FormField label="Initial Paid Amount ($)">
              <Input
                type="number"
                min={0}
                step="0.01"
                value={feeForm.paidAmount}
                onChange={(e) =>
                  setFeeForm({ ...feeForm, paidAmount: Number(e.target.value) })
                }
              />
            </FormField>
            <FormField label="Due Date" required>
              <Input
                type="date"
                required
                value={feeForm.dueDate}
                onChange={(e) => setFeeForm({ ...feeForm, dueDate: e.target.value })}
              />
            </FormField>
            <FormField label="Academic Year" required>
              <Input
                required
                value={feeForm.academicYear}
                onChange={(e) =>
                  setFeeForm({ ...feeForm, academicYear: e.target.value })
                }
              />
            </FormField>
          </div>
          <FormField label="Notes">
            <Textarea
              value={feeForm.notes}
              onChange={(e) => setFeeForm({ ...feeForm, notes: e.target.value })}
            />
          </FormField>
          <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
            <Button type="button" variant="outline" onClick={() => setCreateOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={savingFee}>
              Create Fee Record
            </Button>
          </div>
        </form>
      </Modal>

      {/* Record Payment Modal */}
      <Modal
        open={Boolean(payTarget)}
        onClose={() => setPayTarget(null)}
        title="Record Fee Payment"
        subtitle={
          payTarget
            ? `${payTarget.student.fullName} — ${payTarget.title} (Remaining: ${formatCurrency(
                Math.max(0, payTarget.totalAmount - payTarget.paidAmount)
              )})`
            : ""
        }
        size="sm"
      >
        <form onSubmit={handleRecordPayment} className="space-y-4">
          <FormField label="Payment Amount ($)" required>
            <Input
              type="number"
              min={0.01}
              step="0.01"
              required
              value={payForm.amount}
              onChange={(e) =>
                setPayForm({ ...payForm, amount: Number(e.target.value) })
              }
            />
          </FormField>
          <FormField label="Payment Date" required>
            <Input
              type="date"
              required
              value={payForm.paymentDate}
              onChange={(e) => setPayForm({ ...payForm, paymentDate: e.target.value })}
            />
          </FormField>
          <FormField label="Payment Method" required>
            <Select
              value={payForm.paymentMethod}
              onChange={(e) =>
                setPayForm({ ...payForm, paymentMethod: e.target.value })
              }
            >
              <option value="CASH">Cash</option>
              <option value="BANK_TRANSFER">Bank Transfer</option>
              <option value="CARD">Card</option>
              <option value="CHEQUE">Cheque</option>
              <option value="ONLINE">Online</option>
            </Select>
          </FormField>
          <FormField label="Receipt / Reference #">
            <Input
              value={payForm.referenceNumber}
              onChange={(e) =>
                setPayForm({ ...payForm, referenceNumber: e.target.value })
              }
            />
          </FormField>
          <FormField label="Notes">
            <Input
              value={payForm.notes}
              onChange={(e) => setPayForm({ ...payForm, notes: e.target.value })}
              placeholder="Optional payment memo..."
            />
          </FormField>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setPayTarget(null)}>
              Cancel
            </Button>
            <Button type="submit" loading={savingPay}>
              Save Payment
            </Button>
          </div>
        </form>
      </Modal>

      {/* Payment History Modal */}
      <Modal
        open={Boolean(historyTarget)}
        onClose={() => setHistoryTarget(null)}
        title="Payment History"
        subtitle={
          historyTarget
            ? `${historyTarget.student.fullName} — ${historyTarget.title}`
            : ""
        }
        size="md"
      >
        {historyTarget?.payments.length === 0 ? (
          <p className="text-sm text-slate-500 py-4 text-center">
            No payments recorded for this fee yet.
          </p>
        ) : (
          <div className="divide-y divide-slate-100">
            {historyTarget?.payments.map((p) => (
              <div key={p.id} className="py-3 flex items-center justify-between text-sm">
                <div>
                  <p className="font-semibold text-slate-900">
                    {formatCurrency(p.amount)}{" "}
                    <span className="text-xs font-normal text-slate-500">
                      via {p.paymentMethod.replace("_", " ")}
                    </span>
                  </p>
                  <p className="text-xs text-slate-400">
                    {formatDate(p.paymentDate)} · Ref: {p.referenceNumber || "—"}
                    {p.recordedBy ? ` · Recorded by ${p.recordedBy.name}` : ""}
                  </p>
                </div>
                <Badge variant="green">Recorded</Badge>
              </div>
            ))}
          </div>
        )}
      </Modal>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        loading={deleting}
        title="Delete Fee Record"
        description={`Delete "${deleteTarget?.title}" for ${deleteTarget?.student.fullName}?`}
      />
    </div>
  );
}

export default function FeesPage() {
  return (
    <Suspense fallback={<LoadingState label="Loading fees..." />}>
      <FeesContent />
    </Suspense>
  );
}
