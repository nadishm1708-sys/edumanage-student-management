import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { getDashboardPathForRole } from "@/lib/session-token";

export default async function HomePage() {
  const session = await getSession();
  if (session) {
    redirect(getDashboardPathForRole(session.role));
  }
  redirect("/login");
}
