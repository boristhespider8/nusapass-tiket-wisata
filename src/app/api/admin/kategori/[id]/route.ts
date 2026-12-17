import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "@/lib/auth";

const updateKategoriSchema = z.object({
  id_wisata: z.number().int().positive().optional(),
  nama_kategori: z.string().min(2).optional(),
  harga_tiket: z.number().min(0).optional(),
  kapasitas_harian: z.number().int().min(1).optional(),
  keterangan: z.string().min(3).optional(),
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
    const idKategori = Number(id);
    if (!Number.isInteger(idKategori)) {
      return NextResponse.json({ error: "ID tidak valid" }, { status: 400 });
    }

    const body = await request.json();
    const parsed = updateKategoriSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Data update tidak valid" },
        { status: 400 }
      );
    }

    const updated = await prisma.kategoriTiket.update({
      where: { id_kategori: idKategori },
      data: parsed.data,
      include: {
        objekWisata: { select: { id_wisata: true, nama_wisata: true } },
      },
    });

    return NextResponse.json({ data: updated });
  } catch (error) {
    console.error("PATCH /api/admin/kategori/[id] error:", error);
    return NextResponse.json(
      { error: "Gagal memperbarui kategori tiket." },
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
    const idKategori = Number(id);
    if (!Number.isInteger(idKategori)) {
      return NextResponse.json({ error: "ID tidak valid" }, { status: 400 });
    }

    const usedCount = await prisma.detailPemesanan.count({
      where: { id_kategori: idKategori },
    });

    if (usedCount > 0) {
      return NextResponse.json(
        {
          error:
            "Kategori tiket tidak dapat dihapus karena sudah terhubung dengan transaksi pemesanan.",
        },
        { status: 409 }
      );
    }

    await prisma.kategoriTiket.delete({
      where: { id_kategori: idKategori },
    });

    return NextResponse.json({ message: "Kategori tiket berhasil dihapus." });
  } catch (error) {
    console.error("DELETE /api/admin/kategori/[id] error:", error);
    return NextResponse.json(
      { error: "Gagal menghapus kategori tiket." },
      { status: 500 }
    );
  }
}
