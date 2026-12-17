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

    const now = new Date();
    const todayStart = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), 0, 0, 0)
    );
    const todayEnd = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), 23, 59, 59, 999)
    );

    const [
      allOrders,
      allWisata,
      pendingRefunds,
      todayUsedTickets,
    ] = await Promise.all([
      prisma.pemesanan.findMany({
        include: {
          pembayaran: true,
          pembatalanRefund: true,
          detailPemesanan: {
            include: {
              kategoriTiket: {
                include: { objekWisata: true },
              },
            },
          },
        },
      }),
      prisma.objekWisata.findMany({
        include: { kategoriTiket: true },
        orderBy: { id_wisata: "asc" },
      }),
      prisma.pembatalanRefund.findMany({
        where: { status_refund: "MENUNGGU" },
        include: {
          pemesanan: {
            include: {
              user: { select: { nama_lengkap: true, email: true } },
            },
          },
        },
        orderBy: { tgl_pengajuan: "desc" },
      }),
      prisma.eTicket.count({
        where: {
          status_tiket: "TERPAKAI",
          waktu_validasi: { gte: todayStart, lte: todayEnd },
        },
      }),
    ]);

    let totalPendapatan = 0;
    let penjualanHariIni = 0;
    let totalTiketTerjual = 0;
    let tiketKunjunganHariIni = 0;

    const wisataMap = new Map<
      number,
      { nama: string; pendapatan: number; tiket: number; kapasitasHarian: number; terjualHariIni: number }
    >();
    for (const w of allWisata) {
      const cap = w.kategoriTiket.reduce((a, k) => a + k.kapasitas_harian, 0);
      wisataMap.set(w.id_wisata, {
        nama: w.nama_wisata.replace("Taman Nasional ", "").replace(" (TMII)", ""),
        pendapatan: 0,
        tiket: 0,
        kapasitasHarian: cap,
        terjualHariIni: 0,
      });
    }

    // 7 hari terakhir untuk tren pengunjung & pendapatan
    const trendMap = new Map<
      string,
      { tanggal: string; label: string; pendapatan: number; pengunjung: number }
    >();
    for (let offset = -6; offset <= 0; offset++) {
      const d = new Date(
        Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + offset)
      );
      const key = d.toISOString().slice(0, 10);
      const label = new Intl.DateTimeFormat("id-ID", {
        day: "2-digit",
        month: "short",
      }).format(d);
      trendMap.set(key, { tanggal: key, label, pendapatan: 0, pengunjung: 0 });
    }

    for (const order of allOrders) {
      if (order.status_pesanan === "LUNAS") {
        totalPendapatan += order.total_harga;

        const orderDateKey = order.tgl_pemesanan.toISOString().slice(0, 10);
        const todayKey = todayStart.toISOString().slice(0, 10);
        if (orderDateKey === todayKey) {
          penjualanHariIni += order.total_harga;
        }

        const visitKey = order.tgl_kunjungan.toISOString().slice(0, 10);

        for (const d of order.detailPemesanan) {
          totalTiketTerjual += d.jumlah_tiket;
          if (visitKey === todayKey) {
            tiketKunjunganHariIni += d.jumlah_tiket;
          }

          const wEntry = wisataMap.get(d.kategoriTiket.id_wisata);
          if (wEntry) {
            wEntry.pendapatan += d.subtotal;
            wEntry.tiket += d.jumlah_tiket;
            if (visitKey === todayKey) {
              wEntry.terjualHariIni += d.jumlah_tiket;
            }
          }

          const trendEntry = trendMap.get(visitKey);
          if (trendEntry) {
            trendEntry.pendapatan += d.subtotal;
            trendEntry.pengunjung += d.jumlah_tiket;
          }
        }
      }
    }

    const totalKapasitasHarian = allWisata.reduce(
      (acc, w) =>
        acc + w.kategoriTiket.reduce((s, k) => s + k.kapasitas_harian, 0),
      0
    );

    const okupansiPersen =
      totalKapasitasHarian > 0
        ? Math.min(
            100,
            Math.round((tiketKunjunganHariIni / totalKapasitasHarian) * 1000) / 10
          )
        : 0;

    return NextResponse.json({
      kpi: {
        totalPendapatan,
        penjualanHariIni,
        totalTiketTerjual,
        okupansiPersen,
        tiketKunjunganHariIni,
        totalKapasitasHarian,
        refundMenunggu: pendingRefunds.length,
        gateCheckinHariIni: todayUsedTickets,
      },
      chartWisata: Array.from(wisataMap.values()),
      chartTrend: Array.from(trendMap.values()),
      pendingRefunds,
    });
  } catch (error) {
    console.error("GET /api/admin/dashboard error:", error);
    return NextResponse.json(
      { error: "Gagal memuat data dashboard admin." },
      { status: 500 }
    );
  }
}
