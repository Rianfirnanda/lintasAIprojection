// Isi e-Form UAT: daftar skenario uji, pernyataan kemudahan pakai, dan perhitungannya.
// Dipisah dari tampilan (uat.js) supaya bisa diuji tanpa browser (tests_js/uat.test.mjs).

export const HASIL = [
  ["lulus", "Lulus"],
  ["sebagian", "Sebagian"],
  ["gagal", "Gagal"],
  ["tidak_diuji", "Tidak diuji"],
];

/** Skenario dari sudut pandang pengguna akhir. `halaman` mengarah ke halaman yang diuji. */
export const SKENARIO = [
  { id: "s01", judul: "Masuk dan melihat beranda sesuai peran", halaman: "masuk.html", label: "Masuk",
    langkah: "Masuk dengan akun Google, lalu lihat Beranda.", harapan: "Berhasil masuk, nama dan peran Anda tampil benar, dan Beranda sesuai tugas Anda." },
  { id: "s02", judul: "Membaca harga hari ini", halaman: "harga.html", label: "Harga",
    langkah: "Cari satu komoditas (mis. cabai rawit merah), lalu lihat harga dan perubahannya.", harapan: "Harga, satuan, tanggal, dan arah perubahan mudah dibaca tanpa penjelasan tambahan." },
  { id: "s03", judul: "Memahami ringkasan untuk rapat", halaman: "dasbor.html", label: "Dashboard",
    langkah: "Buka Dashboard, lalu temukan komoditas yang paling perlu dibahas minggu ini.", harapan: "Anda bisa menyebutkan tiga hal terpenting dalam waktu kurang dari dua menit." },
  { id: "s04", judul: "Menanggapi peringatan harga", halaman: "sinyal.html", label: "Peringatan",
    langkah: "Buka satu peringatan, baca alasannya, lalu catat tindak lanjut.", harapan: "Alasan peringatan jelas, dan catatan tindak lanjut berhasil disimpan." },
  { id: "s05", judul: "Membaca prakiraan harga 7, 14, dan 30 hari", halaman: "harga.html", label: "Harga",
    langkah: "Pilih satu komoditas, lalu lihat prakiraan dan rentang kemungkinannya.", harapan: "Prakiraan dan ketidakpastiannya dapat dipahami oleh orang non-teknis." },
  { id: "s06", judul: "Menyikapi rekomendasi kebijakan TPID", halaman: "kebijakan.html", label: "Kebijakan",
    langkah: "Baca satu rekomendasi langkah, setujui atau tolak, lalu catat kebijakan atau rapat.", harapan: "Rekomendasi dan dampaknya jelas, dan keputusan Anda tersimpan." },
  { id: "s07", judul: "Membuka dan mengunduh laporan", halaman: "laporan.html", label: "Laporan",
    langkah: "Buka laporan mingguan atau bulanan, lalu unduh atau cetak.", harapan: "Laporan lengkap, angkanya sesuai, dan hasil unduhan rapi." },
  { id: "s08", judul: "Memeriksa capaian target kinerja", halaman: "kinerja.html", label: "Capaian",
    langkah: "Buka Capaian dan temukan target yang belum tercapai.", harapan: "Status tiap target dan buktinya mudah dipahami." },
  { id: "s09", judul: "Menilai akurasi prakiraan", halaman: "model.html", label: "Akurasi",
    langkah: "Buka Akurasi dan baca seberapa tepat prakiraan sistem.", harapan: "Anda dapat menjelaskan tingkat kepercayaan prakiraan kepada rekan kerja." },
  { id: "s10", judul: "Membaca berita harga lokal", halaman: "berita.html", label: "Berita Lokal",
    langkah: "Buka Berita Lokal, lalu baca satu kabar dan kaitannya dengan harga.", harapan: "Berita relevan, tanggal dan sumbernya jelas." },
  { id: "s11", judul: "Mencari halaman atau komoditas dengan cepat", halaman: "index.html", label: "Beranda",
    langkah: "Tekan Ctrl+K (atau tombol Cari), ketik nama komoditas atau halaman, lalu buka hasilnya.", harapan: "Hasil pencarian tepat dan membuka halaman yang dimaksud." },
  { id: "s12", judul: "Memakai di ponsel dan mengganti tema", halaman: "index.html", label: "Beranda",
    langkah: "Buka dari ponsel, pakai menu bawah, lalu ganti tema gelap atau terang.", harapan: "Tampilan rapi tanpa geser samping, tombol mudah ditekan, tema berganti baik." },
  { id: "s13", judul: "Bertanya kepada Tanya Takar", halaman: "index.html", label: "Beranda",
    langkah: "Ajukan satu pertanyaan tentang harga, mis. \"Kenapa harga cabai naik?\".", harapan: "Jawaban relevan, bahasanya mudah, dan sumbernya jelas." },
  { id: "s14", judul: "Memahami istilah di Kamus Data", halaman: "kamus.html", label: "Kamus",
    langkah: "Cari satu istilah yang belum Anda kenal.", harapan: "Arti istilah jelas dan memakai bahasa sehari-hari." },
];

/** Pernyataan kemudahan pakai (System Usability Scale, versi bahasa Indonesia). Bernomor ganjil positif, genap negatif. */
export const SUS = [
  { id: "sus1", teks: "Saya ingin memakai sistem ini secara rutin." },
  { id: "sus2", teks: "Saya merasa sistem ini terlalu rumit." },
  { id: "sus3", teks: "Saya merasa sistem ini mudah dipakai." },
  { id: "sus4", teks: "Saya butuh bantuan orang teknis untuk bisa memakai sistem ini." },
  { id: "sus5", teks: "Saya merasa fitur-fitur dalam sistem ini tersusun dengan baik." },
  { id: "sus6", teks: "Saya merasa ada terlalu banyak hal yang tidak konsisten di sistem ini." },
  { id: "sus7", teks: "Saya kira kebanyakan orang akan cepat belajar memakai sistem ini." },
  { id: "sus8", teks: "Saya merasa sistem ini membingungkan." },
  { id: "sus9", teks: "Saya merasa percaya diri saat memakai sistem ini." },
  { id: "sus10", teks: "Saya harus belajar banyak hal dulu sebelum bisa memakai sistem ini." },
];

/** Penilaian per aspek (1 sampai 5). */
export const ASPEK = [
  { id: "asp_bahasa", teks: "Bahasa dan istilah mudah dimengerti." },
  { id: "asp_tampilan", teks: "Tampilan nyaman dilihat dan rapi, juga di ponsel." },
  { id: "asp_kecepatan", teks: "Halaman terbuka dengan cepat." },
];

export const KESIMPULAN = ["layak", "layak_dengan_catatan", "belum_layak"];
export const TEKS_KESIMPULAN = { layak: "Layak dipakai", layak_dengan_catatan: "Layak dengan catatan", belum_layak: "Belum layak" };

/** Skor SUS 0 sampai 100; null bila ada pernyataan yang belum dijawab. */
export function skorSUS(skor) {
  let jumlah = 0;
  for (let i = 0; i < SUS.length; i++) {
    const r = Number(skor?.[SUS[i].id]);
    if (!Number.isInteger(r) || r < 1 || r > 5) return null;
    jumlah += i % 2 === 0 ? r - 1 : 5 - r;
  }
  return Math.round(jumlah * 2.5 * 10) / 10;
}

/** Sebutan skor: baik (>= 68, rata-rata SUS), cukup (>= 50), selain itu kurang. */
export function sebutanSkor(nilai) {
  if (nilai == null) return "";
  return nilai >= 68 ? "baik" : nilai >= 50 ? "cukup" : "kurang";
}

/** Jumlah skenario yang sudah dipilih hasilnya. */
export function jumlahDiisi(skenario) {
  return SKENARIO.filter((s) => HASIL.some(([k]) => k === skenario?.[s.id]?.hasil)).length;
}

/** Daftar hal yang masih kurang sebelum boleh dikirim. Kosong berarti siap. */
export function periksa(h) {
  const m = [];
  if (!String(h.penguji || "").trim()) m.push("Isi nama lengkap penguji.");
  if (!/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(h.tanggal_uji || "")) m.push("Isi tanggal uji.");
  const diisi = jumlahDiisi(h.skenario);
  if (diisi === 0) m.push("Pilih hasil untuk minimal satu skenario.");
  if (skorSUS(h.skor) === null) m.push("Jawab semua 10 pernyataan kemudahan pakai.");
  if (!KESIMPULAN.includes(h.kesimpulan)) m.push("Pilih kesimpulan: layak, layak dengan catatan, atau belum layak.");
  if ((h.kesimpulan === "belum_layak" || h.kesimpulan === "layak_dengan_catatan") && !String(h.kendala || "").trim() && !String(h.saran || "").trim()) {
    m.push("Tuliskan kendala atau saran untuk kesimpulan yang Anda pilih.");
  }
  return m;
}

/** ID unik untuk satu kiriman; aman dikirim ulang karena dipakai sebagai ID dokumen. */
export function buatId(uid = "") {
  const acak = globalThis.crypto?.randomUUID?.() || `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
  return `uat-${String(uid).slice(0, 8)}-${acak}`.slice(0, 80);
}

/** Salinan CSV: satu baris per skenario ditambah ringkasan. */
export function barisCSV(h) {
  const skor = skorSUS(h.skor);
  const dasar = {
    id: h.id_klien, penguji: h.penguji, instansi: h.instansi, jabatan: h.jabatan, peran_uji: h.peran_uji, tanggal_uji: h.tanggal_uji,
    perangkat: h.perangkat, peramban: h.peramban, skor_kemudahan: skor ?? "", nps: h.nps ?? "", kesimpulan: h.kesimpulan || "",
  };
  const baris = SKENARIO.map((s) => ({ ...dasar, jenis: "skenario", kode: s.id, butir: s.judul, nilai: h.skenario?.[s.id]?.hasil || "", catatan: h.skenario?.[s.id]?.catatan || "" }));
  SUS.concat(ASPEK).forEach((b) => baris.push({ ...dasar, jenis: "nilai", kode: b.id, butir: b.teks, nilai: h.skor?.[b.id] ?? "", catatan: "" }));
  baris.push({ ...dasar, jenis: "kendala", kode: "kendala", butir: "Kendala yang dialami", nilai: "", catatan: h.kendala || "" });
  baris.push({ ...dasar, jenis: "saran", kode: "saran", butir: "Saran perbaikan", nilai: "", catatan: h.saran || "" });
  return baris;
}

export const KOLOM_CSV = ["id", "penguji", "instansi", "jabatan", "peran_uji", "tanggal_uji", "perangkat", "peramban", "skor_kemudahan", "nps",
  "kesimpulan", "jenis", "kode", "butir", "nilai", "catatan"];
