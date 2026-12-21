"use client";

import React, { Suspense, useCallback, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  Plus,
  Search,
  Pencil,
  Trash2,
  GraduationCap,
  Download,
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
} from "@/components/ui/Primitives";
import { getInitials, toDateInputValue } from "@/lib/utils";
import { useToast } from "@/components/ui/Toast";

interface ClassOption {
  id: string;
  name: string;
  section: string;
}

interface TeacherRow {
  id: string;
  teacherCode: string;
  fullName: string;
  email: string;
  phone: string;
  qualification: string;
  primarySubject: string;
  joiningDate: string;
  status: "ACTIVE" | "INACTIVE";
  homeroomClasses: ClassOption[];
  classAssignments: Array<{
    id: string;
    class: ClassOption;
    subject: { id: string; name: string; code: string };
  }>;
}

const emptyForm = {
  teacherCode: "",
  fullName: "",
  email: "",
  phone: "",
  qualification: "",
  primarySubject: "",
  joiningDate: new Date().toISOString().slice(0, 10),
  status: "ACTIVE" as "ACTIVE" | "INACTIVE",
  homeroomClassId: "",
  createAccount: true,
  password: "",
};

function TeachersContent() {
  const toast = useToast();
  const searchParams = useSearchParams();

  const [teachers, setTeachers] = useState<TeacherRow[]>([]);
  const [classes, setClasses] = useState<ClassOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<TeacherRow | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<TeacherRow | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams();
      if (search.trim()) qs.set("search", search.trim());
      if (statusFilter) qs.set("status", statusFilter);

      const [tRes, cRes] = await Promise.all([
        fetch(`/api/teachers?${qs.toString()}`),
        fetch("/api/classes"),
      ]);
      if (tRes.ok) {
        const d = await tRes.json();
        setTeachers(d.teachers);
      }
      if (cRes.ok) {
        const d = await cRes.json();
        setClasses(d.classes);
      }
    } catch {
      toast.error("Failed to load teachers");
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter, toast]);

  useEffect(() => {
    const t = setTimeout(loadData, 200);
    return () => clearTimeout(t);
  }, [loadData]);

  useEffect(() => {
    if (searchParams.get("add") === "1") {
      openCreate();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  const openCreate = () => {
    setEditing(null);
    setForm({
      ...emptyForm,
      teacherCode: `TCH-${String(teachers.length + 101).padStart(3, "0")}`,
    });
    setModalOpen(true);
  };

  const openEdit = (t: TeacherRow) => {
    setEditing(t);
    setForm({
      teacherCode: t.teacherCode,
      fullName: t.fullName,
      email: t.email,
      phone: t.phone,
      qualification: t.qualification,
      primarySubject: t.primarySubject,
      joiningDate: toDateInputValue(t.joiningDate),
      status: t.status,
      homeroomClassId: t.homeroomClasses[0]?.id || "",
      createAccount: false,
      password: "",
    });
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const url = editing ? `/api/teachers/${editing.id}` : "/api/teachers";
      const method = editing ? "PUT" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          homeroomClassId: form.homeroomClassId || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Could not save teacher");
        return;
      }
      toast.success(editing ? "Teacher updated" : "Teacher added successfully");
      setModalOpen(false);
      loadData();
    } catch {
      toast.error("Network error");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/teachers/${deleteTarget.id}`, { method: "DELETE" });
      if (!res.ok) {
        const d = await res.json();
        toast.error(d.error || "Could not delete teacher");
        return;
      }
      toast.success("Teacher removed");
      setDeleteTarget(null);
      loadData();
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Teacher Management"
        subtitle={`${teachers.length} faculty member${teachers.length === 1 ? "" : "s"}`}
        actions={
          <>
            <Button
              variant="outline"
              onClick={() => {
                window.location.href = "/api/reports?type=teachers&format=csv";
              }}
            >
              <Download className="w-4 h-4" />
              Export CSV
            </Button>
            <Button onClick={openCreate}>
              <Plus className="w-4 h-4" />
              Add Teacher
            </Button>
          </>
        }
      />

      <Card className="p-4">
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
          <div className="sm:col-span-9 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <Input
              placeholder="Search teachers by name, ID, email, or subject..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9"
            />
          </div>
          <div className="sm:col-span-3">
            <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
              <option value="">All Statuses</option>
              <option value="ACTIVE">Active</option>
              <option value="INACTIVE">Inactive</option>
            </Select>
          </div>
        </div>
      </Card>

      <Card className="overflow-hidden">
        {loading ? (
          <LoadingState label="Loading teachers..." />
        ) : teachers.length === 0 ? (
          <EmptyState
            icon={<GraduationCap className="w-6 h-6" />}
            title="No teachers found"
            description="Add faculty members and assign them to classes and subjects."
            action={
              <Button onClick={openCreate}>
                <Plus className="w-4 h-4" /> Add Teacher
              </Button>
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50/80 text-xs font-semibold uppercase tracking-wider text-slate-500 border-b border-slate-100">
                <tr>
                  <th className="text-left px-5 py-3.5">Teacher ID</th>
                  <th className="text-left px-5 py-3.5">Faculty Member</th>
                  <th className="text-left px-5 py-3.5">Qualification</th>
                  <th className="text-left px-5 py-3.5">Subject</th>
                  <th className="text-left px-5 py-3.5">Assigned Classes</th>
                  <th className="text-left px-5 py-3.5">Status</th>
                  <th className="text-right px-5 py-3.5">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {teachers.map((t) => (
                  <tr key={t.id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3.5">
                      <Badge variant="purple">{t.teacherCode}</Badge>
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-full bg-purple-50 text-purple-700 text-xs font-semibold flex items-center justify-center shrink-0">
                          {getInitials(t.fullName)}
                        </div>
                        <div>
                          <p className="font-semibold text-slate-900">{t.fullName}</p>
                          <p className="text-xs text-slate-400">
                            {t.email} · {t.phone}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-3.5 text-slate-600 text-xs">{t.qualification}</td>
                    <td className="px-5 py-3.5">
                      <Badge variant="indigo">{t.primarySubject}</Badge>
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="flex flex-wrap gap-1">
                        {t.homeroomClasses.map((c) => (
                          <Badge key={c.id} variant="blue">
                            {c.name}-{c.section} (Homeroom)
                          </Badge>
                        ))}
                        {t.classAssignments.length > 0 && (
                          <Badge variant="slate">
                            {t.classAssignments.length} subject assignment(s)
                          </Badge>
                        )}
                        {t.homeroomClasses.length === 0 && t.classAssignments.length === 0 && (
                          <span className="text-xs text-slate-400">Unassigned</span>
                        )}
                      </div>
                    </td>
                    <td className="px-5 py-3.5">
                      <Badge variant={t.status === "ACTIVE" ? "green" : "slate"}>
                        {t.status}
                      </Badge>
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          onClick={() => openEdit(t)}
                          className="p-1.5 rounded-lg text-slate-500 hover:text-[#1d4ed8] hover:bg-blue-50 cursor-pointer"
                          title="Edit teacher"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => setDeleteTarget(t)}
                          className="p-1.5 rounded-lg text-slate-500 hover:text-red-600 hover:bg-red-50 cursor-pointer"
                          title="Delete teacher"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? "Edit Teacher Details" : "Add New Teacher"}
        size="lg"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormField label="Teacher ID" required>
              <Input
                required
                value={form.teacherCode}
                onChange={(e) => setForm({ ...form, teacherCode: e.target.value })}
                placeholder="TCH-001"
              />
            </FormField>
            <FormField label="Full Name" required>
              <Input
                required
                value={form.fullName}
                onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                placeholder="Prof. Marcus Vance"
              />
            </FormField>
            <FormField label="Email Address" required>
              <Input
                type="email"
                required
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="teacher@edumanage.edu"
              />
            </FormField>
            <FormField label="Phone Number" required>
              <Input
                required
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                placeholder="+1 (555) 201-4400"
              />
            </FormField>
            <FormField label="Qualification" required>
              <Input
                required
                value={form.qualification}
                onChange={(e) => setForm({ ...form, qualification: e.target.value })}
                placeholder="M.Sc. Mathematics"
              />
            </FormField>
            <FormField label="Primary Subject" required>
              <Input
                required
                value={form.primarySubject}
                onChange={(e) => setForm({ ...form, primarySubject: e.target.value })}
                placeholder="Mathematics"
              />
            </FormField>
            <FormField label="Assign Homeroom Class">
              <Select
                value={form.homeroomClassId}
                onChange={(e) => setForm({ ...form, homeroomClassId: e.target.value })}
              >
                <option value="">None</option>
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
                  setForm({ ...form, status: e.target.value as "ACTIVE" | "INACTIVE" })
                }
              >
                <option value="ACTIVE">Active</option>
                <option value="INACTIVE">Inactive</option>
              </Select>
            </FormField>
          </div>

          {!editing && (
            <div className="rounded-xl bg-blue-50/70 border border-blue-100 p-4 space-y-3">
              <label className="flex items-center gap-2 text-xs font-semibold text-slate-800 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.createAccount}
                  onChange={(e) => setForm({ ...form, createAccount: e.target.checked })}
                />
                Create teacher login account automatically
              </label>
              {form.createAccount && (
                <FormField label="Initial Password (defaults to Teacher@123 if blank)">
                  <Input
                    type="password"
                    value={form.password}
                    onChange={(e) => setForm({ ...form, password: e.target.value })}
                    placeholder="Optional custom password"
                  />
                </FormField>
              )}
            </div>
          )}

          <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100">
            <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={saving}>
              {editing ? "Save Changes" : "Add Teacher"}
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        loading={deleting}
        title="Delete Teacher"
        description={`Are you sure you want to remove ${deleteTarget?.fullName} (${deleteTarget?.teacherCode})?`}
      />
    </div>
  );
}

export default function TeachersPage() {
  return (
    <Suspense fallback={<LoadingState label="Loading teachers..." />}>
      <TeachersContent />
    </Suspense>
  );
}
