import { NextRequest, NextResponse } from "next/server";
import {
  SESSION_COOKIE_NAME,
  getDashboardPathForRole,
  verifySessionToken,
} from "@/lib/session-token";

const PUBLIC_PATHS = ["/login", "/register"];

const ADMIN_ONLY_PREFIXES = ["/admin", "/teachers", "/users", "/reports", "/academics", "/fees"];
const ADMIN_OR_TEACHER_PREFIXES = ["/teacher", "/students", "/attendance", "/examinations"];

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Skip static assets, internals, and API routes (API routes enforce their own RBAC)
  if (
    pathname.startsWith("/_next") ||
    pathname.startsWith("/api") ||
    pathname.startsWith("/favicon") ||
    pathname.includes(".")
  ) {
    return NextResponse.next();
  }

  const token = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  const session = await verifySessionToken(token);

  // Root redirect
  if (pathname === "/") {
    if (session) {
      return NextResponse.redirect(
        new URL(getDashboardPathForRole(session.role), request.url)
      );
    }
    return NextResponse.redirect(new URL("/login", request.url));
  }

  // Redirect logged-in users away from auth pages
  if (PUBLIC_PATHS.some((p) => pathname.startsWith(p))) {
    if (session) {
      return NextResponse.redirect(
        new URL(getDashboardPathForRole(session.role), request.url)
      );
    }
    return NextResponse.next();
  }

  // Require login for all protected pages
  if (!session) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("redirect", pathname);
    return NextResponse.redirect(loginUrl);
  }

  // Enforce role boundaries on routes
  if (
    ADMIN_ONLY_PREFIXES.some((p) => pathname.startsWith(p)) &&
    session.role !== "ADMIN"
  ) {
    // Allow teachers to view /academics read-only? Prompt limits academics management to admin.
    return NextResponse.redirect(
      new URL(getDashboardPathForRole(session.role), request.url)
    );
  }

  if (
    pathname.startsWith("/teacher") &&
    session.role !== "TEACHER" &&
    session.role !== "ADMIN"
  ) {
    return NextResponse.redirect(
      new URL(getDashboardPathForRole(session.role), request.url)
    );
  }

  if (
    ADMIN_OR_TEACHER_PREFIXES.some((p) => pathname.startsWith(p)) &&
    session.role === "STUDENT"
  ) {
    return NextResponse.redirect(
      new URL("/student/dashboard", request.url)
    );
  }

  if (pathname.startsWith("/student/") && session.role !== "STUDENT" && session.role !== "ADMIN") {
    return NextResponse.redirect(
      new URL(getDashboardPathForRole(session.role), request.url)
    );
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
