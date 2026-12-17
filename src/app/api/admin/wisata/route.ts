import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "@/lib/auth";

const wisataSchema = z.object({
  nama_wisata: z.string().min(3, "Nama wisata minimal 3 karakter"),
  alamat_lokasi: z.string().min(5, "Alamat lokasi wajib diisi"),
  deskripsi: z.string().min(10, "Deskripsi minimal 10 karakter"),
  jam_buka: z.string().regex(/^\d{2}:\d{2}$/, "Format jam buka HH:mm"),
  jam_tutup: z.string().regex(/^\d{2}:\d{2}$/, "Format jam tutup HH:mm"),
  hari_operasional: z.string().min(3, "Hari operasional wajib diisi"),
  hari_libur: z.string().optional().default(""),
  kategori_wisata: z.string().min(2, "Kategori wisata wajib diisi"),
  gambar_url: z.string().url("URL gambar tidak valid"),
  fasilitas: z.string().min(3, "Fasilitas wajib diisi"),
  status_aktif: z.boolean().optional().default(true),
});

export async function GET() {
  const session = await getServerSession();
  if (!session || session.role !== "admin") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const data = await prisma.objekWisata.findMany({
    include: {
      kategoriTiket: true,
    },
    orderBy: { id_wisata: "asc" },
  });

  return NextResponse.json({ data });
}

export async function POST(request: Request) {
  try {
    const session = await getServerSession();
    if (!session || session.role !== "admin") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const body = await request.json();
    const parsed = wisataSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Data wisata tidak valid" },
        { status: 400 }
      );
    }

    const created = await prisma.objekWisata.create({
      data: parsed.data,
    });

    return NextResponse.json({ data: created }, { status: 201 });
  } catch (error) {
    console.error("POST /api/admin/wisata error:", error);
    return NextResponse.json(
      { error: "Gagal menambahkan objek wisata." },
      { status: 500 }
    );
  }
}
