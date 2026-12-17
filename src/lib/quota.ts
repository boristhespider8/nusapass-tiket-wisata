import { prisma } from "./prisma";
import { getDayRangeUTC } from "./format";

let lastExpireCheck = 0;

/**
 * Mark expired MENUNGGU_BAYAR orders whose batas_bayar has passed
 * so their held quota is released automatically.
 */
export async function expireOverdueOrders(force = false): Promise<void> {
  const nowMs = Date.now();
  if (!force && nowMs - lastExpireCheck < 15_000) {
    return;
  }
  lastExpireCheck = nowMs;

  const now = new Date();
  const overdue = await prisma.pemesanan.findMany({
    where: {
      status_pesanan: "MENUNGGU_BAYAR",
      batas_bayar: { lt: now },
    },
    select: { id_pemesanan: true },
  });

  if (overdue.length === 0) return;

  const ids = overdue.map((o) => o.id_pemesanan);
  await prisma.$transaction([
    prisma.pemesanan.updateMany({
      where: { id_pemesanan: { in: ids } },
      data: { status_pesanan: "KEDALUWARSA" },
    }),
    prisma.pembayaran.updateMany({
      where: { id_pemesanan: { in: ids }, status_bayar: "PENDING" },
      data: { status_bayar: "GAGAL" },
    }),
  ]);
}

/**
 * Batch compute remaining quota for multiple destinations on a single YYYY-MM-DD date in 2 queries total.
 */
export async function getBatchRemainingQuotaForDate(
  wisataIds: number[],
  dateStr: string
): Promise<Map<number, number>> {
  await expireOverdueOrders();

  const result = new Map<number, number>();
  if (wisataIds.length === 0) return result;

  const { start, end } = getDayRangeUTC(dateStr);
  const now = new Date();

  const [categories, bookedDetails] = await Promise.all([
    prisma.kategoriTiket.findMany({
      where: { id_wisata: { in: wisataIds } },
      select: { id_kategori: true, id_wisata: true, kapasitas_harian: true },
    }),
    prisma.detailPemesanan.findMany({
      where: {
        kategoriTiket: { id_wisata: { in: wisataIds } },
        pemesanan: {
          tgl_kunjungan: { gte: start, lte: end },
          OR: [
            { status_pesanan: "LUNAS" },
            {
              status_pesanan: "MENUNGGU_BAYAR",
              batas_bayar: { gt: now },
            },
          ],
        },
      },
      select: {
        id_kategori: true,
        jumlah_tiket: true,
      },
    }),
  ]);

  const soldByCat = new Map<number, number>();
  for (const row of bookedDetails) {
    soldByCat.set(
      row.id_kategori,
      (soldByCat.get(row.id_kategori) ?? 0) + row.jumlah_tiket
    );
  }

  for (const cat of categories) {
    const sold = soldByCat.get(cat.id_kategori) ?? 0;
    const rem = Math.max(0, cat.kapasitas_harian - sold);
    result.set(cat.id_wisata, (result.get(cat.id_wisata) ?? 0) + rem);
  }

  return result;
}

/**
 * Compute real-time remaining quota for each ticket category of a destination on a given YYYY-MM-DD date.
 */
export async function getRemainingQuotaForWisata(
  idWisata: number,
  dateStr: string
): Promise<
  Array<{
    id_kategori: number;
    nama_kategori: string;
    harga_tiket: number;
    kapasitas_harian: number;
    terjual: number;
    sisa_kuota: number;
    keterangan: string;
  }>
> {
  await expireOverdueOrders();

  const { start, end } = getDayRangeUTC(dateStr);
  const now = new Date();

  const categories = await prisma.kategoriTiket.findMany({
    where: { id_wisata: idWisata },
    orderBy: { id_kategori: "asc" },
  });

  if (categories.length === 0) return [];

  const bookedDetails = await prisma.detailPemesanan.findMany({
    where: {
      id_kategori: { in: categories.map((c) => c.id_kategori) },
      pemesanan: {
        tgl_kunjungan: { gte: start, lte: end },
        OR: [
          { status_pesanan: "LUNAS" },
          {
            status_pesanan: "MENUNGGU_BAYAR",
            batas_bayar: { gt: now },
          },
        ],
      },
    },
    select: {
      id_kategori: true,
      jumlah_tiket: true,
    },
  });

  const soldMap = new Map<number, number>();
  for (const row of bookedDetails) {
    soldMap.set(
      row.id_kategori,
      (soldMap.get(row.id_kategori) ?? 0) + row.jumlah_tiket
    );
  }

  return categories.map((cat) => {
    const terjual = soldMap.get(cat.id_kategori) ?? 0;
    const sisa = Math.max(0, cat.kapasitas_harian - terjual);
    return {
      id_kategori: cat.id_kategori,
      nama_kategori: cat.nama_kategori,
      harga_tiket: cat.harga_tiket,
      kapasitas_harian: cat.kapasitas_harian,
      terjual,
      sisa_kuota: sisa,
      keterangan: cat.keterangan,
    };
  });
}

/**
 * Compute 21-day calendar availability for a destination in 2 queries total instead of 84 sequential queries.
 */
export async function getCalendarAvailabilityForWisata(
  idWisata: number,
  hariOperasional: string,
  hariLibur: string,
  days = 21
): Promise<
  Array<{
    tanggal: string;
    sisa_kuota: number;
    status: "TERSEDIA" | "TERBATAS" | "PENUH" | "TUTUP";
    reason?: string;
  }>
> {
  await expireOverdueOrders();

  const today = new Date();
  const startUTC = new Date(
    Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate(), 0, 0, 0, 0)
  );
  const endUTC = new Date(
    Date.UTC(
      today.getUTCFullYear(),
      today.getUTCMonth(),
      today.getUTCDate() + days - 1,
      23,
      59,
      59,
      999
    )
  );
  const now = new Date();

  const [categories, bookedDetails] = await Promise.all([
    prisma.kategoriTiket.findMany({
      where: { id_wisata: idWisata },
      select: { id_kategori: true, kapasitas_harian: true },
    }),
    prisma.detailPemesanan.findMany({
      where: {
        kategoriTiket: { id_wisata: idWisata },
        pemesanan: {
          tgl_kunjungan: { gte: startUTC, lte: endUTC },
          OR: [
            { status_pesanan: "LUNAS" },
            {
              status_pesanan: "MENUNGGU_BAYAR",
              batas_bayar: { gt: now },
            },
          ],
        },
      },
      select: {
        id_kategori: true,
        jumlah_tiket: true,
        pemesanan: { select: { tgl_kunjungan: true } },
      },
    }),
  ]);

  const totalCap = categories.reduce((a, c) => a + c.kapasitas_harian, 0);
  const soldByDateCat = new Map<string, Map<number, number>>();

  for (const row of bookedDetails) {
    const dateKey = row.pemesanan.tgl_kunjungan.toISOString().slice(0, 10);
    let catMap = soldByDateCat.get(dateKey);
    if (!catMap) {
      catMap = new Map<number, number>();
      soldByDateCat.set(dateKey, catMap);
    }
    catMap.set(
      row.id_kategori,
      (catMap.get(row.id_kategori) ?? 0) + row.jumlah_tiket
    );
  }

  const calendarDays: Array<{
    tanggal: string;
    sisa_kuota: number;
    status: "TERSEDIA" | "TERBATAS" | "PENUH" | "TUTUP";
    reason?: string;
  }> = [];

  for (let offset = 0; offset < days; offset++) {
    const dt = new Date(
      Date.UTC(
        today.getUTCFullYear(),
        today.getUTCMonth(),
        today.getUTCDate() + offset
      )
    );
    const dateStr = dt.toISOString().slice(0, 10);
    const dayClosed = isWisataClosedOnDate(hariOperasional, hariLibur, dateStr);
    if (dayClosed.closed) {
      calendarDays.push({
        tanggal: dateStr,
        sisa_kuota: 0,
        status: "TUTUP",
        reason: dayClosed.reason,
      });
    } else {
      const catMap = soldByDateCat.get(dateStr);
      let totalSisa = 0;
      for (const cat of categories) {
        const sold = catMap?.get(cat.id_kategori) ?? 0;
        totalSisa += Math.max(0, cat.kapasitas_harian - sold);
      }
      let status: "TERSEDIA" | "TERBATAS" | "PENUH" = "TERSEDIA";
      if (totalSisa <= 0) status = "PENUH";
      else if (totalCap > 0 && totalSisa / totalCap <= 0.25) status = "TERBATAS";
      calendarDays.push({
        tanggal: dateStr,
        sisa_kuota: totalSisa,
        status,
      });
    }
  }

  return calendarDays;
}

/**
 * Check if a destination is closed on a given date based on hari_operasional and hari_libur.
 */
export function isWisataClosedOnDate(
  hariOperasional: string,
  hariLibur: string,
  dateStr: string
): { closed: boolean; reason?: string } {
  const [y, m, d] = dateStr.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  const dayNames = [
    "Minggu",
    "Senin",
    "Selasa",
    "Rabu",
    "Kamis",
    "Jumat",
    "Sabtu",
  ];
  const dayName = dayNames[dt.getUTCDay()];

  const liburLower = hariLibur.toLowerCase();
  if (liburLower.includes(dateStr)) {
    return { closed: true, reason: `Tutup terjadwal (${dateStr})` };
  }
  if (liburLower.includes(dayName.toLowerCase())) {
    return { closed: true, reason: `Tutup rutin setiap hari ${dayName}` };
  }
  const opLower = hariOperasional.toLowerCase();
  if (opLower.includes("selasa - minggu") && dayName === "Senin") {
    return { closed: true, reason: "Tutup perawatan setiap hari Senin" };
  }

  return { closed: false };
}
