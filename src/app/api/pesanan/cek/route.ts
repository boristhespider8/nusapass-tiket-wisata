import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { expireOverdueOrders } from "@/lib/quota";

export async function GET(request: Request) {
  try {
    await expireOverdueOrders();
    const { searchParams } = new URL(request.url);
    const kode = (searchParams.get("kode") || "").trim().toUpperCase();

    if (!kode) {
      return NextResponse.json(
        { error: "Masukkan kode booking terlebih dahulu." },
        { status: 400 }
      );
    }

    const booking = await prisma.pemesanan.findUnique({
      where: { kode_booking: kode },
      include: {
        user: {
          select: { nama_lengkap: true },
        },
        pembayaran: {
          select: { metode_bayar: true, status_bayar: true, waktu_bayar: true },
        },
        detailPemesanan: {
          include: {
            kategoriTiket: {
              include: {
                objekWisata: {
                  select: {
                    id_wisata: true,
                    nama_wisata: true,
                    alamat_lokasi: true,
                    jam_buka: true,
                    jam_tutup: true,
                  },
                },
              },
            },
            eTickets: {
              select: {
                id_eticket: true,
                kode_qr: true,
                status_tiket: true,
                waktu_validasi: true,
              },
            },
          },
        },
        pembatalanRefund: {
          select: {
            status_refund: true,
            nominal_refund: true,
            tgl_pengajuan: true,
          },
        },
      },
    });

    if (!booking) {
      return NextResponse.json(
        { error: `Kode booking "${kode}" tidak ditemukan.` },
        { status: 404 }
      );
    }

    return NextResponse.json({ data: booking });
  } catch (error) {
    console.error("GET /api/pesanan/cek error:", error);
    return NextResponse.json(
      { error: "Gagal mengecek status pesanan." },
      { status: 500 }
    );
  }
}
