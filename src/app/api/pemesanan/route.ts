import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "@/lib/auth";
import { getDayRangeUTC, normalizeVisitDate } from "@/lib/format";
import { expireOverdueOrders, isWisataClosedOnDate } from "@/lib/quota";

const createOrderSchema = z.object({
  id_wisata: z.number().int().positive(),
  tgl_kunjungan: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Format tanggal harus YYYY-MM-DD"),
  metode_bayar: z
    .enum(["Virtual Account", "QRIS", "E-Wallet"])
    .default("QRIS"),
  items: z
    .array(
      z.object({
        id_kategori: z.number().int().positive(),
        jumlah_tiket: z.number().int().min(1).max(50),
      })
    )
    .min(1, "Pilih minimal 1 kategori tiket"),
});

export async function POST(request: Request) {
  try {
    const session = await getServerSession();
    if (!session) {
      return NextResponse.json(
        { error: "Silakan login terlebih dahulu untuk memesan tiket." },
        { status: 401 }
      );
    }

    const body = await request.json();
    const parsed = createOrderSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Data pemesanan tidak valid" },
        { status: 400 }
      );
    }

    const { id_wisata, tgl_kunjungan, metode_bayar, items } = parsed.data;

    // Pastikan tanggal kunjungan tidak di masa lalu
    const todayStr = new Date().toISOString().slice(0, 10);
    if (tgl_kunjungan < todayStr) {
      return NextResponse.json(
        { error: "Tanggal kunjungan tidak boleh di masa lalu." },
        { status: 400 }
      );
    }

    await expireOverdueOrders();

    const result = await prisma.$transaction(async (tx) => {
      const wisata = await tx.objekWisata.findUnique({
        where: { id_wisata },
        include: { kategoriTiket: true },
      });

      if (!wisata || !wisata.status_aktif) {
        throw new Error("NOT_FOUND:Objek wisata tidak ditemukan atau tidak aktif.");
      }

      const closed = isWisataClosedOnDate(
        wisata.hari_operasional,
        wisata.hari_libur,
        tgl_kunjungan
      );
      if (closed.closed) {
        throw new Error(
          `CLOSED:Objek wisata tutup pada tanggal tersebut (${closed.reason}).`
        );
      }

      const { start, end } = getDayRangeUTC(tgl_kunjungan);
      const now = new Date();

      const detailInputs: Array<{
        id_kategori: number;
        jumlah_tiket: number;
        harga_satuan: number;
        subtotal: number;
      }> = [];

      let subtotalSum = 0;

      for (const item of items) {
        const kategori = wisata.kategoriTiket.find(
          (k) => k.id_kategori === item.id_kategori
        );
        if (!kategori) {
          throw new Error(
            "BAD_CAT:Kategori tiket tidak sesuai dengan objek wisata yang dipilih."
          );
        }

        // Hitung kuota real-time pada tanggal tgl_kunjungan
        const booked = await tx.detailPemesanan.findMany({
          where: {
            id_kategori: kategori.id_kategori,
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
          select: { jumlah_tiket: true },
        });

        const terjual = booked.reduce((acc, b) => acc + b.jumlah_tiket, 0);
        const sisa = Math.max(0, kategori.kapasitas_harian - terjual);

        if (item.jumlah_tiket > sisa) {
          throw new Error(
            `QUOTA_FULL:Kuota Penuh untuk kategori "${kategori.nama_kategori}" (tersisa ${sisa} tiket pada ${tgl_kunjungan}).`
          );
        }

        const subtotal = kategori.harga_tiket * item.jumlah_tiket;
        subtotalSum += subtotal;
        detailInputs.push({
          id_kategori: kategori.id_kategori,
          jumlah_tiket: item.jumlah_tiket,
          harga_satuan: kategori.harga_tiket,
          subtotal,
        });
      }

      const biayaLayanan = 5000;
      const totalHarga = subtotalSum + biayaLayanan;
      const randomDigits = String(Math.floor(1000 + Math.random() * 9000));
      const timeSuffix = String(Date.now()).slice(-3);
      const kodeBooking = `BKG-${now.getFullYear()}${randomDigits}${timeSuffix}`;
      const batasBayar = new Date(now.getTime() + 60 * 60 * 1000); // 60 menit

      const created = await tx.pemesanan.create({
        data: {
          id_user: session.id_user,
          kode_booking: kodeBooking,
          tgl_pemesanan: now,
          tgl_kunjungan: normalizeVisitDate(tgl_kunjungan),
          batas_bayar: batasBayar,
          biaya_layanan: biayaLayanan,
          total_harga: totalHarga,
          status_pesanan: "MENUNGGU_BAYAR",
          detailPemesanan: {
            create: detailInputs,
          },
          pembayaran: {
            create: {
              metode_bayar,
              nominal_bayar: totalHarga,
              status_bayar: "PENDING",
            },
          },
        },
        include: {
          detailPemesanan: {
            include: { kategoriTiket: true },
          },
          pembayaran: true,
        },
      });

      return created;
    });

    return NextResponse.json({ data: result }, { status: 201 });
  } catch (error) {
    const msg = error instanceof Error ? error.message : "";
    if (msg.startsWith("QUOTA_FULL:")) {
      return NextResponse.json(
        { error: msg.replace("QUOTA_FULL:", "") },
        { status: 409 }
      );
    }
    if (msg.startsWith("CLOSED:") || msg.startsWith("BAD_CAT:")) {
      return NextResponse.json(
        { error: msg.split(":").slice(1).join(":") },
        { status: 400 }
      );
    }
    if (msg.startsWith("NOT_FOUND:")) {
      return NextResponse.json(
        { error: msg.replace("NOT_FOUND:", "") },
        { status: 404 }
      );
    }
    console.error("POST /api/pemesanan error:", error);
    return NextResponse.json(
      { error: "Gagal membuat pesanan tiket." },
      { status: 500 }
    );
  }
}
