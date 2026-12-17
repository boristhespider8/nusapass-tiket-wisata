import Link from "next/link";
import { Compass, Mail, MapPin, Phone } from "lucide-react";

export function Footer() {
  return (
    <footer className="mt-auto border-t border-[#E5E2DC] bg-[#0F4C45] text-white">
      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-8 px-4 py-12 sm:px-6 md:grid-cols-4 lg:px-8">
        <div className="space-y-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/15 text-white">
              <Compass className="h-5 w-5" />
            </div>
            <span className="text-lg font-extrabold tracking-tight">
              NusaPass
            </span>
          </div>
          <p className="text-sm text-white/75 leading-relaxed">
            Sistem Informasi Pemesanan Tiket Wisata terintegrasi dengan kuota
            harian real-time, pembayaran digital instan, dan validasi E-Ticket
            QR Code di gerbang masuk.
          </p>
        </div>

        <div>
          <h4 className="mb-3 text-sm font-bold text-white">Eksplorasi</h4>
          <ul className="space-y-2 text-sm text-white/75">
            <li>
              <Link href="/" className="hover:text-white transition">
                Beranda
              </Link>
            </li>
            <li>
              <Link href="/wisata" className="hover:text-white transition">
                Katalog Destinasi
              </Link>
            </li>
            <li>
              <Link href="/cek-pesanan" className="hover:text-white transition">
                Cek Status Pesanan
              </Link>
            </li>
            <li>
              <Link href="/tiket-saya" className="hover:text-white transition">
                E-Ticket Saya
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h4 className="mb-3 text-sm font-bold text-white">Portal Aktor</h4>
          <ul className="space-y-2 text-sm text-white/75">
            <li>
              <Link href="/login?role=pelanggan" className="hover:text-white transition">
                Masuk Pelanggan
              </Link>
            </li>
            <li>
              <Link href="/login?role=petugas_gate" className="hover:text-white transition">
                Portal Petugas Loket / Gate
              </Link>
            </li>
            <li>
              <Link href="/login?role=admin" className="hover:text-white transition">
                Back-Office Admin Pengelola
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h4 className="mb-3 text-sm font-bold text-white">Kontak Layanan</h4>
          <ul className="space-y-2.5 text-sm text-white/75">
            <li className="flex items-center gap-2">
              <MapPin className="h-4 w-4 shrink-0 text-[#F39C6B]" />
              <span>Jakarta & Yogyakarta, Indonesia</span>
            </li>
            <li className="flex items-center gap-2">
              <Phone className="h-4 w-4 shrink-0 text-[#F39C6B]" />
              <span>(021) 5098-2026</span>
            </li>
            <li className="flex items-center gap-2">
              <Mail className="h-4 w-4 shrink-0 text-[#F39C6B]" />
              <span>layanan@nusapass.wisata.id</span>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-white/10 bg-[#0A3530] py-4">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 px-4 text-xs text-white/65 sm:flex-row sm:px-6 lg:px-8">
          <span>
            &copy; {new Date().getFullYear()} NusaPass — Sistem Informasi Pemesanan Tiket Wisata.
          </span>
          <span>SQLite + Prisma ORM + Next.js App Router</span>
        </div>
      </div>
    </footer>
  );
}
