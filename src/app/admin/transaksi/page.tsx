"use client";

import { useEffect, useState } from "react";
import {
  CheckCircle2,
  Clock,
  ReceiptText,
  XCircle,
} from "lucide-react";
import { AdminShell } from "@/components/AdminShell";
import {
  formatRupiah,
  formatTanggalSingkat,
  formatWaktu,
} from "@/lib/format";

interface TransaksiRow {
  id_pemesanan: number;
  kode_booking: string;
  tgl_pemesanan: string;
  tgl_kunjungan: string;
  total_harga: number;
  status_pesanan: string;
  user: { nama_lengkap: string; email: string; no_hp: string };
  pembayaran: {
    metode_bayar: string;
    status_bayar: string;
    waktu_bayar: string | null;
  } | null;
  detailPemesanan: Array<{
    id_detail: number;
    jumlah_tiket: number;
    kategoriTiket: {
      nama_kategori: string;
      objekWisata: { nama_wisata: string };
    };
  }>;
}

interface RefundRow {
  id_refund: number;
  id_pemesanan: number;
  alasan_batal: string;
  nominal_refund: number;
  tgl_pengajuan: string;
  status_refund: "MENUNGGU" | "DISETUJUI" | "DITOLAK";
  rekening_tujuan: string;
  catatan_admin: string | null;
  pemesanan: {
    kode_booking: string;
    tgl_kunjungan: string;
    total_harga: number;
    user: { nama_lengkap: string; email: string };
    detailPemesanan: Array<{
      jumlah_tiket: number;
      kategoriTiket: {
        nama_kategori: string;
        objekWisata: { nama_wisata: string };
      };
    }>;
  };
}

export default function AdminTransaksiPage() {
  const [transaksi, setTransaksi] = useState<TransaksiRow[]>([]);
  const [refunds, setRefunds] = useState<RefundRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [processingId, setProcessingId] = useState<number | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  async function load() {
    setLoading(true);
    const res = await fetch("/api/admin/transaksi");
    const json = await res.json();
    if (json.transaksi) setTransaksi(json.transaksi);
    if (json.refunds) setRefunds(json.refunds);
    setLoading(false);
  }

  useEffect(() => {
    let active = true;
    fetch("/api/admin/transaksi")
      .then((r) => r.json())
      .then((json) => {
        if (!active) return;
        if (json.transaksi) setTransaksi(json.transaksi);
        if (json.refunds) setRefunds(json.refunds);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  async function handleProsesRefund(
    idRefund: number,
    aksi: "DISETUJUI" | "DITOLAK"
  ) {
    const label = aksi === "DISETUJUI" ? "menyetujui" : "menolak";
    if (!confirm(`Yakin ingin ${label} pengajuan refund ini?`)) return;

    setProcessingId(idRefund);
    setFeedback(null);
    try {
      const res = await fetch(`/api/admin/refund/${idRefund}/proses`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ aksi }),
      });
      const json = await res.json();
      if (!res.ok) {
        alert(json.error || "Gagal memproses refund.");
        return;
      }
      setFeedback(json.message);
      load();
    } finally {
      setProcessingId(null);
    }
  }

  return (
    <AdminShell
      title="Manajemen Transaksi & Pengajuan Refund"
      subtitle="Pantau pembayaran masuk dan verifikasi permohonan pembatalan tiket."
    >
      <div className="space-y-8">
        {feedback && (
          <div className="flex items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-xs font-bold text-emerald-800">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{feedback}</span>
          </div>
        )}

        {/* Section 1: Pengajuan Refund */}
        <section className="rounded-2xl border border-[#E5E2DC] bg-white p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-extrabold text-[#172026]">
                Daftar Pengajuan Pembatalan & Refund
              </h2>
              <p className="text-xs text-[#5B6870]">
                Menyetujui refund akan membatalkan seluruh E-Ticket terkait dan
                mengembalikan kuota harian.
              </p>
            </div>
            <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-extrabold text-amber-800">
              {refunds.filter((r) => r.status_refund === "MENUNGGU").length}{" "}
              Menunggu
            </span>
          </div>

          {loading ? (
            <p className="text-xs text-[#5B6870]">Memuat pengajuan refund...</p>
          ) : refunds.length === 0 ? (
            <p className="rounded-xl bg-[#FAF8F5] p-4 text-xs text-[#5B6870]">
              Belum ada pengajuan pembatalan / refund.
            </p>
          ) : (
            <div className="space-y-3">
              {refunds.map((r) => {
                const wisataName =
                  r.pemesanan.detailPemesanan[0]?.kategoriTiket.objekWisata
                    .nama_wisata || "-";
                return (
                  <div
                    key={r.id_refund}
                    className="flex flex-col justify-between gap-4 rounded-2xl border border-[#E5E2DC] bg-[#FAF8F5] p-4 md:flex-row md:items-center"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-sm font-extrabold text-[#0F4C45]">
                          {r.pemesanan.kode_booking}
                        </span>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold ${
                            r.status_refund === "MENUNGGU"
                              ? "bg-amber-100 text-amber-800"
                              : r.status_refund === "DISETUJUI"
                                ? "bg-emerald-100 text-emerald-800"
                                : "bg-red-100 text-red-700"
                          }`}
                        >
                          {r.status_refund}
                        </span>
                        <span className="text-xs font-semibold text-[#172026]">
                          &bull; {wisataName}
                        </span>
                      </div>
                      <p className="text-xs text-[#172026]">
                        Pemohon:{" "}
                        <strong>{r.pemesanan.user.nama_lengkap}</strong> (
                        {r.pemesanan.user.email}) &bull; Kunjungan:{" "}
                        {formatTanggalSingkat(r.pemesanan.tgl_kunjungan)}
                      </p>
                      <p className="text-xs text-[#5B6870]">
                        Alasan: <em>&ldquo;{r.alasan_batal}&rdquo;</em> &bull;
                        Rekening Tujuan: <strong>{r.rekening_tujuan}</strong>
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-3 shrink-0">
                      <div className="text-right">
                        <span className="block text-[10px] font-semibold text-[#5B6870]">
                          Nominal Refund
                        </span>
                        <span className="text-base font-extrabold text-[#0F4C45] tabular-nums">
                          {formatRupiah(r.nominal_refund)}
                        </span>
                      </div>

                      {r.status_refund === "MENUNGGU" && (
                        <div className="flex gap-2">
                          <button
                            type="button"
                            disabled={processingId === r.id_refund}
                            onClick={() =>
                              handleProsesRefund(r.id_refund, "DISETUJUI")
                            }
                            className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-50"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Setujui
                          </button>
                          <button
                            type="button"
                            disabled={processingId === r.id_refund}
                            onClick={() =>
                              handleProsesRefund(r.id_refund, "DITOLAK")
                            }
                            className="inline-flex items-center gap-1 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2 text-xs font-bold text-red-700 hover:bg-red-100 disabled:opacity-50"
                          >
                            <XCircle className="h-3.5 w-3.5" />
                            Tolak
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Section 2: Semua Transaksi */}
        <section className="overflow-hidden rounded-2xl border border-[#E5E2DC] bg-white shadow-sm">
          <div className="flex items-center gap-2 border-b border-[#E5E2DC] px-6 py-4">
            <ReceiptText className="h-5 w-5 text-[#0F4C45]" />
            <h2 className="text-base font-extrabold text-[#172026]">
              Pemantauan Status Pembayaran & Transaksi
            </h2>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[#E5E2DC] bg-[#FAF8F5] text-xs font-bold text-[#5B6870]">
                <tr>
                  <th className="px-5 py-3">Kode Booking</th>
                  <th className="px-5 py-3">Pemesan</th>
                  <th className="px-5 py-3">Destinasi & Tiket</th>
                  <th className="px-5 py-3">Tgl Kunjungan</th>
                  <th className="px-5 py-3">Metode</th>
                  <th className="px-5 py-3">Total</th>
                  <th className="px-5 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F0EDE7]">
                {loading ? (
                  <tr>
                    <td
                      colSpan={7}
                      className="px-5 py-10 text-center text-xs text-[#5B6870]"
                    >
                      Memuat transaksi...
                    </td>
                  </tr>
                ) : (
                  transaksi.map((t) => {
                    const totalQty = t.detailPemesanan.reduce(
                      (a, d) => a + d.jumlah_tiket,
                      0
                    );
                    const wisata =
                      t.detailPemesanan[0]?.kategoriTiket.objekWisata
                        .nama_wisata || "-";

                    return (
                      <tr key={t.id_pemesanan} className="hover:bg-[#FAF8F5]/60">
                        <td className="px-5 py-3.5 font-mono text-xs font-extrabold text-[#0F4C45]">
                          {t.kode_booking}
                        </td>
                        <td className="px-5 py-3.5">
                          <span className="block text-xs font-bold text-[#172026]">
                            {t.user.nama_lengkap}
                          </span>
                          <span className="block text-[11px] text-[#5B6870]">
                            {t.user.email}
                          </span>
                        </td>
                        <td className="px-5 py-3.5">
                          <span className="block text-xs font-bold text-[#172026]">
                            {wisata}
                          </span>
                          <span className="block text-[11px] text-[#5B6870]">
                            {totalQty} tiket
                          </span>
                        </td>
                        <td className="px-5 py-3.5 text-xs text-[#172026]">
                          {formatTanggalSingkat(t.tgl_kunjungan)}
                        </td>
                        <td className="px-5 py-3.5 text-xs">
                          <span className="block font-semibold text-[#172026]">
                            {t.pembayaran?.metode_bayar || "-"}
                          </span>
                          {t.pembayaran?.waktu_bayar && (
                            <span className="text-[10px] text-[#5B6870]">
                              {formatWaktu(t.pembayaran.waktu_bayar)}
                            </span>
                          )}
                        </td>
                        <td className="px-5 py-3.5 text-xs font-extrabold text-[#172026] tabular-nums">
                          {formatRupiah(t.total_harga)}
                        </td>
                        <td className="px-5 py-3.5">
                          <span
                            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-extrabold ${
                              t.status_pesanan === "LUNAS"
                                ? "bg-emerald-100 text-emerald-800"
                                : t.status_pesanan === "MENUNGGU_BAYAR"
                                  ? "bg-amber-100 text-amber-800"
                                  : "bg-red-100 text-red-700"
                            }`}
                          >
                            {t.status_pesanan === "MENUNGGU_BAYAR" && (
                              <Clock className="h-3 w-3" />
                            )}
                            {t.status_pesanan}
                          </span>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </AdminShell>
  );
}
