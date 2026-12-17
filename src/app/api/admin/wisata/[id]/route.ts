import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "@/lib/auth";

const updateWisataSchema = z.object({
  nama_wisata: z.string().min(3).optional(),
  alamat_lokasi: z.string().min(5).optional(),
  deskripsi: z.string().min(10).optional(),
  jam_buka: z.string().regex(/^\d{2}:\d{2}$/).optional(),
  jam_tutup: z.string().regex(/^\d{2}:\d{2}$/).optional(),
  hari_operasional: z.string().min(3).optional(),
  hari_libur: z.string().optional(),
  kategori_wisata: z.string().min(2).optional(),
  gambar_url: z.string().url().optional(),
  fasilitas: z.string().min(3).optional(),
  status_aktif: z.boolean().optional(),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession();
    if (!session || session.role !== "admin") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const { id } = await context.params;
    const idWisata = Number(id);
    if (!Number.isInteger(idWisata)) {
      return NextResponse.json({ error: "ID tidak valid" }, { status: 400 });
    }

    const body = await request.json();
    const parsed = updateWisataSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Data update tidak valid" },
        { status: 400 }
      );
    }

    const updated = await prisma.objekWisata.update({
      where: { id_wisata: idWisata },
      data: parsed.data,
    });

    return NextResponse.json({ data: updated });
  } catch (error) {
    console.error("PATCH /api/admin/wisata/[id] error:", error);
    return NextResponse.json(
      { error: "Gagal memperbarui objek wisata." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession();
    if (!session || session.role !== "admin") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const { id } = await context.params;
    const idWisata = Number(id);
    if (!Number.isInteger(idWisata)) {
      return NextResponse.json({ error: "ID tidak valid" }, { status: 400 });
    }

    const hasBookings = await prisma.detailPemesanan.count({
      where: { kategoriTiket: { id_wisata: idWisata } },
    });

    if (hasBookings > 0) {
      // Nonaktifkan agar integritas riwayat transaksi terjaga
      const archived = await prisma.objekWisata.update({
        where: { id_wisata: idWisata },
        data: { status_aktif: false },
      });
      return NextResponse.json({
        message:
          "Objek wisata memiliki riwayat transaksi sehingga dinonaktifkan (arsip) untuk menjaga integritas laporan.",
        data: archived,
      });
    }

    await prisma.objekWisata.delete({
      where: { id_wisata: idWisata },
    });

    return NextResponse.json({ message: "Objek wisata berhasil dihapus." });
  } catch (error) {
    console.error("DELETE /api/admin/wisata/[id] error:", error);
    return NextResponse.json(
      { error: "Gagal menghapus objek wisata." },
      { status: 500 }
    );
  }
}
