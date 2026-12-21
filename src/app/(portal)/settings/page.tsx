"use client";

import React, { useEffect, useState } from "react";
import { Shield, KeyRound } from "lucide-react";
import {
  Badge,
  Button,
  Card,
  FormField,
  Input,
  LoadingState,
  PageHeader,
} from "@/components/ui/Primitives";
import { useToast } from "@/components/ui/Toast";

interface MeUser {
  id: string;
  name: string;
  email: string;
  role: string;
  studentCode?: string | null;
  teacherCode?: string | null;
}

export default function SettingsPage() {
  const toast = useToast();
  const [user, setUser] = useState<MeUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => r.json())
      .then((d) => setUser(d.user))
      .finally(() => setLoading(false));
  }, []);

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword !== confirmPassword) {
      toast.error("New passwords do not match");
      return;
    }
    setSaving(true);
    try {
      const res = await fetch("/api/auth/change-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const d = await res.json();
      if (!res.ok) {
        toast.error(d.error || "Could not update password");
        return;
      }
      toast.success("Password updated successfully!");
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <LoadingState label="Loading settings..." />;

  return (
    <div className="space-y-5 max-w-2xl">
      <PageHeader
        title="Account Settings"
        subtitle="Review your institutional account and update your security credentials."
      />

      <Card className="p-6 space-y-4">
        <div className="flex items-center gap-2.5 text-slate-900 font-bold">
          <Shield className="w-5 h-5 text-[#1d4ed8]" />
          Account Overview
        </div>
        <div className="grid sm:grid-cols-2 gap-4 text-sm">
          <div>
            <p className="text-xs text-slate-400 font-medium">Full Name</p>
            <p className="font-semibold text-slate-900 mt-0.5">{user?.name}</p>
          </div>
          <div>
            <p className="text-xs text-slate-400 font-medium">Email</p>
            <p className="font-semibold text-slate-900 mt-0.5">{user?.email}</p>
          </div>
          <div>
            <p className="text-xs text-slate-400 font-medium">Role</p>
            <Badge variant="blue" className="mt-1">
              {user?.role}
            </Badge>
          </div>
          {(user?.studentCode || user?.teacherCode) && (
            <div>
              <p className="text-xs text-slate-400 font-medium">Institutional ID</p>
              <p className="font-semibold text-slate-900 mt-0.5">
                {user.studentCode || user.teacherCode}
              </p>
            </div>
          )}
        </div>
      </Card>

      <Card className="p-6">
        <div className="flex items-center gap-2.5 text-slate-900 font-bold mb-4">
          <KeyRound className="w-5 h-5 text-[#1d4ed8]" />
          Change Password
        </div>
        <form onSubmit={handlePasswordChange} className="space-y-4">
          <FormField label="Current Password" required>
            <Input
              type="password"
              required
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
            />
          </FormField>
          <div className="grid sm:grid-cols-2 gap-4">
            <FormField label="New Password" required>
              <Input
                type="password"
                required
                minLength={6}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
              />
            </FormField>
            <FormField label="Confirm New Password" required>
              <Input
                type="password"
                required
                minLength={6}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
              />
            </FormField>
          </div>
          <Button type="submit" loading={saving}>
            Update Password
          </Button>
        </form>
      </Card>
    </div>
  );
}
