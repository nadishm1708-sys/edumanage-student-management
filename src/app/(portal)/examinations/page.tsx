"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Plus,
  FileSpreadsheet,
  ArrowRight,
  Trash2,
  Calendar,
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
  Textarea,
} from "@/components/ui/Primitives";
import { formatDate } from "@/lib/utils";
import { useToast } from "@/components/ui/Toast";

interface ClassOption {
  id: string;
  name: string;
  section: string;
}

interface SubjectOption {
  id: string;
  name: string;
  code: string;
}

interface ExamRow {
  id: string;
  name: string;
  term: string;
  academicYear: string;
  startDate: string;
  endDate: string;
  status: "SCHEDULED" | "ONGOING" | "COMPLETED";
  description: string | null;
  class: { id: string; name: string; section: string; _count: { students: number } };
  examSubjects: Array<{ subject: SubjectOption; maxMarks: number }>;
  _count: { results: number };
}

export default function ExaminationsPage() {
  const toast = useToast();
  const [role, setRole] = useState<"ADMIN" | "TEACHER" | "STUDENT">("TEACHER");
  const [exams, setExams] = useState<ExamRow[]>([]);
  const [classes, setClasses] = useState<ClassOption[]>([]);
  const [subjects, setSubjects] = useState<SubjectOption[]>([]);
  const [classFilter, setClassFilter] = useState("");
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    name: "",
    term: "Term 2",
    academicYear: "2025-2026",
    classId: "",
    startDate: new Date().toISOString().slice(0, 10),
    endDate: new Date().toISOString().slice(0, 10),
    status: "SCHEDULED" as "SCHEDULED" | "ONGOING" | "COMPLETED",
    description: "",
    selectedSubjectIds: [] as string[],
    defaultMaxMarks: 100,
  });

  const [deleteTarget, setDeleteTarget] = useState<ExamRow | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const qs = classFilter ? `?classId=${classFilter}` : "";
      const [meRes, exRes, clsRes, subRes] = await Promise.all([
        fetch("/api/auth/me"),
        fetch(`/api/examinations${qs}`),
        fetch("/api/classes"),
        fetch("/api/subjects"),
      ]);
      if (meRes.ok) {
        const me = await meRes.json();
        setRole(me.user.role);
      }
      if (exRes.ok) {
        const d = await exRes.json();
        setExams(d.examinations || []);
      }
      if (clsRes.ok) {
        const c = await clsRes.json();
        setClasses(c.classes || []);
      }
      if (subRes.ok) {
        const s = await subRes.json();
        setSubjects(s.subjects || []);
      }
    } finally {
      setLoading(false);
    }
  }, [classFilter]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const toggleSubject = (subjectId: string) => {
    setForm((prev) => ({
      ...prev,
      selectedSubjectIds: prev.selectedSubjectIds.includes(subjectId)
        ? prev.selectedSubjectIds.filter((id) => id !== subjectId)
        : [...prev.selectedSubjectIds, subjectId],
    }));
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/examinations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: form.name,
          term: form.term,
          academicYear: form.academicYear,
          classId: form.classId,
          startDate: form.startDate,
          endDate: form.endDate,
          status: form.status,
          description: form.description,
          subjects: form.selectedSubjectIds.map((subjectId) => ({
            subjectId,
            maxMarks: Number(form.defaultMaxMarks) || 100,
            passingMarks: Math.round((Number(form.defaultMaxMarks) || 100) * 0.4),
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Could not create examination");
        return;
      }
      toast.success("Examination created successfully");
      setModalOpen(false);
      loadData();
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/examinations/${deleteTarget.id}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        const d = await res.json();
        toast.error(d.error || "Could not delete examination");
        return;
      }
      toast.success("Examination deleted");
      setDeleteTarget(null);
      loadData();
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Examination Management"
        subtitle="Create examinations, configure subjects & max marks, enter marks, and calculate grades."
        actions={
          <Button
            onClick={() => {
              setForm((prev) => ({
                ...prev,
                classId: classes[0]?.id || "",
                selectedSubjectIds: subjects.slice(0, 4).map((s) => s.id),
              }));
              setModalOpen(true);
            }}
          >
            <Plus className="w-4 h-4" />
            Create Examination
          </Button>
        }
      />

      <Card className="p-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="w-60">
            <Select
              value={classFilter}
              onChange={(e) => setClassFilter(e.target.value)}
            >
              <option value="">All Classes</option>
              {classes.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} - {c.section}
                </option>
              ))}
            </Select>
          </div>
        </div>
      </Card>

      {loading ? (
        <LoadingState label="Loading examinations..." />
      ) : exams.length === 0 ? (
        <Card>
          <EmptyState
            icon={<FileSpreadsheet className="w-6 h-6" />}
            title="No examinations scheduled"
            description="Create your first examination to start adding subjects and entering student marks."
            action={
              <Button onClick={() => setModalOpen(true)}>
                <Plus className="w-4 h-4" /> Create Examination
              </Button>
            }
          />
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {exams.map((exam) => (
            <Card key={exam.id} className="p-5 flex flex-col justify-between">
              <div>
                <div className="flex items-start justify-between gap-2 mb-2">
                  <Badge variant="blue">
                    {exam.class.name} - {exam.class.section}
                  </Badge>
                  <Badge
                    variant={
                      exam.status === "COMPLETED"
                        ? "green"
                        : exam.status === "ONGOING"
                        ? "amber"
                        : "slate"
                    }
                  >
                    {exam.status}
                  </Badge>
                </div>
                <h3 className="text-base font-bold text-slate-900 mt-1">
                  {exam.name}
                </h3>
                <p className="text-xs text-slate-500 flex items-center gap-1.5 mt-1">
                  <Calendar className="w-3.5 h-3.5 text-slate-400" />
                  {formatDate(exam.startDate)} – {formatDate(exam.endDate)} · {exam.term}
                </p>

                <div className="flex flex-wrap gap-1.5 mt-3">
                  {exam.examSubjects.map((es) => (
                    <Badge key={es.subject.id} variant="indigo">
                      {es.subject.code} ({es.maxMarks})
                    </Badge>
                  ))}
                </div>
              </div>

              <div className="mt-5 pt-3 border-t border-slate-100 flex items-center justify-between">
                <span className="text-xs text-slate-500">
                  {exam._count.results} marks entered
                </span>
                <div className="flex items-center gap-2">
                  {role === "ADMIN" && (
                    <button
                      onClick={() => setDeleteTarget(exam)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 cursor-pointer"
                      title="Delete examination"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                  <Link
                    href={`/examinations/${exam.id}`}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#1d4ed8] hover:underline"
                  >
                    Manage Marks <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Create New Examination"
        subtitle="Configure exam schedule, target class, and included subjects."
        size="lg"
      >
        <form onSubmit={handleCreate} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormField label="Examination Name" required>
              <Input
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Final Semester Examination"
              />
            </FormField>
            <FormField label="Term" required>
              <Input
                required
                value={form.term}
                onChange={(e) => setForm({ ...form, term: e.target.value })}
                placeholder="Term 2"
              />
            </FormField>
            <FormField label="Class" required>
              <Select
                required
                value={form.classId}
                onChange={(e) => setForm({ ...form, classId: e.target.value })}
              >
                <option value="">Select class...</option>
                {classes.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} - {c.section}
                  </option>
                ))}
              </Select>
            </FormField>
            <FormField label="Status" required>
              <Select
                value={form.status}
                onChange={(e) =>
                  setForm({
                    ...form,
                    status: e.target.value as "SCHEDULED" | "ONGOING" | "COMPLETED",
                  })
                }
              >
                <option value="SCHEDULED">Scheduled</option>
                <option value="ONGOING">Ongoing</option>
                <option value="COMPLETED">Completed</option>
              </Select>
            </FormField>
            <FormField label="Start Date" required>
              <Input
                type="date"
                required
                value={form.startDate}
                onChange={(e) => setForm({ ...form, startDate: e.target.value })}
              />
            </FormField>
            <FormField label="End Date" required>
              <Input
                type="date"
                required
                value={form.endDate}
                onChange={(e) => setForm({ ...form, endDate: e.target.value })}
              />
            </FormField>
          </div>

          <FormField label="Default Maximum Marks per Subject" required>
            <Input
              type="number"
              min={10}
              max={1000}
              value={form.defaultMaxMarks}
              onChange={(e) =>
                setForm({ ...form, defaultMaxMarks: Number(e.target.value) })
              }
            />
          </FormField>

          <FormField label="Include Subjects">
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {subjects.map((sub) => {
                const checked = form.selectedSubjectIds.includes(sub.id);
                return (
                  <label
                    key={sub.id}
                    className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-medium cursor-pointer transition-colors ${
                      checked
                        ? "border-[#1d4ed8] bg-blue-50 text-[#1e3a8a]"
                        : "border-slate-200 hover:bg-slate-50 text-slate-700"
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleSubject(sub.id)}
                    />
                    <span className="truncate">{sub.name}</span>
                  </label>
                );
              })}
            </div>
          </FormField>

          <FormField label="Description">
            <Textarea
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Optional examination notes or instructions..."
            />
          </FormField>

          <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100">
            <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={saving}>
              Create Examination
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        loading={deleting}
        title="Delete Examination"
        description={`Delete "${deleteTarget?.name}" and all recorded marks for this examination?`}
      />
    </div>
  );
}
