import Link from "next/link";
import {
  ArrowRight,
  CalendarCheck,
  CreditCard,
  QrCode,
  ShieldCheck,
  Sparkles,
  TicketCheck,
} from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "@/lib/auth";
import { toDateInputValue } from "@/lib/format";
import { expireOverdueOrders, getBatchRemainingQuotaForDate, isWisataClosedOnDate } from "@/lib/quota";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { WisataCard } from "@/components/WisataCard";
import { HomeSearchBar } from "@/components/HomeSearchBar";

export const dynamic = "force-dynamic";

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ akses?: string }>;
}) {
  const sp = await searchParams;
  const session = await getServerSession();
  await expireOverdueOrders();

  const todayStr = toDateInputValue(new Date());

  const wisataRaw = await prisma.objekWisata.findMany({
    where: { status_aktif: true },
    include: { kategoriTiket: true },
    orderBy: { id_wisata: "asc" },
    take: 6,
  });

  const quotaMap = await getBatchRemainingQuotaForDate(
    wisataRaw.map((w) => w.id_wisata),
    todayStr
  );

  const wisataCards = wisataRaw.map((w) => {
    const closed = isWisataClosedOnDate(
      w.hari_operasional,
      w.hari_libur,
      todayStr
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

  const steps = [
    {
      icon: CalendarCheck,
      title: "1. Pilih Destinasi & Tanggal",
      desc: "Tentukan objek wisata favorit dan cek ketersediaan kuota harian secara real-time.",
    },
    {
      icon: TicketCheck,
      title: "2. Tentukan Kategori Tiket",
      desc: "Pilih jumlah tiket Domestik, Anak, Mancanegara, atau Paket Terusan sesuai kebutuhan.",
    },
    {
      icon: CreditCard,
      title: "3. Bayar Instan",
      desc: "Selesaikan pembayaran melalui QRIS, Virtual Account, atau E-Wallet dalam 60 menit.",
    },
    {
      icon: QrCode,
      title: "4. Scan QR di Gerbang Masuk",
      desc: "Tunjukkan E-Ticket PDF atau QR Code di ponsel Anda kepada Petugas Gate tanpa antre.",
    },
  ];

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar initialUser={session} />

      {sp.akses === "ditolak" && (
        <div className="bg-amber-50 border-b border-amber-200 px-4 py-2.5 text-center text-sm font-medium text-amber-800">
          Anda dialihkan karena halaman tersebut hanya dapat diakses oleh role yang sesuai.
        </div>
      )}

      {/* Hero Section */}
      <section className="relative overflow-hidden bg-[#0F4C45] text-white">
        <div
          className="absolute inset-0 opacity-20"
          style={{
            backgroundImage:
              "radial-gradient(circle at 20% 25%, #F39C6B 0%, transparent 45%), radial-gradient(circle at 80% 75%, #2B8A7E 0%, transparent 50%)",
          }}
        />
        <div className="relative mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8">
          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3.5 py-1.5 text-xs font-semibold text-[#FAD3BC] backdrop-blur-sm">
              <Sparkles className="h-3.5 w-3.5" />
              Platform Resmi E-Ticket & Kuota Real-Time Destinasi Nusantara
            </div>
            <h1 className="mt-4 text-3xl font-extrabold tracking-tight sm:text-5xl sm:leading-[1.12]">
              Pesan Tiket Wisata Favorit Lebih Cepat, Terjamin Kuotanya.
            </h1>
            <p className="mt-4 max-w-2xl text-base text-white/80 sm:text-lg leading-relaxed">
              Jelajahi candi bersejarah, taman konservasi, hingga kawah vulkanik
              terbaik Indonesia. Cek kuota harian langsung, bayar tanpa ribet,
              dan masuk gerbang cukup dengan satu pindai QR Code.
            </p>

            <HomeSearchBar defaultDate={todayStr} />

            <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs font-medium text-white/80">
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="h-4 w-4 text-[#F39C6B]" />
                1 Tiket = 1 QR Code Unik Anti Duplikasi
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CalendarCheck className="h-4 w-4 text-[#F39C6B]" />
                Mendukung Pengajuan Refund H-1
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Destinasi Populer */}
      <section className="mx-auto w-full max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <h2 className="text-2xl font-extrabold tracking-tight text-[#172026] sm:text-3xl">
              Destinasi Wisata Populer
            </h2>
            <p className="mt-1.5 text-sm text-[#5B6870]">
              Kuota tiket hari ini diperbarui secara otomatis dari setiap transaksi.
            </p>
          </div>
          <Link
            href="/wisata"
            className="inline-flex items-center gap-1.5 text-sm font-bold text-[#0F4C45] hover:text-[#D96B27] transition"
          >
            Lihat Semua Destinasi
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {wisataCards.map((w) => (
            <WisataCard key={w.id_wisata} wisata={w} tanggal={todayStr} />
          ))}
        </div>
      </section>

      {/* Cara Pesan */}
      <section
        id="cara-pesan"
        className="scroll-mt-24 border-y border-[#E5E2DC] bg-white py-14"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <h2 className="text-2xl font-extrabold tracking-tight text-[#172026] sm:text-3xl">
              Panduan Singkat Pemesanan Tiket
            </h2>
            <p className="mt-1.5 text-sm text-[#5B6870]">
              Empat langkah mudah dari memilih jadwal kunjungan hingga masuk ke lokasi wisata.
            </p>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {steps.map((step) => {
              const Icon = step.icon;
              return (
                <div
                  key={step.title}
                  className="rounded-2xl border border-[#E5E2DC] bg-[#FAF8F5] p-6"
                >
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#0F4C45] text-white">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-4 text-base font-bold text-[#172026]">
                    {step.title}
                  </h3>
                  <p className="mt-2 text-sm text-[#5B6870] leading-relaxed">
                    {step.desc}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Quick Role Access Banner */}
      <section className="mx-auto w-full max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="flex flex-col items-start justify-between gap-6 rounded-3xl bg-[#172026] p-8 text-white sm:flex-row sm:items-center">
          <div>
            <h3 className="text-xl font-bold">
              Uji Akses Multi-Role (Pelanggan, Petugas Gate & Admin)?
            </h3>
            <p className="mt-1.5 max-w-xl text-sm text-white/75">
              Anda dapat menjelajah sebagai Tamu, atau masuk ke portal Pelanggan,
              Scanner Gerbang Masuk, dan Dashboard Admin dengan akun demo 1-klik.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link
              href="/cek-pesanan"
              className="rounded-xl border border-white/20 bg-white/10 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-white/20"
            >
              Cek Pesanan Tamu
            </Link>
            <Link
              href="/login"
              className="rounded-xl bg-[#D96B27] px-5 py-2.5 text-sm font-bold text-white transition hover:bg-[#B8561B]"
            >
              Buka Portal Login
            </Link>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}
