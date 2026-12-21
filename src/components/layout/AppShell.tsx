"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Users,
  GraduationCap,
  CalendarCheck,
  FileSpreadsheet,
  CreditCard,
  BookOpen,
  BarChart3,
  ShieldCheck,
  Settings,
  LogOut,
  Search,
  Bell,
  Menu,
  X,
  ChevronDown,
  UserCircle,
  ClipboardList,
} from "lucide-react";
import { cn, getInitials } from "@/lib/utils";
import { useToast } from "@/components/ui/Toast";

export interface ShellUser {
  id: string;
  name: string;
  email: string;
  role: "ADMIN" | "TEACHER" | "STUDENT";
  studentId?: string | null;
  teacherId?: string | null;
}

interface NavItem {
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
}

const ADMIN_NAV: NavItem[] = [
  { label: "Dashboard", href: "/admin/dashboard", icon: LayoutDashboard },
  { label: "Students", href: "/students", icon: Users },
  { label: "Teachers", href: "/teachers", icon: GraduationCap },
  { label: "Attendance", href: "/attendance", icon: CalendarCheck },
  { label: "Examinations", href: "/examinations", icon: FileSpreadsheet },
  { label: "Fee Management", href: "/fees", icon: CreditCard },
  { label: "Academics", href: "/academics", icon: BookOpen },
  { label: "Reports", href: "/reports", icon: BarChart3 },
];

const ADMIN_BOTTOM_NAV: NavItem[] = [
  { label: "Manage Users", href: "/users", icon: ShieldCheck },
  { label: "Settings", href: "/settings", icon: Settings },
];

const TEACHER_NAV: NavItem[] = [
  { label: "Dashboard", href: "/teacher/dashboard", icon: LayoutDashboard },
  { label: "Students", href: "/students", icon: Users },
  { label: "Attendance", href: "/attendance", icon: CalendarCheck },
  { label: "Examinations", href: "/examinations", icon: FileSpreadsheet },
  { label: "Settings", href: "/settings", icon: Settings },
];

const STUDENT_NAV: NavItem[] = [
  { label: "Dashboard", href: "/student/dashboard", icon: LayoutDashboard },
  { label: "My Profile", href: "/student/profile", icon: UserCircle },
  { label: "Attendance", href: "/student/attendance", icon: CalendarCheck },
  { label: "Exam Results", href: "/student/results", icon: ClipboardList },
  { label: "Fee Records", href: "/student/fees", icon: CreditCard },
  { label: "Settings", href: "/settings", icon: Settings },
];

const ROLE_LABELS: Record<ShellUser["role"], string> = {
  ADMIN: "Administrator",
  TEACHER: "Teacher",
  STUDENT: "Student",
};

export function AppShell({
  user,
  children,
}: {
  user: ShellUser;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const toast = useToast();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  const mainNav =
    user.role === "ADMIN"
      ? ADMIN_NAV
      : user.role === "TEACHER"
      ? TEACHER_NAV
      : STUDENT_NAV;

  const bottomNav = user.role === "ADMIN" ? ADMIN_BOTTOM_NAV : [];

  const handleLogout = async () => {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      toast.success("Signed out successfully");
      router.push("/login");
      router.refresh();
    } catch {
      toast.error("Failed to sign out");
    }
  };

  const handleGlobalSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    if (!q) return;
    if (user.role === "STUDENT") {
      router.push("/student/results");
    } else {
      router.push(`/students?search=${encodeURIComponent(q)}`);
    }
  };

  const renderNavLink = (item: NavItem) => {
    const active =
      pathname === item.href ||
      (item.href !== "/admin/dashboard" &&
        item.href !== "/teacher/dashboard" &&
        item.href !== "/student/dashboard" &&
        pathname.startsWith(item.href));
    const Icon = item.icon;
    return (
      <Link
        key={item.href}
        href={item.href}
        onClick={() => setSidebarOpen(false)}
        className={cn(
          "flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors",
          active
            ? "bg-[#eff6ff] text-[#1d4ed8]"
            : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
        )}
      >
        <Icon
          className={cn(
            "w-[18px] h-[18px] shrink-0",
            active ? "text-[#1d4ed8]" : "text-slate-400"
          )}
        />
        <span>{item.label}</span>
      </Link>
    );
  };

  return (
    <div className="min-h-screen flex bg-[#f4f6fb]">
      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Left Sidebar */}
      <aside
        className={cn(
          "fixed lg:sticky top-0 left-0 z-50 h-screen w-64 bg-white border-r border-slate-200/80 flex flex-col transition-transform duration-200 lg:translate-x-0 shrink-0",
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        )}
      >
        {/* Brand */}
        <div className="h-16 px-5 flex items-center justify-between border-b border-slate-100 shrink-0">
          <Link
            href={
              user.role === "ADMIN"
                ? "/admin/dashboard"
                : user.role === "TEACHER"
                ? "/teacher/dashboard"
                : "/student/dashboard"
            }
            className="flex items-center gap-2.5"
          >
            <div className="w-9 h-9 rounded-full bg-[#1d4ed8] text-white flex items-center justify-center shadow-sm">
              <GraduationCap className="w-5 h-5" />
            </div>
            <div className="leading-tight">
              <p className="text-[15px] font-bold text-[#1e3a8a] tracking-tight">
                EduManage
              </p>
              <p className="text-[11px] text-slate-400 font-medium">
                Management Portal v2.0
              </p>
            </div>
          </Link>
          <button
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden p-1 rounded-lg text-slate-400 hover:bg-slate-100"
            aria-label="Close sidebar"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Nav Links */}
        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          {mainNav.map(renderNavLink)}

          {bottomNav.length > 0 && (
            <div className="pt-5 mt-5 border-t border-slate-100 space-y-1">
              <p className="px-3.5 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Administration
              </p>
              {bottomNav.map(renderNavLink)}
            </div>
          )}
        </nav>

        {/* Logout */}
        <div className="p-3 border-t border-slate-100 shrink-0">
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium text-slate-600 hover:bg-red-50 hover:text-red-600 transition-colors cursor-pointer"
          >
            <LogOut className="w-[18px] h-[18px]" />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 h-16 bg-white border-b border-slate-200/80 px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 flex-1 max-w-md">
            <button
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <form onSubmit={handleGlobalSearch} className="relative flex-1 hidden sm:block">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search students, IDs, or records..."
                className="w-full bg-slate-50 border border-slate-200/80 rounded-xl pl-9 pr-4 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-[#1d4ed8] focus:outline-none focus:ring-2 focus:ring-blue-100 transition-colors"
              />
            </form>
          </div>

          <div className="flex items-center gap-3 sm:gap-4">
            {/* Quick Section Links for Admin (matches reference topbar) */}
            {user.role === "ADMIN" && (
              <div className="hidden xl:flex items-center gap-5 text-xs font-medium text-slate-500 mr-2">
                <Link
                  href="/admin/dashboard"
                  className={cn(
                    "hover:text-[#1d4ed8] transition-colors",
                    pathname.startsWith("/admin") && "text-[#1d4ed8] font-semibold"
                  )}
                >
                  Admin
                </Link>
                <Link
                  href="/academics"
                  className={cn(
                    "hover:text-[#1d4ed8] transition-colors",
                    pathname.startsWith("/academics") && "text-[#1d4ed8] font-semibold"
                  )}
                >
                  Academic
                </Link>
                <Link
                  href="/fees"
                  className={cn(
                    "hover:text-[#1d4ed8] transition-colors",
                    pathname.startsWith("/fees") && "text-[#1d4ed8] font-semibold"
                  )}
                >
                  Finance
                </Link>
                <Link
                  href="/reports"
                  className={cn(
                    "hover:text-[#1d4ed8] transition-colors",
                    pathname.startsWith("/reports") && "text-[#1d4ed8] font-semibold"
                  )}
                >
                  Reports
                </Link>
              </div>
            )}

            {/* Academic Year Pill */}
            <div className="hidden md:flex items-center gap-1.5 bg-[#1d4ed8] text-white text-xs font-semibold px-3.5 py-2 rounded-lg shadow-xs">
              <span>2025-2026 Year</span>
            </div>

            {/* Notification Bell */}
            <Link
              href={
                user.role === "ADMIN"
                  ? "/fees?status=PENDING"
                  : user.role === "TEACHER"
                  ? "/attendance"
                  : "/student/fees"
              }
              className="relative p-2 rounded-xl text-slate-500 hover:bg-slate-100 hover:text-slate-900 transition-colors"
              title="Alerts & Notifications"
            >
              <Bell className="w-5 h-5" />
              <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-red-500 ring-2 ring-white" />
            </Link>

            {/* Profile Dropdown */}
            <div className="relative">
              <button
                onClick={() => setProfileOpen((v) => !v)}
                className="flex items-center gap-2.5 pl-1 pr-2 py-1 rounded-xl hover:bg-slate-50 transition-colors cursor-pointer"
              >
                <div className="w-8 h-8 rounded-full bg-[#1e3a8a] text-white text-xs font-semibold flex items-center justify-center">
                  {getInitials(user.name)}
                </div>
                <div className="hidden sm:block text-left leading-tight">
                  <p className="text-xs font-semibold text-slate-900 truncate max-w-[130px]">
                    {user.name}
                  </p>
                  <p className="text-[11px] text-slate-500">
                    {ROLE_LABELS[user.role]}
                  </p>
                </div>
                <ChevronDown className="w-3.5 h-3.5 text-slate-400 hidden sm:block" />
              </button>

              {profileOpen && (
                <>
                  <div
                    className="fixed inset-0 z-10"
                    onClick={() => setProfileOpen(false)}
                  />
                  <div className="absolute right-0 mt-2 w-56 rounded-xl bg-white border border-slate-200 shadow-lg py-1.5 z-20">
                    <div className="px-4 py-2 border-b border-slate-100">
                      <p className="text-sm font-semibold text-slate-900 truncate">
                        {user.name}
                      </p>
                      <p className="text-xs text-slate-500 truncate">{user.email}</p>
                    </div>
                    {user.role === "STUDENT" && (
                      <Link
                        href="/student/profile"
                        onClick={() => setProfileOpen(false)}
                        className="flex items-center gap-2.5 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50"
                      >
                        <UserCircle className="w-4 h-4 text-slate-400" />
                        My Profile
                      </Link>
                    )}
                    <Link
                      href="/settings"
                      onClick={() => setProfileOpen(false)}
                      className="flex items-center gap-2.5 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50"
                    >
                      <Settings className="w-4 h-4 text-slate-400" />
                      Account Settings
                    </Link>
                    <button
                      onClick={() => {
                        setProfileOpen(false);
                        handleLogout();
                      }}
                      className="w-full flex items-center gap-2.5 px-4 py-2 text-sm text-red-600 hover:bg-red-50 cursor-pointer"
                    >
                      <LogOut className="w-4 h-4" />
                      Sign Out
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </header>

        {/* Page Body */}
        <main className="flex-1 p-4 sm:p-6 lg:p-7 max-w-[1480px] w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
