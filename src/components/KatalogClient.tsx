"use client";

import { useState } from "react";
import { Calendar, Filter, RotateCcw, Search } from "lucide-react";
import { WisataCard, WisataCardData } from "./WisataCard";

interface KatalogClientProps {
  initialData: WisataCardData[];
  initialQuery: string;
  initialDate: string;
  categories: string[];
}

export function KatalogClient({
  initialData,
  initialQuery,
  initialDate,
  categories,
}: KatalogClientProps) {
  const [items, setItems] = useState<WisataCardData[]>(initialData);
  const [loading, setLoading] = useState(false);

  const [q, setQ] = useState(initialQuery);
  const [kategori, setKategori] = useState("Semua");
  const [lokasi, setLokasi] = useState("");
  const [maxHarga, setMaxHarga] = useState("");
  const [tanggal, setTanggal] = useState(initialDate);
  const [hanyaTersedia, setHanyaTersedia] = useState(false);

  async function applyFilter(override?: {
    q?: string;
    kategori?: string;
    lokasi?: string;
    maxHarga?: string;
    tanggal?: string;
    hanyaTersedia?: boolean;
  }) {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      const vQ = override?.q ?? q;
      const vKat = override?.kategori ?? kategori;
      const vLok = override?.lokasi ?? lokasi;
      const vMax = override?.maxHarga ?? maxHarga;
      const vTgl = override?.tanggal ?? tanggal;
      const vAv = override?.hanyaTersedia ?? hanyaTersedia;

      if (vQ.trim()) params.set("q", vQ.trim());
      if (vKat && vKat !== "Semua") params.set("kategori", vKat);
      if (vLok.trim()) params.set("lokasi", vLok.trim());
      if (vMax) params.set("maxHarga", vMax);
      if (vTgl) params.set("tanggal", vTgl);
      if (vAv) params.set("tersedia", "true");

      const res = await fetch(`/api/wisata?${params.toString()}`);
      const json = await res.json();
      if (json.data) {
        setItems(json.data);
      }
    } finally {
      setLoading(false);
    }
  }

  function handleReset() {
    setQ("");
    setKategori("Semua");
    setLokasi("");
    setMaxHarga("");
    setTanggal(initialDate);
    setHanyaTersedia(false);
    applyFilter({
      q: "",
      kategori: "Semua",
      lokasi: "",
      maxHarga: "",
      tanggal: initialDate,
      hanyaTersedia: false,
    });
  }

  return (
    <div className="space-y-6">
      {/* Filter Bar */}
      <div className="rounded-2xl border border-[#E5E2DC] bg-white p-5 shadow-sm">
        <div className="flex items-center gap-2 text-sm font-bold text-[#172026] mb-4">
          <Filter className="h-4 w-4 text-[#0F4C45]" />
          Filter Katalog & Ketersediaan Kuota
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#5B6870]">
              Kata Kunci
            </label>
            <div className="flex items-center gap-2 rounded-xl border border-[#E5E2DC] bg-[#FAF8F5] px-3 py-2">
              <Search className="h-4 w-4 text-[#5B6870]" />
              <input
                type="text"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Nama wisata..."
                className="w-full bg-transparent text-sm focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[#5B6870]">
              Kategori Wisata
            </label>
            <select
              value={kategori}
              onChange={(e) => {
                setKategori(e.target.value);
                applyFilter({ kategori: e.target.value });
              }}
              className="w-full rounded-xl border border-[#E5E2DC] bg-[#FAF8F5] px-3 py-2 text-sm font-medium focus:outline-none"
            >
              <option value="Semua">Semua Kategori</option>
              {categories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[#5B6870]">
              Lokasi / Provinsi
            </label>
            <input
              type="text"
              value={lokasi}
              onChange={(e) => setLokasi(e.target.value)}
              placeholder="Contoh: Jawa, Bali, Jakarta"
              className="w-full rounded-xl border border-[#E5E2DC] bg-[#FAF8F5] px-3 py-2 text-sm focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[#5B6870]">
              Maksimal Harga Mulai
            </label>
            <select
              value={maxHarga}
              onChange={(e) => {
                setMaxHarga(e.target.value);
                applyFilter({ maxHarga: e.target.value });
              }}
              className="w-full rounded-xl border border-[#E5E2DC] bg-[#FAF8F5] px-3 py-2 text-sm font-medium focus:outline-none"
            >
              <option value="">Semua Rentang Harga</option>
              <option value="50000">Di bawah Rp 50.000</option>
              <option value="100000">Di bawah Rp 100.000</option>
              <option value="200000">Di bawah Rp 200.000</option>
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[#5B6870]">
              Tanggal Kunjungan
            </label>
            <div className="flex items-center gap-2 rounded-xl border border-[#E5E2DC] bg-[#FAF8F5] px-3 py-2">
              <Calendar className="h-4 w-4 text-[#D96B27]" />
              <input
                type="date"
                value={tanggal}
                min={new Date().toISOString().slice(0, 10)}
                onChange={(e) => {
                  setTanggal(e.target.value);
                  applyFilter({ tanggal: e.target.value });
                }}
                className="w-full bg-transparent text-sm font-medium focus:outline-none"
              />
            </div>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#F0EDE7] pt-4">
          <label className="inline-flex cursor-pointer items-center gap-2 text-sm font-medium text-[#172026]">
            <input
              type="checkbox"
              checked={hanyaTersedia}
              onChange={(e) => {
                setHanyaTersedia(e.target.checked);
                applyFilter({ hanyaTersedia: e.target.checked });
              }}
              className="h-4 w-4 rounded accent-[#0F4C45]"
            />
            Hanya tampilkan destinasi dengan kuota tersedia pada tanggal ini
          </label>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#E5E2DC] px-3.5 py-2 text-xs font-semibold text-[#5B6870] hover:bg-[#FAF8F5]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset
            </button>
            <button
              type="button"
              onClick={() => applyFilter()}
              className="rounded-xl bg-[#0F4C45] px-5 py-2 text-xs font-bold text-white hover:bg-[#0A3530]"
            >
              Terapkan Filter
            </button>
          </div>
        </div>
      </div>

      {/* Results */}
      <div className="flex items-center justify-between text-sm text-[#5B6870]">
        <span>
          Menampilkan <strong className="text-[#172026]">{items.length}</strong> objek wisata
          untuk tanggal <strong className="text-[#0F4C45]">{tanggal}</strong>
        </span>
        {loading && <span className="text-xs font-semibold text-[#D96B27]">Memperbarui kuota...</span>}
      </div>

      {items.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#D5D0C7] bg-white p-12 text-center">
          <p className="text-base font-bold text-[#172026]">
            Tidak ada objek wisata yang sesuai dengan filter Anda.
          </p>
          <p className="mt-1 text-sm text-[#5B6870]">
            Coba ubah kata kunci, rentang harga, atau pilih tanggal kunjungan lainnya.
          </p>
          <button
            onClick={handleReset}
            className="mt-4 rounded-xl bg-[#0F4C45] px-4 py-2 text-xs font-bold text-white"
          >
            Tampilkan Semua Destinasi
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((w) => (
            <WisataCard key={w.id_wisata} wisata={w} tanggal={tanggal} />
          ))}
        </div>
      )}
    </div>
  );
}
