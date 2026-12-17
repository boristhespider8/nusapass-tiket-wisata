"use client";

import { useEffect, useState, use } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  AlertCircle,
  ArrowLeft,
  Ban,
  Calendar,
  CheckCircle2,
  ShieldAlert,
} from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { formatRupiah, formatTanggalID } from "@/lib/format";

interface OrderDetail {
  id_pemesanan: number;
  kode_booking: string;
  tgl_kunjungan: string;
  biaya_layanan: number;
  total_harga: number;
  status_pesanan: string;
  pembatalanRefund: { status_refund: string } | null;
  detailPemesanan: Array<{
    id_detail: number;
    jumlah_tiket: number;
    subtotal: number;
    kategoriTiket: {
      nama_kategori: string;
      objekWisata: { nama_wisata: string };
    };
    eTickets: Array<{ id_eticket: number; status_tiket: string }>;
  }>;
}

export default function AjukanPembatalanPage({
  params,
}: {
  params: Promise<{ id_pemesanan: string }>;
}) {
  const { id_pemesanan } = use(params);
  const router = useRouter();
  const idPemesanan = Number(id_pemesanan);

  const [order, setOrder] = useState<OrderDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [alasan, setAlasan] = useState("");
  const [rekening, setRekening] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/tiket-saya")
      .then((r) => r.json())
      .then((json) => {
        const list: OrderDetail[] = json.data || [];
        const found = list.find((o) => o.id_pemesanan === idPemesanan) ?? null;
        setOrder(found);
      })
      .finally(() => setLoading(false));
  }, [idPemesanan]);

  // Validasi aturan H-1 dan seluruh e-ticket berstatus AKTIF
  const validationState = (() => {
    if (!order) return { eligible: false, reason: "Pesanan tidak ditemukan." };
    if (order.status_pesanan !== "LUNAS") {
      return {
        eligible: false,
        reason: `Status pesanan adalah ${order.status_pesanan}. Hanya pesanan LUNAS yang bisa dibatalkan.`,
      };
    }
    if (order.pembatalanRefund) {
      return {
        eligible: false,
        reason: `Pengajuan refund sudah pernah dibuat (${order.pembatalanRefund.status_refund}).`,
      };
    }
    const tickets = order.detailPemesanan.flatMap((d) => d.eTickets);
    if (tickets.length === 0 || tickets.some((t) => t.status_tiket !== "AKTIF")) {
      return {
        eligible: false,
        reason:
          "Terdapat E-Ticket yang sudah dipindai / terpakai / tidak aktif.",
      };
    }
    const now = new Date();
    const tomorrowUTC = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1)
    );
    const vDate = new Date(order.tgl_kunjungan);
    const vUTC = new Date(
      Date.UTC(vDate.getUTCFullYear(), vDate.getUTCMonth(), vDate.getUTCDate())
    );
    if (vUTC < tomorrowUTC) {
      return {
        eligible: false,
        reason:
          "Pengajuan pembatalan hanya dapat dilakukan maksimal H-1 sebelum tanggal kunjungan.",
      };
    }
    return { eligible: true, reason: null };
  })();

  const hargaTiketBersih = order
    ? Math.max(0, order.total_harga - order.biaya_layanan)
    : 0;
  const biayaAdminRefund = Math.round(hargaTiketBersih * 0.1);
  const nominalRefund = hargaTiketBersih - biayaAdminRefund;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!order || !validationState.eligible) return;
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/refund", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id_pemesanan: order.id_pemesanan,
          alasan_batal: alasan,
          rekening_tujuan: rekening,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Gagal mengajukan pembatalan.");
        return;
      }
      router.push(
        `/tiket-saya?refunded=${encodeURIComponent(order.kode_booking)}`
      );
      router.refresh();
    } catch {
      setError("Terjadi kesalahan jaringan.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />

      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-10 sm:px-6">
        <Link
          href="/tiket-saya"
          className="mb-6 inline-flex items-center gap-1.5 text-sm font-bold text-[#0F4C45] hover:text-[#D96B27]"
        >
          <ArrowLeft className="h-4 w-4" />
          Kembali ke Tiket Saya
        </Link>

        {loading ? (
          <div className="rounded-3xl border border-[#E5E2DC] bg-white p-12 text-center text-sm text-[#5B6870]">
            Memvalidasi kelayakan pembatalan...
          </div>
        ) : !order ? (
          <div className="rounded-3xl border border-red-200 bg-red-50 p-8 text-center text-red-700">
            Pesanan tidak ditemukan atau bukan milik akun Anda.
          </div>
        ) : (
          <div className="rounded-3xl border border-[#E5E2DC] bg-white p-6 shadow-sm sm:p-8 space-y-6">
            <div className="flex items-start gap-3 border-b border-[#F0EDE7] pb-5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-red-50 text-red-600">
                <Ban className="h-5 w-5" />
              </div>
              <div>
                <h1 className="text-2xl font-extrabold text-[#172026]">
                  Pengajuan Pembatalan & Refund
                </h1>
                <p className="text-xs text-[#5B6870] mt-0.5">
                  Kode Booking:{" "}
                  <strong className="font-mono text-[#0F4C45]">
                    {order.kode_booking}
                  </strong>{" "}
                  &bull; Kunjungan: {formatTanggalID(order.tgl_kunjungan)}
                </p>
              </div>
            </div>

            {/* Status Kelayakan Otomatis */}
            {validationState.eligible ? (
              <div className="flex items-start gap-2.5 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-xs text-emerald-900">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                <div>
                  <p className="font-bold">
                    Memenuhi Syarat Pembatalan (H-1 & Seluruh Tiket Aktif)
                  </p>
                  <p className="mt-0.5 text-emerald-700">
                    Dana akan dikembalikan setelah disetujui oleh Admin
                    Pengelola.
                  </p>
                </div>
              </div>
            ) : (
              <div className="flex items-start gap-2.5 rounded-2xl border border-red-200 bg-red-50 p-4 text-xs text-red-800">
                <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
                <div>
                  <p className="font-bold">Tidak Dapat Diajukan Pembatalan</p>
                  <p className="mt-0.5">{validationState.reason}</p>
                </div>
              </div>
            )}

            {/* Rincian Perhitungan Refund */}
            <div className="rounded-2xl border border-[#E5E2DC] bg-[#FAF8F5] p-5 space-y-2.5 text-sm">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#5B6870]">
                <Calendar className="h-3.5 w-3.5" />
                Simulasi Perhitungan Dana Refund
              </div>
              <div className="flex justify-between text-[#5B6870]">
                <span>Total Harga Tiket</span>
                <span className="font-semibold tabular-nums">
                  {formatRupiah(hargaTiketBersih)}
                </span>
              </div>
              <div className="flex justify-between text-red-600">
                <span>Potongan Biaya Admin Pembatalan (10%)</span>
                <span className="font-semibold tabular-nums">
                  - {formatRupiah(biayaAdminRefund)}
                </span>
              </div>
              <div className="flex justify-between border-t border-[#E5E2DC] pt-2.5 text-base font-extrabold text-[#0F4C45]">
                <span>Estimasi Dana Dikembalikan</span>
                <span className="tabular-nums">{formatRupiah(nominalRefund)}</span>
              </div>
            </div>

            {/* Form Alasan & Rekening */}
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-bold text-[#172026]">
                  Alasan Pembatalan
                </label>
                <textarea
                  required
                  minLength={10}
                  rows={3}
                  disabled={!validationState.eligible}
                  value={alasan}
                  onChange={(e) => setAlasan(e.target.value)}
                  placeholder="Jelaskan alasan pembatalan kunjungan Anda (minimal 10 karakter)..."
                  className="w-full rounded-xl border border-[#E5E2DC] bg-[#FAF8F5] p-3 text-sm focus:border-[#0F4C45] focus:outline-none disabled:opacity-50"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-bold text-[#172026]">
                  Nomor Rekening Bank / E-Wallet Tujuan Refund
                </label>
                <input
                  type="text"
                  required
                  minLength={6}
                  disabled={!validationState.eligible}
                  value={rekening}
                  onChange={(e) => setRekening(e.target.value)}
                  placeholder="Contoh: BCA 1234567890 a.n. Alya Kusuma atau GoPay 081345678901"
                  className="w-full rounded-xl border border-[#E5E2DC] bg-[#FAF8F5] px-3.5 py-2.5 text-sm focus:border-[#0F4C45] focus:outline-none disabled:opacity-50"
                />
              </div>

              {error && (
                <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-medium text-red-700">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={!validationState.eligible || submitting}
                className="w-full rounded-2xl bg-red-600 py-3.5 text-sm font-extrabold text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:bg-slate-300"
              >
                {submitting
                  ? "Mengirim Pengajuan..."
                  : "Kirim Pengajuan Pembatalan & Refund"}
              </button>
            </form>
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}
