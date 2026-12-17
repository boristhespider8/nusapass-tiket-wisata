import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "@/lib/auth";

const refundSchema = z.object({
  id_pemesanan: z.number().int().positive(),
  alasan_batal: z.string().min(10, "Alasan pembatalan minimal 10 karakter"),
  rekening_tujuan: z
    .string()
    .min(6, "Masukkan nomor rekening / e-wallet tujuan dengan lengkap"),
});

export async function POST(request: Request) {
  try {
    const session = await getServerSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const parsed = refundSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Input refund tidak valid" },
        { status: 400 }
      );
    }

    const { id_pemesanan, alasan_batal, rekening_tujuan } = parsed.data;

    const booking = await prisma.pemesanan.findUnique({
      where: { id_pemesanan },
      include: {
        pembatalanRefund: true,
        detailPemesanan: {
          include: { eTickets: true },
        },
      },
    });

    if (!booking) {
      return NextResponse.json(
        { error: "Pemesanan tidak ditemukan." },
        { status: 404 }
      );
    }

    if (booking.id_user !== session.id_user) {
      return NextResponse.json(
        { error: "Anda tidak berhak mengajukan refund untuk pesanan ini." },
        { status: 403 }
      );
    }

    if (booking.status_pesanan !== "LUNAS") {
      return NextResponse.json(
        { error: "Hanya pesanan berstatus LUNAS yang dapat diajukan refund." },
        { status: 400 }
      );
    }

    if (booking.pembatalanRefund) {
      return NextResponse.json(
        { error: "Pengajuan refund untuk pesanan ini sudah pernah dibuat." },
        { status: 409 }
      );
    }

    // Validasi seluruh e-ticket harus berstatus AKTIF
    const allTickets = booking.detailPemesanan.flatMap((d) => d.eTickets);
    if (
      allTickets.length === 0 ||
      allTickets.some((t) => t.status_tiket !== "AKTIF")
    ) {
      return NextResponse.json(
        {
          error:
            "Pembatalan ditolak: terdapat tiket yang sudah dipindai / terpakai / tidak aktif.",
        },
        { status: 400 }
      );
    }

    // Validasi H-1 sebelum tgl_kunjungan
    const now = new Date();
    const tomorrowUTC = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1)
    );
    const visitDateUTC = new Date(
      Date.UTC(
        booking.tgl_kunjungan.getUTCFullYear(),
        booking.tgl_kunjungan.getUTCMonth(),
        booking.tgl_kunjungan.getUTCDate()
      )
    );

    if (visitDateUTC < tomorrowUTC) {
      return NextResponse.json(
        {
          error:
            "Batas waktu pengajuan pembatalan maksimal H-1 sebelum tanggal kunjungan.",
        },
        { status: 400 }
      );
    }

    // Potongan biaya admin 10% dari harga tiket (di luar biaya layanan)
    const ticketBaseAmount = Math.max(
      0,
      booking.total_harga - booking.biaya_layanan
    );
    const nominalRefund = Math.round(ticketBaseAmount * 0.9);

    const created = await prisma.pembatalanRefund.create({
      data: {
        id_pemesanan,
        alasan_batal: alasan_batal.trim(),
        rekening_tujuan: rekening_tujuan.trim(),
        nominal_refund: nominalRefund,
        status_refund: "MENUNGGU",
      },
    });

    return NextResponse.json(
      {
        message: "Pengajuan pembatalan & refund berhasil dikirim ke Admin.",
        data: created,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST /api/refund error:", error);
    return NextResponse.json(
      { error: "Gagal mengajukan pembatalan refund." },
      { status: 500 }
    );
  }
}
