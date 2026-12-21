import bcrypt from "bcryptjs";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  SESSION_COOKIE_NAME,
  SESSION_MAX_AGE_SECONDS,
  SessionPayload,
  UserRole,
  signSessionToken,
  verifySessionToken,
} from "@/lib/session-token";

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 10);
}

export async function verifyPassword(
  password: string,
  hash: string
): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export async function getSession(): Promise<SessionPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  return verifySessionToken(token);
}

export async function getActiveSessionUser() {
  const session = await getSession();
  if (!session) return null;

  const user = await prisma.user.findUnique({
    where: { id: session.userId },
    select: {
      id: true,
      email: true,
      name: true,
      role: true,
      isActive: true,
      avatarUrl: true,
      createdAt: true,
      student: {
        select: {
          id: true,
          studentCode: true,
          classId: true,
        },
      },
      teacher: {
        select: {
          id: true,
          teacherCode: true,
        },
      },
    },
  });

  if (!user || !user.isActive) return null;
  return user;
}

export async function setSessionCookie(
  response: NextResponse,
  payload: SessionPayload
): Promise<NextResponse> {
  const token = await signSessionToken(payload);
  const isSecure =
    process.env.COOKIE_SECURE === "true" ||
    (process.env.NODE_ENV === "production" &&
      (process.env.NEXT_PUBLIC_APP_URL?.startsWith("https://") ?? false));
  response.cookies.set({
    name: SESSION_COOKIE_NAME,
    value: token,
    httpOnly: true,
    sameSite: "lax",
    secure: isSecure,
    path: "/",
    maxAge: SESSION_MAX_AGE_SECONDS,
  });
  return response;
}

export function clearSessionCookie(response: NextResponse): NextResponse {
  const isSecure =
    process.env.COOKIE_SECURE === "true" ||
    (process.env.NODE_ENV === "production" &&
      (process.env.NEXT_PUBLIC_APP_URL?.startsWith("https://") ?? false));
  response.cookies.set({
    name: SESSION_COOKIE_NAME,
    value: "",
    httpOnly: true,
    sameSite: "lax",
    secure: isSecure,
    path: "/",
    maxAge: 0,
  });
  return response;
}

export async function requireRole(
  allowedRoles: UserRole[]
): Promise<
  | { ok: true; session: SessionPayload }
  | { ok: false; response: NextResponse }
> {
  const session = await getSession();
  if (!session) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Authentication required" },
        { status: 401 }
      ),
    };
  }

  // Re-verify account is still active in DB
  const user = await prisma.user.findUnique({
    where: { id: session.userId },
    select: { id: true, role: true, isActive: true, name: true, email: true, student: { select: { id: true } }, teacher: { select: { id: true } } },
  });

  if (!user || !user.isActive) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Account is inactive or no longer exists" },
        { status: 401 }
      ),
    };
  }

  if (!allowedRoles.includes(user.role)) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "You do not have permission to perform this action" },
        { status: 403 }
      ),
    };
  }

  return {
    ok: true,
    session: {
      userId: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      studentId: user.student?.id ?? null,
      teacherId: user.teacher?.id ?? null,
    },
  };
}

export async function getTeacherAssignedClassIds(
  teacherId: string
): Promise<string[]> {
  const [homerooms, assignments] = await Promise.all([
    prisma.class.findMany({
      where: { teacherId },
      select: { id: true },
    }),
    prisma.classSubject.findMany({
      where: { teacherId },
      select: { classId: true },
    }),
  ]);

  const idSet = new Set<string>();
  for (const c of homerooms) idSet.add(c.id);
  for (const a of assignments) idSet.add(a.classId);
  return Array.from(idSet);
}
