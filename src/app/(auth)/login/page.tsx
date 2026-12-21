"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  GraduationCap,
  Mail,
  Lock,
  ArrowRight,
  ShieldCheck,
  Users,
  BookOpen,
  Eye,
  EyeOff,
} from "lucide-react";
import { Button } from "@/components/ui/Primitives";
import { useToast } from "@/components/ui/Toast";

const DEMO_ACCOUNTS = [
  { label: "Admin", email: "admin@edumanage.edu", password: "Admin@123", desc: "Full system access" },
  { label: "Teacher", email: "teacher@edumanage.edu", password: "Teacher@123", desc: "Classes & grading" },
  { label: "Student", email: "student@edumanage.edu", password: "Student@123", desc: "Personal portal" },
];

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const toast = useToast();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!email.trim() || !password) {
      setError("Please enter both email and password.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Sign in failed. Please check your credentials.");
        return;
      }

      toast.success(`Welcome back, ${data.user.name}!`);
      const redirectParam = searchParams.get("redirect");
      const target =
        redirectParam && redirectParam.startsWith("/") && !redirectParam.startsWith("//")
          ? redirectParam
          : data.redirectTo;
      router.push(target);
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen grid lg:grid-cols-12 bg-[#f4f6fb]">
      {/* Left Brand Panel */}
      <div className="hidden lg:flex lg:col-span-5 bg-gradient-to-br from-[#1e3a8a] via-[#1d4ed8] to-[#2563eb] text-white p-10 xl:p-14 flex-col justify-between relative overflow-hidden">
        <div className="absolute -top-24 -right-24 w-72 h-72 rounded-full bg-white/10" />
        <div className="absolute -bottom-32 -left-16 w-96 h-96 rounded-full bg-white/5" />

        <div className="relative z-10 flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-white text-[#1d4ed8] flex items-center justify-center shadow-lg">
            <GraduationCap className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xl font-bold tracking-tight">EduManage</p>
            <p className="text-xs text-blue-200 font-medium">Student Management System</p>
          </div>
        </div>

        <div className="relative z-10 space-y-6">
          <h1 className="text-3xl xl:text-4xl font-bold leading-tight tracking-tight">
            One unified portal for your entire institution.
          </h1>
          <p className="text-blue-100 text-sm leading-relaxed max-w-md">
            Streamline student enrollment, daily attendance, examination grading, fee collection,
            and academic analytics with role-based access for administrators, teachers, and students.
          </p>

          <div className="grid grid-cols-1 gap-3.5 pt-2">
            <div className="flex items-center gap-3 bg-white/10 backdrop-blur-xs rounded-xl px-4 py-3 border border-white/15">
              <ShieldCheck className="w-5 h-5 text-blue-200 shrink-0" />
              <div className="text-xs">
                <p className="font-semibold">Role-Based Security</p>
                <p className="text-blue-200">Dedicated Admin, Teacher, and Student workspaces</p>
              </div>
            </div>
            <div className="flex items-center gap-3 bg-white/10 backdrop-blur-xs rounded-xl px-4 py-3 border border-white/15">
              <Users className="w-5 h-5 text-blue-200 shrink-0" />
              <div className="text-xs">
                <p className="font-semibold">Real-Time Attendance & Fees</p>
                <p className="text-blue-200">Duplicate-free daily records & payment tracking</p>
              </div>
            </div>
            <div className="flex items-center gap-3 bg-white/10 backdrop-blur-xs rounded-xl px-4 py-3 border border-white/15">
              <BookOpen className="w-5 h-5 text-blue-200 shrink-0" />
              <div className="text-xs">
                <p className="font-semibold">Academic Analytics</p>
                <p className="text-blue-200">Automated grading, report cards, and CSV exports</p>
              </div>
            </div>
          </div>
        </div>

        <p className="relative z-10 text-xs text-blue-200">
          © {new Date().getFullYear()} EduManage Education Platform. Academic Year 2025–2026.
        </p>
      </div>

      {/* Right Sign-In Form */}
      <div className="lg:col-span-7 flex items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-md space-y-6">
          <div className="lg:hidden flex items-center justify-center gap-2.5 mb-2">
            <div className="w-10 h-10 rounded-full bg-[#1d4ed8] text-white flex items-center justify-center">
              <GraduationCap className="w-5 h-5" />
            </div>
            <span className="text-xl font-bold text-[#1e3a8a]">EduManage</span>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm p-7 sm:p-8">
            <div className="mb-6">
              <h2 className="text-2xl font-bold text-slate-900 tracking-tight">Sign in</h2>
              <p className="text-sm text-slate-500 mt-1">
                Enter your institutional credentials to access your portal.
              </p>
            </div>

            {error && (
              <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@edumanage.edu"
                    className="w-full rounded-xl border border-slate-200 pl-10 pr-4 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#1d4ed8] focus:outline-none focus:ring-2 focus:ring-blue-100"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type={showPassword ? "text" : "password"}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="w-full rounded-xl border border-slate-200 pl-10 pr-10 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#1d4ed8] focus:outline-none focus:ring-2 focus:ring-blue-100"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                    aria-label="Toggle password visibility"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <Button type="submit" size="lg" loading={loading} className="w-full mt-2">
                Sign in to EduManage
                <ArrowRight className="w-4 h-4" />
              </Button>
            </form>

            <p className="text-center text-xs text-slate-500 mt-5">
              Need an authorized account?{" "}
              <Link href="/register" className="font-semibold text-[#1d4ed8] hover:underline">
                Register here
              </Link>
            </p>
          </div>

          {/* Demo Accounts Helper */}
          <div className="bg-white rounded-2xl border border-slate-200/80 p-4">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-2.5">
              Quick Demo Credentials (click to fill)
            </p>
            <div className="grid grid-cols-3 gap-2">
              {DEMO_ACCOUNTS.map((acct) => (
                <button
                  key={acct.label}
                  type="button"
                  onClick={() => {
                    setEmail(acct.email);
                    setPassword(acct.password);
                    setError("");
                  }}
                  className="text-left rounded-xl border border-slate-200 hover:border-[#1d4ed8] hover:bg-blue-50/50 px-3 py-2 transition-colors cursor-pointer"
                >
                  <p className="text-xs font-semibold text-[#1e3a8a]">{acct.label}</p>
                  <p className="text-[10px] text-slate-500 truncate">{acct.desc}</p>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#f4f6fb]" />}>
      <LoginForm />
    </Suspense>
  );
}
