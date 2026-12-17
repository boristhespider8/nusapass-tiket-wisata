import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "@/lib/auth";
import { expireOverdueOrders } from "@/lib/quota";

export async function GET(
  _request: Request,
  context: { params: Promise<{ kode_booking: string }> }
) {
  try {
    const session = await getServerSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await expireOverdueOrders();

    const { kode_booking } = await context.params;
    const booking = await prisma.pemesanan.findUnique({
      where: { kode_booking },
      include: {
        user: {
          select: {
            id_user: true,
            nama_lengkap: true,
            email: true,
            no_hp: true,
          },
        },
        pembayaran: true,
        pembatalanRefund: true,
        detailPemesanan: {
          include: {
            kategoriTiket: {
              include: { objekWisata: true },
            },
            eTickets: true,
          },
        },
      },
    });

    if (!booking) {
      return NextResponse.json(
        { error: "Pemesanan tidak ditemukan." },
        { status: 404 }
      );
    }

    if (booking.id_user !== session.id_user && session.role !== "admin") {
      return NextResponse.json(
        { error: "Anda tidak memiliki akses ke pesanan ini." },
        { status: 403 }
      );
    }

    return NextResponse.json({ data: booking });
  } catch (error) {
    console.error("GET /api/pemesanan/[kode_booking] error:", error);
    return NextResponse.json(
      { error: "Gagal memuat data pemesanan." },
      { status: 500 }
    );
  }
}
