import { SignJWT, jwtVerify } from "jose";

export type UserRole = "ADMIN" | "TEACHER" | "STUDENT";

export interface SessionPayload {
  userId: string;
  email: string;
  name: string;
  role: UserRole;
  studentId?: string | null;
  teacherId?: string | null;
}

export const SESSION_COOKIE_NAME = "edumanage_session";
export const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 7; // 7 days

function getSecretKey(): Uint8Array {
  const secret =
    process.env.JWT_SECRET || "edumanage-local-dev-secret-change-in-production-32chars";
  return new TextEncoder().encode(secret);
}

export async function signSessionToken(payload: SessionPayload): Promise<string> {
  return new SignJWT({ ...payload })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${SESSION_MAX_AGE_SECONDS}s`)
    .sign(getSecretKey());
}

export async function verifySessionToken(
  token: string | undefined | null
): Promise<SessionPayload | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, getSecretKey());
    if (
      typeof payload.userId !== "string" ||
      typeof payload.email !== "string" ||
      typeof payload.name !== "string" ||
      (payload.role !== "ADMIN" &&
        payload.role !== "TEACHER" &&
        payload.role !== "STUDENT")
    ) {
      return null;
    }
    return {
      userId: payload.userId,
      email: payload.email,
      name: payload.name,
      role: payload.role,
      studentId: typeof payload.studentId === "string" ? payload.studentId : null,
      teacherId: typeof payload.teacherId === "string" ? payload.teacherId : null,
    };
  } catch {
    return null;
  }
}

export function getDashboardPathForRole(role: UserRole): string {
  switch (role) {
    case "ADMIN":
      return "/admin/dashboard";
    case "TEACHER":
      return "/teacher/dashboard";
    case "STUDENT":
      return "/student/dashboard";
    default:
      return "/login";
  }
}
