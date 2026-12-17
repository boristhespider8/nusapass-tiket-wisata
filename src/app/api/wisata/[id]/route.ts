import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { toDateInputValue } from "@/lib/format";
import {
  expireOverdueOrders,
  getCalendarAvailabilityForWisata,
  getRemainingQuotaForWisata,
  isWisataClosedOnDate,
} from "@/lib/quota";

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const idWisata = Number(id);
    if (!Number.isInteger(idWisata) || idWisata <= 0) {
      return NextResponse.json(
        { error: "ID objek wisata tidak valid." },
        { status: 400 }
      );
    }

    await expireOverdueOrders();

    const wisata = await prisma.objekWisata.findUnique({
      where: { id_wisata: idWisata },
      include: {
        kategoriTiket: {
          orderBy: { harga_tiket: "asc" },
        },
      },
    });

    if (!wisata) {
      return NextResponse.json(
        { error: "Objek wisata tidak ditemukan." },
        { status: 404 }
      );
    }

    const { searchParams } = new URL(request.url);
    const tanggal =
      searchParams.get("tanggal") || toDateInputValue(new Date());

    const [quotas, calendarDays] = await Promise.all([
      getRemainingQuotaForWisata(idWisata, tanggal),
      getCalendarAvailabilityForWisata(
        idWisata,
        wisata.hari_operasional,
        wisata.hari_libur,
        21
      ),
    ]);
    const closedStatus = isWisataClosedOnDate(
      wisata.hari_operasional,
      wisata.hari_libur,
      tanggal
    );

    return NextResponse.json({
      wisata,
      tanggal,
      tutup: closedStatus.closed,
      alasan_tutup: closedStatus.reason ?? null,
      kategori_kuota: quotas,
      kalender: calendarDays,
    });
  } catch (error) {
    console.error("GET /api/wisata/[id] error:", error);
    return NextResponse.json(
      { error: "Gagal memuat detail objek wisata." },
      { status: 500 }
    );
  }
}
