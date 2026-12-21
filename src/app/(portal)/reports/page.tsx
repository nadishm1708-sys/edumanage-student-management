"use client";

import React, { Suspense, useCallback, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Download, Printer } from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import {
  Badge,
  Button,
  Card,
  LoadingState,
  PageHeader,
} from "@/components/ui/Primitives";
import { formatCurrency, formatDate } from "@/lib/utils";
import { useToast } from "@/components/ui/Toast";

type ReportType = "enrollment" | "teachers" | "attendance" | "examinations" | "fees";

const REPORT_TABS: Array<{ id: ReportType; label: string }> = [
  { id: "enrollment", label: "Student Enrollment" },
  { id: "teachers", label: "Teacher Details" },
  { id: "attendance", label: "Attendance" },
  { id: "examinations", label: "Examination Performance" },
  { id: "fees", label: "Fee Collection" },
];

const PIE_COLORS = ["#1d4ed8", "#e2e8f0"];

function ReportsContent() {
  const toast = useToast();
  const searchParams = useSearchParams();
  const initialType = (searchParams.get("type") as ReportType) || "enrollment";

  const [type, setType] = useState<ReportType>(initialType);
  const [data, setData] = useState<{
    summary: Record<string, string | number>;
    chartData?: Array<Record<string, string | number>>;
    rows: Array<Record<string, unknown>>;
  } | null>(null);
  const [loading, setLoading] = useState(true);

  const loadReport = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/reports?type=${type}`);
      if (!res.ok) throw new Error("Failed");
      setData(await res.json());
    } catch {
      toast.error("Failed to generate report");
    } finally {
      setLoading(false);
    }
  }, [type, toast]);

  useEffect(() => {
    loadReport();
  }, [loadReport]);

  const handleExport = () => {
    window.location.href = `/api/reports?type=${type}&format=csv`;
    toast.info(`Exporting ${type} CSV report...`);
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Reports & Analytics"
        subtitle="Generate, visualize, print, and export institutional reports."
        actions={
          <>
            <Button variant="outline" onClick={() => window.print()} className="no-print">
              <Printer className="w-4 h-4" />
              Print Report
            </Button>
            <Button onClick={handleExport} className="no-print">
              <Download className="w-4 h-4" />
              Export CSV
            </Button>
          </>
        }
      />

      <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 no-print">
        {REPORT_TABS.map((t) => (
          <button
            key={t.id}
            onClick={() => setType(t.id)}
            className={`px-4 py-2.5 text-sm font-semibold border-b-2 transition-colors cursor-pointer ${
              type === t.id
                ? "border-[#1d4ed8] text-[#1d4ed8]"
                : "border-transparent text-slate-500 hover:text-slate-900"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {loading || !data ? (
        <LoadingState label="Generating report..." />
      ) : (
        <div className="space-y-5">
          {/* Summary Pills */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {Object.entries(data.summary).map(([key, val]) => (
              <Card key={key} className="p-4">
                <p className="text-xs font-medium text-slate-500 capitalize">
                  {key.replace(/([A-Z])/g, " $1")}
                </p>
                <p className="text-2xl font-bold text-[#1e3a8a] mt-1">
                  {key.toLowerCase().includes("amount") ||
                  key === "collected" ||
                  key === "pending"
                    ? formatCurrency(Number(val))
                    : key.toLowerCase().includes("rate") ||
                      key.toLowerCase().includes("average")
                    ? `${val}%`
                    : String(val)}
                </p>
              </Card>
            ))}
          </div>

          {/* Chart */}
          {data.chartData && data.chartData.length > 0 && (
            <Card className="p-5">
              <h2 className="text-base font-bold text-slate-900 mb-4 capitalize">
                {type} Visualization
              </h2>
              <div className="h-[260px]">
                {type === "fees" ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={data.chartData}
                        dataKey="value"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        innerRadius={65}
                        outerRadius={100}
                        label={(entry) => `${entry.name}: ${formatCurrency(entry.value)}`}
                      >
                        {data.chartData.map((_, i) => (
                          <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip formatter={(v: number) => formatCurrency(v)} />
                    </PieChart>
                  </ResponsiveContainer>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={data.chartData}
                      margin={{ top: 10, right: 16, left: -12, bottom: 0 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                      <XAxis dataKey="name" tick={{ fill: "#64748b", fontSize: 11 }} axisLine={false} tickLine={false} />
                      <YAxis tick={{ fill: "#94a3b8", fontSize: 11 }} axisLine={false} tickLine={false} />
                      <Tooltip contentStyle={{ borderRadius: "12px", border: "1px solid #e2e8f0", fontSize: "12px" }} />
                      <Bar
                        dataKey={
                          type === "enrollment"
                            ? "count"
                            : type === "attendance"
                            ? "rate"
                            : "average"
                        }
                        fill="#1d4ed8"
                        radius={[6, 6, 0, 0]}
                        maxBarSize={48}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </div>
            </Card>
          )}

          {/* Data Table */}
          <Card className="overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500 border-b border-slate-100">
                  <tr>
                    {type === "enrollment" && (
                      <>
                        <th className="text-left px-5 py-3">ID</th>
                        <th className="text-left px-5 py-3">Name</th>
                        <th className="text-left px-5 py-3">Class</th>
                        <th className="text-left px-5 py-3">Gender</th>
                        <th className="text-left px-5 py-3">Guardian</th>
                        <th className="text-left px-5 py-3">Admitted</th>
                        <th className="text-left px-5 py-3">Status</th>
                      </>
                    )}
                    {type === "teachers" && (
                      <>
                        <th className="text-left px-5 py-3">ID</th>
                        <th className="text-left px-5 py-3">Name</th>
                        <th className="text-left px-5 py-3">Qualification</th>
                        <th className="text-left px-5 py-3">Subject</th>
                        <th className="text-left px-5 py-3">Homeroom</th>
                        <th className="text-left px-5 py-3">Status</th>
                      </>
                    )}
                    {type === "attendance" && (
                      <>
                        <th className="text-left px-5 py-3">Class</th>
                        <th className="text-right px-5 py-3">Students</th>
                        <th className="text-right px-5 py-3">Present</th>
                        <th className="text-right px-5 py-3">Late</th>
                        <th className="text-right px-5 py-3">Absent</th>
                        <th className="text-right px-5 py-3">Rate</th>
                      </>
                    )}
                    {type === "examinations" && (
                      <>
                        <th className="text-left px-5 py-3">Subject</th>
                        <th className="text-right px-5 py-3">Entries</th>
                        <th className="text-right px-5 py-3">Avg Score</th>
                        <th className="text-right px-5 py-3">Pass Rate</th>
                        <th className="text-center px-5 py-3">Grade</th>
                      </>
                    )}
                    {type === "fees" && (
                      <>
                        <th className="text-left px-5 py-3">Student</th>
                        <th className="text-left px-5 py-3">Fee Title</th>
                        <th className="text-right px-5 py-3">Total</th>
                        <th className="text-right px-5 py-3">Paid</th>
                        <th className="text-right px-5 py-3">Pending</th>
                        <th className="text-left px-5 py-3">Due</th>
                        <th className="text-left px-5 py-3">Status</th>
                      </>
                    )}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data.rows.map((r, idx) => (
                    <tr key={String(r.id ?? r.classId ?? r.subject ?? idx)} className="hover:bg-slate-50/60">
                      {type === "enrollment" && (
                        <>
                          <td className="px-5 py-3"><Badge variant="blue">{String(r.studentCode)}</Badge></td>
                          <td className="px-5 py-3 font-semibold text-slate-900">{String(r.fullName)}</td>
                          <td className="px-5 py-3 text-slate-600">{String(r.className)}</td>
                          <td className="px-5 py-3 text-slate-500">{String(r.gender)}</td>
                          <td className="px-5 py-3 text-slate-600">{String(r.guardianName)}</td>
                          <td className="px-5 py-3 text-slate-500 text-xs">{formatDate(String(r.admissionDate))}</td>
                          <td className="px-5 py-3"><Badge variant={r.status === "ACTIVE" ? "green" : "slate"}>{String(r.status)}</Badge></td>
                        </>
                      )}
                      {type === "teachers" && (
                        <>
                          <td className="px-5 py-3"><Badge variant="purple">{String(r.teacherCode)}</Badge></td>
                          <td className="px-5 py-3 font-semibold text-slate-900">{String(r.fullName)}</td>
                          <td className="px-5 py-3 text-slate-600 text-xs">{String(r.qualification)}</td>
                          <td className="px-5 py-3 text-slate-700">{String(r.primarySubject)}</td>
                          <td className="px-5 py-3 text-slate-500">{String(r.homeroom)}</td>
                          <td className="px-5 py-3"><Badge variant={r.status === "ACTIVE" ? "green" : "slate"}>{String(r.status)}</Badge></td>
                        </>
                      )}
                      {type === "attendance" && (
                        <>
                          <td className="px-5 py-3 font-semibold text-slate-900">{String(r.className)}</td>
                          <td className="px-5 py-3 text-right">{String(r.students)}</td>
                          <td className="px-5 py-3 text-right text-emerald-700">{String(r.present)}</td>
                          <td className="px-5 py-3 text-right text-amber-600">{String(r.late)}</td>
                          <td className="px-5 py-3 text-right text-rose-600">{String(r.absent)}</td>
                          <td className="px-5 py-3 text-right font-bold text-[#1e3a8a]">{String(r.rate)}%</td>
                        </>
                      )}
                      {type === "examinations" && (
                        <>
                          <td className="px-5 py-3 font-semibold text-slate-900">{String(r.subject)}</td>
                          <td className="px-5 py-3 text-right">{String(r.entries)}</td>
                          <td className="px-5 py-3 text-right font-semibold text-[#1e3a8a]">{String(r.average)}%</td>
                          <td className="px-5 py-3 text-right text-emerald-700">{String(r.passRate)}%</td>
                          <td className="px-5 py-3 text-center"><Badge variant="blue">{String(r.grade)}</Badge></td>
                        </>
                      )}
                      {type === "fees" && (
                        <>
                          <td className="px-5 py-3 font-semibold text-slate-900">{String(r.studentName)}</td>
                          <td className="px-5 py-3 text-slate-600">{String(r.title)}</td>
                          <td className="px-5 py-3 text-right">{formatCurrency(Number(r.totalAmount))}</td>
                          <td className="px-5 py-3 text-right text-emerald-700">{formatCurrency(Number(r.paidAmount))}</td>
                          <td className="px-5 py-3 text-right text-rose-600 font-semibold">{formatCurrency(Number(r.pendingAmount))}</td>
                          <td className="px-5 py-3 text-xs text-slate-500">{formatDate(String(r.dueDate))}</td>
                          <td className="px-5 py-3">
                            <Badge variant={r.status === "PAID" ? "green" : r.status === "PARTIALLY_PAID" ? "amber" : "red"}>
                              {String(r.status).replace("_", " ")}
                            </Badge>
                          </td>
                        </>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}

export default function ReportsPage() {
  return (
    <Suspense fallback={<LoadingState label="Loading reports..." />}>
      <ReportsContent />
    </Suspense>
  );
}
