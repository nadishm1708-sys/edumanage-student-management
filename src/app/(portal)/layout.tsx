import React from "react";
import { redirect } from "next/navigation";
import { getActiveSessionUser } from "@/lib/auth";
import { AppShell } from "@/components/layout/AppShell";

export default async function PortalLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getActiveSessionUser();
  if (!user) {
    redirect("/login");
  }

  return (
    <AppShell
      user={{
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        studentId: user.student?.id ?? null,
        teacherId: user.teacher?.id ?? null,
      }}
    >
      {children}
    </AppShell>
  );
}
