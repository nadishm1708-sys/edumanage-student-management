"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Users,
  GraduationCap,
  BookOpen,
  CalendarCheck,
  CreditCard,
  Download,
  UserPlus,
  ShieldCheck,
  School,
  FileSpreadsheet,
  AlertCircle,
  Clock,
  Info,
  Eye,
  ArrowRight,
} from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Cell,
  LabelList,
  AreaChart,
  Area,
} from "recharts";
import {
  Badge,
  Button,
  Card,
  LoadingState,
  StatCard,
} from "@/components/ui/Primitives";
import { formatCurrency, formatDate, getInitials } from "@/lib/utils";
import { useToast } from "@/components/ui/Toast";

interface AdminDashboardData {
  stats: {
    totalStudents: number;
    activeStudents: number;
    totalTeachers: number;
    activeTeachers: number;
    totalClasses: number;
    totalUsers: number;
    adminCount: number;
    staffCount: number;
    presentToday: number;
    lateToday: number;
    absentToday: number;
    totalMarkedToday: number;
    attendanceRateToday: number;
    pendingFeeRecords: number;
    overdueFeeRecords: number;
    totalFeeAmount: number;
    totalCollected: number;
    totalPendingAmount: number;
    scheduledExams: number;
  };
  attendanceByClass: Array<{
    classId: string;
    label: string;
    fullName: string;
    present: number;
    absent: number;
    total: number;
    rate: number;
    studentCount: number;
  }>;
  attendanceTrend: Array<{
    date: string;
    label: string;
    rate: number;
    present: number;
    absent: number;
  }>;
  academicPerformance: Array<{
    label: string;
    fullName: string;
    average: number;
    resultsCount: number;
  }>;
  alerts: Array<{
    id: string;
    type: "danger" | "warning" | "info";
    title: string;
    description: string;
    actionLabel: string;
    href: string;
  }>;
  recentStudents: Array<{
    id: string;
    studentCode: string;
    fullName: string;
    email: string;
    className: string;
    admissionDate: string;
    status: string;
  }>;
}

export default function AdminDashboardPage() {
  const toast = useToast();
  const [data, setData] = useState<AdminDashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/dashboard/admin")
      .then(async (res) => {
        if (!res.ok) throw new Error("Failed to load dashboard");
        return res.json();
      })
      .then(setData)
      .catch(() => toast.error("Could not load dashboard metrics"))
      .finally(() => setLoading(false));
  }, [toast]);

  if (loading) return <LoadingState label="Loading Admin Dashboard..." />;
  if (!data) return null;

  const { stats } = data;

  const handleExport = () => {
    window.location.href = "/api/reports?type=enrollment&format=csv";
    toast.info("Downloading student enrollment CSV...");
  };

  return (
    <div className="space-y-6">
      {/* Header row (matches reference) */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            Admin Dashboard
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Welcome back. Here is your live institutional overview.
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <Button variant="outline" onClick={handleExport}>
            <Download className="w-4 h-4" />
            Export Data
          </Button>
          <Link href="/students?add=1">
            <Button>
              <UserPlus className="w-4 h-4" />
              Add Student
            </Button>
          </Link>
        </div>
      </div>

      {/* 5 KPI Statistic Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
        <StatCard
          label="Total Students"
          value={stats.totalStudents.toLocaleString()}
          icon={<Users className="w-5 h-5" />}
          iconBg="bg-blue-50 text-[#1d4ed8]"
          subLeft={
            <span className="text-emerald-600">✓ Active: {stats.activeStudents}</span>
          }
          subRight={`Today: ${stats.presentToday}`}
        />
        <StatCard
          label="Total Teachers"
          value={stats.totalTeachers.toLocaleString()}
          icon={<GraduationCap className="w-5 h-5" />}
          iconBg="bg-orange-50 text-orange-600"
          subLeft={
            <span className="text-emerald-600">✓ Active: {stats.activeTeachers}</span>
          }
          subRight="Faculty"
        />
        <StatCard
          label="Total Classes"
          value={stats.totalClasses.toLocaleString()}
          icon={<School className="w-5 h-5" />}
          iconBg="bg-purple-50 text-purple-600"
          subLeft={
            <span className="text-emerald-600">✓ Users: {stats.totalUsers}</span>
          }
          subRight={`Admins: ${stats.adminCount}`}
        />
        <StatCard
          label="Today's Attendance"
          value={`${stats.attendanceRateToday}%`}
          icon={<CalendarCheck className="w-5 h-5" />}
          iconBg="bg-emerald-50 text-emerald-600"
          subLeft={
            <span className="text-emerald-600">
              Present: {stats.presentToday + stats.lateToday}
            </span>
          }
          subRight={`Absent: ${stats.absentToday}`}
        />
        <StatCard
          label="Pending Fees"
          value={stats.pendingFeeRecords.toLocaleString()}
          icon={<CreditCard className="w-5 h-5" />}
          iconBg="bg-rose-50 text-rose-600"
          subLeft={
            <span className="text-rose-600">
              {formatCurrency(stats.totalPendingAmount)}
            </span>
          }
          subRight={`Overdue: ${stats.overdueFeeRecords}`}
        />
      </div>

      {/* Master Control Panel (matches reference layout) */}
      <div>
        <h2 className="text-base font-bold text-slate-900 mb-3">
          Master Control Panel
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          <Card className="p-4 flex flex-col items-center text-center">
            <div className="w-10 h-10 rounded-full bg-blue-50 text-[#1d4ed8] flex items-center justify-center mb-2.5">
              <Users className="w-5 h-5" />
            </div>
            <h3 className="text-sm font-semibold text-slate-900 mb-3">
              Student Management
            </h3>
            <div className="grid grid-cols-2 gap-1.5 w-full">
              <Link href="/students?add=1" className="text-[11px] font-medium px-2 py-1.5 rounded-lg bg-[#1d4ed8] text-white hover:bg-[#1e40af] transition-colors">
                Add New
              </Link>
              <Link href="/students" className="text-[11px] font-medium px-2 py-1.5 rounded-lg bg-slate-100 text-slate-700 hover:bg-slate-200 transition-colors">
                View All
              </Link>
              <Link href="/attendance" className="text-[11px] font-medium px-2 py-1.5 rounded-lg bg-slate-100 text-slate-700 hover:bg-slate-200 transition-colors">
                Attendance
              </Link>
              <Link href="/reports?type=enrollment" className="text-[11px] font-medium px-2 py-1.5 rounded-lg bg-slate-100 text-slate-700 hover:bg-slate-200 transition-colors">
                Export CSV
              </Link>
            </div>
          </Card>

          <Card className="p-4 flex flex-col items-center text-center">
            <div className="w-10 h-10 rounded-full bg-orange-50 text-orange-600 flex items-center justify-center mb-2.5">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <h3 className="text-sm font-semibold text-slate-900 mb-3">
              User Roles & Access
            </h3>
            <div className="grid grid-cols-2 gap-1.5 w-full">
              <Link href="/users" className="text-[11px] font-medium px-2 py-1.5 rounded-lg bg-slate-100 text-slate-700 hover:bg-slate-200 transition-colors">
                Manage Users
              </Link>
              <Link href="/users?role=ADMIN" className="text-[11px] font-medium px-2 py-1.5 rounded-lg bg-slate-100 text-slate-700 hover:bg-slate-200 transition-colors">
                Admins
              </Link>
              <Link href="/users?role=TEACHER" className="text-[11px] font-medium px-2 py-1.5 rounded-lg bg-slate-100 text-slate-700 hover:bg-slate-200 transition-colors">
                Teachers
              </Link>
              <Link href="/users?role=STUDENT" className="text-[11px] font-medium px-2 py-1.5 rounded-lg bg-slate-100 text-slate-700 hover:bg-slate-200 transition-colors">
                Students
              </Link>
            </div>
          </Card>

          <Card className="p-4 flex flex-col items-center text-center">
            <div className="w-10 h-10 rounded-full bg-purple-50 text-purple-600 flex items-center justify-center mb-2.5">
              <GraduationCap className="w-5 h-5" />
            </div>
            <h3 className="text-sm font-semibold text-slate-900 mb-3">
              Teacher Management
            </h3>
            <div className="grid grid-cols-2 gap-1.5 w-full">
              <Link href="/teachers?add=1" className="text-[11px] font-medium px-2 py-1.5 rounded-lg bg-slate-100 text-slate-700 hover:bg-slate-200 transition-colors">
                Add Teacher
              </Link>
              <Link href="/teachers" className="text-[11px] font-medium px-2 py-1.5 rounded-lg bg-slate-100 text-slate-700 hover:bg-slate-200 transition-colors">
                Directory
              </Link>
              <Link href="/academics" className="text-[11px] font-medium px-2 py-1.5 rounded-lg bg-slate-100 text-slate-700 hover:bg-slate-200 transition-colors">
                Assign Class
              </Link>
              <Link href="/reports?type=teachers" className="text-[11px] font-medium px-2 py-1.5 rounded-lg bg-slate-100 text-slate-700 hover:bg-slate-200 transition-colors">
                Report
              </Link>
            </div>
          </Card>

          <Card className="p-4 flex flex-col items-center text-center">
            <div className="w-10 h-10 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center mb-2.5">
              <BookOpen className="w-5 h-5" />
            </div>
            <h3 className="text-sm font-semibold text-slate-900 mb-3">
              Class & Subject Control
            </h3>
            <div className="grid grid-cols-2 gap-1.5 w-full">
              <Link href="/academics?tab=classes" className="text-[11px] font-medium px-2 py-1.5 rounded-lg bg-slate-100 text-slate-700 hover:bg-slate-200 transition-colors">
                Classes
              </Link>
              <Link href="/academics?tab=subjects" className="text-[11px] font-medium px-2 py-1.5 rounded-lg bg-slate-100 text-slate-700 hover:bg-slate-200 transition-colors">
                Subjects
              </Link>
              <Link href="/academics?tab=assignments" className="text-[11px] font-medium px-2 py-1.5 rounded-lg bg-slate-100 text-slate-700 hover:bg-slate-200 transition-colors col-span-2">
                Assign Subjects to Class
              </Link>
            </div>
          </Card>

          <Card className="p-4 flex flex-col items-center text-center">
            <div className="w-10 h-10 rounded-full bg-rose-50 text-rose-600 flex items-center justify-center mb-2.5">
              <FileSpreadsheet className="w-5 h-5" />
            </div>
            <h3 className="text-sm font-semibold text-slate-900 mb-3">
              Exams & Fees
            </h3>
            <div className="grid grid-cols-2 gap-1.5 w-full">
              <Link href="/examinations" className="text-[11px] font-medium px-2 py-1.5 rounded-lg bg-slate-100 text-slate-700 hover:bg-slate-200 transition-colors">
                Exams
              </Link>
              <Link href="/fees" className="text-[11px] font-medium px-2 py-1.5 rounded-lg bg-slate-100 text-slate-700 hover:bg-slate-200 transition-colors">
                Fee Records
              </Link>
              <Link href="/reports?type=examinations" className="text-[11px] font-medium px-2 py-1.5 rounded-lg bg-slate-100 text-slate-700 hover:bg-slate-200 transition-colors">
                Results
              </Link>
              <Link href="/reports?type=fees" className="text-[11px] font-medium px-2 py-1.5 rounded-lg bg-slate-100 text-slate-700 hover:bg-slate-200 transition-colors">
                Fee Report
              </Link>
            </div>
          </Card>
        </div>
      </div>

      {/* Attendance by Class Chart + System Alerts (2/3 + 1/3 like reference) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <Card className="lg:col-span-8 p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Attendance By Class (Today)
              </h2>
              <p className="text-xs text-slate-500">
                Classes below 85% are highlighted in slate for quick follow-up
              </p>
            </div>
            <Link
              href="/attendance"
              className="text-xs font-semibold text-[#1d4ed8] hover:underline flex items-center gap-1"
            >
              View Details
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          <div className="h-[260px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={data.attendanceByClass}
                margin={{ top: 20, right: 12, left: -16, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis
                  dataKey="label"
                  tick={{ fill: "#64748b", fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  domain={[0, 100]}
                  tickFormatter={(v) => `${v}%`}
                  tick={{ fill: "#94a3b8", fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  formatter={(value: number) => [`${value}%`, "Attendance"]}
                  contentStyle={{
                    borderRadius: "12px",
                    border: "1px solid #e2e8f0",
                    boxShadow: "0 4px 12px rgba(15,23,42,0.08)",
                    fontSize: "12px",
                  }}
                />
                <Bar dataKey="rate" radius={[8, 8, 0, 0]} maxBarSize={48}>
                  {data.attendanceByClass.map((entry) => (
                    <Cell
                      key={entry.classId}
                      fill={entry.rate >= 85 ? "#4f94f8" : "#8b98a9"}
                    />
                  ))}
                  <LabelList
                    dataKey="rate"
                    position="top"
                    formatter={(v: number) => `${v}%`}
                    style={{ fill: "#334155", fontSize: 11, fontWeight: 600 }}
                  />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="lg:col-span-4 p-5 flex flex-col">
          <h2 className="text-base font-bold text-slate-900 mb-4">
            System Alerts
          </h2>
          <div className="space-y-3 flex-1">
            {data.alerts.map((alert) => {
              const style =
                alert.type === "danger"
                  ? {
                      wrap: "bg-red-50/70 border-red-100",
                      iconWrap: "bg-red-100 text-red-600",
                      btn: "bg-red-600 text-white hover:bg-red-700",
                      icon: <AlertCircle className="w-4 h-4" />,
                    }
                  : alert.type === "warning"
                  ? {
                      wrap: "bg-amber-50/70 border-amber-100",
                      iconWrap: "bg-amber-100 text-amber-600",
                      btn: "bg-amber-500 text-white hover:bg-amber-600",
                      icon: <Clock className="w-4 h-4" />,
                    }
                  : {
                      wrap: "bg-blue-50/70 border-blue-100",
                      iconWrap: "bg-blue-100 text-[#1d4ed8]",
                      btn: "bg-white text-[#1d4ed8] border border-blue-200 hover:bg-blue-50",
                      icon: <Info className="w-4 h-4" />,
                    };
              return (
                <div
                  key={alert.id}
                  className={`rounded-xl border p-3.5 flex items-center justify-between gap-3 ${style.wrap}`}
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <div
                      className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${style.iconWrap}`}
                    >
                      {style.icon}
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-slate-900 truncate">
                        {alert.title}
                      </p>
                      <p className="text-[11px] text-slate-500 leading-snug mt-0.5">
                        {alert.description}
                      </p>
                    </div>
                  </div>
                  <Link
                    href={alert.href}
                    className={`text-[10px] font-bold px-2.5 py-1.5 rounded-lg shrink-0 transition-colors ${style.btn}`}
                  >
                    {alert.actionLabel}
                  </Link>
                </div>
              );
            })}
          </div>

          <div className="mt-4 pt-4 border-t border-slate-100">
            <div className="flex items-center justify-between text-xs mb-1.5">
              <span className="text-slate-500 font-medium">Fee Collection Progress</span>
              <span className="font-bold text-[#1e3a8a]">
                {stats.totalFeeAmount > 0
                  ? Math.round((stats.totalCollected / stats.totalFeeAmount) * 100)
                  : 0}
                %
              </span>
            </div>
            <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
              <div
                className="h-full bg-[#1d4ed8] rounded-full transition-all"
                style={{
                  width: `${
                    stats.totalFeeAmount > 0
                      ? Math.min(100, Math.round((stats.totalCollected / stats.totalFeeAmount) * 100))
                      : 0
                  }%`,
                }}
              />
            </div>
            <div className="flex items-center justify-between text-[11px] text-slate-400 mt-1.5">
              <span>Collected: {formatCurrency(stats.totalCollected)}</span>
              <span>Target: {formatCurrency(stats.totalFeeAmount)}</span>
            </div>
          </div>
        </Card>
      </div>

      {/* Academic Performance Overview + Attendance Trend */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <Card className="p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Academic Performance Overview
              </h2>
              <p className="text-xs text-slate-500">
                Average examination percentage by class
              </p>
            </div>
            <Link href="/examinations" className="text-xs font-semibold text-[#1d4ed8] hover:underline">
              View Exams
            </Link>
          </div>
          <div className="h-[220px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={data.academicPerformance}
                margin={{ top: 15, right: 12, left: -16, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="label" tick={{ fill: "#64748b", fontSize: 12 }} axisLine={false} tickLine={false} />
                <YAxis domain={[0, 100]} tickFormatter={(v) => `${v}%`} tick={{ fill: "#94a3b8", fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip
                  formatter={(v: number) => [`${v}%`, "Avg Score"]}
                  contentStyle={{ borderRadius: "12px", border: "1px solid #e2e8f0", fontSize: "12px" }}
                />
                <Bar dataKey="average" fill="#1d4ed8" radius={[6, 6, 0, 0]} maxBarSize={42} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Attendance Trend (Recent Days)
              </h2>
              <p className="text-xs text-slate-500">
                Daily school-wide attendance percentage
              </p>
            </div>
            <Link href="/reports?type=attendance" className="text-xs font-semibold text-[#1d4ed8] hover:underline">
              Full Report
            </Link>
          </div>
          <div className="h-[220px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={data.attendanceTrend}
                margin={{ top: 10, right: 12, left: -16, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="attGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#1d4ed8" stopOpacity={0.22} />
                    <stop offset="95%" stopColor="#1d4ed8" stopOpacity={0.01} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="label" tick={{ fill: "#64748b", fontSize: 12 }} axisLine={false} tickLine={false} />
                <YAxis domain={[50, 100]} tickFormatter={(v) => `${v}%`} tick={{ fill: "#94a3b8", fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip
                  formatter={(v: number) => [`${v}%`, "Attendance Rate"]}
                  contentStyle={{ borderRadius: "12px", border: "1px solid #e2e8f0", fontSize: "12px" }}
                />
                <Area
                  type="monotone"
                  dataKey="rate"
                  stroke="#1d4ed8"
                  strokeWidth={2.5}
                  fill="url(#attGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      {/* Recent Student Registrations Table */}
      <Card className="overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
          <h2 className="text-base font-bold text-slate-900">
            Recent Student Registrations
          </h2>
          <Link
            href="/students"
            className="text-xs font-semibold text-[#1d4ed8] hover:underline"
          >
            View All Students
          </Link>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50/80 text-xs font-semibold uppercase tracking-wider text-slate-500 border-b border-slate-100">
              <tr>
                <th className="text-left px-6 py-3">Student ID</th>
                <th className="text-left px-6 py-3">Student Name</th>
                <th className="text-left px-6 py-3">Class</th>
                <th className="text-left px-6 py-3">Admission Date</th>
                <th className="text-left px-6 py-3">Status</th>
                <th className="text-right px-6 py-3">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data.recentStudents.map((s) => (
                <tr key={s.id} className="hover:bg-slate-50/70 transition-colors">
                  <td className="px-6 py-3.5">
                    <Badge variant="blue">{s.studentCode}</Badge>
                  </td>
                  <td className="px-6 py-3.5">
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-full bg-blue-50 text-[#1d4ed8] text-xs font-semibold flex items-center justify-center shrink-0">
                        {getInitials(s.fullName)}
                      </div>
                      <div>
                        <p className="font-semibold text-slate-900">{s.fullName}</p>
                        <p className="text-xs text-slate-400">{s.email}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-3.5 text-slate-600">{s.className}</td>
                  <td className="px-6 py-3.5 text-slate-500">
                    {formatDate(s.admissionDate)}
                  </td>
                  <td className="px-6 py-3.5">
                    <Badge variant={s.status === "ACTIVE" ? "green" : "slate"}>
                      {s.status}
                    </Badge>
                  </td>
                  <td className="px-6 py-3.5 text-right">
                    <Link
                      href={`/students/${s.id}`}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#1d4ed8] hover:underline"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      Profile
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
