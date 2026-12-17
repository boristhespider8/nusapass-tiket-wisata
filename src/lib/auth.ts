import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";

export type UserRole = "pelanggan" | "admin" | "petugas_gate";

export interface SessionPayload {
  id_user: number;
  nama_lengkap: string;
  email: string;
  role: UserRole;
}

export const SESSION_COOKIE_NAME = "nusapass_session";

function getSecretKey(): Uint8Array {
  const secret =
    process.env.JWT_SECRET || "nusapass-wisata-secret-key-2026-local-dev";
  return new TextEncoder().encode(secret);
}

export async function signSessionToken(payload: SessionPayload): Promise<string> {
  return new SignJWT({ ...payload })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(getSecretKey());
}

export async function verifySessionToken(
  token: string
): Promise<SessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getSecretKey());
    if (
      typeof payload.id_user !== "number" ||
      typeof payload.email !== "string" ||
      typeof payload.role !== "string" ||
      typeof payload.nama_lengkap !== "string"
    ) {
      return null;
    }
    return {
      id_user: payload.id_user,
      nama_lengkap: payload.nama_lengkap,
      email: payload.email,
      role: payload.role as UserRole,
    };
  } catch {
    return null;
  }
}

export async function getServerSession(): Promise<SessionPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;
  return verifySessionToken(token);
}

export function getRedirectByRole(role: UserRole): string {
  switch (role) {
    case "admin":
      return "/admin/dashboard";
    case "petugas_gate":
      return "/gate/scanner";
    case "pelanggan":
    default:
      return "/tiket-saya";
  }
}
