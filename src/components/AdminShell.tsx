"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Compass,
  ExternalLink,
  FileSpreadsheet,
  LayoutDashboard,
  LogOut,
  MapPinned,
  Menu,
  ReceiptText,
  Ticket,
  User,
  X,
} from "lucide-react";
import { ThemeToggle } from "./ThemeToggle";

const ADMIN_NAV = [
  {
    href: "/admin/dashboard",
    label: "Dashboard KPI",
    icon: LayoutDashboard,
  },
  {
    href: "/admin/wisata",
    label: "Wisata & Jadwal",
    icon: MapPinned,
  },
  {
    href: "/admin/kategori",
    label: "Kategori & Kuota",
    icon: Ticket,
  },
  {
    href: "/admin/transaksi",
    label: "Transaksi & Refund",
    icon: ReceiptText,
  },
  {
    href: "/admin/laporan",
    label: "Laporan Penjualan",
    icon: FileSpreadsheet,
  },
];

export function AdminShell({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login?role=admin");
    router.refresh();
  }

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between bg-[#0F4C45] p-5 text-white">
      <div>
        <Link href="/admin/dashboard" className="flex items-center gap-2.5 pb-6 border-b border-white/15">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/15">
            <Compass className="h-5 w-5" />
          </div>
          <div>
            <span className="block text-base font-extrabold">NusaPass</span>
            <span className="block text-[11px] text-white/70">
              Back-Office Pengelola
            </span>
          </div>
        </Link>

        <nav className="mt-6 space-y-1.5">
          {ADMIN_NAV.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setSidebarOpen(false)}
                className={`flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition ${
                  active
                    ? "bg-[#D96B27] text-white shadow-sm"
                    : "text-white/80 hover:bg-white/10 hover:text-white"
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="space-y-2 border-t border-white/15 pt-4">
        <Link
          href="/profil"
          className="flex items-center gap-2.5 rounded-xl px-3.5 py-2 text-xs font-semibold text-white/80 hover:bg-white/10 hover:text-white"
        >
          <User className="h-4 w-4" />
          Profil Akun
        </Link>
        <Link
          href="/"
          className="flex items-center gap-2.5 rounded-xl px-3.5 py-2 text-xs font-semibold text-white/80 hover:bg-white/10 hover:text-white"
        >
          <ExternalLink className="h-4 w-4" />
          Lihat Area Publik
        </Link>
        <button
          type="button"
          onClick={handleLogout}
          className="flex w-full items-center gap-2.5 rounded-xl px-3.5 py-2 text-xs font-semibold text-red-200 hover:bg-red-500/20 hover:text-white"
        >
          <LogOut className="h-4 w-4" />
          Keluar Akun Admin
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#F4F5F7]">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 lg:block">{sidebarContent}</aside>

      {/* Mobile Sidebar Overlay */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="w-64 shrink-0">{sidebarContent}</div>
          <div
            className="flex-1 bg-black/40"
            onClick={() => setSidebarOpen(false)}
          />
        </div>
      )}

      {/* Main Content */}
      <div className="flex flex-1 flex-col min-w-0">
        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-[#E5E2DC] bg-white px-4 py-4 sm:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(!sidebarOpen)}
              className="rounded-lg border border-[#E5E2DC] p-2 text-[#172026] lg:hidden"
              aria-label="Toggle Menu"
            >
              {sidebarOpen ? (
                <X className="h-5 w-5" />
              ) : (
                <Menu className="h-5 w-5" />
              )}
            </button>
            <div>
              <h1 className="text-lg font-extrabold text-[#172026] sm:text-xl">
                {title}
              </h1>
              {subtitle && (
                <p className="text-xs text-[#5B6870]">{subtitle}</p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <ThemeToggle />
            <Link
              href="/profil"
              className="hidden items-center gap-2 rounded-xl bg-[#FAF8F5] border border-[#E5E2DC] px-3 py-1.5 text-xs font-bold text-[#0F4C45] hover:border-[#0F4C45] sm:flex"
            >
              <User className="h-4 w-4 text-[#D96B27]" />
              Profil Admin
            </Link>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-8">{children}</main>
      </div>
    </div>
  );
}
