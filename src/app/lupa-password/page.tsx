"use client";

import { useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Compass,
  KeyRound,
  Lock,
  Mail,
} from "lucide-react";

export default function LupaPasswordPage() {
  const [email, setEmail] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, newPassword }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Gagal memproses pemulihan kata sandi.");
        return;
      }
      setSuccess(json.message);
    } catch {
      setError("Terjadi kesalahan koneksi.");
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
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#D96B27]/15 text-[#D96B27]">
            <KeyRound className="h-5 w-5" />
          </div>
          <h1 className="mt-4 text-2xl font-extrabold text-[#172026]">
            Pemulihan Kata Sandi
          </h1>
          <p className="mt-1 text-sm text-[#5B6870]">
            Simulasi reset kata sandi langsung tanpa pengiriman email eksternal.
          </p>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-bold text-[#172026]">
                Email Terdaftar
              </label>
              <div className="flex items-center gap-2.5 rounded-xl border border-[#E5E2DC] bg-[#FAF8F5] px-3.5 py-2.5">
                <Mail className="h-4 w-4 text-[#5B6870]" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="pelanggan@wisata.id"
                  className="w-full bg-transparent text-sm focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold text-[#172026]">
                Kata Sandi Baru
              </label>
              <div className="flex items-center gap-2.5 rounded-xl border border-[#E5E2DC] bg-[#FAF8F5] px-3.5 py-2.5">
                <Lock className="h-4 w-4 text-[#5B6870]" />
                <input
                  type="password"
                  required
                  minLength={6}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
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

            {success && (
              <div className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs font-medium text-emerald-800">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                <div>
                  <p>{success}</p>
                  <Link
                    href="/login"
                    className="mt-1 inline-block font-bold underline"
                  >
                    Masuk Sekarang →
                  </Link>
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-xl bg-[#D96B27] py-3 text-sm font-extrabold text-white transition hover:bg-[#B8561B] disabled:opacity-60"
            >
              {loading ? "Memperbarui..." : "Reset Kata Sandi"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
