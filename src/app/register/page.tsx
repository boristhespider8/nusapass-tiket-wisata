"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  AlertCircle,
  ArrowLeft,
  Compass,
  Lock,
  Mail,
  Phone,
  User,
} from "lucide-react";

export default function RegisterPage() {
  const router = useRouter();
  const [namaLengkap, setNamaLengkap] = useState("");
  const [email, setEmail] = useState("");
  const [noHp, setNoHp] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nama_lengkap: namaLengkap,
          email,
          no_hp: noHp,
          password,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Gagal mendaftar.");
        return;
      }
      router.push(json.redirectTo || "/");
      router.refresh();
    } catch {
      setError("Terjadi kesalahan jaringan.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col justify-center bg-[#FAF8F5] px-4 py-10 sm:px-6">
      <div className="mx-auto w-full max-w-md">
        <div className="mb-6 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#0F4C45] text-white">
              <Compass className="h-5 w-5" />
            </div>
            <span className="text-lg font-extrabold text-[#0F4C45]">
              NusaPass
            </span>
          </Link>
          <Link
            href="/login"
            className="inline-flex items-center gap-1 text-xs font-bold text-[#0F4C45] hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Kembali ke Login
          </Link>
        </div>

        <div className="rounded-3xl border border-[#E5E2DC] bg-white p-6 shadow-md sm:p-8">
          <h1 className="text-2xl font-extrabold text-[#172026]">
            Daftar Akun Pelanggan
          </h1>
          <p className="mt-1 text-sm text-[#5B6870]">
            Buat akun untuk memesan e-ticket wisata dan mengelola riwayat perjalanan Anda.
          </p>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-bold text-[#172026]">
                Nama Lengkap
              </label>
              <div className="flex items-center gap-2.5 rounded-xl border border-[#E5E2DC] bg-[#FAF8F5] px-3.5 py-2.5">
                <User className="h-4 w-4 text-[#5B6870]" />
                <input
                  type="text"
                  required
                  value={namaLengkap}
                  onChange={(e) => setNamaLengkap(e.target.value)}
                  placeholder="Nama sesuai KTP / Identitas"
                  className="w-full bg-transparent text-sm focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold text-[#172026]">
                Alamat Email
              </label>
              <div className="flex items-center gap-2.5 rounded-xl border border-[#E5E2DC] bg-[#FAF8F5] px-3.5 py-2.5">
                <Mail className="h-4 w-4 text-[#5B6870]" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="nama@email.com"
                  className="w-full bg-transparent text-sm focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold text-[#172026]">
                Nomor WhatsApp / HP
              </label>
              <div className="flex items-center gap-2.5 rounded-xl border border-[#E5E2DC] bg-[#FAF8F5] px-3.5 py-2.5">
                <Phone className="h-4 w-4 text-[#5B6870]" />
                <input
                  type="tel"
                  required
                  value={noHp}
                  onChange={(e) => setNoHp(e.target.value)}
                  placeholder="0812xxxxxxxx"
                  className="w-full bg-transparent text-sm focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold text-[#172026]">
                Kata Sandi
              </label>
              <div className="flex items-center gap-2.5 rounded-xl border border-[#E5E2DC] bg-[#FAF8F5] px-3.5 py-2.5">
                <Lock className="h-4 w-4 text-[#5B6870]" />
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimal 6 karakter"
                  className="w-full bg-transparent text-sm focus:outline-none"
                />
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
              className="w-full rounded-xl bg-[#0F4C45] py-3 text-sm font-extrabold text-white transition hover:bg-[#0A3530] disabled:opacity-60"
            >
              {loading ? "Mendaftarkan..." : "Buat Akun Sekarang"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
