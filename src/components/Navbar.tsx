"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Compass,
  LogIn,
  LogOut,
  Menu,
  QrCode,
  ShieldCheck,
  Ticket,
  User,
  X,
} from "lucide-react";
import { ThemeToggle } from "./ThemeToggle";

interface SessionUser {
  id_user: number;
  nama_lengkap: string;
  email: string;
  role: "pelanggan" | "admin" | "petugas_gate";
}

export function Navbar({ initialUser = null }: { initialUser?: SessionUser | null }) {
  const pathname = usePathname();
  const router = useRouter();
  const [fetchedUser, setFetchedUser] = useState<SessionUser | null>(null);
  const [loggedOut, setLoggedOut] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const user = loggedOut ? null : (initialUser ?? fetchedUser);

  useEffect(() => {
    if (initialUser) return;
    let cancelled = false;
    fetch("/api/auth/me")
      .then((r) => r.json())
      .then((res) => {
        if (!cancelled && res?.user) {
          setFetchedUser(res.user);
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [initialUser]);

  useEffect(() => {
    if (pathname !== "/" || window.location.hash !== "#cara-pesan") return;
    let attempts = 0;
    let timerId: ReturnType<typeof setTimeout> | undefined;
    const tryScroll = () => {
      const el = document.getElementById("cara-pesan");
      if (el) {
        el.scrollIntoView({ behavior: "smooth", block: "start" });
        return;
      }
      if (attempts < 20) {
        attempts += 1;
        timerId = setTimeout(tryScroll, 50);
      }
    };
    timerId = setTimeout(tryScroll, 50);
    return () => {
      if (timerId) clearTimeout(timerId);
    };
  }, [pathname]);

  function handleNavClick(
    e: React.MouseEvent<HTMLAnchorElement>,
    href: string
  ) {
    setMobileOpen(false);
    if (href === "/#cara-pesan" && pathname === "/") {
      e.preventDefault();
      window.history.replaceState(null, "", "/#cara-pesan");
      const el = document.getElementById("cara-pesan");
      if (el) {
        el.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    }
  }

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    setFetchedUser(null);
    setLoggedOut(true);
    router.push("/login");
    router.refresh();
  }

  const navLinks = [
    { href: "/", label: "Beranda" },
    { href: "/wisata", label: "Destinasi Wisata" },
    { href: "/#cara-pesan", label: "Cara Pesan" },
    { href: "/cek-pesanan", label: "Cek Pesanan" },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-[#E5E2DC] bg-white/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5 sm:px-6 lg:px-8">
        <Link href="/" className="flex items-center gap-2.5 group">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#0F4C45] text-white shadow-sm transition-transform group-hover:scale-105">
            <Compass className="h-5 w-5" />
          </div>
          <div className="leading-tight">
            <span className="block text-lg font-extrabold tracking-tight text-[#0F4C45]">
              NusaPass
            </span>
            <span className="block text-[11px] font-medium text-[#5B6870]">
              E-Ticket Wisata Indonesia
            </span>
          </div>
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden items-center gap-1 md:flex">
          {navLinks.map((item) => {
            const active =
              item.href === "/"
                ? pathname === "/"
                : pathname.startsWith(item.href) && !item.href.includes("#");
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={(e) => handleNavClick(e, item.href)}
                className={`rounded-lg px-3.5 py-2 text-sm font-semibold transition-colors ${
                  active
                    ? "bg-[#0F4C45]/10 text-[#0F4C45]"
                    : "text-[#5B6870] hover:bg-[#FAF8F5] hover:text-[#172026]"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* Right Actions */}
        <div className="hidden items-center gap-2.5 md:flex">
          <ThemeToggle />
          {!user ? (
            <>
              <Link
                href="/login"
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#E5E2DC] bg-white px-4 py-2 text-sm font-semibold text-[#172026] transition hover:border-[#0F4C45] hover:text-[#0F4C45]"
              >
                <LogIn className="h-4 w-4" />
                Masuk
              </Link>
              <Link
                href="/register"
                className="inline-flex items-center rounded-xl bg-[#0F4C45] px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-[#0A3530]"
              >
                Daftar Gratis
              </Link>
            </>
          ) : (
            <div className="flex items-center gap-2">
              {user.role === "pelanggan" && (
                <Link
                  href="/tiket-saya"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#D96B27] px-3.5 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-[#B8561B]"
                >
                  <Ticket className="h-4 w-4" />
                  Tiket Saya
                </Link>
              )}
              {user.role === "admin" && (
                <Link
                  href="/admin/dashboard"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#0F4C45] px-3.5 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-[#0A3530]"
                >
                  <ShieldCheck className="h-4 w-4" />
                  Dashboard Admin
                </Link>
              )}
              {user.role === "petugas_gate" && (
                <Link
                  href="/gate/scanner"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#0F4C45] px-3.5 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-[#0A3530]"
                >
                  <QrCode className="h-4 w-4" />
                  Portal Gate
                </Link>
              )}

              <div className="flex items-center gap-1 rounded-xl border border-[#E5E2DC] bg-[#FAF8F5] px-2.5 py-1.5">
                <Link
                  href="/profil"
                  title="Lihat Profil Saya"
                  className="flex items-center gap-2 rounded-lg px-1 py-0.5 hover:bg-black/5 dark:hover:bg-white/5"
                >
                  <User className="h-4 w-4 text-[#0F4C45]" />
                  <div className="leading-tight">
                    <span className="block max-w-[130px] truncate text-xs font-bold text-[#172026]">
                      {user.nama_lengkap}
                    </span>
                    <span className="block text-[10px] font-medium capitalize text-[#5B6870]">
                      {user.role.replace("_", " ")} &bull; Profil
                    </span>
                  </div>
                </Link>
                <button
                  onClick={handleLogout}
                  title="Keluar"
                  className="ml-1 rounded-lg p-1.5 text-[#5B6870] transition hover:bg-red-50 hover:text-red-600"
                >
                  <LogOut className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Mobile Controls */}
        <div className="flex items-center gap-2 md:hidden">
          <ThemeToggle />
          <button
            onClick={() => setMobileOpen(!mobileOpen)}
            className="rounded-lg p-2 text-[#172026] hover:bg-[#FAF8F5]"
            aria-label="Toggle menu"
          >
            {mobileOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>
        </div>
      </div>

      {/* Mobile Dropdown */}
      {mobileOpen && (
        <div className="border-t border-[#E5E2DC] bg-white px-4 py-4 md:hidden space-y-2">
          {navLinks.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              onClick={(e) => handleNavClick(e, item.href)}
              className="block rounded-lg px-3 py-2 text-sm font-semibold text-[#172026] hover:bg-[#FAF8F5]"
            >
              {item.label}
            </Link>
          ))}
          <div className="pt-2 border-t border-[#E5E2DC] space-y-2">
            {!user ? (
              <div className="grid grid-cols-2 gap-2">
                <Link
                  href="/login"
                  onClick={() => setMobileOpen(false)}
                  className="rounded-xl border border-[#E5E2DC] py-2.5 text-center text-sm font-semibold text-[#172026]"
                >
                  Masuk
                </Link>
                <Link
                  href="/register"
                  onClick={() => setMobileOpen(false)}
                  className="rounded-xl bg-[#0F4C45] py-2.5 text-center text-sm font-semibold text-white"
                >
                  Daftar
                </Link>
              </div>
            ) : (
              <>
                {user.role === "pelanggan" && (
                  <Link
                    href="/tiket-saya"
                    onClick={() => setMobileOpen(false)}
                    className="block rounded-xl bg-[#D96B27] py-2.5 text-center text-sm font-semibold text-white"
                  >
                    Tiket Saya
                  </Link>
                )}
                {user.role === "admin" && (
                  <Link
                    href="/admin/dashboard"
                    onClick={() => setMobileOpen(false)}
                    className="block rounded-xl bg-[#0F4C45] py-2.5 text-center text-sm font-semibold text-white"
                  >
                    Dashboard Admin
                  </Link>
                )}
                {user.role === "petugas_gate" && (
                  <Link
                    href="/gate/scanner"
                    onClick={() => setMobileOpen(false)}
                    className="block rounded-xl bg-[#0F4C45] py-2.5 text-center text-sm font-semibold text-white"
                  >
                    Portal Gate Scanner
                  </Link>
                )}
                <Link
                  href="/profil"
                  onClick={() => setMobileOpen(false)}
                  className="block rounded-xl border border-[#E5E2DC] bg-[#FAF8F5] py-2.5 text-center text-sm font-semibold text-[#172026]"
                >
                  Profil Saya ({user.nama_lengkap})
                </Link>
                <button
                  onClick={handleLogout}
                  className="w-full rounded-xl border border-red-200 bg-red-50 py-2 text-sm font-semibold text-red-600"
                >
                  Keluar ({user.nama_lengkap})
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
