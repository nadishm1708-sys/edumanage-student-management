"use client";

import React, { Suspense, useCallback, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Plus, Search, Pencil, Trash2 } from "lucide-react";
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
} from "@/components/ui/Primitives";
import { formatDate, getInitials } from "@/lib/utils";
import { useToast } from "@/components/ui/Toast";

interface UserRow {
  id: string;
  name: string;
  email: string;
  role: "ADMIN" | "TEACHER" | "STUDENT";
  isActive: boolean;
  createdAt: string;
  student: { id: string; studentCode: string } | null;
  teacher: { id: string; teacherCode: string } | null;
}

function UsersContent() {
  const toast = useToast();
  const searchParams = useSearchParams();
  const [users, setUsers] = useState<UserRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState(searchParams.get("role") || "");

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<UserRow | null>(null);
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    role: "TEACHER" as "ADMIN" | "TEACHER" | "STUDENT",
    isActive: true,
  });
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<UserRow | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams();
      if (search.trim()) qs.set("search", search.trim());
      if (roleFilter) qs.set("role", roleFilter);
      const res = await fetch(`/api/users?${qs.toString()}`);
      if (res.ok) {
        const d = await res.json();
        setUsers(d.users || []);
      }
    } finally {
      setLoading(false);
    }
  }, [search, roleFilter]);

  useEffect(() => {
    const t = setTimeout(loadData, 200);
    return () => clearTimeout(t);
  }, [loadData]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const url = editing ? `/api/users/${editing.id}` : "/api/users";
      const method = editing ? "PUT" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const d = await res.json();
      if (!res.ok) return toast.error(d.error || "Could not save user");
      toast.success(editing ? "User updated" : "User account created");
      setModalOpen(false);
      loadData();
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    const res = await fetch(`/api/users/${deleteTarget.id}`, { method: "DELETE" });
    const d = await res.json().catch(() => ({}));
    if (!res.ok) toast.error(d.error || "Cannot delete user");
    else {
      toast.success("User deleted");
      loadData();
    }
    setDeleteTarget(null);
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="User Account Management"
        subtitle="Manage platform access, roles, password resets, and account activation."
        actions={
          <Button
            onClick={() => {
              setEditing(null);
              setForm({
                name: "",
                email: "",
                password: "",
                role: "TEACHER",
                isActive: true,
              });
              setModalOpen(true);
            }}
          >
            <Plus className="w-4 h-4" />
            Add User Account
          </Button>
        }
      />

      <Card className="p-4">
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
          <div className="sm:col-span-8 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <Input
              placeholder="Search by name or email..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9"
            />
          </div>
          <div className="sm:col-span-4">
            <Select value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)}>
              <option value="">All Roles</option>
              <option value="ADMIN">Admin</option>
              <option value="TEACHER">Teacher</option>
              <option value="STUDENT">Student</option>
            </Select>
          </div>
        </div>
      </Card>

      <Card className="overflow-hidden">
        {loading ? (
          <LoadingState label="Loading users..." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500 border-b border-slate-100">
                <tr>
                  <th className="text-left px-6 py-3">User</th>
                  <th className="text-left px-6 py-3">Role</th>
                  <th className="text-left px-6 py-3">Linked Record</th>
                  <th className="text-left px-6 py-3">Status</th>
                  <th className="text-left px-6 py-3">Created</th>
                  <th className="text-right px-6 py-3">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {users.map((u) => (
                  <tr key={u.id} className="hover:bg-slate-50/70">
                    <td className="px-6 py-3.5">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-blue-50 text-[#1d4ed8] text-xs font-semibold flex items-center justify-center">
                          {getInitials(u.name)}
                        </div>
                        <div>
                          <p className="font-semibold text-slate-900">{u.name}</p>
                          <p className="text-xs text-slate-400">{u.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-3.5">
                      <Badge
                        variant={
                          u.role === "ADMIN"
                            ? "purple"
                            : u.role === "TEACHER"
                            ? "indigo"
                            : "blue"
                        }
                      >
                        {u.role}
                      </Badge>
                    </td>
                    <td className="px-6 py-3.5 text-xs text-slate-500">
                      {u.student?.studentCode || u.teacher?.teacherCode || "—"}
                    </td>
                    <td className="px-6 py-3.5">
                      <Badge variant={u.isActive ? "green" : "red"}>
                        {u.isActive ? "Active" : "Inactive"}
                      </Badge>
                    </td>
                    <td className="px-6 py-3.5 text-xs text-slate-500">
                      {formatDate(u.createdAt)}
                    </td>
                    <td className="px-6 py-3.5 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          onClick={() => {
                            setEditing(u);
                            setForm({
                              name: u.name,
                              email: u.email,
                              password: "",
                              role: u.role,
                              isActive: u.isActive,
                            });
                            setModalOpen(true);
                          }}
                          className="p-1.5 rounded-lg text-slate-500 hover:text-[#1d4ed8] hover:bg-blue-50 cursor-pointer"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => setDeleteTarget(u)}
                          className="p-1.5 rounded-lg text-slate-500 hover:text-red-600 hover:bg-red-50 cursor-pointer"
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
        title={editing ? "Edit User Account" : "Create User Account"}
        size="sm"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <FormField label="Full Name" required>
            <Input
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
          </FormField>
          {!editing && (
            <FormField label="Email Address" required>
              <Input
                type="email"
                required
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
              />
            </FormField>
          )}
          <FormField label="Role" required>
            <Select
              value={form.role}
              onChange={(e) =>
                setForm({
                  ...form,
                  role: e.target.value as "ADMIN" | "TEACHER" | "STUDENT",
                })
              }
            >
              <option value="ADMIN">Admin</option>
              <option value="TEACHER">Teacher</option>
              <option value="STUDENT">Student</option>
            </Select>
          </FormField>
          <FormField label={editing ? "Reset Password (leave blank to keep)" : "Password"} required={!editing}>
            <Input
              type="password"
              required={!editing}
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              placeholder="Min. 6 characters"
            />
          </FormField>
          <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={form.isActive}
              onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
            />
            Account is active (allowed to sign in)
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={saving}>
              {editing ? "Save Changes" : "Create User"}
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete User Account"
        description={`Delete login account for ${deleteTarget?.name} (${deleteTarget?.email})?`}
      />
    </div>
  );
}

export default function UsersPage() {
  return (
    <Suspense fallback={<LoadingState label="Loading users..." />}>
      <UsersContent />
    </Suspense>
  );
}
