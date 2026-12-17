import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { toDateInputValue } from "@/lib/format";
import {
  expireOverdueOrders,
  getBatchRemainingQuotaForDate,
  isWisataClosedOnDate,
} from "@/lib/quota";

export async function GET(request: Request) {
  try {
    await expireOverdueOrders();

    const { searchParams } = new URL(request.url);
    const q = (searchParams.get("q") || "").trim().toLowerCase();
    const kategori = (searchParams.get("kategori") || "").trim();
    const lokasi = (searchParams.get("lokasi") || "").trim().toLowerCase();
    const minHarga = Number(searchParams.get("minHarga") || 0);
    const maxHarga = Number(searchParams.get("maxHarga") || 0);
    const tanggal =
      searchParams.get("tanggal") || toDateInputValue(new Date());
    const hanyaTersedia = searchParams.get("tersedia") === "true";

    const list = await prisma.objekWisata.findMany({
      where: {
        status_aktif: true,
        ...(kategori && kategori !== "Semua"
          ? { kategori_wisata: kategori }
          : {}),
      },
      include: {
        kategoriTiket: {
          orderBy: { harga_tiket: "asc" },
        },
      },
      orderBy: { id_wisata: "asc" },
    });

    const quotaMap = await getBatchRemainingQuotaForDate(
      list.map((w) => w.id_wisata),
      tanggal
    );

    const enriched = list.map((w) => {
      const totalKapasitas = w.kategoriTiket.reduce(
        (acc, c) => acc + c.kapasitas_harian,
        0
      );
      const totalSisa = quotaMap.get(w.id_wisata) ?? 0;
      const closedStatus = isWisataClosedOnDate(
        w.hari_operasional,
        w.hari_libur,
        tanggal
      );
      const hargaMulai =
        w.kategoriTiket.length > 0
          ? Math.min(...w.kategoriTiket.map((k) => k.harga_tiket))
          : 0;

      return {
        ...w,
        harga_mulai: hargaMulai,
        total_kapasitas: totalKapasitas,
        total_sisa_kuota: closedStatus.closed ? 0 : totalSisa,
        tutup_pada_tanggal: closedStatus.closed,
        alasan_tutup: closedStatus.reason ?? null,
      };
    });

    const filtered = enriched.filter((w) => {
      if (
        q &&
        !w.nama_wisata.toLowerCase().includes(q) &&
        !w.alamat_lokasi.toLowerCase().includes(q) &&
        !w.kategori_wisata.toLowerCase().includes(q)
      ) {
        return false;
      }
      if (lokasi && !w.alamat_lokasi.toLowerCase().includes(lokasi)) {
        return false;
      }
      if (minHarga > 0 && w.harga_mulai < minHarga) {
        return false;
      }
      if (maxHarga > 0 && w.harga_mulai > maxHarga) {
        return false;
      }
      if (hanyaTersedia && (w.total_sisa_kuota <= 0 || w.tutup_pada_tanggal)) {
        return false;
      }
      return true;
    });

    return NextResponse.json({ data: filtered, tanggal });
  } catch (error) {
    console.error("GET /api/wisata error:", error);
    return NextResponse.json(
      { error: "Gagal memuat daftar objek wisata." },
      { status: 500 }
    );
  }
}
