"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Calendar, Search } from "lucide-react";

export function HomeSearchBar({ defaultDate }: { defaultDate: string }) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [tanggal, setTanggal] = useState(defaultDate);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const params = new URLSearchParams();
    if (query.trim()) params.set("q", query.trim());
    if (tanggal) params.set("tanggal", tanggal);
    router.push(`/wisata?${params.toString()}`);
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="mt-7 flex flex-col gap-3 rounded-2xl border border-white/20 bg-white p-3 shadow-xl sm:flex-row sm:items-center"
    >
      <div className="flex flex-1 items-center gap-2.5 rounded-xl bg-[#FAF8F5] px-3.5 py-2.5">
        <Search className="h-5 w-5 shrink-0 text-[#0F4C45]" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Cari nama wisata atau kota (mis. Borobudur, Bali, Bromo)..."
          className="w-full bg-transparent text-sm font-medium text-[#172026] placeholder:text-[#5B6870] focus:outline-none"
        />
      </div>

      <div className="flex items-center gap-2.5 rounded-xl bg-[#FAF8F5] px-3.5 py-2.5 sm:w-52">
        <Calendar className="h-5 w-5 shrink-0 text-[#D96B27]" />
        <input
          type="date"
          value={tanggal}
          min={defaultDate}
          onChange={(e) => setTanggal(e.target.value)}
          className="w-full bg-transparent text-sm font-semibold text-[#172026] focus:outline-none"
          aria-label="Tanggal kunjungan"
        />
      </div>

      <button
        type="submit"
        className="rounded-xl bg-[#D96B27] px-6 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-[#B8561B] sm:shrink-0"
      >
        Cari Tiket & Cek Kuota
      </button>
    </form>
  );
}
