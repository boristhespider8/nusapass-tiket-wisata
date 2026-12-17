"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  AlertTriangle,
  ArrowRight,
  BellRing,
  CheckCircle2,
  Coins,
  Gauge,
  Ticket,
  TrendingUp,
} from "lucide-react";
import { AdminShell } from "@/components/AdminShell";
import { formatRupiah, formatTanggalSingkat } from "@/lib/format";

interface DashboardData {
  kpi: {
    totalPendapatan: number;
    penjualanHariIni: number;
    totalTiketTerjual: number;
    okupansiPersen: number;
    tiketKunjunganHariIni: number;
    totalKapasitasHarian: number;
    refundMenunggu: number;
    gateCheckinHariIni: number;
  };
  chartWisata: Array<{
    nama: string;
    pendapatan: number;
    tiket: number;
  }>;
  chartTrend: Array<{
    tanggal: string;
    label: string;
    pendapatan: number;
    pengunjung: number;
  }>;
  pendingRefunds: Array<{
    id_refund: number;
    alasan_batal: string;
    nominal_refund: number;
    tgl_pengajuan: string;
    pemesanan: {
      kode_booking: string;
      user: { nama_lengkap: string; email: string };
    };
  }>;
}

export default function AdminDashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/admin/dashboard")
      .then((r) => r.json())
      .then((json) => setData(json))
      .finally(() => setLoading(false));
  }, []);

  return (
    <AdminShell
      title="Dashboard Admin Pengelola"
      subtitle="Ringkasan pendapatan, performa destinasi, okupansi kuota, dan notifikasi refund."
    >
      {loading || !data ? (
        <div className="rounded-2xl border border-[#E5E2DC] bg-white p-12 text-center text-sm font-semibold text-[#5B6870]">
          Memuat statistik dashboard...
        </div>
      ) : (
        <div className="space-y-6">
          {/* Refund Alert Notification */}
          {data.kpi.refundMenunggu > 0 && (
            <div className="flex flex-col justify-between gap-4 rounded-2xl border border-amber-300 bg-amber-50 p-4 sm:flex-row sm:items-center">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-500 text-white">
                  <BellRing className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-sm font-extrabold text-amber-950">
                    Ada {data.kpi.refundMenunggu} Pengajuan Pembatalan / Refund
                    Menunggu Persetujuan
                  </p>
                  <p className="text-xs text-amber-800">
                    Segera tinjau dan setujui atau tolak di menu Transaksi &
                    Refund.
                  </p>
                </div>
              </div>
              <Link
                href="/admin/transaksi"
                className="inline-flex items-center gap-1.5 rounded-xl bg-amber-900 px-4 py-2 text-xs font-bold text-white hover:bg-amber-950"
              >
                Tinjau Refund
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          )}

          {/* KPI Cards */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <div className="rounded-2xl border border-[#E5E2DC] bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-[#5B6870]">
                  Total Pendapatan (Lunas)
                </span>
                <Coins className="h-5 w-5 text-[#0F4C45]" />
              </div>
              <p className="mt-3 text-2xl font-extrabold text-[#172026] tabular-nums">
                {formatRupiah(data.kpi.totalPendapatan)}
              </p>
              <p className="mt-1 text-xs text-emerald-700 font-semibold">
                Akumulasi seluruh transaksi lunas
              </p>
            </div>

            <div className="rounded-2xl border border-[#E5E2DC] bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-[#5B6870]">
                  Penjualan Hari Ini
                </span>
                <TrendingUp className="h-5 w-5 text-[#D96B27]" />
              </div>
              <p className="mt-3 text-2xl font-extrabold text-[#172026] tabular-nums">
                {formatRupiah(data.kpi.penjualanHariIni)}
              </p>
              <p className="mt-1 text-xs text-[#5B6870]">
                Transaksi masuk hari ini
              </p>
            </div>

            <div className="rounded-2xl border border-[#E5E2DC] bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-[#5B6870]">
                  Total Tiket Terjual
                </span>
                <Ticket className="h-5 w-5 text-[#0F4C45]" />
              </div>
              <p className="mt-3 text-2xl font-extrabold text-[#172026] tabular-nums">
                {data.kpi.totalTiketTerjual} Tiket
              </p>
              <p className="mt-1 text-xs text-[#5B6870]">
                Gate check-in hari ini:{" "}
                <strong className="text-[#0F4C45]">
                  {data.kpi.gateCheckinHariIni}
                </strong>
              </p>
            </div>

            <div className="rounded-2xl border border-[#E5E2DC] bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-[#5B6870]">
                  Okupansi Kuota Hari Ini
                </span>
                <Gauge className="h-5 w-5 text-[#D96B27]" />
              </div>
              <p className="mt-3 text-2xl font-extrabold text-[#172026] tabular-nums">
                {data.kpi.okupansiPersen}%
              </p>
              <p className="mt-1 text-xs text-[#5B6870]">
                {data.kpi.tiketKunjunganHariIni} dari{" "}
                {data.kpi.totalKapasitasHarian} kapasitas harian
              </p>
            </div>
          </div>

          {/* Charts */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div className="rounded-2xl border border-[#E5E2DC] bg-white p-6 shadow-sm">
              <h2 className="text-base font-extrabold text-[#172026]">
                Penjualan per Objek Wisata
              </h2>
              <p className="text-xs text-[#5B6870] mb-4">
                Total pendapatan tiket berdasarkan masing-masing destinasi
              </p>
              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.chartWisata}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E5E2DC" />
                    <XAxis
                      dataKey="nama"
                      tick={{ fontSize: 11, fill: "#5B6870" }}
                      interval={0}
                      angle={-12}
                      textAnchor="end"
                      height={55}
                    />
                    <YAxis
                      tick={{ fontSize: 11, fill: "#5B6870" }}
                      tickFormatter={(v) => `${Math.round(v / 1000)}k`}
                    />
                    <Tooltip
                      formatter={(value) => formatRupiah(Number(value ?? 0))}
                    />
                    <Bar
                      dataKey="pendapatan"
                      name="Pendapatan"
                      fill="#0F4C45"
                      radius={[8, 8, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="rounded-2xl border border-[#E5E2DC] bg-white p-6 shadow-sm">
              <h2 className="text-base font-extrabold text-[#172026]">
                Tren Pengunjung (7 Hari Terakhir)
              </h2>
              <p className="text-xs text-[#5B6870] mb-4">
                Jumlah tiket kunjungan terkonfirmasi per hari
              </p>
              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={data.chartTrend}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E5E2DC" />
                    <XAxis
                      dataKey="label"
                      tick={{ fontSize: 11, fill: "#5B6870" }}
                    />
                    <YAxis tick={{ fontSize: 11, fill: "#5B6870" }} />
                    <Tooltip />
                    <Area
                      type="monotone"
                      dataKey="pengunjung"
                      name="Jumlah Tiket"
                      stroke="#D96B27"
                      fill="#D96B27"
                      fillOpacity={0.2}
                      strokeWidth={2.5}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Pending Refunds Quick Table */}
          <div className="rounded-2xl border border-[#E5E2DC] bg-white p-6 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-extrabold text-[#172026]">
                Notifikasi Pengajuan Refund Terbaru
              </h2>
              <Link
                href="/admin/transaksi"
                className="text-xs font-bold text-[#0F4C45] hover:underline"
              >
                Kelola Semua →
              </Link>
            </div>

            {data.pendingRefunds.length === 0 ? (
              <div className="flex items-center gap-2 rounded-xl bg-emerald-50 p-4 text-xs font-semibold text-emerald-800">
                <CheckCircle2 className="h-4 w-4" />
                Semua pengajuan refund sudah selesai diproses.
              </div>
            ) : (
              <div className="space-y-3">
                {data.pendingRefunds.map((r) => (
                  <div
                    key={r.id_refund}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E5E2DC] bg-[#FAF8F5] p-4"
                  >
                    <div className="flex items-start gap-3">
                      <AlertTriangle className="mt-0.5 h-4 w-4 text-amber-600" />
                      <div>
                        <p className="text-sm font-bold text-[#172026]">
                          {r.pemesanan.kode_booking} &bull;{" "}
                          {r.pemesanan.user.nama_lengkap}
                        </p>
                        <p className="text-xs text-[#5B6870]">
                          Alasan: {r.alasan_batal} (Diajukan{" "}
                          {formatTanggalSingkat(r.tgl_pengajuan)})
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="font-bold text-sm text-[#0F4C45] tabular-nums">
                        {formatRupiah(r.nominal_refund)}
                      </span>
                      <Link
                        href="/admin/transaksi"
                        className="rounded-xl bg-[#0F4C45] px-3.5 py-1.5 text-xs font-bold text-white"
                      >
                        Proses
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </AdminShell>
  );
}
