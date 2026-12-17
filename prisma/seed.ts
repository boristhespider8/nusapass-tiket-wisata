import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

function utcDateOffset(daysOffset: number): Date {
  const now = new Date();
  return new Date(
    Date.UTC(
      now.getUTCFullYear(),
      now.getUTCMonth(),
      now.getUTCDate() + daysOffset,
      0,
      0,
      0,
      0
    )
  );
}

async function main() {
  console.log("Membersihkan database lama...");
  await prisma.pembatalanRefund.deleteMany();
  await prisma.eTicket.deleteMany();
  await prisma.pembayaran.deleteMany();
  await prisma.detailPemesanan.deleteMany();
  await prisma.pemesanan.deleteMany();
  await prisma.kategoriTiket.deleteMany();
  await prisma.objekWisata.deleteMany();
  await prisma.user.deleteMany();

  console.log("Membuat akun demo multi-role...");
  const [adminPass, gatePass, customerPass] = await Promise.all([
    bcrypt.hash("admin123", 10),
    bcrypt.hash("petugas123", 10),
    bcrypt.hash("pelanggan123", 10),
  ]);

  const admin = await prisma.user.create({
    data: {
      nama_lengkap: "Raka Pratama (Admin Pengelola)",
      email: "admin@wisata.id",
      password: adminPass,
      no_hp: "081100001111",
      role: "admin",
    },
  });

  const petugas = await prisma.user.create({
    data: {
      nama_lengkap: "Dimas Wijaya (Petugas Gate)",
      email: "petugas@wisata.id",
      password: gatePass,
      no_hp: "081200002222",
      role: "petugas_gate",
    },
  });

  const pelanggan = await prisma.user.create({
    data: {
      nama_lengkap: "Alya Kusuma",
      email: "pelanggan@wisata.id",
      password: customerPass,
      no_hp: "081345678901",
      role: "pelanggan",
    },
  });

  const budi = await prisma.user.create({
    data: {
      nama_lengkap: "Budi Santoso",
      email: "budi.santoso@email.id",
      password: customerPass,
      no_hp: "081598765432",
      role: "pelanggan",
    },
  });

  const siti = await prisma.user.create({
    data: {
      nama_lengkap: "Siti Rahmawati",
      email: "siti.rahma@email.id",
      password: customerPass,
      no_hp: "081722334455",
      role: "pelanggan",
    },
  });

  console.log("Membuat 6 objek wisata populer di Indonesia beserta kategori tiket...");

  const wisataList = await Promise.all([
    prisma.objekWisata.create({
      data: {
        nama_wisata: "Candi Borobudur",
        alamat_lokasi: "Jl. Badrawati, Borobudur, Magelang, Jawa Tengah",
        deskripsi:
          "Monumen Buddha terbesar di dunia yang dibangun pada abad ke-9 oleh Dinasti Syailendra. Menawarkan panorama matahari terbit yang memukau, relief sejarah berharga, serta kawasan taman arkeologi yang asri dan tertata rapi.",
        jam_buka: "06:30",
        jam_tutup: "17:00",
        hari_operasional: "Selasa - Minggu",
        hari_libur: "Senin (Zona Struktur Candi ditutup untuk konservasi)",
        kategori_wisata: "Budaya & Sejarah",
        gambar_url:
          "https://images.unsplash.com/photo-1596402184320-417e7178b2cd?auto=format&fit=crop&w=1200&q=80",
        fasilitas:
          "Pemandu Lokal, Sandal Upanat, Shuttle Listrik, Area Parkir Luas, Mushola, Pusat Kuliner, Toilet Bersih",
        status_aktif: true,
        kategoriTiket: {
          create: [
            {
              nama_kategori: "Dewasa Domestik (Pelataran)",
              harga_tiket: 50000,
              kapasitas_harian: 350,
              keterangan: "Akses kawasan taman & pelataran candi untuk WNI usia >= 10 tahun.",
            },
            {
              nama_kategori: "Anak-anak / Pelajar",
              harga_tiket: 25000,
              kapasitas_harian: 200,
              keterangan: "Usia 3–10 tahun atau rombongan pelajar dengan kartu identitas.",
            },
            {
              nama_kategori: "Naik Struktur Candi (Domestik)",
              harga_tiket: 120000,
              kapasitas_harian: 120,
              keterangan: "Termasuk sandal khusus Upanat dan pemandu resmi naik ke stupa.",
            },
            {
              nama_kategori: "Wisatawan Mancanegara",
              harga_tiket: 385000,
              kapasitas_harian: 150,
              keterangan: "Tiket masuk turis asing lengkap dengan audio guide & welcome drink.",
            },
          ],
        },
      },
      include: { kategoriTiket: true },
    }),
    prisma.objekWisata.create({
      data: {
        nama_wisata: "Taman Mini Indonesia Indah (TMII)",
        alamat_lokasi: "Jl. Raya Taman Mini, Cipayung, Jakarta Timur, DKI Jakarta",
        deskripsi:
          "Kawasan wisata budaya dan edukasi seluas 150 hektar yang merangkum kekayaan arsitektur, seni, adat istiadat, serta flora-fauna dari seluruh provinsi di Indonesia dalam konsep ruang terbuka hijau modern.",
        jam_buka: "06:00",
        jam_tutup: "20:00",
        hari_operasional: "Senin - Minggu",
        hari_libur: "",
        kategori_wisata: "Taman Rekreasi",
        gambar_url:
          "https://images.unsplash.com/photo-1555899434-94d1368aa7af?auto=format&fit=crop&w=1200&q=80",
        fasilitas:
          "Kereta Gantung, Shuttle Listrik Gratis, Anjungan Daerah, Museum Indonesia, Air Mancur Menari, Restoran",
        status_aktif: true,
        kategoriTiket: {
          create: [
            {
              nama_kategori: "Tiket Masuk Pintu Utama",
              harga_tiket: 35000,
              kapasitas_harian: 800,
              keterangan: "Akses masuk kawasan TMII dan seluruh anjungan provinsi.",
            },
            {
              nama_kategori: "Anak-anak (2–10 Tahun)",
              harga_tiket: 20000,
              kapasitas_harian: 400,
              keterangan: "Berlaku untuk anak usia 2 hingga 10 tahun.",
            },
            {
              nama_kategori: "Paket Terusan Museum & Kereta Gantung",
              harga_tiket: 115000,
              kapasitas_harian: 250,
              keterangan: "Tiket masuk + Kereta Gantung + Taman Burung + Museum IPTEK.",
            },
            {
              nama_kategori: "Wisatawan Mancanegara",
              harga_tiket: 75000,
              kapasitas_harian: 120,
              keterangan: "Tiket masuk kawasan untuk pemegang paspor asing.",
            },
          ],
        },
      },
      include: { kategoriTiket: true },
    }),
    prisma.objekWisata.create({
      data: {
        nama_wisata: "Kawah Putih Ciwidey",
        alamat_lokasi: "Jl. Raya Soreang - Ciwidey KM 25, Bandung, Jawa Barat",
        deskripsi:
          "Danau kawah vulkanik eksotis di ketinggian 2.434 mdpl dengan air berwarna putih kehijauan yang berubah mengikuti kadar belerang dan cahaya matahari, dikelilingi hutan pegunungan berkabut yang sejuk.",
        jam_buka: "07:00",
        jam_tutup: "17:00",
        hari_operasional: "Senin - Minggu",
        hari_libur: "",
        kategori_wisata: "Wisata Alam",
        gambar_url:
          "https://images.unsplash.com/photo-1588668214407-6ea9a6d8c272?auto=format&fit=crop&w=1200&q=80",
        fasilitas:
          "Angkutan Ontang-Anting, Skywalk Cantigi, Dermaga Ponton, Sunan Ibu Sunrise Point, Area Kuliner, Parkir",
        status_aktif: true,
        kategoriTiket: {
          create: [
            {
              nama_kategori: "Dewasa Domestik",
              harga_tiket: 32000,
              kapasitas_harian: 450,
              keterangan: "Tiket masuk kawasan wisata Kawah Putih untuk WNI.",
            },
            {
              nama_kategori: "Anak-anak / Pelajar",
              harga_tiket: 18000,
              kapasitas_harian: 250,
              keterangan: "Tarif khusus anak usia 3–12 tahun dan pelajar.",
            },
            {
              nama_kategori: "Paket Terusan + Ontang-Anting + Skywalk",
              harga_tiket: 85000,
              kapasitas_harian: 200,
              keterangan: "Termasuk shuttle PP menuju bibir kawah dan akses Skywalk Cantigi.",
            },
            {
              nama_kategori: "Wisatawan Mancanegara",
              harga_tiket: 90000,
              kapasitas_harian: 100,
              keterangan: "Tiket masuk kawasan Kawah Putih untuk wisatawan asing.",
            },
          ],
        },
      },
      include: { kategoriTiket: true },
    }),
    prisma.objekWisata.create({
      data: {
        nama_wisata: "Garuda Wisnu Kencana (GWK)",
        alamat_lokasi: "Jl. Raya Uluwatu, Ungasan, Kuta Selatan, Badung, Bali",
        deskripsi:
          "Taman budaya ikonik di selatan Bali dengan patung megah Garuda Wisnu Kencana setinggi 121 meter karya Nyoman Nuarta. Nikmati pertunjukan tari tradisional Bali setiap hari, galeri seni, dan panorama sunset Jimbaran.",
        jam_buka: "09:00",
        jam_tutup: "21:00",
        hari_operasional: "Senin - Minggu",
        hari_libur: "",
        kategori_wisata: "Budaya & Sejarah",
        gambar_url:
          "https://images.unsplash.com/photo-1537996194471-e657df975ab4?auto=format&fit=crop&w=1200&q=80",
        fasilitas:
          "Amphitheater Tari Kecak, Buggy Car, Galeri Museum, Restoran Jendela Bali, Toko Suvenir, Lift Patung",
        status_aktif: true,
        kategoriTiket: {
          create: [
            {
              nama_kategori: "Reguler Domestik",
              harga_tiket: 125000,
              kapasitas_harian: 400,
              keterangan: "Akses taman budaya, pertunjukan tari harian, dan Lotus Pond.",
            },
            {
              nama_kategori: "Anak-anak (Tinggi 100–130 cm)",
              harga_tiket: 95000,
              kapasitas_harian: 200,
              keterangan: "Berlaku untuk anak-anak dengan tinggi badan 100–130 cm.",
            },
            {
              nama_kategori: "GWK Ultimate (Top of Statue Tour)",
              harga_tiket: 300000,
              kapasitas_harian: 80,
              keterangan: "Akses lift naik ke lantai 23 di dalam tubuh Patung GWK + Buggy.",
            },
            {
              nama_kategori: "Wisatawan Mancanegara",
              harga_tiket: 185000,
              kapasitas_harian: 300,
              keterangan: "Tiket masuk taman budaya & pertunjukan Kecak untuk WNA.",
            },
          ],
        },
      },
      include: { kategoriTiket: true },
    }),
    prisma.objekWisata.create({
      data: {
        nama_wisata: "Taman Safari Indonesia Bogor",
        alamat_lokasi: "Jl. Kapten Harun Kabir No. 724, Cisarua, Bogor, Jawa Barat",
        deskripsi:
          "Lembaga konservasi satwa bertaraf internasional di kaki Gunung Gede Pangrango. Pengunjung dapat menjelajah Safari Journey melihat satwa bebas berkeliaran, menonton edukasi satwa, hingga bermain di wahana rekreasi keluarga.",
        jam_buka: "08:30",
        jam_tutup: "17:30",
        hari_operasional: "Senin - Minggu",
        hari_libur: "",
        kategori_wisata: "Edukasi & Satwa",
        gambar_url:
          "https://images.unsplash.com/photo-1516426122078-c23e76319801?auto=format&fit=crop&w=1200&q=80",
        fasilitas:
          "Safari Journey Bus, Istana Panda, Wahana Permainan, Pertunjukan Edukasi, Curug Jaksa, Food Court",
        status_aktif: true,
        kategoriTiket: {
          create: [
            {
              nama_kategori: "Dewasa Domestik (Reguler)",
              harga_tiket: 230000,
              kapasitas_harian: 500,
              keterangan: "Safari Journey, Istana Panda, 20+ wahana & presentasi satwa.",
            },
            {
              nama_kategori: "Anak-anak (1–5 Tahun)",
              harga_tiket: 175000,
              kapasitas_harian: 300,
              keterangan: "Berlaku untuk balita dan anak usia 1–5 tahun.",
            },
            {
              nama_kategori: "Paket Safari Malam / Terusan VIP",
              harga_tiket: 310000,
              kapasitas_harian: 120,
              keterangan: "Termasuk jalur prioritas Istana Panda dan voucher makan siang.",
            },
            {
              nama_kategori: "Wisatawan Mancanegara",
              harga_tiket: 400000,
              kapasitas_harian: 100,
              keterangan: "Full Safari Pass untuk wisatawan mancanegara.",
            },
          ],
        },
      },
      include: { kategoriTiket: true },
    }),
    prisma.objekWisata.create({
      data: {
        nama_wisata: "Taman Nasional Bromo Tengger Semeru",
        alamat_lokasi: "Cemoro Lawang, Ngadisari, Sukapura, Probolinggo, Jawa Timur",
        deskripsi:
          "Destinasi alam legendaris di Jawa Timur dengan kaldera lautan pasir luas, Kawah Bromo aktif, Bukit Teletubbies, dan titik pandang Penanjakan 1 yang menyajikan salah satu matahari terbit terbaik di Asia Tenggara.",
        jam_buka: "03:00",
        jam_tutup: "17:00",
        hari_operasional: "Senin - Minggu",
        hari_libur: "",
        kategori_wisata: "Wisata Alam",
        gambar_url:
          "https://images.unsplash.com/photo-1589308078059-be1415eab4c3?auto=format&fit=crop&w=1200&q=80",
        fasilitas:
          "Pos Pandang Penanjakan, Area Sewa Jeep 4x4, Jalur Pendakian Kawah, Toilet & Pos Kesehatan, Warung Hangat",
        status_aktif: true,
        kategoriTiket: {
          create: [
            {
              nama_kategori: "Wisatawan Nusantara (Hari Kerja / Libur)",
              harga_tiket: 54000,
              kapasitas_harian: 600,
              keterangan: "Tiket masuk kawasan TNBTS resmi per orang untuk WNI.",
            },
            {
              nama_kategori: "Pelajar / Mahasiswa Nusantara",
              harga_tiket: 35000,
              kapasitas_harian: 200,
              keterangan: "Wajib menunjukkan kartu pelajar atau KTM aktif di gerbang.",
            },
            {
              nama_kategori: "Paket Sunrise Jeep + Tiket Masuk (Per Orang)",
              harga_tiket: 275000,
              kapasitas_harian: 120,
              keterangan: "Sharing Jeep 4x4 ke Penanjakan, Kawah Bromo, Pasir Berbisik & Savana.",
            },
            {
              nama_kategori: "Wisatawan Mancanegara",
              harga_tiket: 255000,
              kapasitas_harian: 200,
              keterangan: "Tiket masuk kawasan konservasi TNBTS untuk turis asing.",
            },
          ],
        },
      },
      include: { kategoriTiket: true },
    }),
  ]);

  console.log(`Berhasil membuat ${wisataList.length} objek wisata.`);
  console.log("Membuat data transaksi, e-ticket, dan pengajuan refund...");

  const [borobudur, tmii, kawahPutih, gwk, safari, bromo] = wisataList;

  // Helper untuk membuat booking LUNAS + e-ticket
  async function createPaidBooking(params: {
    userId: number;
    kodeBooking: string;
    tglPemesananOffset: number;
    tglKunjunganOffset: number;
    metodeBayar: string;
    items: Array<{ idKategori: number; harga: number; qty: number }>;
    ticketStatus: "AKTIF" | "TERPAKAI" | "DIBATALKAN";
    petugasId?: number;
    kodeQrPrefix: string;
  }) {
    const subtotalSum = params.items.reduce(
      (acc, i) => acc + i.harga * i.qty,
      0
    );
    const biayaLayanan = 5000;
    const totalHarga = subtotalSum + biayaLayanan;
    const tglPemesanan = utcDateOffset(params.tglPemesananOffset);
    const tglKunjungan = utcDateOffset(params.tglKunjunganOffset);

    const booking = await prisma.pemesanan.create({
      data: {
        id_user: params.userId,
        kode_booking: params.kodeBooking,
        tgl_pemesanan: tglPemesanan,
        tgl_kunjungan: tglKunjungan,
        batas_bayar: new Date(tglPemesanan.getTime() + 60 * 60 * 1000),
        biaya_layanan: biayaLayanan,
        total_harga: totalHarga,
        status_pesanan:
          params.ticketStatus === "DIBATALKAN" ? "DIBATALKAN" : "LUNAS",
        pembayaran: {
          create: {
            metode_bayar: params.metodeBayar,
            nominal_bayar: totalHarga,
            waktu_bayar: new Date(tglPemesanan.getTime() + 8 * 60 * 1000),
            status_bayar:
              params.ticketStatus === "DIBATALKAN" ? "REFUNDED" : "LUNAS",
          },
        },
        detailPemesanan: {
          create: params.items.map((item) => ({
            id_kategori: item.idKategori,
            jumlah_tiket: item.qty,
            harga_satuan: item.harga,
            subtotal: item.harga * item.qty,
          })),
        },
      },
      include: { detailPemesanan: true },
    });

    let seq = 1;
    for (const detail of booking.detailPemesanan) {
      for (let i = 0; i < detail.jumlah_tiket; i++) {
        await prisma.eTicket.create({
          data: {
            id_detail: detail.id_detail,
            kode_qr: `${params.kodeQrPrefix}-${String(seq++).padStart(2, "0")}`,
            status_tiket: params.ticketStatus,
            waktu_validasi:
              params.ticketStatus === "TERPAKAI"
                ? new Date(tglKunjungan.getTime() + 9 * 60 * 60 * 1000)
                : null,
            id_petugas:
              params.ticketStatus === "TERPAKAI" ? params.petugasId ?? null : null,
          },
        });
      }
    }

    return booking;
  }

  // 1. Transaksi HARI INI (AKTIF) untuk akun demo pelanggan@wisata.id — siap uji scan QR di Gate!
  await createPaidBooking({
    userId: pelanggan.id_user,
    kodeBooking: "BKG-20260001",
    tglPemesananOffset: -1,
    tglKunjunganOffset: 0, // HARI INI
    metodeBayar: "QRIS",
    items: [
      {
        idKategori: borobudur.kategoriTiket[0].id_kategori,
        harga: borobudur.kategoriTiket[0].harga_tiket,
        qty: 2,
      },
      {
        idKategori: borobudur.kategoriTiket[1].id_kategori,
        harga: borobudur.kategoriTiket[1].harga_tiket,
        qty: 1,
      },
    ],
    ticketStatus: "AKTIF",
    kodeQrPrefix: "QR-BRB-TODAY",
  });

  // 2. Transaksi H+3 (AKTIF) untuk akun demo pelanggan@wisata.id — siap uji ajukan pembatalan (H-1 valid)!
  await createPaidBooking({
    userId: pelanggan.id_user,
    kodeBooking: "BKG-20260002",
    tglPemesananOffset: 0,
    tglKunjunganOffset: 3, // 3 hari lagi
    metodeBayar: "Virtual Account",
    items: [
      {
        idKategori: gwk.kategoriTiket[0].id_kategori,
        harga: gwk.kategoriTiket[0].harga_tiket,
        qty: 2,
      },
    ],
    ticketStatus: "AKTIF",
    kodeQrPrefix: "QR-GWK-NEXT3",
  });

  // 3. Transaksi MENUNGGU_BAYAR untuk pelanggan@wisata.id — siap uji checkout & countdown 60 menit!
  const now = new Date();
  const pendingSubtotal = kawahPutih.kategoriTiket[2].harga_tiket * 2;
  await prisma.pemesanan.create({
    data: {
      id_user: pelanggan.id_user,
      kode_booking: "BKG-20260003",
      tgl_pemesanan: now,
      tgl_kunjungan: utcDateOffset(2),
      batas_bayar: new Date(now.getTime() + 55 * 60 * 1000),
      biaya_layanan: 5000,
      total_harga: pendingSubtotal + 5000,
      status_pesanan: "MENUNGGU_BAYAR",
      pembayaran: {
        create: {
          metode_bayar: "E-Wallet",
          nominal_bayar: pendingSubtotal + 5000,
          status_bayar: "PENDING",
        },
      },
      detailPemesanan: {
        create: [
          {
            id_kategori: kawahPutih.kategoriTiket[2].id_kategori,
            jumlah_tiket: 2,
            harga_satuan: kawahPutih.kategoriTiket[2].harga_tiket,
            subtotal: pendingSubtotal,
          },
        ],
      },
    },
  });

  // 4. Transaksi masa lalu (TERPAKAI) selama 6 hari terakhir untuk grafik Dashboard & Laporan Admin
  await createPaidBooking({
    userId: budi.id_user,
    kodeBooking: "BKG-20260004",
    tglPemesananOffset: -6,
    tglKunjunganOffset: -5,
    metodeBayar: "Virtual Account",
    items: [
      {
        idKategori: safari.kategoriTiket[0].id_kategori,
        harga: safari.kategoriTiket[0].harga_tiket,
        qty: 3,
      },
      {
        idKategori: safari.kategoriTiket[1].id_kategori,
        harga: safari.kategoriTiket[1].harga_tiket,
        qty: 2,
      },
    ],
    ticketStatus: "TERPAKAI",
    petugasId: petugas.id_user,
    kodeQrPrefix: "QR-TSI-PAST5",
  });

  await createPaidBooking({
    userId: siti.id_user,
    kodeBooking: "BKG-20260005",
    tglPemesananOffset: -4,
    tglKunjunganOffset: -3,
    metodeBayar: "QRIS",
    items: [
      {
        idKategori: bromo.kategoriTiket[2].id_kategori,
        harga: bromo.kategoriTiket[2].harga_tiket,
        qty: 4,
      },
    ],
    ticketStatus: "TERPAKAI",
    petugasId: petugas.id_user,
    kodeQrPrefix: "QR-BRM-PAST3",
  });

  await createPaidBooking({
    userId: budi.id_user,
    kodeBooking: "BKG-20260006",
    tglPemesananOffset: -2,
    tglKunjunganOffset: -1,
    metodeBayar: "E-Wallet",
    items: [
      {
        idKategori: tmii.kategoriTiket[2].id_kategori,
        harga: tmii.kategoriTiket[2].harga_tiket,
        qty: 5,
      },
    ],
    ticketStatus: "TERPAKAI",
    petugasId: petugas.id_user,
    kodeQrPrefix: "QR-TMII-PAST1",
  });

  // 5. Transaksi HARI INI lainnya (sudah terpakai sebagian untuk riwayat scan di portal Gate)
  await createPaidBooking({
    userId: siti.id_user,
    kodeBooking: "BKG-20260007",
    tglPemesananOffset: -1,
    tglKunjunganOffset: 0,
    metodeBayar: "QRIS",
    items: [
      {
        idKategori: tmii.kategoriTiket[0].id_kategori,
        harga: tmii.kategoriTiket[0].harga_tiket,
        qty: 2,
      },
    ],
    ticketStatus: "TERPAKAI",
    petugasId: petugas.id_user,
    kodeQrPrefix: "QR-TMII-TODAY",
  });

  // 6. Transaksi LUNAS H+4 dengan pengajuan REFUND MENUNGGU (agar dashboard Admin ada notifikasi refund)
  const pendingRefundBooking = await createPaidBooking({
    userId: budi.id_user,
    kodeBooking: "BKG-20260008",
    tglPemesananOffset: -1,
    tglKunjunganOffset: 4,
    metodeBayar: "Virtual Account",
    items: [
      {
        idKategori: borobudur.kategoriTiket[2].id_kategori,
        harga: borobudur.kategoriTiket[2].harga_tiket,
        qty: 3,
      },
    ],
    ticketStatus: "AKTIF",
    kodeQrPrefix: "QR-BRB-RFDWAIT",
  });

  await prisma.pembatalanRefund.create({
    data: {
      id_pemesanan: pendingRefundBooking.id_pemesanan,
      alasan_batal: "Perubahan jadwal dinas mendadak di luar kota.",
      nominal_refund: Math.round(
        (pendingRefundBooking.total_harga - pendingRefundBooking.biaya_layanan) *
          0.9
      ),
      status_refund: "MENUNGGU",
      rekening_tujuan: "BCA 5421009821 a.n. Budi Santoso",
    },
  });

  // 7. Transaksi yang sudah REFUND DISETUJUI (untuk akurasi kolom refund di Laporan Penjualan)
  const approvedRefundBooking = await createPaidBooking({
    userId: siti.id_user,
    kodeBooking: "BKG-20260009",
    tglPemesananOffset: -5,
    tglKunjunganOffset: -2,
    metodeBayar: "QRIS",
    items: [
      {
        idKategori: kawahPutih.kategoriTiket[0].id_kategori,
        harga: kawahPutih.kategoriTiket[0].harga_tiket,
        qty: 4,
      },
    ],
    ticketStatus: "DIBATALKAN",
    kodeQrPrefix: "QR-KWP-RFDOK",
  });

  await prisma.pembatalanRefund.create({
    data: {
      id_pemesanan: approvedRefundBooking.id_pemesanan,
      alasan_batal: "Cuaca ekstrem / anggota keluarga sakit.",
      nominal_refund: Math.round(
        (approvedRefundBooking.total_harga -
          approvedRefundBooking.biaya_layanan) *
          0.9
      ),
      status_refund: "DISETUJUI",
      rekening_tujuan: "GoPay 081722334455 a.n. Siti Rahmawati",
      catatan_admin: "Disetujui oleh admin sesuai ketentuan H-1.",
    },
  });

  // 8. Transaksi HARI INI tambahan di Bromo agar okupansi kuota terlihat realistis
  await createPaidBooking({
    userId: budi.id_user,
    kodeBooking: "BKG-20260010",
    tglPemesananOffset: 0,
    tglKunjunganOffset: 0,
    metodeBayar: "QRIS",
    items: [
      {
        idKategori: bromo.kategoriTiket[0].id_kategori,
        harga: bromo.kategoriTiket[0].harga_tiket,
        qty: 6,
      },
    ],
    ticketStatus: "AKTIF",
    kodeQrPrefix: "QR-BRM-TODAY",
  });

  console.log("Seeding selesai!");
  console.log("Akun Demo:");
  console.log(`- Admin: ${admin.email} / admin123`);
  console.log(`- Petugas Gate: ${petugas.email} / petugas123`);
  console.log(`- Pelanggan: ${pelanggan.email} / pelanggan123`);
}

main()
  .catch((e) => {
    console.error("Error saat seeding:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
