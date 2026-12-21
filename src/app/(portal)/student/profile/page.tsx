"use client";

import React, { useEffect, useState } from "react";
import { Mail, Phone, MapPin, Calendar, UserCheck } from "lucide-react";
import { Badge, Card, EmptyState, LoadingState, PageHeader } from "@/components/ui/Primitives";
import { formatDate, getInitials } from "@/lib/utils";

export default function StudentMyProfilePage() {
  const [student, setStudent] = useState<Record<string, unknown> | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/dashboard/student")
      .then((r) => r.json())
      .then((d) => setStudent(d.student || null))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingState label="Loading profile..." />;
  if (!student) {
    return (
      <Card>
        <EmptyState
          icon={<UserCheck className="w-6 h-6" />}
          title="No profile linked"
          description="Ask an administrator to link your student enrollment record."
        />
      </Card>
    );
  }

  const cls = student.class as {
    name: string;
    section: string;
    roomNumber: string | null;
    academicYear: string;
    homeroomTeacher: string;
  };
  const subjects = (student.subjects as Array<{ id: string; name: string; code: string; creditHours: number; teacherName: string }>) || [];

  return (
    <div className="space-y-5 max-w-4xl">
      <PageHeader title="My Profile" subtitle="Your personal and academic enrollment record." />

      <Card className="p-6">
        <div className="flex flex-col sm:flex-row items-start gap-5">
          <div className="w-16 h-16 rounded-2xl bg-[#1d4ed8] text-white text-xl font-bold flex items-center justify-center shrink-0">
            {getInitials(String(student.fullName))}
          </div>
          <div className="space-y-2 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-xl font-bold text-slate-900">{String(student.fullName)}</h2>
              <Badge variant="blue">{String(student.studentCode)}</Badge>
              <Badge variant="green">{String(student.status)}</Badge>
            </div>
            <p className="text-sm text-slate-600">
              {cls.name} - Section {cls.section} · {cls.roomNumber || "Room TBA"} · Academic Year {cls.academicYear}
            </p>
            <div className="grid sm:grid-cols-2 gap-3 pt-3 text-xs text-slate-600">
              <p className="flex items-center gap-2"><Mail className="w-4 h-4 text-slate-400" /> {String(student.email)}</p>
              <p className="flex items-center gap-2"><Phone className="w-4 h-4 text-slate-400" /> {String(student.phone)}</p>
              <p className="flex items-center gap-2"><Calendar className="w-4 h-4 text-slate-400" /> DOB: {formatDate(String(student.dateOfBirth))} ({String(student.gender)})</p>
              <p className="flex items-center gap-2"><MapPin className="w-4 h-4 text-slate-400" /> {String(student.address)}</p>
            </div>
          </div>
        </div>

        <div className="grid sm:grid-cols-2 gap-4 mt-6 pt-5 border-t border-slate-100 text-sm">
          <div>
            <p className="text-xs text-slate-400 font-medium">Parent / Guardian</p>
            <p className="font-semibold text-slate-900 mt-0.5">{String(student.guardianName)}</p>
            <p className="text-xs text-slate-500">{String(student.guardianPhone)}</p>
          </div>
          <div>
            <p className="text-xs text-slate-400 font-medium">Homeroom Teacher</p>
            <p className="font-semibold text-slate-900 mt-0.5">{cls.homeroomTeacher}</p>
            <p className="text-xs text-slate-500">Admitted {formatDate(String(student.admissionDate))}</p>
          </div>
        </div>
      </Card>

      <Card className="overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100">
          <h3 className="text-base font-bold text-slate-900">Enrolled Subjects</h3>
        </div>
        <div className="divide-y divide-slate-100">
          {subjects.map((sub) => (
            <div key={sub.id} className="px-6 py-3 flex items-center justify-between text-sm">
              <div>
                <p className="font-semibold text-slate-900">{sub.name}</p>
                <p className="text-xs text-slate-400">{sub.code} · {sub.teacherName}</p>
              </div>
              <Badge variant="indigo">{sub.creditHours} credits</Badge>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
