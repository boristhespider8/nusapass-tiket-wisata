import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "@/lib/auth";
import { expireOverdueOrders } from "@/lib/quota";

export async function GET() {
  try {
    const session = await getServerSession();
    if (!session || session.role !== "admin") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    await expireOverdueOrders();

    const [transaksi, refunds] = await Promise.all([
      prisma.pemesanan.findMany({
        include: {
          user: {
            select: { nama_lengkap: true, email: true, no_hp: true },
          },
          pembayaran: true,
          pembatalanRefund: true,
          detailPemesanan: {
            include: {
              kategoriTiket: {
                include: { objekWisata: { select: { nama_wisata: true } } },
              },
              eTickets: {
                select: { id_eticket: true, status_tiket: true },
              },
            },
          },
        },
        orderBy: { tgl_pemesanan: "desc" },
      }),
      prisma.pembatalanRefund.findMany({
        include: {
          pemesanan: {
            include: {
              user: { select: { nama_lengkap: true, email: true, no_hp: true } },
              detailPemesanan: {
                include: {
                  kategoriTiket: {
                    include: { objekWisata: { select: { nama_wisata: true } } },
                  },
                },
              },
            },
          },
        },
        orderBy: { tgl_pengajuan: "desc" },
      }),
    ]);

    return NextResponse.json({ transaksi, refunds });
  } catch (error) {
    console.error("GET /api/admin/transaksi error:", error);
    return NextResponse.json(
      { error: "Gagal memuat data transaksi dan refund." },
      { status: 500 }
    );
  }
}
