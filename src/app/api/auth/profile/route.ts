import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import {
  getServerSession,
  SESSION_COOKIE_NAME,
  signSessionToken,
  UserRole,
} from "@/lib/auth";

export async function GET() {
  const session = await getServerSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const user = await prisma.user.findUnique({
    where: { id_user: session.id_user },
    select: {
      id_user: true,
      nama_lengkap: true,
      email: true,
      no_hp: true,
      role: true,
      createdAt: true,
    },
  });

  if (!user) {
    return NextResponse.json(
      { error: "Pengguna tidak ditemukan." },
      { status: 404 }
    );
  }

  let stats: Record<string, number> = {};
  if (user.role === "pelanggan") {
    const [totalOrders, activeTickets] = await Promise.all([
      prisma.pemesanan.count({ where: { id_user: user.id_user } }),
      prisma.eTicket.count({
        where: {
          status_tiket: "AKTIF",
          detailPemesanan: { pemesanan: { id_user: user.id_user } },
        },
      }),
    ]);
    stats = { totalOrders, activeTickets };
  } else if (user.role === "petugas_gate") {
    const totalValidated = await prisma.eTicket.count({
      where: { id_petugas: user.id_user },
    });
    stats = { totalValidated };
  } else if (user.role === "admin") {
    const [totalWisata, pendingRefunds] = await Promise.all([
      prisma.objekWisata.count({ where: { status_aktif: true } }),
      prisma.pembatalanRefund.count({ where: { status_refund: "MENUNGGU" } }),
    ]);
    stats = { totalWisata, pendingRefunds };
  }

  return NextResponse.json({ user, stats });
}

const updateProfileSchema = z.object({
  nama_lengkap: z.string().min(3, "Nama lengkap minimal 3 karakter"),
  no_hp: z.string().min(9, "Nomor HP minimal 9 digit"),
  currentPassword: z.string().optional(),
  newPassword: z.string().optional(),
});

export async function PATCH(request: Request) {
  try {
    const session = await getServerSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const parsed = updateProfileSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Data profil tidak valid" },
        { status: 400 }
      );
    }

    const { nama_lengkap, no_hp, currentPassword, newPassword } = parsed.data;

    const dbUser = await prisma.user.findUnique({
      where: { id_user: session.id_user },
    });
    if (!dbUser) {
      return NextResponse.json(
        { error: "Akun tidak ditemukan." },
        { status: 404 }
      );
    }

    let updatedPasswordHash: string | undefined;
    if (newPassword && newPassword.trim().length > 0) {
      if (newPassword.trim().length < 6) {
        return NextResponse.json(
          { error: "Kata sandi baru minimal 6 karakter." },
          { status: 400 }
        );
      }
      if (!currentPassword) {
        return NextResponse.json(
          { error: "Masukkan kata sandi saat ini untuk mengganti kata sandi." },
          { status: 400 }
        );
      }
      const matches = await bcrypt.compare(currentPassword, dbUser.password);
      if (!matches) {
        return NextResponse.json(
          { error: "Kata sandi saat ini tidak sesuai." },
          { status: 400 }
        );
      }
      updatedPasswordHash = await bcrypt.hash(newPassword.trim(), 10);
    }

    const updated = await prisma.user.update({
      where: { id_user: session.id_user },
      data: {
        nama_lengkap: nama_lengkap.trim(),
        no_hp: no_hp.trim(),
        ...(updatedPasswordHash ? { password: updatedPasswordHash } : {}),
      },
      select: {
        id_user: true,
        nama_lengkap: true,
        email: true,
        no_hp: true,
        role: true,
        createdAt: true,
      },
    });

    const token = await signSessionToken({
      id_user: updated.id_user,
      nama_lengkap: updated.nama_lengkap,
      email: updated.email,
      role: updated.role as UserRole,
    });

    const response = NextResponse.json({
      message: "Profil berhasil diperbarui.",
      user: updated,
    });

    response.cookies.set(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });

    return response;
  } catch (error) {
    console.error("PATCH /api/auth/profile error:", error);
    return NextResponse.json(
      { error: "Gagal memperbarui profil." },
      { status: 500 }
    );
  }
}
