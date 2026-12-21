"use client";

import React, { useEffect, useState } from "react";
import { CalendarCheck, CheckCircle2, Clock, XCircle } from "lucide-react";
import { Badge, Card, EmptyState, LoadingState, PageHeader, StatCard } from "@/components/ui/Primitives";
import { formatDate } from "@/lib/utils";

interface AttRecord {
  id: string;
  date: string;
  status: "PRESENT" | "LATE" | "ABSENT";
  remarks: string | null;
  class: { name: string; section: string };
}

export default function StudentAttendancePage() {
  const [records, setRecords] = useState<AttRecord[]>([]);
  const [summary, setSummary] = useState({ total: 0, present: 0, late: 0, absent: 0, rate: 0 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/attendance")
      .then((r) => r.json())
      .then((d) => {
        setRecords(d.records || []);
        if (d.summary) setSummary(d.summary);
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingState label="Loading attendance records..." />;

  return (
    <div className="space-y-5">
      <PageHeader title="My Attendance" subtitle="Your daily attendance log and overall attendance rate." />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Attendance Rate" value={`${summary.rate}%`} icon={<CalendarCheck className="w-5 h-5" />} />
        <StatCard label="Present" value={summary.present} icon={<CheckCircle2 className="w-5 h-5" />} iconBg="bg-emerald-50 text-emerald-600" />
        <StatCard label="Late" value={summary.late} icon={<Clock className="w-5 h-5" />} iconBg="bg-amber-50 text-amber-600" />
        <StatCard label="Absent" value={summary.absent} icon={<XCircle className="w-5 h-5" />} iconBg="bg-rose-50 text-rose-600" />
      </div>

      <Card className="overflow-hidden">
        {records.length === 0 ? (
          <EmptyState
            icon={<CalendarCheck className="w-6 h-6" />}
            title="No attendance records yet"
            description="Your daily attendance entries will appear here."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500 border-b border-slate-100">
                <tr>
                  <th className="text-left px-6 py-3">Date</th>
                  <th className="text-left px-6 py-3">Class</th>
                  <th className="text-left px-6 py-3">Status</th>
                  <th className="text-left px-6 py-3">Remarks</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {records.map((r) => (
                  <tr key={r.id}>
                    <td className="px-6 py-3 font-medium text-slate-900">{formatDate(r.date)}</td>
                    <td className="px-6 py-3 text-slate-600">{r.class.name} - {r.class.section}</td>
                    <td className="px-6 py-3">
                      <Badge variant={r.status === "PRESENT" ? "green" : r.status === "LATE" ? "amber" : "red"}>
                        {r.status}
                      </Badge>
                    </td>
                    <td className="px-6 py-3 text-xs text-slate-500">{r.remarks || "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
