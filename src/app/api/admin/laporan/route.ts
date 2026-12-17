import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "@/lib/auth";
import { getDayRangeUTC } from "@/lib/format";

export async function GET(request: Request) {
  try {
    const session = await getServerSession();
    if (!session || session.role !== "admin") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const { searchParams } = new URL(request.url);
    const startDate = searchParams.get("startDate");
    const endDate = searchParams.get("endDate");
    const idWisata = Number(searchParams.get("idWisata") || 0);

    const dateFilter: { gte?: Date; lte?: Date } = {};
    if (startDate) {
      dateFilter.gte = getDayRangeUTC(startDate).start;
    }
    if (endDate) {
      dateFilter.lte = getDayRangeUTC(endDate).end;
    }

    const [orders, wisataList] = await Promise.all([
      prisma.pemesanan.findMany({
        where: {
          status_pesanan: { in: ["LUNAS", "DIBATALKAN"] },
          pembayaran: {
            status_bayar: { in: ["LUNAS", "REFUNDED"] },
          },
          ...(startDate || endDate ? { tgl_kunjungan: dateFilter } : {}),
        },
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
        orderBy: { tgl_kunjungan: "desc" },
      }),
      prisma.objekWisata.findMany({
        select: { id_wisata: true, nama_wisata: true },
        orderBy: { id_wisata: "asc" },
      }),
    ]);

    const rows: Array<{
      kode_booking: string;
      tgl_kunjungan: string;
      nama_wisata: string;
      kategori_tiket: string;
      jumlah_terjual: number;
      nominal_bruto: number;
      nominal_refund: number;
      pendapatan_bersih: number;
      status_pesanan: string;
    }> = [];

    for (const order of orders) {
      const relevantDetails =
        idWisata > 0
          ? order.detailPemesanan.filter(
              (d) => d.kategoriTiket.id_wisata === idWisata
            )
          : order.detailPemesanan;

      if (relevantDetails.length === 0) continue;

      const totalOrderSub = order.detailPemesanan.reduce(
        (a, d) => a + d.subtotal,
        0
      );
      const isRefunded =
        order.pembayaran?.status_bayar === "REFUNDED" &&
        order.pembatalanRefund?.status_refund === "DISETUJUI";
      const totalRefundOrder = isRefunded
        ? order.pembatalanRefund?.nominal_refund ?? 0
        : 0;

      for (const detail of relevantDetails) {
        const shareRatio =
          totalOrderSub > 0 ? detail.subtotal / totalOrderSub : 0;
        const refundPortion = Math.round(totalRefundOrder * shareRatio);
        const bruto = detail.subtotal;
        const bersih = bruto - refundPortion;

        rows.push({
          kode_booking: order.kode_booking,
          tgl_kunjungan: order.tgl_kunjungan.toISOString().slice(0, 10),
          nama_wisata: detail.kategoriTiket.objekWisata.nama_wisata,
          kategori_tiket: detail.kategoriTiket.nama_kategori,
          jumlah_terjual: detail.jumlah_tiket,
          nominal_bruto: bruto,
          nominal_refund: refundPortion,
          pendapatan_bersih: bersih,
          status_pesanan: order.status_pesanan,
        });
      }
    }

    const summary = rows.reduce(
      (acc, r) => ({
        totalTiket: acc.totalTiket + r.jumlah_terjual,
        totalBruto: acc.totalBruto + r.nominal_bruto,
        totalRefund: acc.totalRefund + r.nominal_refund,
        totalBersih: acc.totalBersih + r.pendapatan_bersih,
      }),
      { totalTiket: 0, totalBruto: 0, totalRefund: 0, totalBersih: 0 }
    );

    return NextResponse.json({ rows, summary, wisataList });
  } catch (error) {
    console.error("GET /api/admin/laporan error:", error);
    return NextResponse.json(
      { error: "Gagal menyusun laporan penjualan." },
      { status: 500 }
    );
  }
}
