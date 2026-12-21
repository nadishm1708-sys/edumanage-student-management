"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  Mail,
  Phone,
  MapPin,
  Calendar,
  UserCheck,
  Printer,
  CalendarCheck,
  Award,
  CreditCard,
} from "lucide-react";
import {
  Badge,
  Button,
  Card,
  LoadingState,
  StatCard,
} from "@/components/ui/Primitives";
import { formatCurrency, formatDate, getInitials } from "@/lib/utils";
import { useToast } from "@/components/ui/Toast";

interface StudentDetailResponse {
  student: {
    id: string;
    studentCode: string;
    fullName: string;
    email: string;
    phone: string;
    gender: string;
    dateOfBirth: string;
    address: string;
    admissionDate: string;
    guardianName: string;
    guardianPhone: string;
    status: string;
    class: {
      name: string;
      section: string;
      roomNumber: string | null;
      academicYear: string;
      homeroomTeacher: { fullName: string } | null;
      subjects: Array<{
        id: string;
        subject: { name: string; code: string; creditHours: number };
        teacher: { fullName: string } | null;
      }>;
    };
    attendances: Array<{
      id: string;
      date: string;
      status: string;
      remarks: string | null;
    }>;
    examResults: Array<{
      id: string;
      marksObtained: number;
      maxMarks: number;
      grade: string;
      remarks: string | null;
      examination: { name: string; term: string };
      subject: { name: string; code: string };
    }>;
    fees: Array<{
      id: string;
      title: string;
      category: string;
      totalAmount: number;
      paidAmount: number;
      dueDate: string;
      status: string;
      payments: Array<{
        id: string;
        amount: number;
        paymentDate: string;
        paymentMethod: string;
        referenceNumber: string | null;
      }>;
    }>;
  };
  summary: {
    attendanceRate: number;
    present: number;
    late: number;
    absent: number;
    averagePercentage: number;
    overallGrade: string;
    totalFees: number;
    paidFees: number;
    pendingFees: number;
  };
}

export default function StudentProfilePage() {
  const { id } = useParams<{ id: string }>();
  const toast = useToast();
  const [data, setData] = useState<StudentDetailResponse | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`/api/students/${id}`)
      .then(async (r) => {
        if (!r.ok) throw new Error("Failed to load profile");
        return r.json();
      })
      .then(setData)
      .catch(() => toast.error("Could not load student profile"))
      .finally(() => setLoading(false));
  }, [id, toast]);

  if (loading) return <LoadingState label="Loading student profile..." />;
  if (!data) return null;

  const { student, summary } = data;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 no-print">
        <Link
          href="/students"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-[#1d4ed8]"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Students
        </Link>
        <Button variant="outline" onClick={() => window.print()}>
          <Printer className="w-4 h-4" />
          Print Academic Summary
        </Button>
      </div>

      {/* Profile Header Card */}
      <Card className="p-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex items-start gap-4">
            <div className="w-16 h-16 rounded-2xl bg-[#1d4ed8] text-white text-xl font-bold flex items-center justify-center shrink-0">
              {getInitials(student.fullName)}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl font-bold text-slate-900">
                  {student.fullName}
                </h1>
                <Badge variant="blue">{student.studentCode}</Badge>
                <Badge variant={student.status === "ACTIVE" ? "green" : "slate"}>
                  {student.status}
                </Badge>
              </div>
              <p className="text-sm text-slate-500 mt-1">
                {student.class.name} - Section {student.class.section} ·{" "}
                {student.class.roomNumber || "Room TBA"} · Homeroom:{" "}
                {student.class.homeroomTeacher?.fullName || "Unassigned"}
              </p>
              <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600 mt-3">
                <span className="inline-flex items-center gap-1.5">
                  <Mail className="w-3.5 h-3.5 text-slate-400" />
                  {student.email}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Phone className="w-3.5 h-3.5 text-slate-400" />
                  {student.phone}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-slate-400" />
                  DOB: {formatDate(student.dateOfBirth)} ({student.gender})
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-slate-400" />
                  {student.address}
                </span>
              </div>
            </div>
          </div>

          <div className="rounded-xl bg-slate-50 border border-slate-100 p-4 min-w-[220px]">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
              Parent / Guardian
            </p>
            <p className="text-sm font-semibold text-slate-900 flex items-center gap-1.5">
              <UserCheck className="w-4 h-4 text-[#1d4ed8]" />
              {student.guardianName}
            </p>
            <p className="text-xs text-slate-500 mt-1">{student.guardianPhone}</p>
            <p className="text-[11px] text-slate-400 mt-2">
              Admitted: {formatDate(student.admissionDate)}
            </p>
          </div>
        </div>
      </Card>

      {/* KPI Row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard
          label="Attendance Percentage"
          value={`${summary.attendanceRate}%`}
          icon={<CalendarCheck className="w-5 h-5" />}
          iconBg="bg-emerald-50 text-emerald-600"
          subLeft={`Present: ${summary.present} · Late: ${summary.late}`}
          subRight={`Absent: ${summary.absent}`}
        />
        <StatCard
          label="Academic Average"
          value={`${summary.averagePercentage}%`}
          icon={<Award className="w-5 h-5" />}
          iconBg="bg-blue-50 text-[#1d4ed8]"
          subLeft={`Overall Grade: ${summary.overallGrade}`}
          subRight={`${student.examResults.length} exam entries`}
        />
        <StatCard
          label="Pending Fees"
          value={formatCurrency(summary.pendingFees)}
          icon={<CreditCard className="w-5 h-5" />}
          iconBg={summary.pendingFees > 0 ? "bg-rose-50 text-rose-600" : "bg-emerald-50 text-emerald-600"}
          subLeft={`Paid: ${formatCurrency(summary.paidFees)}`}
          subRight={`Total: ${formatCurrency(summary.totalFees)}`}
        />
      </div>

      {/* Exam Results */}
      <Card className="overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100">
          <h2 className="text-base font-bold text-slate-900">
            Examination History & Results
          </h2>
        </div>
        {student.examResults.length === 0 ? (
          <p className="p-6 text-sm text-slate-500">No examination results recorded yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50/80 text-xs font-semibold uppercase text-slate-500 border-b border-slate-100">
                <tr>
                  <th className="text-left px-6 py-3">Examination</th>
                  <th className="text-left px-6 py-3">Subject</th>
                  <th className="text-left px-6 py-3">Marks</th>
                  <th className="text-left px-6 py-3">Percentage</th>
                  <th className="text-left px-6 py-3">Grade</th>
                  <th className="text-left px-6 py-3">Remarks</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {student.examResults.map((r) => {
                  const pct =
                    r.maxMarks > 0 ? Math.round((r.marksObtained / r.maxMarks) * 100) : 0;
                  return (
                    <tr key={r.id}>
                      <td className="px-6 py-3 font-medium text-slate-900">
                        {r.examination.name}{" "}
                        <span className="text-xs text-slate-400">({r.examination.term})</span>
                      </td>
                      <td className="px-6 py-3 text-slate-700">
                        {r.subject.name} <span className="text-xs text-slate-400">{r.subject.code}</span>
                      </td>
                      <td className="px-6 py-3 font-semibold text-slate-900">
                        {r.marksObtained} / {r.maxMarks}
                      </td>
                      <td className="px-6 py-3 text-slate-700">{pct}%</td>
                      <td className="px-6 py-3">
                        <Badge variant={pct >= 80 ? "green" : pct >= 60 ? "blue" : pct >= 40 ? "amber" : "red"}>
                          {r.grade}
                        </Badge>
                      </td>
                      <td className="px-6 py-3 text-xs text-slate-500">{r.remarks || "—"}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* Attendance & Fee History */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <Card className="overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-100">
            <h2 className="text-base font-bold text-slate-900">
              Attendance History
            </h2>
          </div>
          <div className="max-h-[340px] overflow-y-auto divide-y divide-slate-100">
            {student.attendances.length === 0 ? (
              <p className="p-6 text-sm text-slate-500">No attendance records found.</p>
            ) : (
              student.attendances.map((a) => (
                <div
                  key={a.id}
                  className="px-6 py-3 flex items-center justify-between text-sm"
                >
                  <div>
                    <p className="font-medium text-slate-900">{formatDate(a.date)}</p>
                    {a.remarks && (
                      <p className="text-xs text-slate-400">{a.remarks}</p>
                    )}
                  </div>
                  <Badge
                    variant={
                      a.status === "PRESENT"
                        ? "green"
                        : a.status === "LATE"
                        ? "amber"
                        : "red"
                    }
                  >
                    {a.status}
                  </Badge>
                </div>
              ))
            )}
          </div>
        </Card>

        <Card className="overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-100">
            <h2 className="text-base font-bold text-slate-900">
              Fee Records & Payments
            </h2>
          </div>
          <div className="divide-y divide-slate-100">
            {student.fees.length === 0 ? (
              <p className="p-6 text-sm text-slate-500">No fee records assigned.</p>
            ) : (
              student.fees.map((f) => (
                <div key={f.id} className="px-6 py-4 space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-semibold text-slate-900 text-sm">{f.title}</p>
                      <p className="text-xs text-slate-500">
                        Paid {formatCurrency(f.paidAmount)} / {formatCurrency(f.totalAmount)} · Due{" "}
                        {formatDate(f.dueDate)}
                      </p>
                    </div>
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
                  </div>
                  {f.payments.length > 0 && (
                    <div className="pl-3 border-l-2 border-blue-100 space-y-1">
                      {f.payments.map((p) => (
                        <p key={p.id} className="text-[11px] text-slate-500">
                          {formatDate(p.paymentDate)} —{" "}
                          <strong className="text-slate-700">
                            {formatCurrency(p.amount)}
                          </strong>{" "}
                          via {p.paymentMethod.replace("_", " ")} ({p.referenceNumber})
                        </p>
                      ))}
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}
