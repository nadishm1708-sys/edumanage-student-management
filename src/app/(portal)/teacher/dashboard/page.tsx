"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  School,
  Users,
  CalendarCheck,
  FileSpreadsheet,
  ArrowRight,
  Eye,
  BookOpen,
} from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from "recharts";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  LoadingState,
  StatCard,
} from "@/components/ui/Primitives";
import { formatDate, getInitials } from "@/lib/utils";
import { useToast } from "@/components/ui/Toast";

interface TeacherDashboardData {
  teacher: {
    id: string;
    teacherCode: string;
    fullName: string;
    email: string;
    qualification: string;
    primarySubject: string;
  } | null;
  stats: {
    assignedClasses: number;
    assignedStudents: number;
    todayAttendanceRate: number;
    markedToday: number;
    examsCount: number;
  };
  classes: Array<{
    id: string;
    name: string;
    section: string;
    roomNumber: string | null;
    studentCount: number;
    isHomeroom: boolean;
    subjects: string[];
    todayRate: number;
  }>;
  exams: Array<{
    id: string;
    name: string;
    term: string;
    className: string;
    status: string;
    startDate: string;
    subjectsCount: number;
    resultsCount: number;
  }>;
  recentStudents: Array<{
    id: string;
    studentCode: string;
    fullName: string;
    email: string;
    className: string;
    guardianPhone: string;
    status: string;
  }>;
  performanceByClass: Array<{
    label: string;
    fullName: string;
    average: number;
    attendance: number;
  }>;
}

export default function TeacherDashboardPage() {
  const toast = useToast();
  const [data, setData] = useState<TeacherDashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/dashboard/teacher")
      .then(async (r) => {
        if (!r.ok) throw new Error("Failed");
        return r.json();
      })
      .then(setData)
      .catch(() => toast.error("Failed to load teacher dashboard"))
      .finally(() => setLoading(false));
  }, [toast]);

  if (loading) return <LoadingState label="Loading Teacher Dashboard..." />;
  if (!data || !data.teacher) {
    return (
      <Card>
        <EmptyState
          icon={<BookOpen className="w-6 h-6" />}
          title="No Teacher Profile Linked"
          description="Ask your administrator to link your account to a teacher profile and assign classes."
        />
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            Welcome, {data.teacher.fullName}
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            {data.teacher.teacherCode} · {data.teacher.primarySubject} ·{" "}
            {data.teacher.qualification}
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <Link href="/examinations">
            <Button variant="outline">
              <FileSpreadsheet className="w-4 h-4" />
              Manage Marks
            </Button>
          </Link>
          <Link href="/attendance">
            <Button>
              <CalendarCheck className="w-4 h-4" />
              Mark Attendance
            </Button>
          </Link>
        </div>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="Assigned Classes"
          value={data.stats.assignedClasses}
          icon={<School className="w-5 h-5" />}
          iconBg="bg-blue-50 text-[#1d4ed8]"
          subLeft="Active classes"
        />
        <StatCard
          label="Total Students"
          value={data.stats.assignedStudents}
          icon={<Users className="w-5 h-5" />}
          iconBg="bg-purple-50 text-purple-600"
          subLeft="Across assigned classes"
        />
        <StatCard
          label="Today's Attendance"
          value={`${data.stats.todayAttendanceRate}%`}
          icon={<CalendarCheck className="w-5 h-5" />}
          iconBg="bg-emerald-50 text-emerald-600"
          subLeft={`${data.stats.markedToday} records marked`}
        />
        <StatCard
          label="Examinations"
          value={data.stats.examsCount}
          icon={<FileSpreadsheet className="w-5 h-5" />}
          iconBg="bg-amber-50 text-amber-600"
          subLeft="Scheduled & completed"
        />
      </div>

      {/* Assigned Classes Grid */}
      <div>
        <h2 className="text-base font-bold text-slate-900 mb-3">
          My Assigned Classes
        </h2>
        {data.classes.length === 0 ? (
          <Card>
            <EmptyState
              icon={<School className="w-6 h-6" />}
              title="No classes assigned yet"
              description="Once an administrator assigns classes to you, they will appear here."
            />
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {data.classes.map((cls) => (
              <Card key={cls.id} className="p-5 flex flex-col justify-between">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-base font-bold text-slate-900">
                        {cls.name} - {cls.section}
                      </h3>
                      <p className="text-xs text-slate-500">
                        {cls.roomNumber || "Room TBA"} · {cls.studentCount} students
                      </p>
                    </div>
                    {cls.isHomeroom && <Badge variant="blue">Homeroom</Badge>}
                  </div>
                  <div className="flex flex-wrap gap-1.5 mt-3">
                    {cls.subjects.map((sub) => (
                      <Badge key={sub} variant="indigo">
                        {sub}
                      </Badge>
                    ))}
                  </div>
                </div>
                <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
                  <span className="text-xs text-slate-500">
                    Today: <strong className="text-[#1e3a8a]">{cls.todayRate}%</strong>
                  </span>
                  <Link
                    href={`/attendance?classId=${cls.id}`}
                    className="text-xs font-semibold text-[#1d4ed8] hover:underline flex items-center gap-1"
                  >
                    Take Attendance <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>

      {/* Performance Chart & Exams */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <Card className="lg:col-span-7 p-5">
          <h2 className="text-base font-bold text-slate-900 mb-1">
            Class Performance vs. Attendance
          </h2>
          <p className="text-xs text-slate-500 mb-4">
            Average examination scores and today&apos;s attendance rate
          </p>
          <div className="h-[240px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={data.performanceByClass}
                margin={{ top: 10, right: 12, left: -16, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="label" tick={{ fill: "#64748b", fontSize: 12 }} axisLine={false} tickLine={false} />
                <YAxis domain={[0, 100]} tickFormatter={(v) => `${v}%`} tick={{ fill: "#94a3b8", fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ borderRadius: "12px", border: "1px solid #e2e8f0", fontSize: "12px" }} />
                <Bar dataKey="average" name="Avg Exam %" fill="#1d4ed8" radius={[6, 6, 0, 0]} maxBarSize={32} />
                <Bar dataKey="attendance" name="Attendance %" fill="#60a5fa" radius={[6, 6, 0, 0]} maxBarSize={32} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="lg:col-span-5 p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-bold text-slate-900">Examinations</h2>
            <Link href="/examinations" className="text-xs font-semibold text-[#1d4ed8] hover:underline">
              View All
            </Link>
          </div>
          <div className="space-y-3">
            {data.exams.map((exam) => (
              <Link
                key={exam.id}
                href={`/examinations/${exam.id}`}
                className="block rounded-xl border border-slate-200/80 p-3.5 hover:border-blue-300 hover:bg-blue-50/30 transition-colors"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-sm font-semibold text-slate-900">{exam.name}</p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {exam.className} · {formatDate(exam.startDate)}
                    </p>
                  </div>
                  <Badge variant={exam.status === "COMPLETED" ? "green" : "amber"}>
                    {exam.status}
                  </Badge>
                </div>
                <p className="text-[11px] text-slate-400 mt-2">
                  {exam.subjectsCount} subjects · {exam.resultsCount} marks entered
                </p>
              </Link>
            ))}
          </div>
        </Card>
      </div>

      {/* Students Preview */}
      <Card className="overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
          <h2 className="text-base font-bold text-slate-900">My Students</h2>
          <Link href="/students" className="text-xs font-semibold text-[#1d4ed8] hover:underline">
            View Full Roster
          </Link>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50/80 text-xs font-semibold uppercase tracking-wider text-slate-500 border-b border-slate-100">
              <tr>
                <th className="text-left px-6 py-3">ID</th>
                <th className="text-left px-6 py-3">Student</th>
                <th className="text-left px-6 py-3">Class</th>
                <th className="text-left px-6 py-3">Guardian Phone</th>
                <th className="text-right px-6 py-3">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data.recentStudents.map((s) => (
                <tr key={s.id} className="hover:bg-slate-50/70">
                  <td className="px-6 py-3">
                    <Badge variant="blue">{s.studentCode}</Badge>
                  </td>
                  <td className="px-6 py-3">
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-full bg-blue-50 text-[#1d4ed8] text-xs font-semibold flex items-center justify-center">
                        {getInitials(s.fullName)}
                      </div>
                      <div>
                        <p className="font-semibold text-slate-900">{s.fullName}</p>
                        <p className="text-xs text-slate-400">{s.email}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-3 text-slate-600">{s.className}</td>
                  <td className="px-6 py-3 text-slate-500">{s.guardianPhone}</td>
                  <td className="px-6 py-3 text-right">
                    <Link
                      href={`/students/${s.id}`}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#1d4ed8] hover:underline"
                    >
                      <Eye className="w-3.5 h-3.5" /> View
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
