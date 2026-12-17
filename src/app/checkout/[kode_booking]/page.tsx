"use client";

import { useEffect, useState, use } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  AlertCircle,
  ArrowLeft,
  Building2,
  CheckCircle2,
  Clock,
  CreditCard,
  QrCode,
  ShieldCheck,
  Smartphone,
  Wallet,
} from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { formatRupiah, formatTanggalID } from "@/lib/format";

interface BookingDetail {
  id_pemesanan: number;
  kode_booking: string;
  tgl_pemesanan: string;
  tgl_kunjungan: string;
  batas_bayar: string;
  biaya_layanan: number;
  total_harga: number;
  status_pesanan: string;
  user: {
    nama_lengkap: string;
    email: string;
    no_hp: string;
  };
  pembayaran: {
    metode_bayar: string;
    nominal_bayar: number;
    status_bayar: string;
    waktu_bayar: string | null;
  } | null;
  detailPemesanan: Array<{
    id_detail: number;
    jumlah_tiket: number;
    harga_satuan: number;
    subtotal: number;
    kategoriTiket: {
      nama_kategori: string;
      objekWisata: {
        nama_wisata: string;
        alamat_lokasi: string;
        jam_buka: string;
        jam_tutup: string;
      };
    };
  }>;
}

export default function CheckoutPage({
  params,
}: {
  params: Promise<{ kode_booking: string }>;
}) {
  const { kode_booking } = use(params);
  const router = useRouter();

  const [booking, setBooking] = useState<BookingDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [metodeBayar, setMetodeBayar] = useState<
    "Virtual Account" | "QRIS" | "E-Wallet"
  >("QRIS");
  const [secondsLeft, setSecondsLeft] = useState<number>(0);
  const [paying, setPaying] = useState(false);

  useEffect(() => {
    async function load() {
      setLoading(true);
      try {
        const res = await fetch(`/api/pemesanan/${kode_booking}`);
        const json = await res.json();
        if (!res.ok) {
          setError(json.error || "Gagal memuat pesanan.");
          return;
        }
        setBooking(json.data);
        if (json.data?.pembayaran?.metode_bayar) {
          setMetodeBayar(json.data.pembayaran.metode_bayar);
        }
      } catch {
        setError("Gagal terhubung ke server.");
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [kode_booking]);

  useEffect(() => {
    if (!booking || booking.status_pesanan !== "MENUNGGU_BAYAR") return;

    function updateTimer() {
      if (!booking) return;
      const diff = Math.max(
        0,
        Math.floor(
          (new Date(booking.batas_bayar).getTime() - Date.now()) / 1000
        )
      );
      setSecondsLeft(diff);
    }

    updateTimer();
    const timer = setInterval(updateTimer, 1000);
    return () => clearInterval(timer);
  }, [booking]);

  async function handleConfirmPayment() {
    setError(null);
    setPaying(true);
    try {
      const res = await fetch(`/api/pemesanan/${kode_booking}/bayar`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ metode_bayar: metodeBayar }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Pembayaran gagal diproses.");
        return;
      }
      router.push(`/tiket-saya?paid=${encodeURIComponent(kode_booking)}`);
      router.refresh();
    } catch {
      setError("Terjadi kesalahan koneksi saat konfirmasi pembayaran.");
    } finally {
      setPaying(false);
    }
  }

  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, "0");
  const secs = String(secondsLeft % 60).padStart(2, "0");

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-10 sm:px-6 lg:px-8">
        <Link
          href="/tiket-saya"
          className="mb-6 inline-flex items-center gap-1.5 text-sm font-bold text-[#0F4C45] hover:text-[#D96B27]"
        >
          <ArrowLeft className="h-4 w-4" />
          Lihat Daftar Tiket Saya
        </Link>

        {loading ? (
          <div className="rounded-3xl border border-[#E5E2DC] bg-white p-12 text-center text-sm font-semibold text-[#5B6870]">
            Memuat rincian pembayaran...
          </div>
        ) : error && !booking ? (
          <div className="rounded-3xl border border-red-200 bg-red-50 p-8 text-center text-red-700">
            <AlertCircle className="mx-auto h-10 w-10 mb-2" />
            <p className="font-bold">{error}</p>
            <Link
              href="/wisata"
              className="mt-4 inline-block rounded-xl bg-[#0F4C45] px-5 py-2.5 text-xs font-bold text-white"
            >
              Kembali ke Katalog
            </Link>
          </div>
        ) : (
          booking && (
            <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
              {/* Left Column: Payment Method & Timer */}
              <div className="space-y-6 lg:col-span-7">
                {/* Countdown Banner */}
                {booking.status_pesanan === "MENUNGGU_BAYAR" && (
                  <div className="flex flex-col justify-between gap-4 rounded-3xl border border-amber-300 bg-amber-50 p-5 sm:flex-row sm:items-center">
                    <div className="flex items-start gap-3">
                      <Clock className="mt-0.5 h-6 w-6 shrink-0 text-amber-700" />
                      <div>
                        <p className="text-sm font-extrabold text-amber-900">
                          Selesaikan Pembayaran Dalam 60 Menit
                        </p>
                        <p className="text-xs text-amber-800">
                          Kuota tiket Anda sedang dikunci hingga batas waktu berakhir.
                        </p>
                      </div>
                    </div>
                    <div className="rounded-2xl bg-amber-900 px-4 py-2 text-center font-mono text-xl font-extrabold text-white tabular-nums">
                      {mins}:{secs}
                    </div>
                  </div>
                )}

                {booking.status_pesanan === "LUNAS" && (
                  <div className="flex items-center justify-between gap-4 rounded-3xl border border-emerald-200 bg-emerald-50 p-5">
                    <div className="flex items-center gap-3">
                      <CheckCircle2 className="h-7 w-7 text-emerald-600" />
                      <div>
                        <p className="text-sm font-extrabold text-emerald-900">
                          Pembayaran Telah Lunas
                        </p>
                        <p className="text-xs text-emerald-700">
                          E-Ticket QR Code Anda sudah aktif dan siap digunakan.
                        </p>
                      </div>
                    </div>
                    <Link
                      href="/tiket-saya"
                      className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white"
                    >
                      Buka E-Ticket
                    </Link>
                  </div>
                )}

                {/* Pilih Metode Bayar */}
                <div className="rounded-3xl border border-[#E5E2DC] bg-white p-6 shadow-sm space-y-5">
                  <div className="flex items-center gap-2.5">
                    <CreditCard className="h-5 w-5 text-[#0F4C45]" />
                    <h1 className="text-xl font-extrabold text-[#172026]">
                      Pilih Metode Pembayaran
                    </h1>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    {(
                      [
                        {
                          id: "QRIS",
                          title: "QRIS Instan",
                          sub: "GoPay, OVO, Dana, ShopeePay, BCA Mobile",
                          icon: QrCode,
                        },
                        {
                          id: "Virtual Account",
                          title: "Virtual Account",
                          sub: "BCA, Mandiri, BNI, BRI Otomatis",
                          icon: Building2,
                        },
                        {
                          id: "E-Wallet",
                          title: "E-Wallet",
                          sub: "OVO / GoPay / Dana Direct",
                          icon: Wallet,
                        },
                      ] as const
                    ).map((m) => {
                      const Icon = m.icon;
                      const active = metodeBayar === m.id;
                      return (
                        <button
                          key={m.id}
                          type="button"
                          disabled={booking.status_pesanan !== "MENUNGGU_BAYAR"}
                          onClick={() => setMetodeBayar(m.id)}
                          className={`flex flex-col items-start rounded-2xl border p-4 text-left transition ${
                            active
                              ? "border-[#0F4C45] bg-[#0F4C45]/[0.05] ring-2 ring-[#0F4C45]/20"
                              : "border-[#E5E2DC] bg-[#FAF8F5] hover:border-[#0F4C45]"
                          }`}
                        >
                          <Icon
                            className={`h-5 w-5 ${
                              active ? "text-[#0F4C45]" : "text-[#5B6870]"
                            }`}
                          />
                          <span className="mt-2.5 text-sm font-bold text-[#172026]">
                            {m.title}
                          </span>
                          <span className="mt-0.5 text-[11px] text-[#5B6870]">
                            {m.sub}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  {/* Instruksi Pembayaran Simulasi */}
                  <div className="rounded-2xl border border-[#E5E2DC] bg-[#FAF8F5] p-5 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold uppercase tracking-wider text-[#5B6870]">
                        Instruksi Simulasi Payment Gateway
                      </span>
                      <span className="rounded-full bg-[#0F4C45]/10 px-2.5 py-0.5 text-[11px] font-bold text-[#0F4C45]">
                        {metodeBayar}
                      </span>
                    </div>

                    {metodeBayar === "Virtual Account" && (
                      <div className="space-y-1">
                        <p className="text-xs text-[#5B6870]">
                          Nomor Virtual Account (BCA / Mandiri / BRI):
                        </p>
                        <p className="font-mono text-lg font-extrabold text-[#0F4C45]">
                          8808 {booking.kode_booking.replace("BKG-", "")} 0019
                        </p>
                      </div>
                    )}

                    {metodeBayar === "QRIS" && (
                      <div className="flex items-center gap-4">
                        <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl border border-[#E5E2DC] bg-white text-[#0F4C45]">
                          <QrCode className="h-10 w-10" />
                        </div>
                        <p className="text-xs text-[#5B6870] leading-relaxed">
                          Scan kode QRIS melalui aplikasi perbankan atau dompet
                          digital Anda, lalu tekan tombol simulasi konfirmasi di
                          bawah untuk menerbitkan E-Ticket.
                        </p>
                      </div>
                    )}

                    {metodeBayar === "E-Wallet" && (
                      <div className="flex items-center gap-3">
                        <Smartphone className="h-8 w-8 shrink-0 text-[#D96B27]" />
                        <p className="text-xs text-[#5B6870] leading-relaxed">
                          Notifikasi tagihan dikirim ke nomor{" "}
                          <strong className="text-[#172026]">
                            {booking.user.no_hp}
                          </strong>{" "}
                          sebesar{" "}
                          <strong className="text-[#0F4C45]">
                            {formatRupiah(booking.total_harga)}
                          </strong>
                          .
                        </p>
                      </div>
                    )}
                  </div>

                  {error && (
                    <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-medium text-red-700">
                      <AlertCircle className="h-4 w-4 shrink-0" />
                      <span>{error}</span>
                    </div>
                  )}

                  {booking.status_pesanan === "MENUNGGU_BAYAR" && (
                    <button
                      type="button"
                      disabled={paying || secondsLeft === 0}
                      onClick={handleConfirmPayment}
                      className="w-full rounded-2xl bg-[#D96B27] py-4 text-sm font-extrabold text-white shadow-md transition hover:bg-[#B8561B] disabled:cursor-not-allowed disabled:bg-slate-300"
                    >
                      {paying
                        ? "Memproses Pembayaran & Menerbitkan QR E-Ticket..."
                        : secondsLeft === 0
                          ? "Batas Waktu Habis"
                          : "Konfirmasi / Simulasi Bayar Lunas"}
                    </button>
                  )}
                </div>
              </div>

              {/* Right Column: Order Summary */}
              <div className="lg:col-span-5">
                <div className="rounded-3xl border border-[#E5E2DC] bg-white p-6 shadow-sm space-y-5">
                  <div className="border-b border-[#F0EDE7] pb-4">
                    <span className="text-xs font-semibold text-[#5B6870]">
                      Kode Booking
                    </span>
                    <p className="font-mono text-xl font-extrabold text-[#0F4C45]">
                      {booking.kode_booking}
                    </p>
                  </div>

                  <div className="space-y-1 text-sm">
                    <span className="text-xs font-semibold text-[#5B6870]">
                      Data Pengunjung / Pemesan
                    </span>
                    <p className="font-bold text-[#172026]">
                      {booking.user.nama_lengkap}
                    </p>
                    <p className="text-xs text-[#5B6870]">
                      {booking.user.email} &bull; {booking.user.no_hp}
                    </p>
                  </div>

                  <div className="space-y-3 border-t border-[#F0EDE7] pt-4">
                    <span className="text-xs font-semibold text-[#5B6870]">
                      Tanggal Kunjungan:{" "}
                      <strong className="text-[#172026]">
                        {formatTanggalID(booking.tgl_kunjungan)}
                      </strong>
                    </span>

                    {booking.detailPemesanan.map((d) => (
                      <div
                        key={d.id_detail}
                        className="rounded-2xl bg-[#FAF8F5] p-3.5 text-sm"
                      >
                        <p className="font-bold text-[#172026]">
                          {d.kategoriTiket.objekWisata.nama_wisata}
                        </p>
                        <div className="mt-1 flex justify-between text-xs text-[#5B6870]">
                          <span>
                            {d.kategoriTiket.nama_kategori} ({d.jumlah_tiket}x)
                          </span>
                          <span className="font-bold text-[#172026] tabular-nums">
                            {formatRupiah(d.subtotal)}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="space-y-2 border-t border-[#F0EDE7] pt-4 text-sm">
                    <div className="flex justify-between text-[#5B6870]">
                      <span>Biaya Layanan</span>
                      <span className="font-semibold tabular-nums">
                        {formatRupiah(booking.biaya_layanan)}
                      </span>
                    </div>
                    <div className="flex justify-between text-base font-extrabold text-[#172026]">
                      <span>Total Tagihan</span>
                      <span className="text-lg text-[#0F4C45] tabular-nums">
                        {formatRupiah(booking.total_harga)}
                      </span>
                    </div>
                  </div>

                  <p className="flex items-center gap-1.5 text-[11px] text-[#5B6870]">
                    <ShieldCheck className="h-4 w-4 shrink-0 text-[#0F4C45]" />
                    Setelah pembayaran dikonfirmasi, sistem otomatis menerbitkan
                    E-Ticket QR Code unik untuk setiap lembar tiket.
                  </p>
                </div>
              </div>
            </div>
          )
        )}
      </main>

      <Footer />
    </div>
  );
}
