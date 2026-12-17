"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  AlertCircle,
  ArrowRight,
  Compass,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  Mail,
  QrCode,
  ShieldCheck,
  Sparkles,
  User,
  UserCheck,
} from "lucide-react";
import { ThemeToggle } from "@/components/ThemeToggle";

type RoleTab = "pelanggan" | "petugas_gate" | "admin";

const DEMO_ACCOUNTS: Record<
  RoleTab,
  { label: string; email: string; password: string; badge: string; desc: string }
> = {
  pelanggan: {
    label: "Pelanggan",
    email: "pelanggan@wisata.id",
    password: "pelanggan123",
    badge: "Customer",
    desc: "Pesan tiket, bayar, unduh PDF QR E-Ticket, & ajukan refund.",
  },
  petugas_gate: {
    label: "Staff / Petugas Gate",
    email: "petugas@wisata.id",
    password: "petugas123",
    badge: "Gate Officer",
    desc: "Portal Scanner QR Code kamera web & validasi tiket masuk.",
  },
  admin: {
    label: "Admin Pengelola",
    email: "admin@wisata.id",
    password: "admin123",
    badge: "Back-Office",
    desc: "Dashboard KPI, CRUD wisata/kategori, approval refund & laporan.",
  },
};

function LoginFormInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialRoleParam = searchParams.get("role") as RoleTab | null;
  const redirectParam = searchParams.get("redirect");

  const [roleTab, setRoleTab] = useState<RoleTab>(
    initialRoleParam && ["pelanggan", "petugas_gate", "admin"].includes(initialRoleParam)
      ? initialRoleParam
      : "pelanggan"
  );
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submitLogin(
    targetEmail: string,
    targetPassword: string,
    targetRole: RoleTab
  ) {
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: targetEmail,
          password: targetPassword,
          expectedRole: targetRole,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Gagal masuk ke sistem.");
        return;
      }

      const destination =
        redirectParam && targetRole === "pelanggan"
          ? redirectParam
          : json.redirectTo;
      router.push(destination);
      router.refresh();
    } catch {
      setError("Terjadi kesalahan koneksi ke server.");
    } finally {
      setLoading(false);
    }
  }

  function handleFormSubmit(e: React.FormEvent) {
    e.preventDefault();
    submitLogin(email, password, roleTab);
  }

  function handleQuickFill(role: RoleTab, autoLogin: boolean) {
    const demo = DEMO_ACCOUNTS[role];
    setRoleTab(role);
    setEmail(demo.email);
    setPassword(demo.password);
    setError(null);
    if (autoLogin) {
      submitLogin(demo.email, demo.password, role);
    }
  }

  return (
    <div className="flex min-h-screen flex-col justify-center bg-[#FAF8F5] px-4 py-10 sm:px-6">
      <div className="mx-auto w-full max-w-4xl">
        {/* Top Brand Header */}
        <div className="mb-6 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#0F4C45] text-white shadow-sm">
              <Compass className="h-5 w-5" />
            </div>
            <div>
              <span className="block text-lg font-extrabold text-[#0F4C45]">
                NusaPass
              </span>
              <span className="block text-xs text-[#5B6870]">
                Sistem Pemesanan Tiket Wisata
              </span>
            </div>
          </Link>

          <div className="flex items-center gap-2.5">
            <ThemeToggle />
            <Link
              href="/wisata"
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#E5E2DC] bg-white px-4 py-2 text-xs font-bold text-[#0F4C45] shadow-sm transition hover:border-[#0F4C45]"
            >
              Lanjut sebagai Tamu
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>

        <div className="grid grid-cols-1 overflow-hidden rounded-3xl border border-[#E5E2DC] bg-white shadow-lg md:grid-cols-12">
          {/* Left Login Form */}
          <div className="p-6 sm:p-8 md:col-span-7">
            <h1 className="text-2xl font-extrabold text-[#172026]">
              Masuk ke Portal Akun
            </h1>
            <p className="mt-1 text-sm text-[#5B6870]">
              Pilih peran Anda untuk mengakses fitur pemesanan, validasi gate,
              atau dashboard pengelola.
            </p>

            {/* Role Selector Tabs */}
            <div className="mt-5 grid grid-cols-3 gap-1.5 rounded-2xl bg-[#FAF8F5] p-1.5 border border-[#E5E2DC]">
              {(
                [
                  { id: "pelanggan", label: "Pelanggan", icon: User },
                  { id: "petugas_gate", label: "Staff Gate", icon: QrCode },
                  { id: "admin", label: "Admin", icon: ShieldCheck },
                ] as const
              ).map((tab) => {
                const Icon = tab.icon;
                const active = roleTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => {
                      setRoleTab(tab.id);
                      setError(null);
                    }}
                    className={`flex items-center justify-center gap-1.5 rounded-xl px-2 py-2.5 text-xs font-bold transition ${
                      active
                        ? "bg-[#0F4C45] text-white shadow-sm"
                        : "text-[#5B6870] hover:text-[#172026]"
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">{tab.label}</span>
                  </button>
                );
              })}
            </div>

            <form onSubmit={handleFormSubmit} className="mt-6 space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-bold text-[#172026]">
                  Alamat Email
                </label>
                <div className="flex items-center gap-2.5 rounded-xl border border-[#E5E2DC] bg-[#FAF8F5] px-3.5 py-2.5 focus-within:border-[#0F4C45]">
                  <Mail className="h-4 w-4 text-[#5B6870]" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder={DEMO_ACCOUNTS[roleTab].email}
                    className="w-full bg-transparent text-sm focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <label className="text-xs font-bold text-[#172026]">
                    Kata Sandi
                  </label>
                  {roleTab === "pelanggan" && (
                    <Link
                      href="/lupa-password"
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#D96B27] hover:underline"
                    >
                      <KeyRound className="h-3 w-3" />
                      Lupa Kata Sandi?
                    </Link>
                  )}
                </div>
                <div className="flex items-center gap-2.5 rounded-xl border border-[#E5E2DC] bg-[#FAF8F5] px-3.5 py-2.5 focus-within:border-[#0F4C45]">
                  <Lock className="h-4 w-4 text-[#5B6870]" />
                  <input
                    type={showPass ? "text" : "password"}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Masukkan kata sandi"
                    className="w-full bg-transparent text-sm focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPass(!showPass)}
                    className="text-[#5B6870] hover:text-[#172026]"
                  >
                    {showPass ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>

              {error && (
                <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-medium text-red-700">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-xl bg-[#0F4C45] py-3 text-sm font-extrabold text-white shadow-sm transition hover:bg-[#0A3530] disabled:opacity-60"
              >
                {loading
                  ? "Memverifikasi..."
                  : `Masuk sebagai ${DEMO_ACCOUNTS[roleTab].label}`}
              </button>
            </form>

            <div className="mt-6 flex flex-wrap items-center justify-between gap-2 border-t border-[#F0EDE7] pt-5 text-xs text-[#5B6870]">
              <span>
                Belum punya akun pelanggan?{" "}
                <Link
                  href="/register"
                  className="font-bold text-[#0F4C45] hover:underline"
                >
                  Daftar Sekarang
                </Link>
              </span>
              <Link
                href="/"
                className="font-bold text-[#D96B27] hover:underline"
              >
                Lanjut sebagai Tamu →
              </Link>
            </div>
          </div>

          {/* Right Quick Login / Demo Accounts Panel */}
          <div className="flex flex-col justify-between bg-[#0F4C45] p-6 text-white sm:p-8 md:col-span-5">
            <div>
              <div className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-[11px] font-bold text-[#FAD3BC]">
                <Sparkles className="h-3.5 w-3.5" />
                Akun Demo / Quick Login
              </div>
              <h2 className="mt-3 text-lg font-extrabold">
                Uji 1-Klik Setiap Peran Aktor
              </h2>
              <p className="mt-1 text-xs text-white/75 leading-relaxed">
                Klik tombol di bawah untuk langsung masuk atau mengisi kredensial
                otomatis sesuai role yang ingin diuji.
              </p>

              <div className="mt-5 space-y-3">
                {(["pelanggan", "petugas_gate", "admin"] as const).map((r) => {
                  const item = DEMO_ACCOUNTS[r];
                  return (
                    <div
                      key={r}
                      className={`rounded-2xl border p-3.5 transition ${
                        roleTab === r
                          ? "border-[#F39C6B] bg-white/15"
                          : "border-white/15 bg-white/5"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-extrabold text-white">
                          {item.label}
                        </span>
                        <span className="rounded-full bg-white/15 px-2 py-0.5 text-[10px] font-bold text-[#FAD3BC]">
                          {item.badge}
                        </span>
                      </div>
                      <p className="mt-1 text-[11px] text-white/75">
                        {item.desc}
                      </p>
                      <p className="mt-1.5 font-mono text-[11px] text-white/90">
                        {item.email} / {item.password}
                      </p>
                      <div className="mt-2.5 flex gap-2">
                        <button
                          type="button"
                          onClick={() => handleQuickFill(r, false)}
                          className="flex-1 rounded-lg border border-white/25 bg-white/10 py-1.5 text-[11px] font-bold text-white hover:bg-white/20"
                        >
                          Isi Form
                        </button>
                        <button
                          type="button"
                          disabled={loading}
                          onClick={() => handleQuickFill(r, true)}
                          className="flex-1 inline-flex items-center justify-center gap-1 rounded-lg bg-[#D96B27] py-1.5 text-[11px] font-bold text-white hover:bg-[#B8561B]"
                        >
                          <UserCheck className="h-3 w-3" />
                          Login Langsung
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="mt-6 rounded-xl bg-black/20 p-3 text-[11px] text-white/75">
              <strong>Akses Pengunjung (Tamu):</strong> Anda tetap dapat melihat
              katalog wisata, kuota harian, dan mengecek status pesanan tanpa login.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#FAF8F5] text-sm font-semibold text-[#5B6870]">
          Memuat halaman login...
        </div>
      }
    >
      <LoginFormInner />
    </Suspense>
  );
}
