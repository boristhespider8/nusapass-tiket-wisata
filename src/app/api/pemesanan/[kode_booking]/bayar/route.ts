import { NextResponse } from "next/server";
import crypto from "crypto";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "@/lib/auth";
import { expireOverdueOrders } from "@/lib/quota";

const paySchema = z.object({
  metode_bayar: z.enum(["Virtual Account", "QRIS", "E-Wallet"]).optional(),
});

export async function POST(
  request: Request,
  context: { params: Promise<{ kode_booking: string }> }
) {
  try {
    const session = await getServerSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await expireOverdueOrders();

    const { kode_booking } = await context.params;
    const body = await request.json().catch(() => ({}));
    const parsed = paySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Metode pembayaran tidak valid." },
        { status: 400 }
      );
    }

    const updated = await prisma.$transaction(async (tx) => {
      const booking = await tx.pemesanan.findUnique({
        where: { kode_booking },
        include: {
          detailPemesanan: true,
          pembayaran: true,
        },
      });

      if (!booking) {
        throw new Error("NOT_FOUND:Pemesanan tidak ditemukan.");
      }

      if (booking.id_user !== session.id_user && session.role !== "admin") {
        throw new Error("FORBIDDEN:Akses ditolak.");
      }

      if (booking.status_pesanan === "LUNAS") {
        return booking;
      }

      const now = new Date();
      if (
        booking.status_pesanan === "KEDALUWARSA" ||
        booking.batas_bayar < now
      ) {
        await tx.pemesanan.update({
          where: { id_pemesanan: booking.id_pemesanan },
          data: { status_pesanan: "KEDALUWARSA" },
        });
        throw new Error(
          "EXPIRED:Batas waktu pembayaran 60 menit telah habis. Silakan buat pesanan ulang."
        );
      }

      if (booking.status_pesanan === "DIBATALKAN") {
        throw new Error("CANCELLED:Pesanan ini telah dibatalkan.");
      }

      // Update status pemesanan & pembayaran menjadi LUNAS
      await tx.pemesanan.update({
        where: { id_pemesanan: booking.id_pemesanan },
        data: { status_pesanan: "LUNAS" },
      });

      await tx.pembayaran.update({
        where: { id_pemesanan: booking.id_pemesanan },
        data: {
          status_bayar: "LUNAS",
          waktu_bayar: now,
          ...(parsed.data.metode_bayar
            ? { metode_bayar: parsed.data.metode_bayar }
            : {}),
        },
      });

      // Generate e_ticket dengan kode_qr unik untuk setiap lembar tiket
      const existingTickets = await tx.eTicket.count({
        where: { detailPemesanan: { id_pemesanan: booking.id_pemesanan } },
      });

      if (existingTickets === 0) {
        for (const detail of booking.detailPemesanan) {
          for (let i = 1; i <= detail.jumlah_tiket; i++) {
            const randHex = crypto.randomBytes(3).toString("hex").toUpperCase();
            const kodeQr = `NP-${booking.kode_booking.replace("BKG-", "")}-${detail.id_detail}-${String(i).padStart(2, "0")}-${randHex}`;
            await tx.eTicket.create({
              data: {
                id_detail: detail.id_detail,
                kode_qr: kodeQr,
                status_tiket: "AKTIF",
              },
            });
          }
        }
      }

      return tx.pemesanan.findUnique({
        where: { id_pemesanan: booking.id_pemesanan },
        include: {
          pembayaran: true,
          detailPemesanan: {
            include: {
              kategoriTiket: { include: { objekWisata: true } },
              eTickets: true,
            },
          },
        },
      });
    });

    return NextResponse.json({
      message: "Pembayaran berhasil dikonfirmasi LUNAS dan E-Ticket diterbitkan.",
      data: updated,
    });
  } catch (error) {
    const msg = error instanceof Error ? error.message : "";
    if (msg.startsWith("NOT_FOUND:")) {
      return NextResponse.json(
        { error: msg.replace("NOT_FOUND:", "") },
        { status: 404 }
      );
    }
    if (msg.startsWith("FORBIDDEN:")) {
      return NextResponse.json(
        { error: msg.replace("FORBIDDEN:", "") },
        { status: 403 }
      );
    }
    if (msg.startsWith("EXPIRED:") || msg.startsWith("CANCELLED:")) {
      return NextResponse.json(
        { error: msg.split(":").slice(1).join(":") },
        { status: 400 }
      );
    }
    console.error("POST /api/pemesanan/[kode_booking]/bayar error:", error);
    return NextResponse.json(
      { error: "Gagal memproses pembayaran." },
      { status: 500 }
    );
  }
}
