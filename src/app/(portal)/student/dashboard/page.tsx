"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  CalendarCheck,
  Award,
  CreditCard,
  BookOpen,
  UserCircle,
  ArrowRight,
} from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  LabelList,
} from "recharts";
import {
  Badge,
  Card,
  EmptyState,
  LoadingState,
  StatCard,
} from "@/components/ui/Primitives";
import { formatCurrency, formatDate, getInitials } from "@/lib/utils";
import { useToast } from "@/components/ui/Toast";

interface StudentDashboardData {
  student: {
    id: string;
    studentCode: string;
    fullName: string;
    email: string;
    class: {
      name: string;
      section: string;
      roomNumber: string | null;
      academicYear: string;
      homeroomTeacher: string;
    };
    subjects: Array<{
      id: string;
      name: string;
      code: string;
      creditHours: number;
      teacherName: string;
    }>;
  } | null;
  stats: {
    attendanceRate: number;
    totalDays: number;
    presentDays: number;
    lateDays: number;
    absentDays: number;
    overallPercentage: number;
    overallGrade: string;
    totalExams: number;
    totalFees: number;
    paidFees: number;
    pendingFees: number;
  };
  recentAttendance: Array<{
    id: string;
    date: string;
    status: "PRESENT" | "ABSENT" | "LATE";
    remarks: string | null;
  }>;
  subjectScores: Array<{
    subject: string;
    score: number;
    maxMarks: number;
    percentage: number;
    grade: string;
    examName: string;
  }>;
  fees: Array<{
    id: string;
    title: string;
    totalAmount: number;
    paidAmount: number;
    dueDate: string;
    status: "PAID" | "PENDING" | "PARTIALLY_PAID";
  }>;
}

export default function StudentDashboardPage() {
  const toast = useToast();
  const [data, setData] = useState<StudentDashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/dashboard/student")
      .then(async (r) => {
        if (!r.ok) throw new Error("Failed");
        return r.json();
      })
      .then(setData)
      .catch(() => toast.error("Failed to load student dashboard"))
      .finally(() => setLoading(false));
  }, [toast]);

  if (loading) return <LoadingState label="Loading your portal..." />;
  if (!data || !data.student) {
    return (
      <Card>
        <EmptyState
          icon={<UserCircle className="w-6 h-6" />}
          title="Student Record Pending"
          description="Your user account is not yet linked to a student enrollment record. Please contact your school administrator."
        />
      </Card>
    );
  }

  const { student, stats } = data;

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <Card className="p-6 bg-gradient-to-r from-[#1e3a8a] via-[#1d4ed8] to-[#2563eb] text-white border-0">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-white/15 backdrop-blur-xs border border-white/20 flex items-center justify-center text-xl font-bold shrink-0">
              {getInitials(student.fullName)}
            </div>
            <div>
              <p className="text-xs font-medium text-blue-200">
                {student.studentCode} · Academic Year {student.class.academicYear}
              </p>
              <h1 className="text-2xl font-bold tracking-tight mt-0.5">
                {student.fullName}
              </h1>
              <p className="text-xs text-blue-100 mt-1">
                {student.class.name} - Section {student.class.section} · Homeroom:{" "}
                {student.class.homeroomTeacher}
              </p>
            </div>
          </div>
          <Link
            href="/student/profile"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white text-[#1d4ed8] text-xs font-semibold hover:bg-blue-50 transition-colors self-start sm:self-center"
          >
            View Full Profile <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </Card>

      {/* KPI Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="Attendance Rate"
          value={`${stats.attendanceRate}%`}
          icon={<CalendarCheck className="w-5 h-5" />}
          iconBg="bg-emerald-50 text-emerald-600"
          subLeft={`Present: ${stats.presentDays + stats.lateDays}`}
          subRight={`Absent: ${stats.absentDays}`}
        />
        <StatCard
          label="Overall Score"
          value={`${stats.overallPercentage}%`}
          icon={<Award className="w-5 h-5" />}
          iconBg="bg-blue-50 text-[#1d4ed8]"
          subLeft={`Grade: ${stats.overallGrade}`}
          subRight={`${stats.totalExams} subjects`}
        />
        <StatCard
          label="Fee Balance"
          value={formatCurrency(stats.pendingFees)}
          icon={<CreditCard className="w-5 h-5" />}
          iconBg={
            stats.pendingFees > 0
              ? "bg-amber-50 text-amber-600"
              : "bg-emerald-50 text-emerald-600"
          }
          subLeft={`Paid: ${formatCurrency(stats.paidFees)}`}
          subRight={`Total: ${formatCurrency(stats.totalFees)}`}
        />
        <StatCard
          label="Enrolled Subjects"
          value={student.subjects.length}
          icon={<BookOpen className="w-5 h-5" />}
          iconBg="bg-purple-50 text-purple-600"
          subLeft={student.class.roomNumber || "Assigned"}
        />
      </div>

      {/* Subject Performance Chart + Recent Attendance */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <Card className="lg:col-span-7 p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Examination Performance
              </h2>
              <p className="text-xs text-slate-500">
                Scores across your recent examinations
              </p>
            </div>
            <Link href="/student/results" className="text-xs font-semibold text-[#1d4ed8] hover:underline">
              All Results
            </Link>
          </div>
          {data.subjectScores.length === 0 ? (
            <EmptyState
              icon={<Award className="w-6 h-6" />}
              title="No results published yet"
              description="Your examination marks will appear here once graded."
            />
          ) : (
            <div className="h-[250px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={data.subjectScores}
                  margin={{ top: 20, right: 12, left: -16, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                  <XAxis dataKey="subject" tick={{ fill: "#64748b", fontSize: 11 }} axisLine={false} tickLine={false} />
                  <YAxis domain={[0, 100]} tickFormatter={(v) => `${v}%`} tick={{ fill: "#94a3b8", fontSize: 11 }} axisLine={false} tickLine={false} />
                  <Tooltip
                    formatter={(v: number) => [`${v}%`, "Percentage"]}
                    contentStyle={{ borderRadius: "12px", border: "1px solid #e2e8f0", fontSize: "12px" }}
                  />
                  <Bar dataKey="percentage" fill="#1d4ed8" radius={[8, 8, 0, 0]} maxBarSize={44}>
                    <LabelList dataKey="percentage" position="top" formatter={(v: number) => `${v}%`} style={{ fill: "#334155", fontSize: 11, fontWeight: 600 }} />
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </Card>

        <Card className="lg:col-span-5 p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-bold text-slate-900">
              Recent Attendance
            </h2>
            <Link href="/student/attendance" className="text-xs font-semibold text-[#1d4ed8] hover:underline">
              History
            </Link>
          </div>
          <div className="space-y-2.5 max-h-[250px] overflow-y-auto pr-1">
            {data.recentAttendance.map((a) => (
              <div
                key={a.id}
                className="flex items-center justify-between rounded-xl border border-slate-100 px-3.5 py-2.5 bg-slate-50/50"
              >
                <div>
                  <p className="text-sm font-medium text-slate-900">
                    {formatDate(a.date)}
                  </p>
                  {a.remarks && (
                    <p className="text-[11px] text-slate-400">{a.remarks}</p>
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
            ))}
          </div>
        </Card>
      </div>

      {/* Subjects & Fees Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <Card className="overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-100">
            <h2 className="text-base font-bold text-slate-900">My Subjects</h2>
          </div>
          <div className="divide-y divide-slate-100">
            {student.subjects.map((sub) => (
              <div
                key={sub.id}
                className="px-6 py-3 flex items-center justify-between text-sm"
              >
                <div>
                  <p className="font-semibold text-slate-900">{sub.name}</p>
                  <p className="text-xs text-slate-400">
                    {sub.code} · {sub.teacherName}
                  </p>
                </div>
                <Badge variant="slate">{sub.creditHours} credits</Badge>
              </div>
            ))}
          </div>
        </Card>

        <Card className="overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900">Fee Status</h2>
            <Link href="/student/fees" className="text-xs font-semibold text-[#1d4ed8] hover:underline">
              View Details
            </Link>
          </div>
          <div className="divide-y divide-slate-100">
            {data.fees.map((fee) => (
              <div
                key={fee.id}
                className="px-6 py-3.5 flex items-center justify-between gap-3"
              >
                <div>
                  <p className="text-sm font-semibold text-slate-900">{fee.title}</p>
                  <p className="text-xs text-slate-500">
                    Paid {formatCurrency(fee.paidAmount)} of{" "}
                    {formatCurrency(fee.totalAmount)} · Due {formatDate(fee.dueDate)}
                  </p>
                </div>
                <Badge
                  variant={
                    fee.status === "PAID"
                      ? "green"
                      : fee.status === "PARTIALLY_PAID"
                      ? "amber"
                      : "red"
                  }
                >
                  {fee.status.replace("_", " ")}
                </Badge>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}
