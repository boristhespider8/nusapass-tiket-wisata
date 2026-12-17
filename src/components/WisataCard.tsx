import Link from "next/link";
import { Clock, MapPin, Ticket } from "lucide-react";
import { formatRupiah } from "@/lib/format";
import { WisataImage } from "./WisataImage";

export interface WisataCardData {
  id_wisata: number;
  nama_wisata: string;
  alamat_lokasi: string;
  jam_buka: string;
  jam_tutup: string;
  hari_operasional: string;
  kategori_wisata: string;
  gambar_url: string;
  harga_mulai: number;
  total_sisa_kuota?: number;
  tutup_pada_tanggal?: boolean;
}

export function WisataCard({
  wisata,
  tanggal,
}: {
  wisata: WisataCardData;
  tanggal?: string;
}) {
  const detailHref = tanggal
    ? `/wisata/${wisata.id_wisata}?tanggal=${encodeURIComponent(tanggal)}`
    : `/wisata/${wisata.id_wisata}`;

  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-[#E5E2DC] bg-white shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md">
      <div className="relative h-52 w-full overflow-hidden bg-[#ECE9E2]">
        <WisataImage
          src={wisata.gambar_url}
          alt={wisata.nama_wisata}
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
        />
        <div className="absolute left-3 top-3 rounded-full bg-white/95 px-3 py-1 text-xs font-bold text-[#0F4C45] shadow-sm backdrop-blur-sm">
          {wisata.kategori_wisata}
        </div>
        {typeof wisata.total_sisa_kuota === "number" && (
          <div
            className={`absolute right-3 top-3 rounded-full px-3 py-1 text-xs font-bold shadow-sm ${
              wisata.tutup_pada_tanggal
                ? "bg-slate-800/90 text-white"
                : wisata.total_sisa_kuota === 0
                  ? "bg-red-600 text-white"
                  : wisata.total_sisa_kuota < 40
                    ? "bg-amber-500 text-white"
                    : "bg-emerald-600 text-white"
            }`}
          >
            {wisata.tutup_pada_tanggal
              ? "Tutup"
              : wisata.total_sisa_kuota === 0
                ? "Kuota Penuh"
                : `Sisa ${wisata.total_sisa_kuota} tiket`}
          </div>
        )}
      </div>

      <div className="flex flex-1 flex-col p-5">
        <h3 className="text-lg font-bold text-[#172026] line-clamp-1">
          {wisata.nama_wisata}
        </h3>

        <div className="mt-2 space-y-1.5 text-xs text-[#5B6870]">
          <p className="flex items-start gap-1.5">
            <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#D96B27]" />
            <span className="line-clamp-1">{wisata.alamat_lokasi}</span>
          </p>
          <p className="flex items-center gap-1.5">
            <Clock className="h-3.5 w-3.5 shrink-0 text-[#0F4C45]" />
            <span>
              {wisata.jam_buka} – {wisata.jam_tutup} WIB ({wisata.hari_operasional})
            </span>
          </p>
        </div>

        <div className="mt-5 flex items-end justify-between border-t border-[#F0EDE7] pt-4">
          <div>
            <span className="block text-[11px] font-medium text-[#5B6870]">
              Mulai dari
            </span>
            <span className="text-lg font-extrabold text-[#0F4C45] tabular-nums">
              {formatRupiah(wisata.harga_mulai)}
            </span>
          </div>

          <Link
            href={detailHref}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#0F4C45] px-4 py-2 text-xs font-bold text-white transition hover:bg-[#0A3530]"
          >
            <Ticket className="h-3.5 w-3.5" />
            Lihat Detail
          </Link>
        </div>
      </div>
    </article>
  );
}
