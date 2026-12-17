import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "@/lib/auth";
import { formatTanggalID, formatWaktu } from "@/lib/format";

const scanSchema = z.object({
  kode: z.string().min(3, "Masukkan kode QR atau kode booking"),
});

export async function POST(request: Request) {
  try {
    const session = await getServerSession();
    if (
      !session ||
      (session.role !== "petugas_gate" && session.role !== "admin")
    ) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const body = await request.json();
    const parsed = scanSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          valid: false,
          status: "INVALID_INPUT",
          reason: parsed.error.issues[0]?.message || "Kode tidak valid",
        },
        { status: 400 }
      );
    }

    const inputKode = parsed.data.kode.trim().toUpperCase();
    const now = new Date();
    const todayStr = now.toISOString().slice(0, 10);

    const outcome = await prisma.$transaction(async (tx) => {
      // 1. Cari langsung berdasarkan kode_qr
      let ticket = await tx.eTicket.findUnique({
        where: { kode_qr: inputKode },
        include: {
          petugas: { select: { nama_lengkap: true } },
          detailPemesanan: {
            include: {
              kategoriTiket: { include: { objekWisata: true } },
              pemesanan: {
                include: {
                  user: { select: { nama_lengkap: true, email: true, no_hp: true } },
                },
              },
            },
          },
        },
      });

      // 2. Jika tidak ketemu, cek apakah input adalah kode_booking (BKG-...)
      if (!ticket) {
        const booking = await tx.pemesanan.findUnique({
          where: { kode_booking: inputKode },
          include: {
            user: { select: { nama_lengkap: true, email: true, no_hp: true } },
            detailPemesanan: {
              include: {
                kategoriTiket: { include: { objekWisata: true } },
                eTickets: {
                  include: { petugas: { select: { nama_lengkap: true } } },
                  orderBy: { id_eticket: "asc" },
                },
              },
            },
          },
        });

        if (booking) {
          const allTickets = booking.detailPemesanan.flatMap((d) =>
            d.eTickets.map((t) => ({
              ...t,
              detailPemesanan: {
                ...d,
                pemesanan: booking,
              },
            }))
          );

          const firstActive = allTickets.find((t) => t.status_tiket === "AKTIF");
          ticket = firstActive ?? allTickets[0] ?? null;

          if (!ticket) {
            return {
              valid: false,
              status: "TIDAK_VALID",
              reason: `Booking ${inputKode} belum memiliki E-Ticket (status pesanan: ${booking.status_pesanan}).`,
            };
          }
        }
      }

      if (!ticket) {
        return {
          valid: false,
          status: "TIDAK_DITEMUKAN",
          reason: `Kode QR / Booking "${inputKode}" tidak terdaftar di sistem.`,
        };
      }

      const pemesanan = ticket.detailPemesanan.pemesanan;
      const wisata = ticket.detailPemesanan.kategoriTiket.objekWisata;
      const kategori = ticket.detailPemesanan.kategoriTiket;
      const visitDateStr = pemesanan.tgl_kunjungan.toISOString().slice(0, 10);

      const detailPayload = {
        kode_qr: ticket.kode_qr,
        kode_booking: pemesanan.kode_booking,
        nama_pengunjung: pemesanan.user.nama_lengkap,
        no_hp: pemesanan.user.no_hp,
        nama_wisata: wisata.nama_wisata,
        nama_kategori: kategori.nama_kategori,
        tgl_kunjungan: formatTanggalID(pemesanan.tgl_kunjungan),
        status_tiket: ticket.status_tiket,
      };

      // Cek status tiket terlebih dahulu
      if (ticket.status_tiket === "DIBATALKAN") {
        return {
          valid: false,
          status: "DIBATALKAN",
          reason: "Tiket ini telah dibatalkan / di-refund oleh pelanggan.",
          detail: detailPayload,
        };
      }

      if (ticket.status_tiket === "TERPAKAI") {
        const waktuSebelumnya = ticket.waktu_validasi
          ? formatWaktu(ticket.waktu_validasi)
          : "-";
        const petugasName = ticket.petugas?.nama_lengkap || "Petugas Gate";
        return {
          valid: false,
          status: "SUDAH_TERPAKAI",
          reason: `DITOLAK (Double Scan): Tiket sudah dipindai pada ${waktuSebelumnya} oleh ${petugasName}.`,
          detail: detailPayload,
        };
      }

      if (ticket.status_tiket === "KEDALUWARSA") {
        return {
          valid: false,
          status: "KEDALUWARSA",
          reason: "Tiket sudah kedaluwarsa dan tidak dapat digunakan.",
          detail: detailPayload,
        };
      }

      if (pemesanan.status_pesanan !== "LUNAS") {
        return {
          valid: false,
          status: "BELUM_LUNAS",
          reason: `Pesanan berstatus ${pemesanan.status_pesanan} dan belum lunas.`,
          detail: detailPayload,
        };
      }

      // Cek kesesuaian tanggal kunjungan dengan hari ini
      if (visitDateStr < todayStr) {
        await tx.eTicket.update({
          where: { id_eticket: ticket.id_eticket },
          data: { status_tiket: "KEDALUWARSA" },
        });
        return {
          valid: false,
          status: "KEDALUWARSA",
          reason: `Tiket KEDALUWARSA: Tanggal kunjungan (${visitDateStr}) telah terlewat.`,
          detail: { ...detailPayload, status_tiket: "KEDALUWARSA" },
        };
      }

      if (visitDateStr > todayStr) {
        return {
          valid: false,
          status: "TANGGAL_TIDAK_SESUAI",
          reason: `Tanggal kunjungan tidak sesuai! Tiket berlaku pada ${formatTanggalID(pemesanan.tgl_kunjungan)}, bukan hari ini.`,
          detail: detailPayload,
        };
      }

      // Atomic conditional update mencegah race-condition double scan
      const updated = await tx.eTicket.updateMany({
        where: {
          id_eticket: ticket.id_eticket,
          status_tiket: "AKTIF",
        },
        data: {
          status_tiket: "TERPAKAI",
          waktu_validasi: now,
          id_petugas: session.id_user,
        },
      });

      if (updated.count === 0) {
        return {
          valid: false,
          status: "SUDAH_TERPAKAI",
          reason: "DITOLAK: Tiket baru saja divalidasi oleh petugas lain.",
          detail: detailPayload,
        };
      }

      return {
        valid: true,
        status: "VALID",
        reason: "Tiket VALID! Pengunjung diizinkan masuk.",
        detail: {
          ...detailPayload,
          status_tiket: "TERPAKAI",
          waktu_validasi: formatWaktu(now),
          petugas: session.nama_lengkap,
        },
      };
    });

    return NextResponse.json(outcome, { status: outcome.valid ? 200 : 422 });
  } catch (error) {
    console.error("POST /api/gate/validasi error:", error);
    return NextResponse.json(
      {
        valid: false,
        status: "ERROR",
        reason: "Terjadi kesalahan sistem saat memvalidasi tiket.",
      },
      { status: 500 }
    );
  }
}
