"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, Edit3, Plus, Trash2, X } from "lucide-react";
import { AdminShell } from "@/components/AdminShell";
import { formatRupiah } from "@/lib/format";

interface KategoriRow {
  id_kategori: number;
  id_wisata: number;
  nama_kategori: string;
  harga_tiket: number;
  kapasitas_harian: number;
  keterangan: string;
  objekWisata: { id_wisata: number; nama_wisata: string };
}

interface WisataOption {
  id_wisata: number;
  nama_wisata: string;
}

export default function AdminKategoriPage() {
  const [list, setList] = useState<KategoriRow[]>([]);
  const [wisataList, setWisataList] = useState<WisataOption[]>([]);
  const [filterWisata, setFilterWisata] = useState<number>(0);
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState({
    id_wisata: 0,
    nama_kategori: "",
    harga_tiket: 50000,
    kapasitas_harian: 200,
    keterangan: "",
  });
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  async function load() {
    setLoading(true);
    const res = await fetch("/api/admin/kategori");
    const json = await res.json();
    if (json.data) setList(json.data);
    if (json.wisataList) {
      setWisataList(json.wisataList);
    }
    setLoading(false);
  }

  useEffect(() => {
    let active = true;
    fetch("/api/admin/kategori")
      .then((r) => r.json())
      .then((json) => {
        if (!active) return;
        if (json.data) setList(json.data);
        if (json.wisataList) {
          setWisataList(json.wisataList);
          if (json.wisataList.length > 0) {
            setForm((f) =>
              f.id_wisata === 0
                ? { ...f, id_wisata: json.wisataList[0].id_wisata }
                : f
            );
          }
        }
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
    setForm({
      id_wisata: wisataList[0]?.id_wisata ?? 1,
      nama_kategori: "",
      harga_tiket: 50000,
      kapasitas_harian: 200,
      keterangan: "",
    });
    setModalOpen(true);
  }

  function openEdit(row: KategoriRow) {
    setEditingId(row.id_kategori);
    setForm({
      id_wisata: row.id_wisata,
      nama_kategori: row.nama_kategori,
      harga_tiket: row.harga_tiket,
      kapasitas_harian: row.kapasitas_harian,
      keterangan: row.keterangan,
    });
    setModalOpen(true);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);
    try {
      const url = editingId
        ? `/api/admin/kategori/${editingId}`
        : "/api/admin/kategori";
      const method = editingId ? "PATCH" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          id_wisata: Number(form.id_wisata),
          harga_tiket: Number(form.harga_tiket),
          kapasitas_harian: Number(form.kapasitas_harian),
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        alert(json.error || "Gagal menyimpan kategori.");
        return;
      }
      setModalOpen(false);
      setFeedback(
        editingId
          ? "Kategori tiket berhasil diperbarui."
          : "Kategori tiket baru ditambahkan."
      );
      load();
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(row: KategoriRow) {
    if (!confirm(`Hapus kategori "${row.nama_kategori}"?`)) return;
    const res = await fetch(`/api/admin/kategori/${row.id_kategori}`, {
      method: "DELETE",
    });
    const json = await res.json();
    if (!res.ok) {
      alert(json.error || "Gagal menghapus kategori.");
      return;
    }
    setFeedback(json.message);
    load();
  }

  const displayed =
    filterWisata > 0
      ? list.filter((i) => i.id_wisata === filterWisata)
      : list;

  return (
    <AdminShell
      title="Manajemen Kategori Tiket & Kuota Harian"
      subtitle="Atur harga tiket dan kapasitas maksimal pengunjung harian per kategori."
    >
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <select
              value={filterWisata}
              onChange={(e) => setFilterWisata(Number(e.target.value))}
              className="rounded-xl border border-[#E5E2DC] bg-white px-3.5 py-2 text-xs font-bold text-[#172026]"
            >
              <option value={0}>Semua Objek Wisata</option>
              {wisataList.map((w) => (
                <option key={w.id_wisata} value={w.id_wisata}>
                  {w.nama_wisata}
                </option>
              ))}
            </select>

            {feedback && (
              <div className="flex items-center gap-1.5 rounded-xl bg-emerald-50 border border-emerald-200 px-3 py-2 text-xs font-bold text-emerald-800">
                <CheckCircle2 className="h-4 w-4" />
                {feedback}
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#0F4C45] px-4 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-[#0A3530]"
          >
            <Plus className="h-4 w-4" />
            Tambah Kategori Tiket
          </button>
        </div>

        <div className="overflow-hidden rounded-2xl border border-[#E5E2DC] bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[#E5E2DC] bg-[#FAF8F5] text-xs font-bold text-[#5B6870]">
                <tr>
                  <th className="px-5 py-3.5">Objek Wisata</th>
                  <th className="px-5 py-3.5">Nama Kategori</th>
                  <th className="px-5 py-3.5">Harga Satuan</th>
                  <th className="px-5 py-3.5">Kapasitas / Hari</th>
                  <th className="px-5 py-3.5">Keterangan</th>
                  <th className="px-5 py-3.5 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F0EDE7]">
                {loading ? (
                  <tr>
                    <td
                      colSpan={6}
                      className="px-5 py-10 text-center text-xs text-[#5B6870]"
                    >
                      Memuat kategori tiket...
                    </td>
                  </tr>
                ) : (
                  displayed.map((row) => (
                    <tr key={row.id_kategori} className="hover:bg-[#FAF8F5]/60">
                      <td className="px-5 py-3.5 font-semibold text-[#0F4C45]">
                        {row.objekWisata.nama_wisata}
                      </td>
                      <td className="px-5 py-3.5 font-bold text-[#172026]">
                        {row.nama_kategori}
                      </td>
                      <td className="px-5 py-3.5 font-bold tabular-nums text-[#172026]">
                        {formatRupiah(row.harga_tiket)}
                      </td>
                      <td className="px-5 py-3.5">
                        <span className="rounded-full bg-[#0F4C45]/10 px-2.5 py-0.5 text-xs font-bold text-[#0F4C45] tabular-nums">
                          {row.kapasitas_harian} tiket
                        </span>
                      </td>
                      <td className="px-5 py-3.5 text-xs text-[#5B6870] max-w-xs truncate">
                        {row.keterangan}
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <div className="inline-flex gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEdit(row)}
                            className="rounded-lg border border-[#E5E2DC] p-1.5 text-[#172026] hover:border-[#0F4C45]"
                            title="Edit"
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(row)}
                            className="rounded-lg border border-red-200 bg-red-50 p-1.5 text-red-700 hover:bg-red-100"
                            title="Hapus"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-lg rounded-3xl bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-[#F0EDE7] pb-4">
              <h2 className="text-lg font-extrabold text-[#172026]">
                {editingId ? "Edit Kategori Tiket" : "Tambah Kategori Tiket"}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-1.5 text-[#5B6870]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="mt-5 space-y-4">
              <div>
                <label className="mb-1 block text-xs font-bold text-[#172026]">
                  Objek Wisata
                </label>
                <select
                  value={form.id_wisata}
                  onChange={(e) =>
                    setForm({ ...form, id_wisata: Number(e.target.value) })
                  }
                  className="w-full rounded-xl border border-[#E5E2DC] bg-[#FAF8F5] px-3 py-2 text-sm"
                >
                  {wisataList.map((w) => (
                    <option key={w.id_wisata} value={w.id_wisata}>
                      {w.nama_wisata}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-[#172026]">
                  Nama Kategori Tiket
                </label>
                <input
                  required
                  value={form.nama_kategori}
                  onChange={(e) =>
                    setForm({ ...form, nama_kategori: e.target.value })
                  }
                  placeholder="Contoh: Dewasa Domestik / Paket Terusan"
                  className="w-full rounded-xl border border-[#E5E2DC] bg-[#FAF8F5] px-3 py-2 text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="mb-1 block text-xs font-bold text-[#172026]">
                    Harga Tiket (Rp)
                  </label>
                  <input
                    required
                    type="number"
                    min={0}
                    step={500}
                    value={form.harga_tiket}
                    onChange={(e) =>
                      setForm({ ...form, harga_tiket: Number(e.target.value) })
                    }
                    className="w-full rounded-xl border border-[#E5E2DC] bg-[#FAF8F5] px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-[#172026]">
                    Kapasitas Harian
                  </label>
                  <input
                    required
                    type="number"
                    min={1}
                    value={form.kapasitas_harian}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        kapasitas_harian: Number(e.target.value),
                      })
                    }
                    className="w-full rounded-xl border border-[#E5E2DC] bg-[#FAF8F5] px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-[#172026]">
                  Keterangan
                </label>
                <textarea
                  required
                  rows={2}
                  value={form.keterangan}
                  onChange={(e) =>
                    setForm({ ...form, keterangan: e.target.value })
                  }
                  className="w-full rounded-xl border border-[#E5E2DC] bg-[#FAF8F5] p-3 text-sm"
                />
              </div>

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
                  {saving ? "Menyimpan..." : "Simpan Kategori"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AdminShell>
  );
}
