"use client";

import React, { useEffect, useState } from "react";
import { Award, Printer } from "lucide-react";
import { Badge, Button, Card, EmptyState, LoadingState, PageHeader, StatCard } from "@/components/ui/Primitives";
import { calculateGrade } from "@/lib/utils";

interface ResultRow {
  id: string;
  marksObtained: number;
  maxMarks: number;
  grade: string;
  remarks: string | null;
  examination: { name: string; term: string };
  subject: { name: string; code: string };
}

export default function StudentResultsPage() {
  const [results, setResults] = useState<ResultRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/exam-results")
      .then((r) => r.json())
      .then((d) => setResults(d.results || []))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingState label="Loading examination results..." />;

  const totalObtained = results.reduce((s, r) => s + r.marksObtained, 0);
  const totalMax = results.reduce((s, r) => s + r.maxMarks, 0);
  const pct = totalMax > 0 ? Math.round((totalObtained / totalMax) * 1000) / 10 : 0;

  return (
    <div className="space-y-5">
      <PageHeader
        title="My Examination Results"
        subtitle="Academic transcript across all graded examinations."
        actions={
          <Button variant="outline" onClick={() => window.print()} className="no-print">
            <Printer className="w-4 h-4" /> Print Report Card
          </Button>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard label="Overall Percentage" value={`${pct}%`} icon={<Award className="w-5 h-5" />} />
        <StatCard label="Overall Grade" value={totalMax > 0 ? calculateGrade(pct) : "—"} icon={<Award className="w-5 h-5" />} iconBg="bg-emerald-50 text-emerald-600" />
        <StatCard label="Total Marks" value={`${totalObtained} / ${totalMax}`} icon={<Award className="w-5 h-5" />} iconBg="bg-purple-50 text-purple-600" />
      </div>

      <Card className="overflow-hidden">
        {results.length === 0 ? (
          <EmptyState
            icon={<Award className="w-6 h-6" />}
            title="No examination results yet"
            description="Marks entered by your teachers will appear here."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500 border-b border-slate-100">
                <tr>
                  <th className="text-left px-6 py-3">Examination</th>
                  <th className="text-left px-6 py-3">Subject</th>
                  <th className="text-right px-6 py-3">Marks</th>
                  <th className="text-right px-6 py-3">Percentage</th>
                  <th className="text-center px-6 py-3">Grade</th>
                  <th className="text-left px-6 py-3">Remarks</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {results.map((r) => {
                  const p = r.maxMarks > 0 ? Math.round((r.marksObtained / r.maxMarks) * 100) : 0;
                  return (
                    <tr key={r.id}>
                      <td className="px-6 py-3 font-medium text-slate-900">
                        {r.examination.name} <span className="text-xs text-slate-400">({r.examination.term})</span>
                      </td>
                      <td className="px-6 py-3 text-slate-700">{r.subject.name}</td>
                      <td className="px-6 py-3 text-right font-semibold">{r.marksObtained} / {r.maxMarks}</td>
                      <td className="px-6 py-3 text-right">{p}%</td>
                      <td className="px-6 py-3 text-center">
                        <Badge variant={p >= 80 ? "green" : p >= 60 ? "blue" : p >= 40 ? "amber" : "red"}>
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
    </div>
  );
}
