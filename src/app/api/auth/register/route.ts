import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { SESSION_COOKIE_NAME, signSessionToken } from "@/lib/auth";

const registerSchema = z.object({
  nama_lengkap: z.string().min(3, "Nama lengkap minimal 3 karakter"),
  email: z.string().email("Format email tidak valid"),
  no_hp: z.string().min(9, "Nomor HP minimal 9 digit"),
  password: z.string().min(6, "Kata sandi minimal 6 karakter"),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Data registrasi tidak valid" },
        { status: 400 }
      );
    }

    const emailNormalized = parsed.data.email.toLowerCase().trim();
    const existing = await prisma.user.findUnique({
      where: { email: emailNormalized },
    });

    if (existing) {
      return NextResponse.json(
        { error: "Email sudah terdaftar. Silakan masuk menggunakan akun Anda." },
        { status: 409 }
      );
    }

    const hashedPassword = await bcrypt.hash(parsed.data.password, 10);
    const user = await prisma.user.create({
      data: {
        nama_lengkap: parsed.data.nama_lengkap.trim(),
        email: emailNormalized,
        no_hp: parsed.data.no_hp.trim(),
        password: hashedPassword,
        role: "pelanggan",
      },
    });

    const token = await signSessionToken({
      id_user: user.id_user,
      nama_lengkap: user.nama_lengkap,
      email: user.email,
      role: "pelanggan",
    });

    const response = NextResponse.json(
      {
        user: {
          id_user: user.id_user,
          nama_lengkap: user.nama_lengkap,
          email: user.email,
          no_hp: user.no_hp,
          role: user.role,
        },
        redirectTo: "/",
      },
      { status: 201 }
    );

    response.cookies.set(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });

    return response;
  } catch (error) {
    console.error("Register error:", error);
    return NextResponse.json(
      { error: "Gagal mendaftarkan akun baru." },
      { status: 500 }
    );
  }
}
