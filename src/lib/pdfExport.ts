import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import QRCode from "qrcode";
import { formatRupiah, formatTanggalID } from "./format";

export interface ETicketPdfPayload {
  kode_booking: string;
  kode_qr: string;
  status_tiket: string;
  nama_wisata: string;
  alamat_lokasi: string;
  jam_operasional: string;
  nama_kategori: string;
  harga_satuan: number;
  tgl_kunjungan: string;
  nama_pemesan: string;
  email_pemesan: string;
}

export async function downloadETicketPDF(ticket: ETicketPdfPayload) {
  const doc = new jsPDF({
    orientation: "portrait",
    unit: "mm",
    format: "a5",
  });

  // Header bar
  doc.setFillColor(15, 76, 69); // #0F4C45
  doc.rect(0, 0, 148, 28, "F");

  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(16);
  doc.text("NusaPass E-Ticket", 12, 13);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.text("Tiket Masuk Resmi Objek Wisata Indonesia", 12, 20);

  // Status pill
  doc.setFillColor(217, 107, 39);
  doc.roundedRect(106, 8, 30, 10, 2, 2, "F");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.text(ticket.status_tiket, 121, 14.5, { align: "center" });

  // Destination title
  doc.setTextColor(23, 32, 38);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(14);
  doc.text(ticket.nama_wisata, 12, 39, { maxWidth: 124 });

  doc.setTextColor(91, 104, 112);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.text(ticket.alamat_lokasi, 12, 46, { maxWidth: 124 });

  // Divider
  doc.setDrawColor(229, 226, 220);
  doc.line(12, 53, 136, 53);

  // Details grid
  const rows: Array<[string, string]> = [
    ["Kode Booking", ticket.kode_booking],
    ["Kode Unik Tiket", ticket.kode_qr],
    ["Kategori Tiket", ticket.nama_kategori],
    ["Tanggal Kunjungan", formatTanggalID(ticket.tgl_kunjungan)],
    ["Jam Operasional", ticket.jam_operasional],
    ["Nama Pemesan", `${ticket.nama_pemesan} (${ticket.email_pemesan})`],
    ["Harga Tiket", formatRupiah(ticket.harga_satuan)],
  ];

  let y = 61;
  for (const [label, value] of rows) {
    doc.setTextColor(91, 104, 112);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8.5);
    doc.text(label, 12, y);

    doc.setTextColor(23, 32, 38);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(9);
    doc.text(value, 54, y, { maxWidth: 82 });
    y += 7.5;
  }

  // Generate high-res QR code PNG
  const qrDataUrl = await QRCode.toDataURL(ticket.kode_qr, {
    width: 420,
    margin: 2,
    color: { dark: "#0F4C45", light: "#FFFFFF" },
  });

  // QR Box
  doc.setFillColor(250, 248, 245);
  doc.setDrawColor(229, 226, 220);
  doc.roundedRect(36, 118, 76, 68, 4, 4, "FD");
  doc.addImage(qrDataUrl, "PNG", 49, 123, 50, 50);

  doc.setTextColor(15, 76, 69);
  doc.setFont("courier", "bold");
  doc.setFontSize(9);
  doc.text(ticket.kode_qr, 74, 180, { align: "center" });

  // Footer note
  doc.setTextColor(91, 104, 112);
  doc.setFont("helvetica", "italic");
  doc.setFontSize(7.5);
  doc.text(
    "Tunjukkan QR Code ini kepada Petugas Gate saat tiba di lokasi wisata. 1 QR Code hanya berlaku untuk 1x masuk.",
    74,
    196,
    { align: "center", maxWidth: 124 }
  );

  doc.save(`E-Ticket-${ticket.kode_qr}.pdf`);
}

export interface LaporanRowPdf {
  kode_booking: string;
  tgl_kunjungan: string;
  nama_wisata: string;
  kategori_tiket: string;
  jumlah_terjual: number;
  nominal_bruto: number;
  nominal_refund: number;
  pendapatan_bersih: number;
}

export function downloadLaporanPDF(
  rows: LaporanRowPdf[],
  summary: {
    totalTiket: number;
    totalBruto: number;
    totalRefund: number;
    totalBersih: number;
  },
  filterDesc: string
) {
  const doc = new jsPDF({
    orientation: "landscape",
    unit: "mm",
    format: "a4",
  });

  doc.setFillColor(15, 76, 69);
  doc.rect(0, 0, 297, 24, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(14);
  doc.text("Laporan Penjualan Tiket Wisata — NusaPass", 14, 11);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.text(`Periode & Filter: ${filterDesc}`, 14, 18);

  autoTable(doc, {
    startY: 30,
    head: [
      [
        "No. Transaksi",
        "Tgl Kunjungan",
        "Objek Wisata",
        "Kategori Tiket",
        "Terjual",
        "Nominal Bruto",
        "Nominal Refund",
        "Pendapatan Bersih",
      ],
    ],
    body: rows.map((r) => [
      r.kode_booking,
      r.tgl_kunjungan,
      r.nama_wisata,
      r.kategori_tiket,
      String(r.jumlah_terjual),
      formatRupiah(r.nominal_bruto),
      formatRupiah(r.nominal_refund),
      formatRupiah(r.pendapatan_bersih),
    ]),
    foot: [
      [
        "TOTAL",
        "",
        "",
        "",
        String(summary.totalTiket),
        formatRupiah(summary.totalBruto),
        formatRupiah(summary.totalRefund),
        formatRupiah(summary.totalBersih),
      ],
    ],
    styles: { fontSize: 8.5, cellPadding: 3 },
    headStyles: { fillColor: [15, 76, 69], textColor: 255 },
    footStyles: {
      fillColor: [245, 243, 238],
      textColor: [23, 32, 38],
      fontStyle: "bold",
    },
  });

  doc.save(`Laporan-Penjualan-Wisata-${new Date().toISOString().slice(0, 10)}.pdf`);
}
