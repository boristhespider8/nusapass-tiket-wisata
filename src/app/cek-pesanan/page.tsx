"use client";

import { useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  MapPin,
  Search,
  Ticket,
} from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { formatRupiah, formatTanggalID } from "@/lib/format";

interface CekResult {
  kode_booking: string;
  tgl_kunjungan: string;
  total_harga: number;
  status_pesanan: string;
  user: { nama_lengkap: string };
  pembayaran: { metode_bayar: string; status_bayar: string } | null;
  detailPemesanan: Array<{
    id_detail: number;
    jumlah_tiket: number;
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
    eTickets: Array<{
      id_eticket: number;
      kode_qr: string;
      status_tiket: string;
    }>;
  }>;
  pembatalanRefund: {
    status_refund: string;
    nominal_refund: number;
  } | null;
}

export default function CekPesananPage() {
  const [kode, setKode] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<CekResult | null>(null);

  async function handleSearch(e: React.FormEvent, customKode?: string) {
    e.preventDefault();
    const target = (customKode ?? kode).trim();
    if (!target) return;

    setLoading(true);
    setError(null);
    setResult(null);
    try {
      const res = await fetch(
        `/api/pesanan/cek?kode=${encodeURIComponent(target)}`
      );
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Pesanan tidak ditemukan.");
      } else {
        setResult(json.data);
      }
    } catch {
      setError("Gagal menghubungi server.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />

      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-12 sm:px-6">
        <div className="text-center">
          <h1 className="text-3xl font-extrabold tracking-tight text-[#172026]">
            Cek Status Pesanan
          </h1>
          <p className="mt-2 text-sm text-[#5B6870]">
            Masukkan kode booking (contoh: <code className="font-mono font-bold text-[#0F4C45]">BKG-20260001</code>) untuk melihat status pembayaran dan validitas tiket.
          </p>
        </div>

        <form
          onSubmit={handleSearch}
          className="mt-7 flex flex-col gap-3 rounded-2xl border border-[#E5E2DC] bg-white p-4 shadow-sm sm:flex-row"
        >
          <div className="flex flex-1 items-center gap-2.5 rounded-xl bg-[#FAF8F5] px-4 py-3">
            <Search className="h-5 w-5 text-[#0F4C45]" />
            <input
              type="text"
              value={kode}
              onChange={(e) => setKode(e.target.value.toUpperCase())}
              placeholder="Contoh: BKG-20260001"
              className="w-full bg-transparent font-mono text-sm font-bold uppercase focus:outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="rounded-xl bg-[#0F4C45] px-6 py-3 text-sm font-bold text-white transition hover:bg-[#0A3530] disabled:opacity-60"
          >
            {loading ? "Mencari..." : "Cek Status"}
          </button>
        </form>

        <div className="mt-3 flex flex-wrap justify-center gap-2 text-xs text-[#5B6870]">
          <span>Contoh kode uji:</span>
          {["BKG-20260001", "BKG-20260003", "BKG-20260008"].map((sample) => (
            <button
              key={sample}
              type="button"
              onClick={(e) => {
                setKode(sample);
                handleSearch(e, sample);
              }}
              className="rounded-lg bg-white border border-[#E5E2DC] px-2.5 py-1 font-mono font-semibold text-[#0F4C45] hover:border-[#0F4C45]"
            >
              {sample}
            </button>
          ))}
        </div>

        {error && (
          <div className="mt-6 flex items-center gap-2.5 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-700">
            <AlertCircle className="h-5 w-5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {result && (
          <div className="mt-6 rounded-3xl border border-[#E5E2DC] bg-white p-6 shadow-sm space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#F0EDE7] pb-4">
              <div>
                <span className="text-xs font-semibold text-[#5B6870]">
                  Kode Booking
                </span>
                <p className="font-mono text-xl font-extrabold text-[#0F4C45]">
                  {result.kode_booking}
                </p>
              </div>
              <span
                className={`rounded-full px-3.5 py-1 text-xs font-extrabold ${
                  result.status_pesanan === "LUNAS"
                    ? "bg-emerald-100 text-emerald-800"
                    : result.status_pesanan === "MENUNGGU_BAYAR"
                      ? "bg-amber-100 text-amber-800"
                      : "bg-red-100 text-red-700"
                }`}
              >
                {result.status_pesanan}
              </span>
            </div>

            <div className="grid grid-cols-1 gap-4 text-sm sm:grid-cols-2">
              <div>
                <span className="text-xs text-[#5B6870]">Pemesan</span>
                <p className="font-bold text-[#172026]">
                  {result.user.nama_lengkap}
                </p>
              </div>
              <div>
                <span className="text-xs text-[#5B6870]">Tanggal Kunjungan</span>
                <p className="flex items-center gap-1.5 font-bold text-[#172026]">
                  <Calendar className="h-4 w-4 text-[#D96B27]" />
                  {formatTanggalID(result.tgl_kunjungan)}
                </p>
              </div>
            </div>

            <div className="space-y-3 rounded-2xl bg-[#FAF8F5] p-4">
              {result.detailPemesanan.map((d) => (
                <div
                  key={d.id_detail}
                  className="flex items-start justify-between gap-3 text-sm"
                >
                  <div>
                    <p className="font-bold text-[#172026]">
                      {d.kategoriTiket.objekWisata.nama_wisata}
                    </p>
                    <p className="text-xs text-[#5B6870] flex items-center gap-1">
                      <MapPin className="h-3 w-3" />
                      {d.kategoriTiket.nama_kategori} ({d.jumlah_tiket} tiket)
                    </p>
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                      {d.eTickets.map((t) => (
                        <span
                          key={t.id_eticket}
                          className="inline-flex items-center gap-1 rounded-md bg-white border border-[#E5E2DC] px-2 py-0.5 font-mono text-[11px] font-semibold text-[#172026]"
                        >
                          <Ticket className="h-3 w-3 text-[#0F4C45]" />
                          {t.kode_qr} ({t.status_tiket})
                        </span>
                      ))}
                    </div>
                  </div>
                  <span className="font-bold tabular-nums text-[#0F4C45]">
                    {formatRupiah(d.subtotal)}
                  </span>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#F0EDE7] pt-4">
              <div>
                <span className="text-xs text-[#5B6870]">Total Pembayaran</span>
                <p className="text-lg font-extrabold text-[#0F4C45] tabular-nums">
                  {formatRupiah(result.total_harga)}
                </p>
              </div>
              <Link
                href="/tiket-saya"
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#0F4C45] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#0A3530]"
              >
                <CheckCircle2 className="h-4 w-4" />
                Kelola di Tiket Saya
              </Link>
            </div>
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}
