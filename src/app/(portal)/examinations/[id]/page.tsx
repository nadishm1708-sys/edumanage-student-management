"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, Save, Plus, Trash2 } from "lucide-react";
import {
  Badge,
  Button,
  Card,
  FormField,
  Input,
  LoadingState,
  Modal,
  Select,
} from "@/components/ui/Primitives";
import { calculateGrade, formatDate } from "@/lib/utils";
import { useToast } from "@/components/ui/Toast";

interface ExamDetail {
  id: string;
  name: string;
  term: string;
  academicYear: string;
  startDate: string;
  endDate: string;
  status: string;
  class: {
    id: string;
    name: string;
    section: string;
    students: Array<{ id: string; studentCode: string; fullName: string }>;
  };
  examSubjects: Array<{
    id: string;
    subjectId: string;
    maxMarks: number;
    passingMarks: number;
    subject: { id: string; name: string; code: string };
  }>;
  results: Array<{
    studentId: string;
    subjectId: string;
    marksObtained: number;
    maxMarks: number;
    grade: string;
    remarks: string | null;
  }>;
}

interface StudentSummary {
  studentId: string;
  studentCode: string;
  fullName: string;
  subjectsCount: number;
  totalObtained: number;
  totalMax: number;
  percentage: number;
  grade: string;
  bySubject: Record<
    string,
    { marksObtained: number; maxMarks: number; grade: string; remarks: string | null }
  >;
}

export default function ExamDetailPage() {
  const { id } = useParams<{ id: string }>();
  const toast = useToast();

  const [tab, setTab] = useState<"marks" | "results">("marks");
  const [exam, setExam] = useState<ExamDetail | null>(null);
  const [summaries, setSummaries] = useState<StudentSummary[]>([]);
  const [allSubjects, setAllSubjects] = useState<
    Array<{ id: string; name: string; code: string }>
  >([]);
  const [loading, setLoading] = useState(true);

  const [selectedSubjectId, setSelectedSubjectId] = useState("");
  const [marksDraft, setMarksDraft] = useState<
    Record<string, { marks: string; remarks: string }>
  >({});
  const [saving, setSaving] = useState(false);

  const [addSubOpen, setAddSubOpen] = useState(false);
  const [newSubId, setNewSubId] = useState("");
  const [newMaxMarks, setNewMaxMarks] = useState(100);

  const loadExam = useCallback(async () => {
    setLoading(true);
    try {
      const [exRes, subRes] = await Promise.all([
        fetch(`/api/examinations/${id}`),
        fetch("/api/subjects"),
      ]);
      if (!exRes.ok) throw new Error("Failed");
      const data = await exRes.json();
      setExam(data.examination);
      setSummaries(data.studentSummaries || []);
      if (subRes.ok) {
        const s = await subRes.json();
        setAllSubjects(s.subjects || []);
      }

      const firstSub = data.examination.examSubjects[0]?.subjectId || "";
      setSelectedSubjectId((prev) => prev || firstSub);
    } catch {
      toast.error("Could not load examination details");
    } finally {
      setLoading(false);
    }
  }, [id, toast]);

  useEffect(() => {
    loadExam();
  }, [loadExam]);

  useEffect(() => {
    if (!exam || !selectedSubjectId) return;
    const draft: Record<string, { marks: string; remarks: string }> = {};
    for (const s of exam.class.students) {
      const existing = exam.results.find(
        (r) => r.studentId === s.id && r.subjectId === selectedSubjectId
      );
      draft[s.id] = {
        marks: existing ? String(existing.marksObtained) : "",
        remarks: existing?.remarks || "",
      };
    }
    setMarksDraft(draft);
  }, [exam, selectedSubjectId]);

  const currentExamSubject = exam?.examSubjects.find(
    (es) => es.subjectId === selectedSubjectId
  );

  const handleSaveMarks = async () => {
    if (!exam || !selectedSubjectId || !currentExamSubject) return;
    const rows = exam.class.students
      .map((s) => {
        const d = marksDraft[s.id];
        if (!d || d.marks.trim() === "") return null;
        return {
          studentId: s.id,
          marksObtained: Number(d.marks),
          remarks: d.remarks.trim() || null,
        };
      })
      .filter(Boolean) as Array<{
      studentId: string;
      marksObtained: number;
      remarks: string | null;
    }>;

    if (rows.length === 0) {
      toast.error("Enter marks for at least one student before saving.");
      return;
    }

    setSaving(true);
    try {
      const res = await fetch("/api/exam-results", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          examinationId: exam.id,
          subjectId: selectedSubjectId,
          maxMarks: currentExamSubject.maxMarks,
          results: rows,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Failed to save marks");
        return;
      }
      toast.success(data.message || "Marks saved successfully");
      loadExam();
    } finally {
      setSaving(false);
    }
  };

  const handleAddSubject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSubId) return;
    const res = await fetch(`/api/examinations/${id}/subjects`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        subjectId: newSubId,
        maxMarks: Number(newMaxMarks),
        passingMarks: Math.round(Number(newMaxMarks) * 0.4),
      }),
    });
    if (!res.ok) {
      toast.error("Could not add subject");
      return;
    }
    toast.success("Subject added to examination");
    setAddSubOpen(false);
    setSelectedSubjectId(newSubId);
    loadExam();
  };

  const handleRemoveSubject = async (subjectId: string) => {
    const res = await fetch(`/api/examinations/${id}/subjects?subjectId=${subjectId}`, {
      method: "DELETE",
    });
    if (res.ok) {
      toast.success("Subject removed");
      loadExam();
    }
  };

  if (loading) return <LoadingState label="Loading examination..." />;
  if (!exam) return null;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/examinations"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-[#1d4ed8]"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Examinations
        </Link>
        <Button variant="outline" size="sm" onClick={() => setAddSubOpen(true)}>
          <Plus className="w-4 h-4" />
          Add Subject
        </Button>
      </div>

      <Card className="p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <Badge variant="blue">
                {exam.class.name} - {exam.class.section}
              </Badge>
              <Badge variant={exam.status === "COMPLETED" ? "green" : "amber"}>
                {exam.status}
              </Badge>
            </div>
            <h1 className="text-2xl font-bold text-slate-900">{exam.name}</h1>
            <p className="text-sm text-slate-500 mt-1">
              {exam.term} · {formatDate(exam.startDate)} – {formatDate(exam.endDate)} ·{" "}
              {exam.class.students.length} students enrolled
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {exam.examSubjects.map((es) => (
              <div
                key={es.subjectId}
                className="inline-flex items-center gap-1.5 bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1 text-xs"
              >
                <span className="font-semibold text-slate-800">{es.subject.code}</span>
                <span className="text-slate-400">/{es.maxMarks}</span>
                <button
                  onClick={() => handleRemoveSubject(es.subjectId)}
                  className="text-slate-400 hover:text-red-500 ml-0.5 cursor-pointer"
                  title="Remove subject"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              </div>
            ))}
          </div>
        </div>
      </Card>

      {/* Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-200">
        <button
          onClick={() => setTab("marks")}
          className={`px-4 py-2.5 text-sm font-semibold border-b-2 transition-colors cursor-pointer ${
            tab === "marks"
              ? "border-[#1d4ed8] text-[#1d4ed8]"
              : "border-transparent text-slate-500 hover:text-slate-900"
          }`}
        >
          Enter / Update Marks
        </button>
        <button
          onClick={() => setTab("results")}
          className={`px-4 py-2.5 text-sm font-semibold border-b-2 transition-colors cursor-pointer ${
            tab === "results"
              ? "border-[#1d4ed8] text-[#1d4ed8]"
              : "border-transparent text-slate-500 hover:text-slate-900"
          }`}
        >
          Complete Results Sheet
        </button>
      </div>

      {tab === "marks" ? (
        <Card className="overflow-hidden">
          <div className="p-4 border-b border-slate-100 flex flex-wrap items-end justify-between gap-4 bg-slate-50/50">
            <div className="flex flex-wrap items-end gap-4">
              <div className="w-64">
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Select Subject
                </label>
                <Select
                  value={selectedSubjectId}
                  onChange={(e) => setSelectedSubjectId(e.target.value)}
                >
                  {exam.examSubjects.map((es) => (
                    <option key={es.subjectId} value={es.subjectId}>
                      {es.subject.name} (Max: {es.maxMarks})
                    </option>
                  ))}
                </Select>
              </div>
              {currentExamSubject && (
                <p className="text-xs text-slate-500 pb-2">
                  Max Marks: <strong>{currentExamSubject.maxMarks}</strong> · Passing:{" "}
                  <strong>{currentExamSubject.passingMarks}</strong>
                </p>
              )}
            </div>
            <Button onClick={handleSaveMarks} loading={saving}>
              <Save className="w-4 h-4" />
              Save Subject Marks
            </Button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500 border-b border-slate-100">
                <tr>
                  <th className="text-left px-6 py-3">Student ID</th>
                  <th className="text-left px-6 py-3">Student Name</th>
                  <th className="text-left px-6 py-3">
                    Marks (/{currentExamSubject?.maxMarks ?? 100})
                  </th>
                  <th className="text-left px-6 py-3">Auto Grade</th>
                  <th className="text-left px-6 py-3">Remarks</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {exam.class.students.map((s) => {
                  const draft = marksDraft[s.id] ?? { marks: "", remarks: "" };
                  const num = draft.marks === "" ? NaN : Number(draft.marks);
                  const max = currentExamSubject?.maxMarks ?? 100;
                  const pct = !Number.isNaN(num) && max > 0 ? (num / max) * 100 : null;
                  const grade = pct !== null ? calculateGrade(pct) : "—";
                  return (
                    <tr key={s.id} className="hover:bg-slate-50/50">
                      <td className="px-6 py-3">
                        <Badge variant="blue">{s.studentCode}</Badge>
                      </td>
                      <td className="px-6 py-3 font-semibold text-slate-900">
                        {s.fullName}
                      </td>
                      <td className="px-6 py-3">
                        <Input
                          type="number"
                          min={0}
                          max={max}
                          step="0.5"
                          value={draft.marks}
                          onChange={(e) =>
                            setMarksDraft((prev) => ({
                              ...prev,
                              [s.id]: { ...draft, marks: e.target.value },
                            }))
                          }
                          placeholder={`0–${max}`}
                          className="w-28 py-1.5"
                        />
                      </td>
                      <td className="px-6 py-3">
                        {pct !== null ? (
                          <Badge
                            variant={
                              pct >= 80
                                ? "green"
                                : pct >= 60
                                ? "blue"
                                : pct >= 40
                                ? "amber"
                                : "red"
                            }
                          >
                            {grade} ({Math.round(pct)}%)
                          </Badge>
                        ) : (
                          <span className="text-xs text-slate-400">—</span>
                        )}
                      </td>
                      <td className="px-6 py-3">
                        <Input
                          value={draft.remarks}
                          onChange={(e) =>
                            setMarksDraft((prev) => ({
                              ...prev,
                              [s.id]: { ...draft, remarks: e.target.value },
                            }))
                          }
                          placeholder="Optional remarks..."
                          className="max-w-xs py-1.5 text-xs"
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500 border-b border-slate-100">
                <tr>
                  <th className="text-left px-5 py-3">Student</th>
                  {exam.examSubjects.map((es) => (
                    <th key={es.subjectId} className="text-center px-4 py-3">
                      {es.subject.code}
                      <div className="text-[10px] font-normal text-slate-400">
                        /{es.maxMarks}
                      </div>
                    </th>
                  ))}
                  <th className="text-center px-4 py-3">Total</th>
                  <th className="text-center px-4 py-3">%</th>
                  <th className="text-center px-5 py-3">Grade</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {summaries.map((sum) => (
                  <tr key={sum.studentId} className="hover:bg-slate-50/50">
                    <td className="px-5 py-3">
                      <Link
                        href={`/students/${sum.studentId}`}
                        className="font-semibold text-slate-900 hover:text-[#1d4ed8]"
                      >
                        {sum.fullName}
                      </Link>
                      <p className="text-xs text-slate-400">{sum.studentCode}</p>
                    </td>
                    {exam.examSubjects.map((es) => {
                      const entry = sum.bySubject[es.subjectId];
                      return (
                        <td
                          key={es.subjectId}
                          className="px-4 py-3 text-center text-slate-700"
                        >
                          {entry ? (
                            <span className="font-medium">{entry.marksObtained}</span>
                          ) : (
                            <span className="text-slate-300">—</span>
                          )}
                        </td>
                      );
                    })}
                    <td className="px-4 py-3 text-center font-semibold text-slate-900">
                      {sum.totalMax > 0
                        ? `${sum.totalObtained}/${sum.totalMax}`
                        : "—"}
                    </td>
                    <td className="px-4 py-3 text-center font-semibold text-[#1e3a8a]">
                      {sum.totalMax > 0 ? `${sum.percentage}%` : "—"}
                    </td>
                    <td className="px-5 py-3 text-center">
                      {sum.grade !== "—" ? (
                        <Badge
                          variant={
                            sum.percentage >= 80
                              ? "green"
                              : sum.percentage >= 60
                              ? "blue"
                              : sum.percentage >= 40
                              ? "amber"
                              : "red"
                          }
                        >
                          {sum.grade}
                        </Badge>
                      ) : (
                        "—"
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      <Modal
        open={addSubOpen}
        onClose={() => setAddSubOpen(false)}
        title="Add Subject to Examination"
        size="sm"
      >
        <form onSubmit={handleAddSubject} className="space-y-4">
          <FormField label="Subject" required>
            <Select
              required
              value={newSubId}
              onChange={(e) => setNewSubId(e.target.value)}
            >
              <option value="">Choose subject...</option>
              {allSubjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({s.code})
                </option>
              ))}
            </Select>
          </FormField>
          <FormField label="Maximum Marks" required>
            <Input
              type="number"
              min={10}
              max={1000}
              required
              value={newMaxMarks}
              onChange={(e) => setNewMaxMarks(Number(e.target.value))}
            />
          </FormField>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setAddSubOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">Add Subject</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
