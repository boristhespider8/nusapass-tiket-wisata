"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Camera,
  CameraOff,
  CheckCircle2,
  Compass,
  ExternalLink,
  History,
  LogOut,
  QrCode,
  ScanLine,
  ShieldAlert,
  Sparkles,
  User,
  UserCheck,
  XCircle,
} from "lucide-react";
import { formatWaktu } from "@/lib/format";
import { ThemeToggle } from "@/components/ThemeToggle";

interface ValidationResponse {
  valid: boolean;
  status: string;
  reason: string;
  detail?: {
    kode_qr: string;
    kode_booking: string;
    nama_pengunjung: string;
    no_hp: string;
    nama_wisata: string;
    nama_kategori: string;
    tgl_kunjungan: string;
    status_tiket: string;
    waktu_validasi?: string;
    petugas?: string;
  };
}

interface HistoryTicket {
  id_eticket: number;
  kode_qr: string;
  waktu_validasi: string | null;
  petugas: { nama_lengkap: string } | null;
  detailPemesanan: {
    kategoriTiket: {
      nama_kategori: string;
      objekWisata: { nama_wisata: string };
    };
    pemesanan: {
      kode_booking: string;
      user: { nama_lengkap: string };
    };
  };
}

interface ActiveSample {
  id_eticket: number;
  kode_qr: string;
  detailPemesanan: {
    kategoriTiket: {
      nama_kategori: string;
      objekWisata: { nama_wisata: string };
    };
    pemesanan: {
      kode_booking: string;
      user: { nama_lengkap: string };
    };
  };
}

export default function GateScannerPage() {
  const router = useRouter();
  const scannerRef = useRef<{ stop: () => Promise<void>; clear: () => void } | null>(
    null
  );
  const lastScanRef = useRef<{ code: string; at: number }>({ code: "", at: 0 });

  const [manualCode, setManualCode] = useState("");
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [validating, setValidating] = useState(false);
  const [result, setResult] = useState<ValidationResponse | null>(null);

  const [riwayat, setRiwayat] = useState<HistoryTicket[]>([]);
  const [activeSamples, setActiveSamples] = useState<ActiveSample[]>([]);
  const [countToday, setCountToday] = useState(0);

  async function loadHistory() {
    try {
      const res = await fetch("/api/gate/riwayat");
      if (res.ok) {
        const json = await res.json();
        setRiwayat(json.riwayat || []);
        setActiveSamples(json.activeTodaySamples || []);
        setCountToday(json.countValidatedToday || 0);
      }
    } catch {
      // ignore
    }
  }

  useEffect(() => {
    let active = true;
    fetch("/api/gate/riwayat")
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        if (!active || !json) return;
        setRiwayat(json.riwayat || []);
        setActiveSamples(json.activeTodaySamples || []);
        setCountToday(json.countValidatedToday || 0);
      })
      .catch(() => {});

    return () => {
      active = false;
      if (scannerRef.current) {
        scannerRef.current.stop().catch(() => {});
      }
    };
  }, []);

  async function validateCode(kodeInput: string) {
    const clean = kodeInput.trim();
    if (!clean) return;

    setValidating(true);
    try {
      const res = await fetch("/api/gate/validasi", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kode: clean }),
      });
      const json: ValidationResponse = await res.json();
      setResult(json);
      loadHistory();
    } catch {
      setResult({
        valid: false,
        status: "NETWORK_ERROR",
        reason: "Gagal terhubung ke server validasi gate.",
      });
    } finally {
      setValidating(false);
    }
  }

  async function startCameraScanner() {
    setCameraError(null);
    try {
      const { Html5Qrcode } = await import("html5-qrcode");
      const html5Qr = new Html5Qrcode("qr-reader-viewport");
      scannerRef.current = html5Qr;

      await html5Qr.start(
        { facingMode: "environment" },
        { fps: 10, qrbox: { width: 240, height: 240 } },
        (decodedText) => {
          const now = Date.now();
          if (
            lastScanRef.current.code === decodedText &&
            now - lastScanRef.current.at < 2500
          ) {
            return;
          }
          lastScanRef.current = { code: decodedText, at: now };
          setManualCode(decodedText);
          validateCode(decodedText);
        },
        () => {
          // ignore frame decode noise
        }
      );
      setCameraActive(true);
    } catch (err) {
      setCameraActive(false);
      setCameraError(
        err instanceof Error
          ? `Kamera tidak tersedia / izin ditolak (${err.message}). Gunakan input kode manual di sebelah kanan.`
          : "Kamera tidak dapat diakses. Gunakan input kode manual."
      );
    }
  }

  async function stopCameraScanner() {
    if (scannerRef.current) {
      try {
        await scannerRef.current.stop();
        scannerRef.current.clear();
      } catch {
        // ignore
      }
      scannerRef.current = null;
    }
    setCameraActive(false);
  }

  async function handleLogout() {
    await stopCameraScanner();
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login?role=petugas_gate");
    router.refresh();
  }

  return (
    <div className="min-h-screen bg-[#11181C] text-white flex flex-col">
      {/* Top Gate Header */}
      <header className="border-b border-white/10 bg-[#0B1215] px-4 py-4 sm:px-8">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#0F4C45] text-white">
              <Compass className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-lg font-extrabold tracking-tight">
                Portal Validasi Gate — NusaPass
              </h1>
              <p className="text-xs text-slate-400">
                Pemindai E-Ticket QR Code Petugas Loket & Gerbang Masuk
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-1.5 text-xs font-bold text-emerald-300">
              Check-In Hari Ini: <span className="font-mono text-sm">{countToday}</span>
            </div>
            <ThemeToggle variant="dark-header" />
            <Link
              href="/profil"
              className="inline-flex items-center gap-1 rounded-xl border border-white/15 px-3 py-2 text-xs font-semibold text-slate-300 hover:bg-white/10"
            >
              <User className="h-3.5 w-3.5" />
              Profil
            </Link>
            <Link
              href="/"
              className="inline-flex items-center gap-1 rounded-xl border border-white/15 px-3 py-2 text-xs font-semibold text-slate-300 hover:bg-white/10"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              Publik
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-xl bg-red-500/15 px-3 py-2 text-xs font-bold text-red-300 hover:bg-red-500/25"
            >
              <LogOut className="h-3.5 w-3.5" />
              Keluar
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-8 space-y-8">
        {/* Scanner + Manual Input + Result Grid */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left: Camera Web QR Scanner */}
          <div className="rounded-3xl border border-white/10 bg-[#182228] p-6 lg:col-span-5 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Camera className="h-5 w-5 text-[#F39C6B]" />
                <h2 className="text-base font-bold">Pemindai Kamera Web</h2>
              </div>
              {cameraActive ? (
                <button
                  type="button"
                  onClick={stopCameraScanner}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-red-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-red-700"
                >
                  <CameraOff className="h-3.5 w-3.5" />
                  Matikan Kamera
                </button>
              ) : (
                <button
                  type="button"
                  onClick={startCameraScanner}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#0F4C45] px-3.5 py-1.5 text-xs font-bold text-white hover:bg-[#14655C]"
                >
                  <Camera className="h-3.5 w-3.5" />
                  Aktifkan Kamera QR
                </button>
              )}
            </div>

            <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-[#0B1215] min-h-[260px] flex flex-col items-center justify-center">
              <div id="qr-reader-viewport" className="w-full" />
              {!cameraActive && (
                <div className="p-6 text-center space-y-2">
                  <ScanLine className="mx-auto h-12 w-12 text-slate-500" />
                  <p className="text-xs font-medium text-slate-400">
                    Klik <strong>Aktifkan Kamera QR</strong> untuk memindai
                    E-Ticket dari layar HP pengunjung, atau masukkan kode secara
                    manual di samping.
                  </p>
                </div>
              )}
            </div>

            {cameraError && (
              <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-200">
                {cameraError}
              </div>
            )}
          </div>

          {/* Right: Manual Input + Validation Contrast Banner */}
          <div className="space-y-6 lg:col-span-7">
            <div className="rounded-3xl border border-white/10 bg-[#182228] p-6 space-y-4">
              <div className="flex items-center gap-2">
                <QrCode className="h-5 w-5 text-[#F39C6B]" />
                <h2 className="text-base font-bold">
                  Input Manual Kode QR / Kode Booking
                </h2>
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  validateCode(manualCode);
                }}
                className="flex flex-col gap-3 sm:flex-row"
              >
                <input
                  type="text"
                  value={manualCode}
                  onChange={(e) => setManualCode(e.target.value.toUpperCase())}
                  placeholder="Masukkan kode QR (mis. QR-BRB-TODAY-01) atau BKG-..."
                  className="flex-1 rounded-xl border border-white/15 bg-[#0B1215] px-4 py-3 font-mono text-sm font-bold uppercase text-white placeholder:text-slate-500 focus:border-[#F39C6B] focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={validating || !manualCode.trim()}
                  className="rounded-xl bg-[#D96B27] px-6 py-3 text-sm font-extrabold text-white transition hover:bg-[#B8561B] disabled:opacity-50"
                >
                  {validating ? "Memvalidasi..." : "Validasi Tiket"}
                </button>
              </form>

              {/* Quick Test Pills for Today's Active Seeded Tickets */}
              {activeSamples.length > 0 && (
                <div className="rounded-2xl border border-white/10 bg-[#0B1215] p-3.5 space-y-2">
                  <div className="flex items-center gap-1.5 text-[11px] font-bold text-[#FAD3BC]">
                    <Sparkles className="h-3.5 w-3.5" />
                    Tiket Aktif Hari Ini (Klik untuk uji Validasi & Double-Scan):
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {activeSamples.map((s) => (
                      <button
                        key={s.id_eticket}
                        type="button"
                        onClick={() => {
                          setManualCode(s.kode_qr);
                          validateCode(s.kode_qr);
                        }}
                        className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 font-mono text-[11px] font-bold text-emerald-300 hover:bg-emerald-500/20"
                      >
                        {s.kode_qr} ({s.detailPemesanan.kategoriTiket.objekWisata.nama_wisata.split(" ")[0]})
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* High-Contrast Result Feedback Panel */}
            {result ? (
              <div
                className={`rounded-3xl border-2 p-6 shadow-xl transition-all ${
                  result.valid
                    ? "border-emerald-400 bg-emerald-600 text-white"
                    : "border-red-400 bg-red-600 text-white"
                }`}
              >
                <div className="flex items-start gap-4">
                  {result.valid ? (
                    <CheckCircle2 className="h-12 w-12 shrink-0 text-white" />
                  ) : (
                    <XCircle className="h-12 w-12 shrink-0 text-white" />
                  )}
                  <div className="space-y-1">
                    <span className="inline-block rounded-full bg-black/25 px-3 py-0.5 font-mono text-xs font-extrabold uppercase tracking-wider">
                      {result.valid ? "VALID — IZINKAN MASUK" : `DITOLAK (${result.status})`}
                    </span>
                    <h3 className="text-xl font-extrabold leading-snug">
                      {result.reason}
                    </h3>
                  </div>
                </div>

                {result.detail && (
                  <div className="mt-5 grid grid-cols-1 gap-3 rounded-2xl bg-black/20 p-4 text-xs sm:grid-cols-2">
                    <div>
                      <span className="block text-white/70">Pengunjung</span>
                      <span className="font-bold text-sm">
                        {result.detail.nama_pengunjung}
                      </span>
                    </div>
                    <div>
                      <span className="block text-white/70">Objek Wisata</span>
                      <span className="font-bold text-sm">
                        {result.detail.nama_wisata}
                      </span>
                    </div>
                    <div>
                      <span className="block text-white/70">Kategori Tiket</span>
                      <span className="font-bold">
                        {result.detail.nama_kategori}
                      </span>
                    </div>
                    <div>
                      <span className="block text-white/70">Kode QR / Booking</span>
                      <span className="font-mono font-bold">
                        {result.detail.kode_qr} ({result.detail.kode_booking})
                      </span>
                    </div>
                    <div>
                      <span className="block text-white/70">Tanggal Kunjungan</span>
                      <span className="font-bold">
                        {result.detail.tgl_kunjungan}
                      </span>
                    </div>
                    <div>
                      <span className="block text-white/70">Status Tiket Kini</span>
                      <span className="font-mono font-extrabold">
                        {result.detail.status_tiket}
                      </span>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="flex items-center gap-3 rounded-3xl border border-dashed border-white/15 bg-[#182228] p-8 text-slate-400">
                <ShieldAlert className="h-8 w-8 shrink-0 text-slate-500" />
                <div className="text-xs leading-relaxed">
                  <strong className="block text-sm text-white">
                    Siap Memindai Tiket Pengunjung
                  </strong>
                  Hasil validasi akan muncul di panel ini dengan indikator warna
                  HIJAU (Valid) atau MERAH (Sudah Terpakai / Kedaluwarsa / Tidak
                  Valid) serta pencegahan double-scan otomatis.
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Riwayat Scan Terbaru */}
        <section className="rounded-3xl border border-white/10 bg-[#182228] p-6">
          <div className="flex items-center gap-2 mb-4">
            <History className="h-5 w-5 text-[#F39C6B]" />
            <h2 className="text-base font-bold">
              Riwayat Validasi Gate Terbaru
            </h2>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-white/10 text-slate-400">
                <tr>
                  <th className="py-3 pr-4">Waktu Validasi</th>
                  <th className="py-3 pr-4">Kode QR</th>
                  <th className="py-3 pr-4">Kode Booking</th>
                  <th className="py-3 pr-4">Pengunjung</th>
                  <th className="py-3 pr-4">Destinasi & Kategori</th>
                  <th className="py-3">Petugas Gate</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {riwayat.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-slate-500">
                      Belum ada tiket yang divalidasi.
                    </td>
                  </tr>
                ) : (
                  riwayat.map((item) => (
                    <tr key={item.id_eticket} className="hover:bg-white/5">
                      <td className="py-3 pr-4 text-slate-300">
                        {item.waktu_validasi
                          ? formatWaktu(item.waktu_validasi)
                          : "-"}
                      </td>
                      <td className="py-3 pr-4 font-mono font-bold text-emerald-400">
                        {item.kode_qr}
                      </td>
                      <td className="py-3 pr-4 font-mono text-slate-300">
                        {item.detailPemesanan.pemesanan.kode_booking}
                      </td>
                      <td className="py-3 pr-4 font-semibold text-white">
                        {item.detailPemesanan.pemesanan.user.nama_lengkap}
                      </td>
                      <td className="py-3 pr-4 text-slate-300">
                        {item.detailPemesanan.kategoriTiket.objekWisata.nama_wisata}{" "}
                        &bull;{" "}
                        <span className="text-slate-400">
                          {item.detailPemesanan.kategoriTiket.nama_kategori}
                        </span>
                      </td>
                      <td className="py-3 inline-flex items-center gap-1.5 text-slate-300">
                        <UserCheck className="h-3.5 w-3.5 text-emerald-400" />
                        {item.petugas?.nama_lengkap || "Petugas Gate"}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>
      </main>
    </div>
  );
}
