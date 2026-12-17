"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  AlertCircle,
  ArrowRight,
  Calendar,
  CheckCircle2,
  KeyRound,
  Mail,
  Phone,
  QrCode,
  ShieldCheck,
  Ticket,
  User,
} from "lucide-react";
import { formatTanggalSingkat } from "@/lib/format";

interface ProfilUser {
  id_user: number;
  nama_lengkap: string;
  email: string;
  no_hp: string;
  role: "pelanggan" | "admin" | "petugas_gate";
  createdAt: string;
}

export function ProfilClient({
  initialUser,
  stats,
}: {
  initialUser: ProfilUser;
  stats: Record<string, number>;
}) {
  const router = useRouter();
  const [user, setUser] = useState<ProfilUser>(initialUser);
  const [namaLengkap, setNamaLengkap] = useState(initialUser.nama_lengkap);
  const [noHp, setNoHp] = useState(initialUser.no_hp);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const roleMeta = {
    pelanggan: {
      label: "Pelanggan",
      badgeClass: "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/50 dark:text-emerald-300",
      portalHref: "/tiket-saya",
      portalLabel: "Buka Tiket Saya",
      icon: Ticket,
    },
    petugas_gate: {
      label: "Staff / Petugas Gate",
      badgeClass: "bg-amber-100 text-amber-800 dark:bg-amber-900/50 dark:text-amber-300",
      portalHref: "/gate/scanner",
      portalLabel: "Buka Portal Gate Scanner",
      icon: QrCode,
    },
    admin: {
      label: "Admin Pengelola",
      badgeClass: "bg-[#0F4C45]/15 text-[#0F4C45] dark:bg-emerald-900/50 dark:text-emerald-300",
      portalHref: "/admin/dashboard",
      portalLabel: "Buka Dashboard Admin",
      icon: ShieldCheck,
    },
  }[user.role];

  const PortalIcon = roleMeta.icon;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    setSaving(true);
    try {
      const res = await fetch("/api/auth/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nama_lengkap: namaLengkap,
          no_hp: noHp,
          currentPassword: currentPassword || undefined,
          newPassword: newPassword || undefined,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Gagal memperbarui profil.");
        return;
      }
      setUser(json.user);
      setCurrentPassword("");
      setNewPassword("");
      setSuccess(json.message || "Profil berhasil diperbarui.");
      router.refresh();
    } catch {
      setError("Terjadi kesalahan jaringan.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Header Profile Card */}
      <div className="flex flex-col justify-between gap-5 rounded-3xl border border-[#E5E2DC] bg-white p-6 shadow-sm sm:flex-row sm:items-center sm:p-8">
        <div className="flex items-center gap-4">
          <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-[#0F4C45] text-2xl font-extrabold text-white shadow-sm">
            {user.nama_lengkap.charAt(0).toUpperCase()}
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-extrabold text-[#172026]">
                {user.nama_lengkap}
              </h1>
              <span
                className={`rounded-full px-3 py-0.5 text-xs font-extrabold ${roleMeta.badgeClass}`}
              >
                {roleMeta.label}
              </span>
            </div>
            <p className="mt-1 flex flex-wrap items-center gap-3 text-xs text-[#5B6870]">
              <span className="inline-flex items-center gap-1">
                <Mail className="h-3.5 w-3.5" />
                {user.email}
              </span>
              <span className="inline-flex items-center gap-1">
                <Calendar className="h-3.5 w-3.5" />
                Bergabung {formatTanggalSingkat(user.createdAt)}
              </span>
            </p>
          </div>
        </div>

        <Link
          href={roleMeta.portalHref}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#D96B27] px-4 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-[#B8561B]"
        >
          <PortalIcon className="h-4 w-4" />
          {roleMeta.portalLabel}
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      {/* Role Stats Summary */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-[#E5E2DC] bg-white p-5">
          <span className="text-xs font-semibold text-[#5B6870]">
            ID Pengguna
          </span>
          <p className="mt-1 font-mono text-xl font-extrabold text-[#0F4C45]">
            #USR-{String(user.id_user).padStart(4, "0")}
          </p>
        </div>

        {user.role === "pelanggan" && (
          <>
            <div className="rounded-2xl border border-[#E5E2DC] bg-white p-5">
              <span className="text-xs font-semibold text-[#5B6870]">
                Total Transaksi
              </span>
              <p className="mt-1 text-xl font-extrabold text-[#172026] tabular-nums">
                {stats.totalOrders ?? 0} Pesanan
              </p>
            </div>
            <div className="rounded-2xl border border-[#E5E2DC] bg-white p-5">
              <span className="text-xs font-semibold text-[#5B6870]">
                E-Ticket Aktif
              </span>
              <p className="mt-1 text-xl font-extrabold text-emerald-600 tabular-nums">
                {stats.activeTickets ?? 0} Tiket
              </p>
            </div>
          </>
        )}

        {user.role === "petugas_gate" && (
          <>
            <div className="rounded-2xl border border-[#E5E2DC] bg-white p-5">
              <span className="text-xs font-semibold text-[#5B6870]">
                Tiket Divalidasi Oleh Anda
              </span>
              <p className="mt-1 text-xl font-extrabold text-emerald-600 tabular-nums">
                {stats.totalValidated ?? 0} Tiket
              </p>
            </div>
            <div className="rounded-2xl border border-[#E5E2DC] bg-white p-5">
              <span className="text-xs font-semibold text-[#5B6870]">
                Status Penugasan
              </span>
              <p className="mt-1 text-xl font-extrabold text-[#172026]">
                Aktif di Gate
              </p>
            </div>
          </>
        )}

        {user.role === "admin" && (
          <>
            <div className="rounded-2xl border border-[#E5E2DC] bg-white p-5">
              <span className="text-xs font-semibold text-[#5B6870]">
                Objek Wisata Aktif
              </span>
              <p className="mt-1 text-xl font-extrabold text-[#172026] tabular-nums">
                {stats.totalWisata ?? 0} Destinasi
              </p>
            </div>
            <div className="rounded-2xl border border-[#E5E2DC] bg-white p-5">
              <span className="text-xs font-semibold text-[#5B6870]">
                Refund Menunggu Verifikasi
              </span>
              <p className="mt-1 text-xl font-extrabold text-[#D96B27] tabular-nums">
                {stats.pendingRefunds ?? 0} Pengajuan
              </p>
            </div>
          </>
        )}
      </div>

      {/* Edit Profile Form */}
      <form
        onSubmit={handleSubmit}
        className="rounded-3xl border border-[#E5E2DC] bg-white p-6 shadow-sm sm:p-8 space-y-5"
      >
        <div>
          <h2 className="text-lg font-extrabold text-[#172026]">
            Pengaturan Informasi Akun
          </h2>
          <p className="text-xs text-[#5B6870]">
            Perbarui nama tampilan, nomor HP aktif, atau ubah kata sandi akun Anda.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-xs font-bold text-[#172026]">
              Nama Lengkap
            </label>
            <div className="flex items-center gap-2 rounded-xl border border-[#E5E2DC] bg-[#FAF8F5] px-3.5 py-2.5">
              <User className="h-4 w-4 text-[#5B6870]" />
              <input
                type="text"
                required
                minLength={3}
                value={namaLengkap}
                onChange={(e) => setNamaLengkap(e.target.value)}
                className="w-full bg-transparent text-sm focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-bold text-[#172026]">
              Nomor HP / WhatsApp
            </label>
            <div className="flex items-center gap-2 rounded-xl border border-[#E5E2DC] bg-[#FAF8F5] px-3.5 py-2.5">
              <Phone className="h-4 w-4 text-[#5B6870]" />
              <input
                type="tel"
                required
                minLength={9}
                value={noHp}
                onChange={(e) => setNoHp(e.target.value)}
                className="w-full bg-transparent text-sm focus:outline-none"
              />
            </div>
          </div>
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-bold text-[#172026]">
            Email Terdaftar (Tidak dapat diubah)
          </label>
          <input
            type="email"
            disabled
            value={user.email}
            className="w-full rounded-xl border border-[#E5E2DC] bg-[#FAF8F5] px-3.5 py-2.5 text-sm opacity-70"
          />
        </div>

        <div className="border-t border-[#F0EDE7] pt-5">
          <h3 className="mb-3 flex items-center gap-1.5 text-sm font-bold text-[#172026]">
            <KeyRound className="h-4 w-4 text-[#D96B27]" />
            Ubah Kata Sandi (Opsional)
          </h3>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#5B6870]">
                Kata Sandi Saat Ini
              </label>
              <input
                type="password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                placeholder="Kosongkan jika tidak ingin mengganti"
                className="w-full rounded-xl border border-[#E5E2DC] bg-[#FAF8F5] px-3.5 py-2.5 text-sm focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#5B6870]">
                Kata Sandi Baru
              </label>
              <input
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Minimal 6 karakter"
                className="w-full rounded-xl border border-[#E5E2DC] bg-[#FAF8F5] px-3.5 py-2.5 text-sm focus:outline-none"
              />
            </div>
          </div>
        </div>

        {error && (
          <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-medium text-red-700">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {success && (
          <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs font-medium text-emerald-800">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{success}</span>
          </div>
        )}

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="rounded-xl bg-[#0F4C45] px-6 py-3 text-sm font-extrabold text-white shadow-sm transition hover:bg-[#0A3530] disabled:opacity-60"
          >
            {saving ? "Menyimpan..." : "Simpan Perubahan Profil"}
          </button>
        </div>
      </form>
    </div>
  );
}
