import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "@/lib/auth";

const kategoriSchema = z.object({
  id_wisata: z.number().int().positive(),
  nama_kategori: z.string().min(2, "Nama kategori minimal 2 karakter"),
  harga_tiket: z.number().min(0, "Harga tiket tidak boleh negatif"),
  kapasitas_harian: z.number().int().min(1, "Kapasitas harian minimal 1"),
  keterangan: z.string().min(3, "Keterangan wajib diisi"),
});

export async function GET() {
  const session = await getServerSession();
  if (!session || session.role !== "admin") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const [kategori, wisata] = await Promise.all([
    prisma.kategoriTiket.findMany({
      include: {
        objekWisata: {
          select: { id_wisata: true, nama_wisata: true, status_aktif: true },
        },
      },
      orderBy: [{ id_wisata: "asc" }, { id_kategori: "asc" }],
    }),
    prisma.objekWisata.findMany({
      select: { id_wisata: true, nama_wisata: true },
      orderBy: { id_wisata: "asc" },
    }),
  ]);

  return NextResponse.json({ data: kategori, wisataList: wisata });
}

export async function POST(request: Request) {
  try {
    const session = await getServerSession();
    if (!session || session.role !== "admin") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const body = await request.json();
    const parsed = kategoriSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Input kategori tidak valid" },
        { status: 400 }
      );
    }

    const created = await prisma.kategoriTiket.create({
      data: parsed.data,
      include: {
        objekWisata: { select: { id_wisata: true, nama_wisata: true } },
      },
    });

    return NextResponse.json({ data: created }, { status: 201 });
  } catch (error) {
    console.error("POST /api/admin/kategori error:", error);
    return NextResponse.json(
      { error: "Gagal menambahkan kategori tiket." },
      { status: 500 }
    );
  }
}
