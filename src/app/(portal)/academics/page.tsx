"use client";

import React, { Suspense, useCallback, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Plus, School, BookOpen, Link2, Trash2 } from "lucide-react";
import {
  Badge,
  Button,
  Card,
  ConfirmModal,
  FormField,
  Input,
  LoadingState,
  Modal,
  PageHeader,
  Select,
  Textarea,
} from "@/components/ui/Primitives";
import { useToast } from "@/components/ui/Toast";

interface TeacherOption {
  id: string;
  fullName: string;
  teacherCode: string;
}

interface SubjectRow {
  id: string;
  name: string;
  code: string;
  creditHours: number;
  description: string | null;
  _count: { classes: number };
}

interface ClassRow {
  id: string;
  name: string;
  section: string;
  gradeLevel: number;
  roomNumber: string | null;
  academicYear: string;
  capacity: number;
  teacherId: string | null;
  homeroomTeacher: { id: string; fullName: string } | null;
  subjects: Array<{
    id: string;
    subject: { id: string; name: string; code: string };
    teacher: { id: string; fullName: string } | null;
  }>;
  _count: { students: number; subjects: number };
}

function AcademicsContent() {
  const toast = useToast();
  const searchParams = useSearchParams();
  const initialTab =
    (searchParams.get("tab") as "classes" | "subjects" | "assignments") || "classes";

  const [tab, setTab] = useState<"classes" | "subjects" | "assignments">(initialTab);
  const [classes, setClasses] = useState<ClassRow[]>([]);
  const [subjects, setSubjects] = useState<SubjectRow[]>([]);
  const [teachers, setTeachers] = useState<TeacherOption[]>([]);
  const [loading, setLoading] = useState(true);

  // Class modal
  const [classModal, setClassModal] = useState(false);
  const [classForm, setClassForm] = useState({
    name: "",
    section: "A",
    gradeLevel: 10,
    roomNumber: "",
    academicYear: "2025-2026",
    capacity: 35,
    teacherId: "",
  });

  // Subject modal
  const [subjectModal, setSubjectModal] = useState(false);
  const [subjectForm, setSubjectForm] = useState({
    name: "",
    code: "",
    creditHours: 4,
    description: "",
  });

  // Assign modal
  const [assignModal, setAssignModal] = useState(false);
  const [assignForm, setAssignForm] = useState({
    classId: "",
    subjectId: "",
    teacherId: "",
  });

  const [deleteTarget, setDeleteTarget] = useState<{
    type: "class" | "subject" | "assignment";
    id: string;
    label: string;
  } | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [cRes, sRes, tRes] = await Promise.all([
        fetch("/api/classes"),
        fetch("/api/subjects"),
        fetch("/api/teachers"),
      ]);
      if (cRes.ok) {
        const d = await cRes.json();
        setClasses(d.classes || []);
      }
      if (sRes.ok) {
        const d = await sRes.json();
        setSubjects(d.subjects || []);
      }
      if (tRes.ok) {
        const d = await tRes.json();
        setTeachers(d.teachers || []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleCreateClass = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/classes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...classForm,
        teacherId: classForm.teacherId || null,
      }),
    });
    const d = await res.json();
    if (!res.ok) return toast.error(d.error || "Could not create class");
    toast.success("Class created");
    setClassModal(false);
    loadData();
  };

  const handleCreateSubject = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/subjects", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(subjectForm),
    });
    const d = await res.json();
    if (!res.ok) return toast.error(d.error || "Could not create subject");
    toast.success("Subject created");
    setSubjectModal(false);
    loadData();
  };

  const handleAssign = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/class-subjects", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...assignForm,
        teacherId: assignForm.teacherId || null,
      }),
    });
    const d = await res.json();
    if (!res.ok) return toast.error(d.error || "Assignment failed");
    toast.success("Subject assigned to class");
    setAssignModal(false);
    loadData();
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    const url =
      deleteTarget.type === "class"
        ? `/api/classes/${deleteTarget.id}`
        : deleteTarget.type === "subject"
        ? `/api/subjects/${deleteTarget.id}`
        : `/api/class-subjects?id=${deleteTarget.id}`;

    const res = await fetch(url, { method: "DELETE" });
    const d = await res.json().catch(() => ({}));
    if (!res.ok) {
      toast.error(d.error || "Could not delete");
    } else {
      toast.success("Deleted successfully");
      loadData();
    }
    setDeleteTarget(null);
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Academic Records"
        subtitle="Manage classes, subjects, credit hours, and teacher–subject assignments."
        actions={
          <div className="flex items-center gap-2">
            <Button variant="outline" onClick={() => setSubjectModal(true)}>
              <BookOpen className="w-4 h-4" />
              Add Subject
            </Button>
            <Button
              variant="secondary"
              onClick={() => {
                setAssignForm({
                  classId: classes[0]?.id || "",
                  subjectId: subjects[0]?.id || "",
                  teacherId: teachers[0]?.id || "",
                });
                setAssignModal(true);
              }}
            >
              <Link2 className="w-4 h-4" />
              Assign Subject
            </Button>
            <Button onClick={() => setClassModal(true)}>
              <Plus className="w-4 h-4" />
              Add Class
            </Button>
          </div>
        }
      />

      <div className="flex items-center gap-2 border-b border-slate-200">
        {(
          [
            ["classes", "Classes"],
            ["subjects", "Subjects"],
            ["assignments", "Subject Assignments"],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            onClick={() => setTab(key)}
            className={`px-4 py-2.5 text-sm font-semibold border-b-2 transition-colors cursor-pointer ${
              tab === key
                ? "border-[#1d4ed8] text-[#1d4ed8]"
                : "border-transparent text-slate-500 hover:text-slate-900"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {loading ? (
        <LoadingState label="Loading academic records..." />
      ) : tab === "classes" ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {classes.map((c) => (
            <Card key={c.id} className="p-5 flex flex-col justify-between">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-xl bg-blue-50 text-[#1d4ed8] flex items-center justify-center">
                      <School className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="font-bold text-slate-900">
                        {c.name} - Section {c.section}
                      </h3>
                      <p className="text-xs text-slate-500">
                        {c.roomNumber || "Room TBA"} · {c.academicYear}
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={() =>
                      setDeleteTarget({
                        type: "class",
                        id: c.id,
                        label: `${c.name} - ${c.section}`,
                      })
                    }
                    className="p-1 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                <div className="mt-4 space-y-1.5 text-xs text-slate-600">
                  <p>
                    Homeroom:{" "}
                    <strong className="text-slate-900">
                      {c.homeroomTeacher?.fullName || "Not assigned"}
                    </strong>
                  </p>
                  <p>
                    Enrollment:{" "}
                    <strong className="text-[#1e3a8a]">
                      {c._count.students} / {c.capacity}
                    </strong>{" "}
                    students
                  </p>
                </div>

                <div className="flex flex-wrap gap-1 mt-3">
                  {c.subjects.map((cs) => (
                    <Badge key={cs.id} variant="indigo">
                      {cs.subject.code}
                    </Badge>
                  ))}
                </div>
              </div>
            </Card>
          ))}
        </div>
      ) : tab === "subjects" ? (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500 border-b border-slate-100">
                <tr>
                  <th className="text-left px-6 py-3">Code</th>
                  <th className="text-left px-6 py-3">Subject Name</th>
                  <th className="text-left px-6 py-3">Credits</th>
                  <th className="text-left px-6 py-3">Assigned Classes</th>
                  <th className="text-left px-6 py-3">Description</th>
                  <th className="text-right px-6 py-3">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {subjects.map((s) => (
                  <tr key={s.id} className="hover:bg-slate-50/70">
                    <td className="px-6 py-3.5">
                      <Badge variant="indigo">{s.code}</Badge>
                    </td>
                    <td className="px-6 py-3.5 font-semibold text-slate-900">
                      {s.name}
                    </td>
                    <td className="px-6 py-3.5 text-slate-600">{s.creditHours}</td>
                    <td className="px-6 py-3.5 text-slate-600">{s._count.classes}</td>
                    <td className="px-6 py-3.5 text-xs text-slate-500 max-w-sm truncate">
                      {s.description || "—"}
                    </td>
                    <td className="px-6 py-3.5 text-right">
                      <button
                        onClick={() =>
                          setDeleteTarget({
                            type: "subject",
                            id: s.id,
                            label: s.name,
                          })
                        }
                        className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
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
                  <th className="text-left px-6 py-3">Class</th>
                  <th className="text-left px-6 py-3">Subject</th>
                  <th className="text-left px-6 py-3">Assigned Teacher</th>
                  <th className="text-right px-6 py-3">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {classes.flatMap((c) =>
                  c.subjects.map((cs) => (
                    <tr key={cs.id} className="hover:bg-slate-50/70">
                      <td className="px-6 py-3">
                        <Badge variant="blue">
                          {c.name} - {c.section}
                        </Badge>
                      </td>
                      <td className="px-6 py-3 font-semibold text-slate-900">
                        {cs.subject.name}{" "}
                        <span className="text-xs font-normal text-slate-400">
                          ({cs.subject.code})
                        </span>
                      </td>
                      <td className="px-6 py-3 text-slate-600">
                        {cs.teacher?.fullName || "Unassigned"}
                      </td>
                      <td className="px-6 py-3 text-right">
                        <button
                          onClick={() =>
                            setDeleteTarget({
                              type: "assignment",
                              id: cs.id,
                              label: `${cs.subject.name} from ${c.name}-${c.section}`,
                            })
                          }
                          className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* Add Class Modal */}
      <Modal open={classModal} onClose={() => setClassModal(false)} title="Create Class" size="sm">
        <form onSubmit={handleCreateClass} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <FormField label="Class Name" required>
              <Input
                required
                value={classForm.name}
                onChange={(e) => setClassForm({ ...classForm, name: e.target.value })}
                placeholder="Grade 12"
              />
            </FormField>
            <FormField label="Section" required>
              <Input
                required
                value={classForm.section}
                onChange={(e) => setClassForm({ ...classForm, section: e.target.value })}
                placeholder="B"
              />
            </FormField>
            <FormField label="Grade Level" required>
              <Input
                type="number"
                min={1}
                max={16}
                required
                value={classForm.gradeLevel}
                onChange={(e) =>
                  setClassForm({ ...classForm, gradeLevel: Number(e.target.value) })
                }
              />
            </FormField>
            <FormField label="Capacity" required>
              <Input
                type="number"
                min={1}
                max={200}
                required
                value={classForm.capacity}
                onChange={(e) =>
                  setClassForm({ ...classForm, capacity: Number(e.target.value) })
                }
              />
            </FormField>
          </div>
          <FormField label="Room Number">
            <Input
              value={classForm.roomNumber}
              onChange={(e) => setClassForm({ ...classForm, roomNumber: e.target.value })}
              placeholder="Room 402"
            />
          </FormField>
          <FormField label="Homeroom Teacher">
            <Select
              value={classForm.teacherId}
              onChange={(e) => setClassForm({ ...classForm, teacherId: e.target.value })}
            >
              <option value="">None</option>
              {teachers.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.fullName}
                </option>
              ))}
            </Select>
          </FormField>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setClassModal(false)}>
              Cancel
            </Button>
            <Button type="submit">Create Class</Button>
          </div>
        </form>
      </Modal>

      {/* Add Subject Modal */}
      <Modal open={subjectModal} onClose={() => setSubjectModal(false)} title="Create Subject" size="sm">
        <form onSubmit={handleCreateSubject} className="space-y-4">
          <FormField label="Subject Name" required>
            <Input
              required
              value={subjectForm.name}
              onChange={(e) => setSubjectForm({ ...subjectForm, name: e.target.value })}
              placeholder="Economics"
            />
          </FormField>
          <div className="grid grid-cols-2 gap-3">
            <FormField label="Subject Code" required>
              <Input
                required
                value={subjectForm.code}
                onChange={(e) => setSubjectForm({ ...subjectForm, code: e.target.value })}
                placeholder="ECO-108"
              />
            </FormField>
            <FormField label="Credit Hours" required>
              <Input
                type="number"
                min={1}
                max={20}
                required
                value={subjectForm.creditHours}
                onChange={(e) =>
                  setSubjectForm({ ...subjectForm, creditHours: Number(e.target.value) })
                }
              />
            </FormField>
          </div>
          <FormField label="Description">
            <Textarea
              value={subjectForm.description}
              onChange={(e) =>
                setSubjectForm({ ...subjectForm, description: e.target.value })
              }
            />
          </FormField>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setSubjectModal(false)}>
              Cancel
            </Button>
            <Button type="submit">Create Subject</Button>
          </div>
        </form>
      </Modal>

      {/* Assign Subject Modal */}
      <Modal
        open={assignModal}
        onClose={() => setAssignModal(false)}
        title="Assign Subject & Teacher to Class"
        size="sm"
      >
        <form onSubmit={handleAssign} className="space-y-4">
          <FormField label="Class" required>
            <Select
              required
              value={assignForm.classId}
              onChange={(e) => setAssignForm({ ...assignForm, classId: e.target.value })}
            >
              {classes.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} - {c.section}
                </option>
              ))}
            </Select>
          </FormField>
          <FormField label="Subject" required>
            <Select
              required
              value={assignForm.subjectId}
              onChange={(e) => setAssignForm({ ...assignForm, subjectId: e.target.value })}
            >
              {subjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({s.code})
                </option>
              ))}
            </Select>
          </FormField>
          <FormField label="Assigned Teacher">
            <Select
              value={assignForm.teacherId}
              onChange={(e) => setAssignForm({ ...assignForm, teacherId: e.target.value })}
            >
              <option value="">Unassigned</option>
              {teachers.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.fullName}
                </option>
              ))}
            </Select>
          </FormField>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setAssignModal(false)}>
              Cancel
            </Button>
            <Button type="submit">Save Assignment</Button>
          </div>
        </form>
      </Modal>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        title="Confirm Removal"
        description={`Remove "${deleteTarget?.label}"?`}
      />
    </div>
  );
}

export default function AcademicsPage() {
  return (
    <Suspense fallback={<LoadingState label="Loading academic records..." />}>
      <AcademicsContent />
    </Suspense>
  );
}
