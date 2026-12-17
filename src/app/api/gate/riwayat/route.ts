import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "@/lib/auth";

export async function GET() {
  try {
    const session = await getServerSession();
    if (
      !session ||
      (session.role !== "petugas_gate" && session.role !== "admin")
    ) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const now = new Date();
    const todayStart = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), 0, 0, 0)
    );
    const todayEnd = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), 23, 59, 59, 999)
    );

    const [riwayat, activeTodaySamples, countValidatedToday] = await Promise.all([
      prisma.eTicket.findMany({
        where: { status_tiket: "TERPAKAI" },
        include: {
          petugas: { select: { nama_lengkap: true } },
          detailPemesanan: {
            include: {
              kategoriTiket: {
                include: { objekWisata: { select: { nama_wisata: true } } },
              },
              pemesanan: {
                include: {
                  user: { select: { nama_lengkap: true } },
                },
              },
            },
          },
        },
        orderBy: { waktu_validasi: "desc" },
        take: 15,
      }),
      prisma.eTicket.findMany({
        where: {
          status_tiket: "AKTIF",
          detailPemesanan: {
            pemesanan: {
              status_pesanan: "LUNAS",
              tgl_kunjungan: { gte: todayStart, lte: todayEnd },
            },
          },
        },
        include: {
          detailPemesanan: {
            include: {
              kategoriTiket: {
                include: { objekWisata: { select: { nama_wisata: true } } },
              },
              pemesanan: {
                include: {
                  user: { select: { nama_lengkap: true } },
                },
              },
            },
          },
        },
        take: 6,
      }),
      prisma.eTicket.count({
        where: {
          status_tiket: "TERPAKAI",
          waktu_validasi: { gte: todayStart, lte: todayEnd },
        },
      }),
    ]);

    return NextResponse.json({
      riwayat,
      activeTodaySamples,
      countValidatedToday,
    });
  } catch (error) {
    console.error("GET /api/gate/riwayat error:", error);
    return NextResponse.json(
      { error: "Gagal memuat riwayat validasi." },
      { status: 500 }
    );
  }
}
