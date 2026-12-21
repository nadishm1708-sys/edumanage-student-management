"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { GraduationCap, ArrowLeft, UserPlus, KeyRound } from "lucide-react";
import { Button, FormField, Input, Select } from "@/components/ui/Primitives";
import { useToast } from "@/components/ui/Toast";

export default function RegisterPage() {
  const router = useRouter();
  const toast = useToast();

  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    confirmPassword: "",
    role: "STUDENT" as "STUDENT" | "TEACHER" | "ADMIN",
    authorizationCode: "",
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (form.password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }
    if (form.password !== form.confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: form.name.trim(),
          email: form.email.trim(),
          password: form.password,
          role: form.role,
          authorizationCode: form.authorizationCode.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Registration failed.");
        return;
      }

      toast.success("Account created successfully!");
      router.push(data.redirectTo);
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#f4f6fb] p-6">
      <div className="w-full max-w-lg">
        <div className="flex items-center justify-center gap-2.5 mb-6">
          <div className="w-10 h-10 rounded-full bg-[#1d4ed8] text-white flex items-center justify-center shadow-sm">
            <GraduationCap className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xl font-bold text-[#1e3a8a] leading-none">EduManage</p>
            <p className="text-[11px] text-slate-500">Account Registration</p>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm p-7 sm:p-8">
          <div className="mb-6">
            <h1 className="text-xl font-bold text-slate-900">Create an authorized account</h1>
            <p className="text-sm text-slate-500 mt-1">
              Student accounts link automatically when using your registered school email.
              Teacher and Admin registrations require an authorization code.
            </p>
          </div>

          {error && (
            <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <FormField label="Full Name" required>
              <Input
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="e.g. Jordan Smith"
              />
            </FormField>

            <FormField label="Institutional Email" required>
              <Input
                type="email"
                required
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="name@edumanage.edu"
              />
            </FormField>

            <FormField label="Account Role" required>
              <Select
                value={form.role}
                onChange={(e) =>
                  setForm({
                    ...form,
                    role: e.target.value as "STUDENT" | "TEACHER" | "ADMIN",
                  })
                }
              >
                <option value="STUDENT">Student</option>
                <option value="TEACHER">Teacher (Requires Authorization Code)</option>
                <option value="ADMIN">Administrator (Requires Authorization Code)</option>
              </Select>
            </FormField>

            {(form.role === "TEACHER" || form.role === "ADMIN") && (
              <div className="rounded-xl bg-blue-50/60 border border-blue-100 p-3.5">
                <FormField label={`${form.role === "ADMIN" ? "Admin" : "Teacher"} Authorization Code`} required>
                  <div className="relative">
                    <KeyRound className="w-4 h-4 text-blue-500 absolute left-3 top-1/2 -translate-y-1/2" />
                    <Input
                      required
                      value={form.authorizationCode}
                      onChange={(e) =>
                        setForm({ ...form, authorizationCode: e.target.value })
                      }
                      placeholder="Enter authorization code"
                      className="pl-9"
                    />
                  </div>
                </FormField>
                <p className="text-[11px] text-slate-500 mt-1.5">
                  Obtain your authorization code from your institution administrator.
                </p>
              </div>
            )}

            <div className="grid sm:grid-cols-2 gap-4">
              <FormField label="Password" required>
                <Input
                  type="password"
                  required
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  placeholder="Min. 6 characters"
                />
              </FormField>
              <FormField label="Confirm Password" required>
                <Input
                  type="password"
                  required
                  value={form.confirmPassword}
                  onChange={(e) =>
                    setForm({ ...form, confirmPassword: e.target.value })
                  }
                  placeholder="Repeat password"
                />
              </FormField>
            </div>

            <Button type="submit" size="lg" loading={loading} className="w-full mt-2">
              <UserPlus className="w-4 h-4" />
              Create Account
            </Button>
          </form>

          <div className="mt-5 pt-4 border-t border-slate-100 text-center">
            <Link
              href="/login"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1d4ed8] hover:underline"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Back to Sign In
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
