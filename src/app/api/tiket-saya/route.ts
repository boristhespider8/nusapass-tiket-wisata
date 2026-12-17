import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "@/lib/auth";
import { expireOverdueOrders } from "@/lib/quota";

export async function GET() {
  try {
    const session = await getServerSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await expireOverdueOrders();

    const orders = await prisma.pemesanan.findMany({
      where: { id_user: session.id_user },
      include: {
        user: {
          select: { nama_lengkap: true, email: true, no_hp: true },
        },
        pembayaran: true,
        pembatalanRefund: true,
        detailPemesanan: {
          include: {
            kategoriTiket: {
              include: { objekWisata: true },
            },
            eTickets: {
              orderBy: { id_eticket: "asc" },
            },
          },
        },
      },
      orderBy: { tgl_pemesanan: "desc" },
    });

    return NextResponse.json({ data: orders });
  } catch (error) {
    console.error("GET /api/tiket-saya error:", error);
    return NextResponse.json(
      { error: "Gagal memuat daftar tiket Anda." },
      { status: 500 }
    );
  }
}
