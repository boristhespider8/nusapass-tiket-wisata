"use client";

import { useEffect, useState } from "react";
import {
  CheckCircle2,
  Clock,
  Edit3,
  MapPin,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import { AdminShell } from "@/components/AdminShell";
import { WisataImage } from "@/components/WisataImage";

interface WisataRow {
  id_wisata: number;
  nama_wisata: string;
  alamat_lokasi: string;
  deskripsi: string;
  jam_buka: string;
  jam_tutup: string;
  hari_operasional: string;
  hari_libur: string;
  kategori_wisata: string;
  gambar_url: string;
  fasilitas: string;
  status_aktif: boolean;
  kategoriTiket: Array<{ id_kategori: number }>;
}

const EMPTY_FORM = {
  nama_wisata: "",
  alamat_lokasi: "",
  deskripsi: "",
  jam_buka: "08:00",
  jam_tutup: "17:00",
  hari_operasional: "Senin - Minggu",
  hari_libur: "",
  kategori_wisata: "Wisata Alam",
  gambar_url:
    "https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=1200&q=80",
  fasilitas: "Area Parkir, Toilet, Mushola, Pusat Kuliner",
  status_aktif: true,
};

export default function AdminWisataPage() {
  const [list, setList] = useState<WisataRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  async function fetchData() {
    setLoading(true);
    const res = await fetch("/api/admin/wisata");
    const json = await res.json();
    if (json.data) setList(json.data);
    setLoading(false);
  }

  useEffect(() => {
    let active = true;
    fetch("/api/admin/wisata")
      .then((r) => r.json())
      .then((json) => {
        if (active && json.data) setList(json.data);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  function openCreate() {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setModalOpen(true);
  }

  function openEdit(item: WisataRow) {
    setEditingId(item.id_wisata);
    setForm({
      nama_wisata: item.nama_wisata,
      alamat_lokasi: item.alamat_lokasi,
      deskripsi: item.deskripsi,
      jam_buka: item.jam_buka,
      jam_tutup: item.jam_tutup,
      hari_operasional: item.hari_operasional,
      hari_libur: item.hari_libur,
      kategori_wisata: item.kategori_wisata,
      gambar_url: item.gambar_url,
      fasilitas: item.fasilitas,
      status_aktif: item.status_aktif,
    });
    setModalOpen(true);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);
    try {
      const url = editingId
        ? `/api/admin/wisata/${editingId}`
        : "/api/admin/wisata";
      const method = editingId ? "PATCH" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const json = await res.json();
      if (!res.ok) {
        alert(json.error || "Gagal menyimpan data wisata.");
        return;
      }
      setModalOpen(false);
      setFeedback(
        editingId
          ? "Objek wisata berhasil diperbarui."
          : "Objek wisata baru berhasil ditambahkan."
      );
      fetchData();
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(item: WisataRow) {
    if (!confirm(`Hapus atau arsipkan "${item.nama_wisata}"?`)) return;
    const res = await fetch(`/api/admin/wisata/${item.id_wisata}`, {
      method: "DELETE",
    });
    const json = await res.json();
    setFeedback(json.message || "Berhasil diproses.");
    fetchData();
  }

  return (
    <AdminShell
      title="Manajemen Objek Wisata & Jadwal"
      subtitle="Tambah, perbarui, dan atur jadwal operasional serta hari libur destinasi."
    >
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {feedback ? (
            <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2 text-xs font-bold text-emerald-800">
              <CheckCircle2 className="h-4 w-4" />
              {feedback}
            </div>
          ) : (
            <div />
          )}

          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#0F4C45] px-4 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-[#0A3530]"
          >
            <Plus className="h-4 w-4" />
            Tambah Objek Wisata
          </button>
        </div>

        {loading ? (
          <div className="rounded-2xl border border-[#E5E2DC] bg-white p-12 text-center text-sm text-[#5B6870]">
            Memuat data objek wisata...
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
            {list.map((w) => (
              <div
                key={w.id_wisata}
                className="flex flex-col overflow-hidden rounded-2xl border border-[#E5E2DC] bg-white shadow-sm"
              >
                <div className="relative h-40 w-full bg-[#ECE9E2]">
                  <WisataImage
                    src={w.gambar_url}
                    alt={w.nama_wisata}
                    className="h-full w-full object-cover"
                  />
                  <span
                    className={`absolute right-3 top-3 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                      w.status_aktif
                        ? "bg-emerald-600 text-white"
                        : "bg-slate-700 text-white"
                    }`}
                  >
                    {w.status_aktif ? "Aktif" : "Nonaktif"}
                  </span>
                </div>

                <div className="flex flex-1 flex-col p-5 space-y-2">
                  <span className="text-[11px] font-bold text-[#D96B27]">
                    {w.kategori_wisata} &bull; {w.kategoriTiket.length} kategori
                    tiket
                  </span>
                  <h3 className="text-base font-extrabold text-[#172026]">
                    {w.nama_wisata}
                  </h3>
                  <p className="flex items-start gap-1.5 text-xs text-[#5B6870] line-clamp-1">
                    <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                    {w.alamat_lokasi}
                  </p>
                  <p className="flex items-center gap-1.5 text-xs text-[#5B6870]">
                    <Clock className="h-3.5 w-3.5 shrink-0 text-[#0F4C45]" />
                    {w.jam_buka} – {w.jam_tutup} WIB ({w.hari_operasional})
                  </p>
                  {w.hari_libur && (
                    <p className="text-[11px] font-medium text-amber-700">
                      Libur: {w.hari_libur}
                    </p>
                  )}

                  <div className="mt-auto flex gap-2 border-t border-[#F0EDE7] pt-3">
                    <button
                      type="button"
                      onClick={() => openEdit(w)}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#E5E2DC] py-2 text-xs font-bold text-[#172026] hover:border-[#0F4C45]"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(w)}
                      className="inline-flex items-center justify-center rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-bold text-red-700 hover:bg-red-100"
                      title="Hapus / Arsipkan"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Modal Form */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-[#F0EDE7] pb-4">
              <h2 className="text-lg font-extrabold text-[#172026]">
                {editingId ? "Edit Objek Wisata" : "Tambah Objek Wisata Baru"}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-1.5 text-[#5B6870] hover:bg-[#FAF8F5]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="mt-5 space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-bold text-[#172026]">
                    Nama Objek Wisata
                  </label>
                  <input
                    required
                    value={form.nama_wisata}
                    onChange={(e) =>
                      setForm({ ...form, nama_wisata: e.target.value })
                    }
                    className="w-full rounded-xl border border-[#E5E2DC] bg-[#FAF8F5] px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-[#172026]">
                    Kategori Wisata
                  </label>
                  <select
                    value={form.kategori_wisata}
                    onChange={(e) =>
                      setForm({ ...form, kategori_wisata: e.target.value })
                    }
                    className="w-full rounded-xl border border-[#E5E2DC] bg-[#FAF8F5] px-3 py-2 text-sm"
                  >
                    <option value="Budaya & Sejarah">Budaya & Sejarah</option>
                    <option value="Wisata Alam">Wisata Alam</option>
                    <option value="Taman Rekreasi">Taman Rekreasi</option>
                    <option value="Edukasi & Satwa">Edukasi & Satwa</option>
                    <option value="Bahari & Pantai">Bahari & Pantai</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-[#172026]">
                  Alamat Lokasi
                </label>
                <input
                  required
                  value={form.alamat_lokasi}
                  onChange={(e) =>
                    setForm({ ...form, alamat_lokasi: e.target.value })
                  }
                  className="w-full rounded-xl border border-[#E5E2DC] bg-[#FAF8F5] px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-[#172026]">
                  Deskripsi Lengkap
                </label>
                <textarea
                  required
                  rows={3}
                  value={form.deskripsi}
                  onChange={(e) =>
                    setForm({ ...form, deskripsi: e.target.value })
                  }
                  className="w-full rounded-xl border border-[#E5E2DC] bg-[#FAF8F5] p-3 text-sm"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-xs font-bold text-[#172026]">
                    Jam Buka (HH:mm)
                  </label>
                  <input
                    required
                    value={form.jam_buka}
                    onChange={(e) =>
                      setForm({ ...form, jam_buka: e.target.value })
                    }
                    className="w-full rounded-xl border border-[#E5E2DC] bg-[#FAF8F5] px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-[#172026]">
                    Jam Tutup (HH:mm)
                  </label>
                  <input
                    required
                    value={form.jam_tutup}
                    onChange={(e) =>
                      setForm({ ...form, jam_tutup: e.target.value })
                    }
                    className="w-full rounded-xl border border-[#E5E2DC] bg-[#FAF8F5] px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-[#172026]">
                    Hari Operasional
                  </label>
                  <input
                    required
                    value={form.hari_operasional}
                    onChange={(e) =>
                      setForm({ ...form, hari_operasional: e.target.value })
                    }
                    className="w-full rounded-xl border border-[#E5E2DC] bg-[#FAF8F5] px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-bold text-[#172026]">
                    Hari Libur / Catatan Tutup
                  </label>
                  <input
                    value={form.hari_libur}
                    onChange={(e) =>
                      setForm({ ...form, hari_libur: e.target.value })
                    }
                    placeholder="Contoh: Senin atau YYYY-MM-DD"
                    className="w-full rounded-xl border border-[#E5E2DC] bg-[#FAF8F5] px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-[#172026]">
                    URL Foto Destinasi
                  </label>
                  <input
                    required
                    type="url"
                    value={form.gambar_url}
                    onChange={(e) =>
                      setForm({ ...form, gambar_url: e.target.value })
                    }
                    className="w-full rounded-xl border border-[#E5E2DC] bg-[#FAF8F5] px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-[#172026]">
                  Fasilitas (pisahkan dengan koma)
                </label>
                <input
                  required
                  value={form.fasilitas}
                  onChange={(e) =>
                    setForm({ ...form, fasilitas: e.target.value })
                  }
                  className="w-full rounded-xl border border-[#E5E2DC] bg-[#FAF8F5] px-3 py-2 text-sm"
                />
              </div>

              <label className="inline-flex items-center gap-2 text-sm font-semibold text-[#172026]">
                <input
                  type="checkbox"
                  checked={form.status_aktif}
                  onChange={(e) =>
                    setForm({ ...form, status_aktif: e.target.checked })
                  }
                  className="h-4 w-4 accent-[#0F4C45]"
                />
                Status Aktif (tampilkan di katalog publik)
              </label>

              <div className="flex justify-end gap-2 border-t border-[#F0EDE7] pt-4">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-xl border border-[#E5E2DC] px-4 py-2 text-xs font-bold text-[#5B6870]"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-[#0F4C45] px-5 py-2 text-xs font-bold text-white hover:bg-[#0A3530]"
                >
                  {saving ? "Menyimpan..." : "Simpan Wisata"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AdminShell>
  );
}
