"use client";

import React, { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  Plus,
  Search,
  Eye,
  Pencil,
  Trash2,
  Users,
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
  Textarea,
} from "@/components/ui/Primitives";
import { formatDate, getInitials, toDateInputValue } from "@/lib/utils";
import { useToast } from "@/components/ui/Toast";

interface ClassOption {
  id: string;
  name: string;
  section: string;
}

interface StudentRow {
  id: string;
  studentCode: string;
  fullName: string;
  email: string;
  phone: string;
  gender: "MALE" | "FEMALE" | "OTHER";
  dateOfBirth: string;
  address: string;
  classId: string;
  admissionDate: string;
  guardianName: string;
  guardianPhone: string;
  status: "ACTIVE" | "INACTIVE" | "GRADUATED";
  class: ClassOption;
  user?: { id: string; email: string; isActive: boolean } | null;
}

const emptyForm = {
  studentCode: "",
  fullName: "",
  email: "",
  phone: "",
  gender: "MALE" as "MALE" | "FEMALE" | "OTHER",
  dateOfBirth: "2010-01-15",
  address: "",
  classId: "",
  admissionDate: new Date().toISOString().slice(0, 10),
  guardianName: "",
  guardianPhone: "",
  status: "ACTIVE" as "ACTIVE" | "INACTIVE" | "GRADUATED",
  createAccount: true,
  password: "",
};

function StudentsContent() {
  const toast = useToast();
  const searchParams = useSearchParams();

  const [role, setRole] = useState<"ADMIN" | "TEACHER" | "STUDENT">("TEACHER");
  const [students, setStudents] = useState<StudentRow[]>([]);
  const [classes, setClasses] = useState<ClassOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState(searchParams.get("search") || "");
  const [classFilter, setClassFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<StudentRow | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<StudentRow | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams();
      if (search.trim()) qs.set("search", search.trim());
      if (classFilter) qs.set("classId", classFilter);
      if (statusFilter) qs.set("status", statusFilter);

      const [meRes, stuRes, clsRes] = await Promise.all([
        fetch("/api/auth/me"),
        fetch(`/api/students?${qs.toString()}`),
        fetch("/api/classes"),
      ]);
      if (meRes.ok) {
        const me = await meRes.json();
        setRole(me.user.role);
      }
      if (stuRes.ok) {
        const data = await stuRes.json();
        setStudents(data.students);
      }
      if (clsRes.ok) {
        const cls = await clsRes.json();
        setClasses(cls.classes);
      }
    } catch {
      toast.error("Failed to load students");
    } finally {
      setLoading(false);
    }
  }, [search, classFilter, statusFilter, toast]);

  useEffect(() => {
    const timer = setTimeout(loadData, 200);
    return () => clearTimeout(timer);
  }, [loadData]);

  useEffect(() => {
    if (searchParams.get("add") === "1" && role === "ADMIN" && classes.length > 0) {
      openCreate();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams, role, classes.length]);

  const openCreate = () => {
    setEditing(null);
    setForm({
      ...emptyForm,
      studentCode: `STU-2026-${String(students.length + 101).padStart(3, "0")}`,
      classId: classes[0]?.id || "",
    });
    setModalOpen(true);
  };

  const openEdit = (s: StudentRow) => {
    setEditing(s);
    setForm({
      studentCode: s.studentCode,
      fullName: s.fullName,
      email: s.email,
      phone: s.phone,
      gender: s.gender,
      dateOfBirth: toDateInputValue(s.dateOfBirth),
      address: s.address,
      classId: s.classId,
      admissionDate: toDateInputValue(s.admissionDate),
      guardianName: s.guardianName,
      guardianPhone: s.guardianPhone,
      status: s.status,
      createAccount: false,
      password: "",
    });
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const url = editing ? `/api/students/${editing.id}` : "/api/students";
      const method = editing ? "PUT" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Could not save student");
        return;
      }
      toast.success(editing ? "Student updated successfully" : "Student added successfully");
      setModalOpen(false);
      loadData();
    } catch {
      toast.error("Network error while saving student");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/students/${deleteTarget.id}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Failed to delete student");
        return;
      }
      toast.success("Student record deleted");
      setDeleteTarget(null);
      loadData();
    } catch {
      toast.error("Network error");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Student Management"
        subtitle={`${students.length} student record${students.length === 1 ? "" : "s"} found`}
        actions={
          role === "ADMIN" && (
            <>
              <Button
                variant="outline"
                onClick={() => {
                  window.location.href = "/api/reports?type=enrollment&format=csv";
                }}
              >
                <Download className="w-4 h-4" />
                Export CSV
              </Button>
              <Button onClick={openCreate}>
                <Plus className="w-4 h-4" />
                Add Student
              </Button>
            </>
          )
        }
      />

      {/* Search & Filters */}
      <Card className="p-4">
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
          <div className="sm:col-span-6 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <Input
              placeholder="Search by name, student ID, email, or guardian..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9"
            />
          </div>
          <div className="sm:col-span-3">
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
          <div className="sm:col-span-3">
            <Select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="">All Statuses</option>
              <option value="ACTIVE">Active</option>
              <option value="INACTIVE">Inactive</option>
              <option value="GRADUATED">Graduated</option>
            </Select>
          </div>
        </div>
      </Card>

      {/* Table */}
      <Card className="overflow-hidden">
        {loading ? (
          <LoadingState label="Loading students..." />
        ) : students.length === 0 ? (
          <EmptyState
            icon={<Users className="w-6 h-6" />}
            title="No students found"
            description="Try adjusting your search or filter criteria, or add a new student."
            action={
              role === "ADMIN" && (
                <Button onClick={openCreate}>
                  <Plus className="w-4 h-4" /> Add Student
                </Button>
              )
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50/80 text-xs font-semibold uppercase tracking-wider text-slate-500 border-b border-slate-100">
                <tr>
                  <th className="text-left px-5 py-3.5">Student ID</th>
                  <th className="text-left px-5 py-3.5">Student</th>
                  <th className="text-left px-5 py-3.5">Class</th>
                  <th className="text-left px-5 py-3.5">Guardian</th>
                  <th className="text-left px-5 py-3.5">Admission</th>
                  <th className="text-left px-5 py-3.5">Status</th>
                  <th className="text-right px-5 py-3.5">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {students.map((s) => (
                  <tr key={s.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="px-5 py-3.5">
                      <Badge variant="blue">{s.studentCode}</Badge>
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-full bg-blue-50 text-[#1d4ed8] text-xs font-semibold flex items-center justify-center shrink-0">
                          {getInitials(s.fullName)}
                        </div>
                        <div>
                          <Link
                            href={`/students/${s.id}`}
                            className="font-semibold text-slate-900 hover:text-[#1d4ed8]"
                          >
                            {s.fullName}
                          </Link>
                          <p className="text-xs text-slate-400">{s.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-3.5 text-slate-700 font-medium">
                      {s.class.name} - {s.class.section}
                    </td>
                    <td className="px-5 py-3.5">
                      <p className="text-slate-800 text-xs font-medium">{s.guardianName}</p>
                      <p className="text-slate-400 text-xs">{s.guardianPhone}</p>
                    </td>
                    <td className="px-5 py-3.5 text-slate-500 text-xs">
                      {formatDate(s.admissionDate)}
                    </td>
                    <td className="px-5 py-3.5">
                      <Badge
                        variant={
                          s.status === "ACTIVE"
                            ? "green"
                            : s.status === "GRADUATED"
                            ? "indigo"
                            : "slate"
                        }
                      >
                        {s.status}
                      </Badge>
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <div className="inline-flex items-center gap-1">
                        <Link
                          href={`/students/${s.id}`}
                          className="p-1.5 rounded-lg text-slate-500 hover:text-[#1d4ed8] hover:bg-blue-50 transition-colors"
                          title="View profile"
                        >
                          <Eye className="w-4 h-4" />
                        </Link>
                        {role === "ADMIN" && (
                          <>
                            <button
                              onClick={() => openEdit(s)}
                              className="p-1.5 rounded-lg text-slate-500 hover:text-[#1d4ed8] hover:bg-blue-50 transition-colors cursor-pointer"
                              title="Edit student"
                            >
                              <Pencil className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => setDeleteTarget(s)}
                              className="p-1.5 rounded-lg text-slate-500 hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
                              title="Delete student"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* Add/Edit Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? "Edit Student Record" : "Add New Student"}
        subtitle={
          editing
            ? `Updating ${editing.studentCode} – ${editing.fullName}`
            : "Fill in all required student and guardian details."
        }
        size="lg"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormField label="Student ID" required>
              <Input
                required
                value={form.studentCode}
                onChange={(e) => setForm({ ...form, studentCode: e.target.value })}
                placeholder="STU-2026-001"
              />
            </FormField>
            <FormField label="Full Name" required>
              <Input
                required
                value={form.fullName}
                onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                placeholder="Jordan Smith"
              />
            </FormField>
            <FormField label="Email Address" required>
              <Input
                type="email"
                required
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="student@edumanage.edu"
              />
            </FormField>
            <FormField label="Phone Number" required>
              <Input
                required
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                placeholder="+1 (555) 301-1000"
              />
            </FormField>
            <FormField label="Gender" required>
              <Select
                value={form.gender}
                onChange={(e) =>
                  setForm({ ...form, gender: e.target.value as "MALE" | "FEMALE" | "OTHER" })
                }
              >
                <option value="MALE">Male</option>
                <option value="FEMALE">Female</option>
                <option value="OTHER">Other</option>
              </Select>
            </FormField>
            <FormField label="Date of Birth" required>
              <Input
                type="date"
                required
                value={form.dateOfBirth}
                onChange={(e) => setForm({ ...form, dateOfBirth: e.target.value })}
              />
            </FormField>
            <FormField label="Assigned Class" required>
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
            <FormField label="Admission Date" required>
              <Input
                type="date"
                required
                value={form.admissionDate}
                onChange={(e) => setForm({ ...form, admissionDate: e.target.value })}
              />
            </FormField>
            <FormField label="Parent / Guardian Name" required>
              <Input
                required
                value={form.guardianName}
                onChange={(e) => setForm({ ...form, guardianName: e.target.value })}
                placeholder="Robert Smith"
              />
            </FormField>
            <FormField label="Parent Contact Number" required>
              <Input
                required
                value={form.guardianPhone}
                onChange={(e) => setForm({ ...form, guardianPhone: e.target.value })}
                placeholder="+1 (555) 301-9000"
              />
            </FormField>
            <FormField label="Enrollment Status" required>
              <Select
                value={form.status}
                onChange={(e) =>
                  setForm({
                    ...form,
                    status: e.target.value as "ACTIVE" | "INACTIVE" | "GRADUATED",
                  })
                }
              >
                <option value="ACTIVE">Active</option>
                <option value="INACTIVE">Inactive</option>
                <option value="GRADUATED">Graduated</option>
              </Select>
            </FormField>
          </div>

          <FormField label="Residential Address" required>
            <Textarea
              required
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              placeholder="Street, City, Postal Code"
            />
          </FormField>

          {!editing && (
            <div className="rounded-xl bg-blue-50/70 border border-blue-100 p-4 space-y-3">
              <label className="flex items-center gap-2 text-xs font-semibold text-slate-800 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.createAccount}
                  onChange={(e) => setForm({ ...form, createAccount: e.target.checked })}
                  className="rounded border-slate-300 text-[#1d4ed8]"
                />
                Create student portal login account automatically
              </label>
              {form.createAccount && (
                <FormField label="Initial Password (defaults to Student@123 if blank)">
                  <Input
                    type="password"
                    value={form.password}
                    onChange={(e) => setForm({ ...form, password: e.target.value })}
                    placeholder="Optional custom password (min. 6 chars)"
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
              {editing ? "Save Changes" : "Add Student"}
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        loading={deleting}
        title="Delete Student Record"
        description={`Are you sure you want to delete ${deleteTarget?.fullName} (${deleteTarget?.studentCode})? This will also remove associated attendance, exam results, and fee records.`}
      />
    </div>
  );
}

export default function StudentsPage() {
  return (
    <Suspense fallback={<LoadingState label="Loading students..." />}>
      <StudentsContent />
    </Suspense>
  );
}
