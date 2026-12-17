import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "@/lib/prisma";

const resetSchema = z.object({
  email: z.string().email("Format email tidak valid"),
  newPassword: z.string().min(6, "Kata sandi baru minimal 6 karakter"),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = resetSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Input tidak valid" },
        { status: 400 }
      );
    }

    const emailNormalized = parsed.data.email.toLowerCase().trim();
    const user = await prisma.user.findUnique({
      where: { email: emailNormalized },
    });

    if (!user) {
      return NextResponse.json(
        { error: "Email tidak ditemukan dalam sistem." },
        { status: 404 }
      );
    }

    const hashedPassword = await bcrypt.hash(parsed.data.newPassword, 10);
    await prisma.user.update({
      where: { id_user: user.id_user },
      data: { password: hashedPassword },
    });

    return NextResponse.json({
      message:
        "Kata sandi berhasil diperbarui (Simulasi Reset Password). Silakan login dengan kata sandi baru Anda.",
    });
  } catch (error) {
    console.error("Forgot password error:", error);
    return NextResponse.json(
      { error: "Gagal memproses pemulihan kata sandi." },
      { status: 500 }
    );
  }
}
