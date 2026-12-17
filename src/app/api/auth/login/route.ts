import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import {
  getRedirectByRole,
  SESSION_COOKIE_NAME,
  signSessionToken,
  UserRole,
} from "@/lib/auth";

const loginSchema = z.object({
  email: z.string().email("Format email tidak valid"),
  password: z.string().min(1, "Kata sandi wajib diisi"),
  expectedRole: z.enum(["pelanggan", "admin", "petugas_gate"]).optional(),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Input tidak valid" },
        { status: 400 }
      );
    }

    const { email, password, expectedRole } = parsed.data;
    const user = await prisma.user.findUnique({
      where: { email: email.toLowerCase().trim() },
    });

    if (!user) {
      return NextResponse.json(
        { error: "Email atau kata sandi salah." },
        { status: 401 }
      );
    }

    const valid = await bcrypt.compare(password, user.password);
    if (!valid) {
      return NextResponse.json(
        { error: "Email atau kata sandi salah." },
        { status: 401 }
      );
    }

    if (expectedRole && user.role !== expectedRole) {
      const roleLabels: Record<UserRole, string> = {
        pelanggan: "Pelanggan",
        admin: "Admin Pengelola",
        petugas_gate: "Staff / Petugas Gate",
      };
      return NextResponse.json(
        {
          error: `Akun ini terdaftar sebagai ${roleLabels[user.role as UserRole]}. Silakan pilih tab peran yang sesuai.`,
        },
        { status: 403 }
      );
    }

    const role = user.role as UserRole;
    const token = await signSessionToken({
      id_user: user.id_user,
      nama_lengkap: user.nama_lengkap,
      email: user.email,
      role,
    });

    const response = NextResponse.json({
      user: {
        id_user: user.id_user,
        nama_lengkap: user.nama_lengkap,
        email: user.email,
        no_hp: user.no_hp,
        role,
      },
      redirectTo: getRedirectByRole(role),
    });

    response.cookies.set(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });

    return response;
  } catch (error) {
    console.error("Login error:", error);
    return NextResponse.json(
      { error: "Terjadi kesalahan server saat login." },
      { status: 500 }
    );
  }
}
