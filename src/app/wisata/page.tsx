import { prisma } from "@/lib/prisma";
import { getServerSession } from "@/lib/auth";
import { toDateInputValue } from "@/lib/format";
import {
  expireOverdueOrders,
  getBatchRemainingQuotaForDate,
  isWisataClosedOnDate,
} from "@/lib/quota";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { KatalogClient } from "@/components/KatalogClient";

export const dynamic = "force-dynamic";

export default async function KatalogWisataPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; tanggal?: string }>;
}) {
  const sp = await searchParams;
  const session = await getServerSession();
  await expireOverdueOrders();

  const todayStr = toDateInputValue(new Date());
  const tanggal = sp.tanggal || todayStr;
  const q = (sp.q || "").trim();

  const allWisata = await prisma.objekWisata.findMany({
    where: { status_aktif: true },
    include: { kategoriTiket: true },
    orderBy: { id_wisata: "asc" },
  });

  const categories = Array.from(
    new Set(allWisata.map((w) => w.kategori_wisata))
  );

  const quotaMap = await getBatchRemainingQuotaForDate(
    allWisata.map((w) => w.id_wisata),
    tanggal
  );

  const enriched = allWisata.map((w) => {
    const closed = isWisataClosedOnDate(
      w.hari_operasional,
      w.hari_libur,
      tanggal
    );
    const hargaMulai =
      w.kategoriTiket.length > 0
        ? Math.min(...w.kategoriTiket.map((k) => k.harga_tiket))
        : 0;
    const totalSisa = quotaMap.get(w.id_wisata) ?? 0;

    return {
      id_wisata: w.id_wisata,
      nama_wisata: w.nama_wisata,
      alamat_lokasi: w.alamat_lokasi,
      jam_buka: w.jam_buka,
      jam_tutup: w.jam_tutup,
      hari_operasional: w.hari_operasional,
      kategori_wisata: w.kategori_wisata,
      gambar_url: w.gambar_url,
      harga_mulai: hargaMulai,
      total_sisa_kuota: closed.closed ? 0 : totalSisa,
      tutup_pada_tanggal: closed.closed,
    };
  });

  const filteredInitial = q
    ? enriched.filter(
        (w) =>
          w.nama_wisata.toLowerCase().includes(q.toLowerCase()) ||
          w.alamat_lokasi.toLowerCase().includes(q.toLowerCase()) ||
          w.kategori_wisata.toLowerCase().includes(q.toLowerCase())
      )
    : enriched;

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar initialUser={session} />

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-10 sm:px-6 lg:px-8">
        <div className="mb-8">
          <h1 className="text-3xl font-extrabold tracking-tight text-[#172026]">
            Katalog Objek Wisata
          </h1>
          <p className="mt-1.5 text-sm text-[#5B6870]">
            Temukan destinasi pilihan, bandingkan kategori tiket, dan pantau sisa
            kuota harian sebelum memesan.
          </p>
        </div>

        <KatalogClient
          initialData={filteredInitial}
          initialQuery={q}
          initialDate={tanggal}
          categories={categories}
        />
      </main>

      <Footer />
    </div>
  );
}
