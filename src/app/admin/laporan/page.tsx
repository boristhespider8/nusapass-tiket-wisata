"use client";

import { useEffect, useState } from "react";
import * as XLSX from "xlsx";
import { FileDown, FileSpreadsheet, Filter } from "lucide-react";
import { AdminShell } from "@/components/AdminShell";
import { formatRupiah } from "@/lib/format";
import { downloadLaporanPDF, LaporanRowPdf } from "@/lib/pdfExport";

interface LaporanRow extends LaporanRowPdf {
  status_pesanan: string;
}

interface WisataOpt {
  id_wisata: number;
  nama_wisata: string;
}

export default function AdminLaporanPage() {
  const [rows, setRows] = useState<LaporanRow[]>([]);
  const [wisataList, setWisataList] = useState<WisataOpt[]>([]);
  const [summary, setSummary] = useState({
    totalTiket: 0,
    totalBruto: 0,
    totalRefund: 0,
    totalBersih: 0,
  });

  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [idWisata, setIdWisata] = useState(0);
  const [loading, setLoading] = useState(true);

  async function fetchReport(s = startDate, e = endDate, w = idWisata) {
    setLoading(true);
    const params = new URLSearchParams();
    if (s) params.set("startDate", s);
    if (e) params.set("endDate", e);
    if (w > 0) params.set("idWisata", String(w));

    const res = await fetch(`/api/admin/laporan?${params.toString()}`);
    const json = await res.json();
    if (json.rows) setRows(json.rows);
    if (json.summary) setSummary(json.summary);
    if (json.wisataList) setWisataList(json.wisataList);
    setLoading(false);
  }

  useEffect(() => {
    let active = true;
    fetch("/api/admin/laporan")
      .then((r) => r.json())
      .then((json) => {
        if (!active) return;
        if (json.rows) setRows(json.rows);
        if (json.summary) setSummary(json.summary);
        if (json.wisataList) setWisataList(json.wisataList);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  function handleExportExcel() {
    const excelData = rows.map((r) => ({
      "No. Transaksi": r.kode_booking,
      "Tanggal Kunjungan": r.tgl_kunjungan,
      "Nama Wisata": r.nama_wisata,
      "Kategori Tiket": r.kategori_tiket,
      "Jumlah Terjual": r.jumlah_terjual,
      "Nominal Bruto (Rp)": r.nominal_bruto,
      "Nominal Refund (Rp)": r.nominal_refund,
      "Pendapatan Bersih (Rp)": r.pendapatan_bersih,
    }));

    excelData.push({
      "No. Transaksi": "TOTAL",
      "Tanggal Kunjungan": "",
      "Nama Wisata": "",
      "Kategori Tiket": "",
      "Jumlah Terjual": summary.totalTiket,
      "Nominal Bruto (Rp)": summary.totalBruto,
      "Nominal Refund (Rp)": summary.totalRefund,
      "Pendapatan Bersih (Rp)": summary.totalBersih,
    });

    const worksheet = XLSX.utils.json_to_sheet(excelData);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Laporan Penjualan");
    XLSX.writeFile(
      workbook,
      `Laporan-Penjualan-Wisata-${new Date().toISOString().slice(0, 10)}.xlsx`
    );
  }

  function handleExportPDF() {
    const wisataLabel =
      idWisata > 0
        ? wisataList.find((w) => w.id_wisata === idWisata)?.nama_wisata ||
          "Terpilih"
        : "Semua Objek Wisata";
    const periodeLabel =
      startDate || endDate
        ? `${startDate || "Awal"} s/d ${endDate || "Sekarang"}`
        : "Semua Tanggal";
    downloadLaporanPDF(rows, summary, `${wisataLabel} (${periodeLabel})`);
  }

  return (
    <AdminShell
      title="Laporan Penjualan Tiket"
      subtitle="Filter rekap penjualan berdasarkan rentang tanggal kunjungan & destinasi, lalu ekspor ke PDF atau Excel."
    >
      <div className="space-y-6">
        {/* Filter & Export Bar */}
        <div className="flex flex-col justify-between gap-4 rounded-2xl border border-[#E5E2DC] bg-white p-5 shadow-sm lg:flex-row lg:items-end">
          <div className="grid flex-1 grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-bold text-[#5B6870]">
                Dari Tanggal Kunjungan
              </label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full rounded-xl border border-[#E5E2DC] bg-[#FAF8F5] px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-[#5B6870]">
                Sampai Tanggal Kunjungan
              </label>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full rounded-xl border border-[#E5E2DC] bg-[#FAF8F5] px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-[#5B6870]">
                Objek Wisata
              </label>
              <select
                value={idWisata}
                onChange={(e) => setIdWisata(Number(e.target.value))}
                className="w-full rounded-xl border border-[#E5E2DC] bg-[#FAF8F5] px-3 py-2 text-sm"
              >
                <option value={0}>Semua Objek Wisata</option>
                {wisataList.map((w) => (
                  <option key={w.id_wisata} value={w.id_wisata}>
                    {w.nama_wisata}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => fetchReport()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#0F4C45] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#0A3530]"
            >
              <Filter className="h-3.5 w-3.5" />
              Terapkan
            </button>
            <button
              type="button"
              disabled={rows.length === 0}
              onClick={handleExportPDF}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#D96B27] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#B8561B] disabled:opacity-50"
            >
              <FileDown className="h-3.5 w-3.5" />
              Ekspor PDF
            </button>
            <button
              type="button"
              disabled={rows.length === 0}
              onClick={handleExportExcel}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-4 py-2.5 text-xs font-bold text-white hover:bg-emerald-800 disabled:opacity-50"
            >
              <FileSpreadsheet className="h-3.5 w-3.5" />
              Ekspor Excel (.xlsx)
            </button>
          </div>
        </div>

        {/* Summary Strip */}
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <div className="rounded-2xl border border-[#E5E2DC] bg-white p-4">
            <span className="text-xs font-semibold text-[#5B6870]">
              Total Tiket Terjual
            </span>
            <p className="mt-1 text-xl font-extrabold text-[#172026] tabular-nums">
              {summary.totalTiket} Tiket
            </p>
          </div>
          <div className="rounded-2xl border border-[#E5E2DC] bg-white p-4">
            <span className="text-xs font-semibold text-[#5B6870]">
              Nominal Bruto
            </span>
            <p className="mt-1 text-xl font-extrabold text-[#172026] tabular-nums">
              {formatRupiah(summary.totalBruto)}
            </p>
          </div>
          <div className="rounded-2xl border border-[#E5E2DC] bg-white p-4">
            <span className="text-xs font-semibold text-[#5B6870]">
              Total Potongan Refund
            </span>
            <p className="mt-1 text-xl font-extrabold text-red-600 tabular-nums">
              - {formatRupiah(summary.totalRefund)}
            </p>
          </div>
          <div className="rounded-2xl border border-[#E5E2DC] bg-[#0F4C45] p-4 text-white">
            <span className="text-xs font-semibold text-white/80">
              Pendapatan Bersih
            </span>
            <p className="mt-1 text-xl font-extrabold tabular-nums">
              {formatRupiah(summary.totalBersih)}
            </p>
          </div>
        </div>

        {/* Report Table */}
        <div className="overflow-hidden rounded-2xl border border-[#E5E2DC] bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[#E5E2DC] bg-[#FAF8F5] text-xs font-bold text-[#5B6870]">
                <tr>
                  <th className="px-4 py-3.5">No. Transaksi</th>
                  <th className="px-4 py-3.5">Tgl Kunjungan</th>
                  <th className="px-4 py-3.5">Nama Wisata</th>
                  <th className="px-4 py-3.5">Kategori Tiket</th>
                  <th className="px-4 py-3.5 text-right">Terjual</th>
                  <th className="px-4 py-3.5 text-right">Nominal Bruto</th>
                  <th className="px-4 py-3.5 text-right">Nominal Refund</th>
                  <th className="px-4 py-3.5 text-right">Pendapatan Bersih</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F0EDE7]">
                {loading ? (
                  <tr>
                    <td
                      colSpan={8}
                      className="px-4 py-10 text-center text-xs text-[#5B6870]"
                    >
                      Menyusun laporan penjualan...
                    </td>
                  </tr>
                ) : rows.length === 0 ? (
                  <tr>
                    <td
                      colSpan={8}
                      className="px-4 py-10 text-center text-xs text-[#5B6870]"
                    >
                      Tidak ada data penjualan untuk filter ini.
                    </td>
                  </tr>
                ) : (
                  rows.map((r, i) => (
                    <tr
                      key={`${r.kode_booking}-${r.kategori_tiket}-${i}`}
                      className="hover:bg-[#FAF8F5]/60"
                    >
                      <td className="px-4 py-3 font-mono text-xs font-extrabold text-[#0F4C45]">
                        {r.kode_booking}
                      </td>
                      <td className="px-4 py-3 text-xs text-[#172026]">
                        {r.tgl_kunjungan}
                      </td>
                      <td className="px-4 py-3 text-xs font-bold text-[#172026]">
                        {r.nama_wisata}
                      </td>
                      <td className="px-4 py-3 text-xs text-[#5B6870]">
                        {r.kategori_tiket}
                      </td>
                      <td className="px-4 py-3 text-right text-xs font-bold tabular-nums">
                        {r.jumlah_terjual}
                      </td>
                      <td className="px-4 py-3 text-right text-xs font-semibold tabular-nums">
                        {formatRupiah(r.nominal_bruto)}
                      </td>
                      <td className="px-4 py-3 text-right text-xs font-semibold text-red-600 tabular-nums">
                        {r.nominal_refund > 0
                          ? `- ${formatRupiah(r.nominal_refund)}`
                          : "Rp 0"}
                      </td>
                      <td className="px-4 py-3 text-right text-xs font-extrabold text-[#0F4C45] tabular-nums">
                        {formatRupiah(r.pendapatan_bersih)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
              {rows.length > 0 && (
                <tfoot className="border-t-2 border-[#E5E2DC] bg-[#FAF8F5] text-xs font-extrabold text-[#172026]">
                  <tr>
                    <td colSpan={4} className="px-4 py-3.5">
                      TOTAL REKAPITULASI
                    </td>
                    <td className="px-4 py-3.5 text-right tabular-nums">
                      {summary.totalTiket}
                    </td>
                    <td className="px-4 py-3.5 text-right tabular-nums">
                      {formatRupiah(summary.totalBruto)}
                    </td>
                    <td className="px-4 py-3.5 text-right text-red-600 tabular-nums">
                      - {formatRupiah(summary.totalRefund)}
                    </td>
                    <td className="px-4 py-3.5 text-right text-[#0F4C45] tabular-nums">
                      {formatRupiah(summary.totalBersih)}
                    </td>
                  </tr>
                </tfoot>
              )}
            </table>
          </div>
        </div>
      </div>
    </AdminShell>
  );
}
