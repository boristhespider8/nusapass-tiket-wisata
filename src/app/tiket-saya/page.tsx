"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { QRCodeSVG } from "qrcode.react";
import {
  Ban,
  Calendar,
  CheckCircle2,
  Clock,
  CreditCard,
  Download,
  MapPin,
  Ticket,
} from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { formatRupiah, formatTanggalID, formatWaktu } from "@/lib/format";
import { downloadETicketPDF } from "@/lib/pdfExport";

interface OrderItem {
  id_pemesanan: number;
  kode_booking: string;
  tgl_pemesanan: string;
  tgl_kunjungan: string;
  batas_bayar: string;
  total_harga: number;
  status_pesanan: string;
  user: {
    nama_lengkap: string;
    email: string;
  };
  pembayaran: {
    metode_bayar: string;
    status_bayar: string;
  } | null;
  pembatalanRefund: {
    id_refund: number;
    status_refund: string;
    nominal_refund: number;
    alasan_batal: string;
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
    eTickets: Array<{
      id_eticket: number;
      kode_qr: string;
      status_tiket: string;
      waktu_validasi: string | null;
    }>;
  }>;
}

function TiketSayaInner() {
  const searchParams = useSearchParams();
  const paidCode = searchParams.get("paid");
  const refundedCode = searchParams.get("refunded");

  const [orders, setOrders] = useState<OrderItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<"SEMUA" | "AKTIF" | "MENUNGGU" | "RIWAYAT">(
    "SEMUA"
  );

  useEffect(() => {
    fetch("/api/tiket-saya")
      .then((r) => r.json())
      .then((json) => {
        if (json.data) setOrders(json.data);
      })
      .finally(() => setLoading(false));
  }, []);

  const filtered = orders.filter((o) => {
    if (tab === "SEMUA") return true;
    if (tab === "MENUNGGU") return o.status_pesanan === "MENUNGGU_BAYAR";
    if (tab === "AKTIF") {
      const tickets = o.detailPemesanan.flatMap((d) => d.eTickets);
      return (
        o.status_pesanan === "LUNAS" &&
        tickets.some((t) => t.status_tiket === "AKTIF")
      );
    }
    return (
      o.status_pesanan === "DIBATALKAN" ||
      o.status_pesanan === "KEDALUWARSA" ||
      o.detailPemesanan
        .flatMap((d) => d.eTickets)
        .every((t) => t.status_tiket !== "AKTIF")
    );
  });

  function canCancelOrder(order: OrderItem): boolean {
    if (order.status_pesanan !== "LUNAS" || order.pembatalanRefund) return false;
    const allTickets = order.detailPemesanan.flatMap((d) => d.eTickets);
    if (
      allTickets.length === 0 ||
      allTickets.some((t) => t.status_tiket !== "AKTIF")
    ) {
      return false;
    }
    const now = new Date();
    const tomorrowUTC = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1)
    );
    const visitDate = new Date(order.tgl_kunjungan);
    const visitUTC = new Date(
      Date.UTC(
        visitDate.getUTCFullYear(),
        visitDate.getUTCMonth(),
        visitDate.getUTCDate()
      )
    );
    return visitUTC >= tomorrowUTC;
  }

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-10 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <h1 className="text-3xl font-extrabold tracking-tight text-[#172026]">
              Tiket Saya & E-Ticket
            </h1>
            <p className="mt-1 text-sm text-[#5B6870]">
              Kelola pesanan, tunjukkan QR Code resolusi tinggi di gerbang masuk,
              atau unduh salinan PDF tiket Anda.
            </p>
          </div>
          <Link
            href="/wisata"
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#0F4C45] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#0A3530]"
          >
            <Ticket className="h-4 w-4" />
            Pesan Tiket Baru
          </Link>
        </div>

        {paidCode && (
          <div className="mt-6 flex items-center gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">
            <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
            <span>
              Pembayaran untuk kode booking{" "}
              <strong className="font-mono">{paidCode}</strong> berhasil! E-Ticket
              QR Code Anda telah aktif di bawah ini.
            </span>
          </div>
        )}

        {refundedCode && (
          <div className="mt-6 flex items-center gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
            <Clock className="h-5 w-5 shrink-0 text-amber-600" />
            <span>
              Pengajuan pembatalan & refund untuk pesanan{" "}
              <strong className="font-mono">{refundedCode}</strong> telah dikirim
              dan sedang menunggu verifikasi Admin Pengelola.
            </span>
          </div>
        )}

        {/* Filter Tabs */}
        <div className="mt-6 flex flex-wrap gap-2">
          {(
            [
              { id: "SEMUA", label: "Semua Transaksi" },
              { id: "AKTIF", label: "E-Ticket Aktif" },
              { id: "MENUNGGU", label: "Menunggu Bayar" },
              { id: "RIWAYAT", label: "Riwayat / Selesai" },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`rounded-xl px-4 py-2 text-xs font-bold transition ${
                tab === t.id
                  ? "bg-[#0F4C45] text-white"
                  : "border border-[#E5E2DC] bg-white text-[#5B6870] hover:text-[#172026]"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="mt-8 rounded-3xl border border-[#E5E2DC] bg-white p-12 text-center text-sm font-semibold text-[#5B6870]">
            Memuat daftar tiket Anda...
          </div>
        ) : filtered.length === 0 ? (
          <div className="mt-8 rounded-3xl border border-dashed border-[#D5D0C7] bg-white p-12 text-center">
            <Ticket className="mx-auto h-10 w-10 text-[#5B6870]/50" />
            <p className="mt-3 text-base font-bold text-[#172026]">
              Belum ada transaksi pada kategori ini.
            </p>
            <Link
              href="/wisata"
              className="mt-4 inline-block rounded-xl bg-[#D96B27] px-5 py-2.5 text-xs font-bold text-white"
            >
              Jelajahi Destinasi Wisata
            </Link>
          </div>
        ) : (
          <div className="mt-6 space-y-6">
            {filtered.map((order) => {
              const firstWisata =
                order.detailPemesanan[0]?.kategoriTiket.objekWisata;
              const eligibleCancel = canCancelOrder(order);

              return (
                <div
                  key={order.id_pemesanan}
                  className="overflow-hidden rounded-3xl border border-[#E5E2DC] bg-white shadow-sm"
                >
                  {/* Order Header */}
                  <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#F0EDE7] bg-[#FAF8F5] px-6 py-4">
                    <div className="flex flex-wrap items-center gap-4">
                      <div>
                        <span className="block text-[11px] font-semibold text-[#5B6870]">
                          Kode Booking
                        </span>
                        <span className="font-mono text-base font-extrabold text-[#0F4C45]">
                          {order.kode_booking}
                        </span>
                      </div>
                      <div className="h-7 w-px bg-[#E5E2DC] hidden sm:block" />
                      <div>
                        <span className="block text-[11px] font-semibold text-[#5B6870]">
                          Tanggal Kunjungan
                        </span>
                        <span className="flex items-center gap-1 text-sm font-bold text-[#172026]">
                          <Calendar className="h-3.5 w-3.5 text-[#D96B27]" />
                          {formatTanggalID(order.tgl_kunjungan)}
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5">
                      <span
                        className={`rounded-full px-3 py-1 text-xs font-extrabold ${
                          order.status_pesanan === "LUNAS"
                            ? "bg-emerald-100 text-emerald-800"
                            : order.status_pesanan === "MENUNGGU_BAYAR"
                              ? "bg-amber-100 text-amber-800"
                              : "bg-red-100 text-red-700"
                        }`}
                      >
                        {order.status_pesanan}
                      </span>

                      {order.status_pesanan === "MENUNGGU_BAYAR" && (
                        <Link
                          href={`/checkout/${order.kode_booking}`}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-[#D96B27] px-3.5 py-1.5 text-xs font-bold text-white hover:bg-[#B8561B]"
                        >
                          <CreditCard className="h-3.5 w-3.5" />
                          Bayar Sekarang
                        </Link>
                      )}

                      {eligibleCancel && (
                        <Link
                          href={`/tiket-saya/batal/${order.id_pemesanan}`}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-red-200 bg-red-50 px-3.5 py-1.5 text-xs font-bold text-red-700 hover:bg-red-100"
                        >
                          <Ban className="h-3.5 w-3.5" />
                          Ajukan Batal & Refund
                        </Link>
                      )}
                    </div>
                  </div>

                  {/* Refund Info Banner */}
                  {order.pembatalanRefund && (
                    <div className="border-b border-amber-200 bg-amber-50/70 px-6 py-3 text-xs text-amber-900 flex flex-wrap items-center justify-between gap-2">
                      <span>
                        <strong>Status Pengajuan Refund:</strong>{" "}
                        {order.pembatalanRefund.status_refund} &bull; Estimasi
                        Dana:{" "}
                        <strong>
                          {formatRupiah(order.pembatalanRefund.nominal_refund)}
                        </strong>
                      </span>
                      <span className="text-amber-700">
                        Alasan: {order.pembatalanRefund.alasan_batal}
                      </span>
                    </div>
                  )}

                  {/* Body: Summary or E-Ticket Cards */}
                  <div className="p-6">
                    {firstWisata && (
                      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <h2 className="text-lg font-extrabold text-[#172026]">
                            {firstWisata.nama_wisata}
                          </h2>
                          <p className="flex items-center gap-1 text-xs text-[#5B6870]">
                            <MapPin className="h-3.5 w-3.5 text-[#D96B27]" />
                            {firstWisata.alamat_lokasi} &bull; Buka{" "}
                            {firstWisata.jam_buka}–{firstWisata.jam_tutup} WIB
                          </p>
                        </div>
                        <div className="text-right">
                          <span className="text-xs text-[#5B6870]">
                            Total Bayar ({order.pembayaran?.metode_bayar || "-"})
                          </span>
                          <p className="text-base font-extrabold text-[#0F4C45] tabular-nums">
                            {formatRupiah(order.total_harga)}
                          </p>
                        </div>
                      </div>
                    )}

                    {/* List individual E-Tickets with QR Code */}
                    {order.detailPemesanan.some((d) => d.eTickets.length > 0) ? (
                      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                        {order.detailPemesanan.flatMap((detail) =>
                          detail.eTickets.map((ticket, idx) => (
                            <div
                              key={ticket.id_eticket}
                              className="flex items-center justify-between gap-4 rounded-2xl border border-[#E5E2DC] bg-[#FAF8F5] p-4"
                            >
                              <div className="min-w-0 flex-1 space-y-1.5">
                                <div className="flex items-center gap-2">
                                  <span
                                    className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold ${
                                      ticket.status_tiket === "AKTIF"
                                        ? "bg-emerald-600 text-white"
                                        : ticket.status_tiket === "TERPAKAI"
                                          ? "bg-slate-600 text-white"
                                          : "bg-red-600 text-white"
                                    }`}
                                  >
                                    {ticket.status_tiket}
                                  </span>
                                  <span className="text-[11px] font-bold text-[#5B6870]">
                                    Tiket #{idx + 1}
                                  </span>
                                </div>

                                <p className="text-sm font-bold text-[#172026] truncate">
                                  {detail.kategoriTiket.nama_kategori}
                                </p>
                                <p className="text-xs text-[#5B6870]">
                                  Pemesan: {order.user.nama_lengkap}
                                </p>
                                <p className="font-mono text-xs font-bold text-[#0F4C45] break-all">
                                  {ticket.kode_qr}
                                </p>

                                {ticket.waktu_validasi && (
                                  <p className="text-[11px] text-[#5B6870]">
                                    Dipindai: {formatWaktu(ticket.waktu_validasi)}
                                  </p>
                                )}

                                <button
                                  type="button"
                                  onClick={() =>
                                    downloadETicketPDF({
                                      kode_booking: order.kode_booking,
                                      kode_qr: ticket.kode_qr,
                                      status_tiket: ticket.status_tiket,
                                      nama_wisata:
                                        detail.kategoriTiket.objekWisata
                                          .nama_wisata,
                                      alamat_lokasi:
                                        detail.kategoriTiket.objekWisata
                                          .alamat_lokasi,
                                      jam_operasional: `${detail.kategoriTiket.objekWisata.jam_buka} - ${detail.kategoriTiket.objekWisata.jam_tutup} WIB`,
                                      nama_kategori:
                                        detail.kategoriTiket.nama_kategori,
                                      harga_satuan: detail.harga_satuan,
                                      tgl_kunjungan: order.tgl_kunjungan,
                                      nama_pemesan: order.user.nama_lengkap,
                                      email_pemesan: order.user.email,
                                    })
                                  }
                                  className="mt-2 inline-flex items-center gap-1.5 rounded-xl bg-white border border-[#E5E2DC] px-3 py-1.5 text-xs font-bold text-[#0F4C45] shadow-sm hover:border-[#0F4C45]"
                                >
                                  <Download className="h-3.5 w-3.5" />
                                  Unduh PDF Tiket
                                </button>
                              </div>

                              <div className="shrink-0 rounded-2xl border border-[#E5E2DC] bg-white p-2.5 shadow-sm">
                                <QRCodeSVG
                                  value={ticket.kode_qr}
                                  size={96}
                                  level="H"
                                  fgColor={
                                    ticket.status_tiket === "AKTIF"
                                      ? "#0F4C45"
                                      : "#64748B"
                                  }
                                />
                              </div>
                            </div>
                          ))
                        )}
                      </div>
                    ) : (
                      <div className="rounded-2xl bg-[#FAF8F5] p-4 text-xs text-[#5B6870]">
                        {order.detailPemesanan.map((d) => (
                          <div
                            key={d.id_detail}
                            className="flex justify-between py-1"
                          >
                            <span>
                              {d.kategoriTiket.nama_kategori} ({d.jumlah_tiket}{" "}
                              tiket)
                            </span>
                            <span className="font-bold text-[#172026]">
                              {formatRupiah(d.subtotal)}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}

export default function TiketSayaPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#FAF8F5] text-sm font-semibold text-[#5B6870]">
          Memuat E-Ticket Anda...
        </div>
      }
    >
      <TiketSayaInner />
    </Suspense>
  );
}
