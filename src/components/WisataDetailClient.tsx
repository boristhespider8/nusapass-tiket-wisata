"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  Clock,
  ExternalLink,
  Info,
  MapPin,
  Minus,
  Plus,
  ShieldCheck,
  Sparkles,
  Ticket,
} from "lucide-react";
import { formatRupiah, formatTanggalID } from "@/lib/format";
import { WisataImage } from "./WisataImage";

interface KategoriQuota {
  id_kategori: number;
  nama_kategori: string;
  harga_tiket: number;
  kapasitas_harian: number;
  terjual: number;
  sisa_kuota: number;
  keterangan: string;
}

interface CalendarDay {
  tanggal: string;
  sisa_kuota: number;
  status: "TERSEDIA" | "TERBATAS" | "PENUH" | "TUTUP";
  reason?: string;
}

interface WisataInfo {
  id_wisata: number;
  nama_wisata: string;
  alamat_lokasi: string;
  deskripsi: string;
  jam_buka: string;
  jam_tutup: string;
  hari_operasional: string;
  hari_libur: string;
  kategori_wisata: string;
  gambar_url: string;
  fasilitas: string;
}

interface Props {
  wisata: WisataInfo;
  initialTanggal: string;
  initialTutup: boolean;
  initialAlasanTutup: string | null;
  initialQuotas: KategoriQuota[];
  initialKalender: CalendarDay[];
  isLoggedIn: boolean;
}

export function WisataDetailClient({
  wisata,
  initialTanggal,
  initialTutup,
  initialAlasanTutup,
  initialQuotas,
  initialKalender,
  isLoggedIn,
}: Props) {
  const router = useRouter();

  const [tanggal, setTanggal] = useState(initialTanggal);
  const [tutup, setTutup] = useState(initialTutup);
  const [alasanTutup, setAlasanTutup] = useState<string | null>(initialAlasanTutup);
  const [quotas, setQuotas] = useState<KategoriQuota[]>(initialQuotas);
  const [kalender] = useState<CalendarDay[]>(initialKalender);
  const [qtyMap, setQtyMap] = useState<Record<number, number>>({});
  const [metodeBayar, setMetodeBayar] = useState<"QRIS" | "Virtual Account" | "E-Wallet">("QRIS");
  const [loadingDate, setLoadingDate] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const fasilitasList = wisata.fasilitas
    .split(",")
    .map((f) => f.trim())
    .filter(Boolean);

  async function handleSelectDate(newDate: string) {
    setTanggal(newDate);
    setQtyMap({});
    setErrorMsg(null);
    setLoadingDate(true);
    try {
      const res = await fetch(
        `/api/wisata/${wisata.id_wisata}?tanggal=${encodeURIComponent(newDate)}`
      );
      const json = await res.json();
      if (res.ok) {
        setQuotas(json.kategori_kuota);
        setTutup(json.tutup);
        setAlasanTutup(json.alasan_tutup);
      }
    } finally {
      setLoadingDate(false);
    }
  }

  function adjustQty(idKategori: number, delta: number, maxQuota: number) {
    setErrorMsg(null);
    setQtyMap((prev) => {
      const curr = prev[idKategori] ?? 0;
      const next = Math.max(0, Math.min(maxQuota, Math.min(50, curr + delta)));
      return { ...prev, [idKategori]: next };
    });
  }

  const selectedItems = quotas
    .map((q) => ({
      ...q,
      qty: qtyMap[q.id_kategori] ?? 0,
    }))
    .filter((i) => i.qty > 0);

  const totalTiket = selectedItems.reduce((acc, i) => acc + i.qty, 0);
  const subtotal = selectedItems.reduce(
    (acc, i) => acc + i.harga_tiket * i.qty,
    0
  );
  const biayaLayanan = totalTiket > 0 ? 5000 : 0;
  const totalBayar = subtotal + biayaLayanan;

  async function handleCheckout() {
    setErrorMsg(null);
    if (totalTiket === 0) {
      setErrorMsg("Pilih minimal 1 tiket terlebih dahulu.");
      return;
    }

    if (!isLoggedIn) {
      router.push(
        `/login?role=pelanggan&redirect=${encodeURIComponent(
          `/wisata/${wisata.id_wisata}?tanggal=${tanggal}`
        )}`
      );
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/pemesanan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id_wisata: wisata.id_wisata,
          tgl_kunjungan: tanggal,
          metode_bayar: metodeBayar,
          items: selectedItems.map((i) => ({
            id_kategori: i.id_kategori,
            jumlah_tiket: i.qty,
          })),
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setErrorMsg(json.error || "Gagal membuat pemesanan.");
        // Refresh kuota agar akurat
        handleSelectDate(tanggal);
        return;
      }

      router.push(`/checkout/${json.data.kode_booking}`);
    } catch {
      setErrorMsg("Terjadi gangguan jaringan saat membuat pesanan.");
    } finally {
      setSubmitting(false);
    }
  }

  const mapSearchQuery = encodeURIComponent(
    `${wisata.nama_wisata}, ${wisata.alamat_lokasi}`
  );

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
      {/* Main Content */}
      <div className="space-y-8 lg:col-span-8">
        {/* Galeri Foto & Header */}
        <div className="overflow-hidden rounded-3xl border border-[#E5E2DC] bg-white shadow-sm">
          <div className="relative h-72 w-full sm:h-96 bg-[#ECE9E2]">
            <WisataImage
              src={wisata.gambar_url}
              alt={wisata.nama_wisata}
              className="h-full w-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/15 to-transparent" />
            <div className="absolute bottom-5 left-5 right-5 text-white">
              <span className="inline-block rounded-full bg-[#D96B27] px-3 py-1 text-xs font-bold">
                {wisata.kategori_wisata}
              </span>
              <h1 className="mt-2 text-2xl font-extrabold sm:text-4xl">
                {wisata.nama_wisata}
              </h1>
              <p className="mt-1.5 flex items-center gap-1.5 text-sm text-white/90">
                <MapPin className="h-4 w-4 shrink-0 text-[#F39C6B]" />
                {wisata.alamat_lokasi}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 border-t border-[#E5E2DC] bg-[#FAF8F5] p-5 sm:grid-cols-3">
            <div className="flex items-start gap-3">
              <Clock className="mt-0.5 h-5 w-5 shrink-0 text-[#0F4C45]" />
              <div>
                <span className="block text-xs font-semibold text-[#5B6870]">
                  Jam Operasional
                </span>
                <span className="text-sm font-bold text-[#172026]">
                  {wisata.jam_buka} – {wisata.jam_tutup} WIB
                </span>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <Calendar className="mt-0.5 h-5 w-5 shrink-0 text-[#0F4C45]" />
              <div>
                <span className="block text-xs font-semibold text-[#5B6870]">
                  Hari Buka
                </span>
                <span className="text-sm font-bold text-[#172026]">
                  {wisata.hari_operasional}
                </span>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <Info className="mt-0.5 h-5 w-5 shrink-0 text-[#D96B27]" />
              <div>
                <span className="block text-xs font-semibold text-[#5B6870]">
                  Catatan Hari Tutup
                </span>
                <span className="text-sm font-bold text-[#172026]">
                  {wisata.hari_libur || "Buka setiap hari (kecuali force majeure)"}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Deskripsi & Fasilitas */}
        <section className="rounded-3xl border border-[#E5E2DC] bg-white p-6 shadow-sm space-y-5">
          <div>
            <h2 className="text-xl font-bold text-[#172026]">
              Tentang Destinasi
            </h2>
            <p className="mt-2.5 text-sm leading-relaxed text-[#434E55]">
              {wisata.deskripsi}
            </p>
          </div>

          <div className="border-t border-[#F0EDE7] pt-5">
            <h3 className="text-sm font-bold text-[#172026]">
              Fasilitas Tersedia
            </h3>
            <div className="mt-3 flex flex-wrap gap-2">
              {fasilitasList.map((f) => (
                <span
                  key={f}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#E5E2DC] bg-[#FAF8F5] px-3 py-1.5 text-xs font-semibold text-[#172026]"
                >
                  <CheckCircle2 className="h-3.5 w-3.5 text-[#0F4C45]" />
                  {f}
                </span>
              ))}
            </div>
          </div>
        </section>

        {/* Kalender Interaktif Cek Kuota Harian */}
        <section className="rounded-3xl border border-[#E5E2DC] bg-white p-6 shadow-sm space-y-4">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div>
              <h2 className="text-xl font-bold text-[#172026]">
                Pilih Tanggal Kunjungan & Cek Kuota Harian
              </h2>
              <p className="text-xs text-[#5B6870] mt-0.5">
                Klik salah satu tanggal di kalender atau pilih manual untuk melihat sisa kuota real-time.
              </p>
            </div>
            <input
              type="date"
              value={tanggal}
              min={new Date().toISOString().slice(0, 10)}
              onChange={(e) => handleSelectDate(e.target.value)}
              className="rounded-xl border border-[#E5E2DC] bg-[#FAF8F5] px-3.5 py-2 text-sm font-bold text-[#0F4C45] focus:outline-none"
            />
          </div>

          {/* Interactive 21-day Quota Strip */}
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-7">
            {kalender.map((day) => {
              const dt = new Date(`${day.tanggal}T00:00:00Z`);
              const dayName = new Intl.DateTimeFormat("id-ID", {
                weekday: "short",
                timeZone: "UTC",
              }).format(dt);
              const dateNum = dt.getUTCDate();
              const monthShort = new Intl.DateTimeFormat("id-ID", {
                month: "short",
                timeZone: "UTC",
              }).format(dt);

              const selected = day.tanggal === tanggal;
              const disabled = day.status === "TUTUP" || day.status === "PENUH";

              return (
                <button
                  key={day.tanggal}
                  type="button"
                  onClick={() => handleSelectDate(day.tanggal)}
                  title={day.reason || `Sisa kuota: ${day.sisa_kuota}`}
                  className={`flex flex-col items-center rounded-xl border p-2.5 text-center transition ${
                    selected
                      ? "border-[#0F4C45] bg-[#0F4C45] text-white shadow-sm"
                      : disabled
                        ? "border-[#E5E2DC] bg-slate-100 text-slate-400"
                        : "border-[#E5E2DC] bg-[#FAF8F5] text-[#172026] hover:border-[#0F4C45]"
                  }`}
                >
                  <span className="text-[10px] font-semibold opacity-80">
                    {dayName}
                  </span>
                  <span className="text-base font-extrabold leading-tight">
                    {dateNum} {monthShort}
                  </span>
                  <span
                    className={`mt-1 rounded-full px-1.5 py-0.5 text-[9px] font-bold ${
                      selected
                        ? "bg-white/20 text-white"
                        : day.status === "TUTUP"
                          ? "bg-slate-200 text-slate-600"
                          : day.status === "PENUH"
                            ? "bg-red-100 text-red-700"
                            : day.status === "TERBATAS"
                              ? "bg-amber-100 text-amber-800"
                              : "bg-emerald-100 text-emerald-800"
                    }`}
                  >
                    {day.status === "TUTUP"
                      ? "Tutup"
                      : day.status === "PENUH"
                        ? "Sold Out"
                        : `${day.sisa_kuota} sisa`}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Daftar Kategori Tiket */}
        <section className="rounded-3xl border border-[#E5E2DC] bg-white p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-xl font-bold text-[#172026]">
                Pilih Kategori Tiket
              </h2>
              <p className="text-xs text-[#5B6870] mt-0.5">
                Jadwal kunjungan:{" "}
                <strong className="text-[#0F4C45]">
                  {formatTanggalID(tanggal)}
                </strong>
              </p>
            </div>
            {loadingDate && (
              <span className="text-xs font-semibold text-[#D96B27]">
                Menghitung kuota...
              </span>
            )}
          </div>

          {tutup ? (
            <div className="flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
              <div>
                <p className="font-bold">Objek Wisata Tutup pada Tanggal Ini</p>
                <p className="mt-0.5 text-xs">
                  {alasanTutup || "Silakan pilih tanggal kunjungan lain."}
                </p>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              {quotas.map((kat) => {
                const qty = qtyMap[kat.id_kategori] ?? 0;
                const soldOut = kat.sisa_kuota <= 0;

                return (
                  <div
                    key={kat.id_kategori}
                    className={`flex flex-col justify-between gap-4 rounded-2xl border p-4 transition sm:flex-row sm:items-center ${
                      qty > 0
                        ? "border-[#0F4C45] bg-[#0F4C45]/[0.03]"
                        : "border-[#E5E2DC] bg-[#FAF8F5]"
                    }`}
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-base font-bold text-[#172026]">
                          {kat.nama_kategori}
                        </h3>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                            soldOut
                              ? "bg-red-100 text-red-700"
                              : kat.sisa_kuota < 20
                                ? "bg-amber-100 text-amber-800"
                                : "bg-emerald-100 text-emerald-800"
                          }`}
                        >
                          {soldOut
                            ? "Kuota Penuh"
                            : `Sisa ${kat.sisa_kuota} / ${kat.kapasitas_harian} kuota`}
                        </span>
                      </div>
                      <p className="text-xs text-[#5B6870]">{kat.keterangan}</p>
                      <p className="text-base font-extrabold text-[#0F4C45] tabular-nums">
                        {formatRupiah(kat.harga_tiket)}{" "}
                        <span className="text-xs font-normal text-[#5B6870]">
                          / tiket
                        </span>
                      </p>
                    </div>

                    <div className="flex items-center gap-3 self-end sm:self-center">
                      <button
                        type="button"
                        disabled={qty <= 0 || soldOut}
                        onClick={() =>
                          adjustQty(kat.id_kategori, -1, kat.sisa_kuota)
                        }
                        className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#E5E2DC] bg-white text-[#172026] transition hover:border-[#0F4C45] disabled:opacity-40"
                        aria-label={`Kurangi ${kat.nama_kategori}`}
                      >
                        <Minus className="h-4 w-4" />
                      </button>
                      <span className="w-8 text-center font-mono text-base font-bold text-[#172026] tabular-nums">
                        {qty}
                      </span>
                      <button
                        type="button"
                        disabled={soldOut || qty >= kat.sisa_kuota}
                        onClick={() =>
                          adjustQty(kat.id_kategori, 1, kat.sisa_kuota)
                        }
                        className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#0F4C45] text-white transition hover:bg-[#0A3530] disabled:bg-slate-300"
                        aria-label={`Tambah ${kat.nama_kategori}`}
                      >
                        <Plus className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Peta Lokasi */}
        <section className="rounded-3xl border border-[#E5E2DC] bg-white p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-xl font-bold text-[#172026]">Peta Lokasi</h2>
              <p className="text-xs text-[#5B6870] mt-0.5">
                {wisata.alamat_lokasi}
              </p>
            </div>
            <a
              href={`https://www.google.com/maps/search/?api=1&query=${mapSearchQuery}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#E5E2DC] px-3.5 py-2 text-xs font-bold text-[#0F4C45] hover:bg-[#FAF8F5]"
            >
              Buka Google Maps
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>
          <div className="overflow-hidden rounded-2xl border border-[#E5E2DC] bg-[#FAF8F5]">
            <iframe
              title={`Peta ${wisata.nama_wisata}`}
              src={`https://maps.google.com/maps?q=${mapSearchQuery}&t=&z=13&ie=UTF8&iwloc=&output=embed`}
              className="h-64 w-full border-0"
              loading="lazy"
            />
          </div>
        </section>
      </div>

      {/* Sticky Summary Panel */}
      <aside className="lg:col-span-4">
        <div className="sticky top-24 rounded-3xl border border-[#E5E2DC] bg-white p-6 shadow-md space-y-5">
          <div className="flex items-center gap-2.5 border-b border-[#F0EDE7] pb-4">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#0F4C45]/10 text-[#0F4C45]">
              <Ticket className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-extrabold text-[#172026]">
                Ringkasan Pesanan
              </h2>
              <p className="text-xs text-[#5B6870]">
                {formatTanggalID(tanggal)}
              </p>
            </div>
          </div>

          {selectedItems.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#E5E2DC] bg-[#FAF8F5] p-5 text-center text-xs text-[#5B6870]">
              Belum ada tiket dipilih. Gunakan tombol <strong>(+)</strong> pada
              daftar kategori tiket di sebelah kiri.
            </div>
          ) : (
            <div className="space-y-3">
              {selectedItems.map((item) => (
                <div
                  key={item.id_kategori}
                  className="flex items-start justify-between gap-2 text-sm"
                >
                  <div>
                    <p className="font-semibold text-[#172026]">
                      {item.nama_kategori}
                    </p>
                    <p className="text-xs text-[#5B6870]">
                      {item.qty} x {formatRupiah(item.harga_tiket)}
                    </p>
                  </div>
                  <span className="font-bold text-[#172026] tabular-nums">
                    {formatRupiah(item.harga_tiket * item.qty)}
                  </span>
                </div>
              ))}
            </div>
          )}

          <div className="space-y-2 border-t border-[#F0EDE7] pt-4 text-sm">
            <div className="flex justify-between text-[#5B6870]">
              <span>Subtotal ({totalTiket} tiket)</span>
              <span className="font-semibold tabular-nums">
                {formatRupiah(subtotal)}
              </span>
            </div>
            <div className="flex justify-between text-[#5B6870]">
              <span>Biaya Layanan Platform</span>
              <span className="font-semibold tabular-nums">
                {formatRupiah(biayaLayanan)}
              </span>
            </div>
            <div className="flex justify-between border-t border-[#F0EDE7] pt-3 text-base font-extrabold text-[#172026]">
              <span>Total Bayar</span>
              <span className="text-lg text-[#0F4C45] tabular-nums">
                {formatRupiah(totalBayar)}
              </span>
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-bold text-[#5B6870]">
              Metode Pembayaran Awal
            </label>
            <div className="grid grid-cols-3 gap-2">
              {(["QRIS", "Virtual Account", "E-Wallet"] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setMetodeBayar(m)}
                  className={`rounded-xl border px-2 py-2 text-xs font-bold transition ${
                    metodeBayar === m
                      ? "border-[#0F4C45] bg-[#0F4C45] text-white"
                      : "border-[#E5E2DC] bg-[#FAF8F5] text-[#5B6870] hover:border-[#0F4C45]"
                  }`}
                >
                  {m === "Virtual Account" ? "VA Bank" : m}
                </button>
              ))}
            </div>
          </div>

          {errorMsg && (
            <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-medium text-red-700">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {!isLoggedIn && (
            <div className="flex items-start gap-2 rounded-xl bg-amber-50 p-3 text-xs text-amber-800">
              <Sparkles className="mt-0.5 h-4 w-4 shrink-0" />
              <span>
                Anda sedang menjelajah sebagai Tamu. Anda akan diminta{" "}
                <Link href="/login" className="font-bold underline">
                  Masuk / Daftar
                </Link>{" "}
                sebelum melanjutkan ke pembayaran.
              </span>
            </div>
          )}

          <button
            type="button"
            disabled={totalTiket === 0 || tutup || submitting}
            onClick={handleCheckout}
            className="w-full rounded-2xl bg-[#D96B27] py-3.5 text-sm font-extrabold text-white shadow-sm transition hover:bg-[#B8561B] disabled:cursor-not-allowed disabled:bg-slate-300"
          >
            {submitting
              ? "Membuat Pesanan..."
              : isLoggedIn
                ? "Lanjut ke Pembayaran"
                : "Masuk & Lanjut Pembayaran"}
          </button>

          <p className="flex items-center justify-center gap-1.5 text-[11px] text-[#5B6870]">
            <ShieldCheck className="h-3.5 w-3.5 text-[#0F4C45]" />
            Kuota otomatis dikunci selama 60 menit saat checkout
          </p>
        </div>
      </aside>
    </div>
  );
}
