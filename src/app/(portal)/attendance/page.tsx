"use client";

import React, { Suspense, useCallback, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  CalendarCheck,
  CheckCircle2,
  XCircle,
  Clock,
  Save,
  Download,
} from "lucide-react";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Input,
  LoadingState,
  PageHeader,
  Select,
  StatCard,
} from "@/components/ui/Primitives";
import { formatDate, getInitials } from "@/lib/utils";
import { useToast } from "@/components/ui/Toast";

interface ClassOption {
  id: string;
  name: string;
  section: string;
}

interface RosterItem {
  studentId: string;
  studentCode: string;
  fullName: string;
  email: string;
  status: "PRESENT" | "ABSENT" | "LATE";
  remarks: string;
}

interface AttendanceLogItem {
  id: string;
  date: string;
  status: "PRESENT" | "ABSENT" | "LATE";
  remarks: string | null;
  student: { id: string; studentCode: string; fullName: string };
  class: { name: string; section: string };
  markedBy: { name: string } | null;
}

function AttendanceContent() {
  const toast = useToast();
  const searchParams = useSearchParams();

  const [tab, setTab] = useState<"mark" | "history">("mark");
  const [classes, setClasses] = useState<ClassOption[]>([]);
  const [selectedClass, setSelectedClass] = useState(searchParams.get("classId") || "");
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().slice(0, 10));
  const [alreadyMarked, setAlreadyMarked] = useState(false);

  const [roster, setRoster] = useState<RosterItem[]>([]);
  const [loadingRoster, setLoadingRoster] = useState(false);
  const [saving, setSaving] = useState(false);

  // History tab
  const [history, setHistory] = useState<AttendanceLogItem[]>([]);
  const [historySummary, setHistorySummary] = useState({
    total: 0,
    present: 0,
    late: 0,
    absent: 0,
    rate: 0,
  });
  const [loadingHistory, setLoadingHistory] = useState(false);

  useEffect(() => {
    fetch("/api/classes")
      .then((r) => r.json())
      .then((d) => {
        const list = d.classes || [];
        setClasses(list);
        if (!selectedClass && list.length > 0) {
          setSelectedClass(list[0].id);
        }
      })
      .catch(() => toast.error("Failed to load classes"));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const loadRoster = useCallback(async () => {
    if (!selectedClass || !selectedDate) return;
    setLoadingRoster(true);
    try {
      const res = await fetch(
        `/api/attendance?classId=${encodeURIComponent(selectedClass)}&date=${encodeURIComponent(selectedDate)}`
      );
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Could not load roster");
        return;
      }
      setAlreadyMarked(Boolean(data.alreadyMarked));
      setRoster(
        (data.roster || []).map((r: RosterItem & { status: RosterItem["status"] | null }) => ({
          ...r,
          status: r.status ?? "PRESENT",
          remarks: r.remarks ?? "",
        }))
      );
    } catch {
      toast.error("Failed to load attendance roster");
    } finally {
      setLoadingRoster(false);
    }
  }, [selectedClass, selectedDate, toast]);

  const loadHistory = useCallback(async () => {
    setLoadingHistory(true);
    try {
      const qs = new URLSearchParams();
      if (selectedClass) qs.set("classId", selectedClass);
      const res = await fetch(`/api/attendance?${qs.toString()}`);
      const data = await res.json();
      if (res.ok) {
        setHistory(data.records || []);
        setHistorySummary(
          data.summary || { total: 0, present: 0, late: 0, absent: 0, rate: 0 }
        );
      }
    } finally {
      setLoadingHistory(false);
    }
  }, [selectedClass]);

  useEffect(() => {
    if (tab === "mark") loadRoster();
    else loadHistory();
  }, [tab, loadRoster, loadHistory]);

  const setStudentStatus = (studentId: string, status: RosterItem["status"]) => {
    setRoster((prev) =>
      prev.map((r) => (r.studentId === studentId ? { ...r, status } : r))
    );
  };

  const setStudentRemarks = (studentId: string, remarks: string) => {
    setRoster((prev) =>
      prev.map((r) => (r.studentId === studentId ? { ...r, remarks } : r))
    );
  };

  const markAll = (status: RosterItem["status"]) => {
    setRoster((prev) => prev.map((r) => ({ ...r, status })));
  };

  const handleSave = async () => {
    if (roster.length === 0) return;
    setSaving(true);
    try {
      const res = await fetch("/api/attendance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          classId: selectedClass,
          date: selectedDate,
          records: roster.map((r) => ({
            studentId: r.studentId,
            status: r.status,
            remarks: r.remarks.trim() || null,
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Failed to save attendance");
        return;
      }
      toast.success(data.message || "Attendance saved!");
      setAlreadyMarked(true);
    } catch {
      toast.error("Network error while saving attendance");
    } finally {
      setSaving(false);
    }
  };

  const presentCount = roster.filter((r) => r.status === "PRESENT").length;
  const lateCount = roster.filter((r) => r.status === "LATE").length;
  const absentCount = roster.filter((r) => r.status === "ABSENT").length;

  return (
    <div className="space-y-5">
      <PageHeader
        title="Attendance Management"
        subtitle="Record daily student attendance with automatic duplicate prevention."
        actions={
          <Button
            variant="outline"
            onClick={() => {
              window.location.href = "/api/reports?type=attendance&format=csv";
            }}
          >
            <Download className="w-4 h-4" />
            Export Report
          </Button>
        }
      />

      {/* Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-200">
        <button
          onClick={() => setTab("mark")}
          className={`px-4 py-2.5 text-sm font-semibold border-b-2 transition-colors cursor-pointer ${
            tab === "mark"
              ? "border-[#1d4ed8] text-[#1d4ed8]"
              : "border-transparent text-slate-500 hover:text-slate-900"
          }`}
        >
          Mark Daily Attendance
        </button>
        <button
          onClick={() => setTab("history")}
          className={`px-4 py-2.5 text-sm font-semibold border-b-2 transition-colors cursor-pointer ${
            tab === "history"
              ? "border-[#1d4ed8] text-[#1d4ed8]"
              : "border-transparent text-slate-500 hover:text-slate-900"
          }`}
        >
          Attendance History & Logs
        </button>
      </div>

      {tab === "mark" ? (
        <>
          <Card className="p-4">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div className="flex flex-wrap items-end gap-4">
                <div className="w-56">
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Select Class
                  </label>
                  <Select
                    value={selectedClass}
                    onChange={(e) => setSelectedClass(e.target.value)}
                  >
                    {classes.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} - {c.section}
                      </option>
                    ))}
                  </Select>
                </div>
                <div className="w-48">
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Select Date
                  </label>
                  <Input
                    type="date"
                    value={selectedDate}
                    onChange={(e) => setSelectedDate(e.target.value)}
                  />
                </div>
                {alreadyMarked && (
                  <Badge variant="blue" className="mb-2">
                    Saved for {formatDate(selectedDate)} (editing updates existing)
                  </Badge>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <Button size="sm" variant="outline" onClick={() => markAll("PRESENT")}>
                  All Present
                </Button>
                <Button size="sm" variant="outline" onClick={() => markAll("ABSENT")}>
                  All Absent
                </Button>
                <Button onClick={handleSave} loading={saving} disabled={roster.length === 0}>
                  <Save className="w-4 h-4" />
                  Save Attendance
                </Button>
              </div>
            </div>
          </Card>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <StatCard
              label="Present"
              value={presentCount}
              icon={<CheckCircle2 className="w-5 h-5" />}
              iconBg="bg-emerald-50 text-emerald-600"
            />
            <StatCard
              label="Late"
              value={lateCount}
              icon={<Clock className="w-5 h-5" />}
              iconBg="bg-amber-50 text-amber-600"
            />
            <StatCard
              label="Absent"
              value={absentCount}
              icon={<XCircle className="w-5 h-5" />}
              iconBg="bg-rose-50 text-rose-600"
            />
          </div>

          <Card className="overflow-hidden">
            {loadingRoster ? (
              <LoadingState label="Loading class roster..." />
            ) : roster.length === 0 ? (
              <EmptyState
                icon={<CalendarCheck className="w-6 h-6" />}
                title="No active students in this class"
                description="Choose another class or enroll students first."
              />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-slate-50/80 text-xs font-semibold uppercase tracking-wider text-slate-500 border-b border-slate-100">
                    <tr>
                      <th className="text-left px-6 py-3.5">Student ID</th>
                      <th className="text-left px-6 py-3.5">Student Name</th>
                      <th className="text-left px-6 py-3.5">Attendance Status</th>
                      <th className="text-left px-6 py-3.5">Remarks (optional)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {roster.map((r) => (
                      <tr key={r.studentId} className="hover:bg-slate-50/50">
                        <td className="px-6 py-3.5">
                          <Badge variant="blue">{r.studentCode}</Badge>
                        </td>
                        <td className="px-6 py-3.5">
                          <div className="flex items-center gap-2.5">
                            <div className="w-8 h-8 rounded-full bg-blue-50 text-[#1d4ed8] text-xs font-semibold flex items-center justify-center">
                              {getInitials(r.fullName)}
                            </div>
                            <span className="font-semibold text-slate-900">
                              {r.fullName}
                            </span>
                          </div>
                        </td>
                        <td className="px-6 py-3.5">
                          <div className="inline-flex rounded-lg border border-slate-200 overflow-hidden bg-slate-50 p-0.5 gap-0.5">
                            {(["PRESENT", "ABSENT", "LATE"] as const).map((st) => (
                              <button
                                key={st}
                                type="button"
                                onClick={() => setStudentStatus(r.studentId, st)}
                                className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                                  r.status === st
                                    ? st === "PRESENT"
                                      ? "bg-emerald-600 text-white shadow-xs"
                                      : st === "ABSENT"
                                      ? "bg-rose-600 text-white shadow-xs"
                                      : "bg-amber-500 text-white shadow-xs"
                                    : "text-slate-600 hover:bg-white"
                                }`}
                              >
                                {st === "PRESENT"
                                  ? "Present"
                                  : st === "ABSENT"
                                  ? "Absent"
                                  : "Late"}
                              </button>
                            ))}
                          </div>
                        </td>
                        <td className="px-6 py-3.5">
                          <Input
                            value={r.remarks}
                            onChange={(e) =>
                              setStudentRemarks(r.studentId, e.target.value)
                            }
                            placeholder="Optional note..."
                            className="max-w-xs py-1.5 text-xs"
                          />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        </>
      ) : (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
            <StatCard
              label="Attendance Rate"
              value={`${historySummary.rate}%`}
              icon={<CalendarCheck className="w-5 h-5" />}
            />
            <StatCard
              label="Present"
              value={historySummary.present}
              icon={<CheckCircle2 className="w-5 h-5" />}
              iconBg="bg-emerald-50 text-emerald-600"
            />
            <StatCard
              label="Late"
              value={historySummary.late}
              icon={<Clock className="w-5 h-5" />}
              iconBg="bg-amber-50 text-amber-600"
            />
            <StatCard
              label="Absent"
              value={historySummary.absent}
              icon={<XCircle className="w-5 h-5" />}
              iconBg="bg-rose-50 text-rose-600"
            />
          </div>

          <Card className="overflow-hidden">
            {loadingHistory ? (
              <LoadingState label="Loading attendance history..." />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-slate-50/80 text-xs font-semibold uppercase text-slate-500 border-b border-slate-100">
                    <tr>
                      <th className="text-left px-6 py-3">Date</th>
                      <th className="text-left px-6 py-3">Student</th>
                      <th className="text-left px-6 py-3">Class</th>
                      <th className="text-left px-6 py-3">Status</th>
                      <th className="text-left px-6 py-3">Remarks</th>
                      <th className="text-left px-6 py-3">Marked By</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {history.map((h) => (
                      <tr key={h.id} className="hover:bg-slate-50/60">
                        <td className="px-6 py-3 font-medium text-slate-900">
                          {formatDate(h.date)}
                        </td>
                        <td className="px-6 py-3">
                          <span className="font-semibold text-slate-900">
                            {h.student.fullName}
                          </span>{" "}
                          <span className="text-xs text-slate-400">
                            ({h.student.studentCode})
                          </span>
                        </td>
                        <td className="px-6 py-3 text-slate-600">
                          {h.class.name} - {h.class.section}
                        </td>
                        <td className="px-6 py-3">
                          <Badge
                            variant={
                              h.status === "PRESENT"
                                ? "green"
                                : h.status === "LATE"
                                ? "amber"
                                : "red"
                            }
                          >
                            {h.status}
                          </Badge>
                        </td>
                        <td className="px-6 py-3 text-xs text-slate-500">
                          {h.remarks || "—"}
                        </td>
                        <td className="px-6 py-3 text-xs text-slate-500">
                          {h.markedBy?.name || "System"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        </div>
      )}
    </div>
  );
}

export default function AttendancePage() {
  return (
    <Suspense fallback={<LoadingState label="Loading attendance..." />}>
      <AttendanceContent />
    </Suspense>
  );
}
