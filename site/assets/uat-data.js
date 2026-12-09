// Isi e-Form UAT: daftar skenario uji, pernyataan kemudahan pakai (skala 1–10), dan perhitungannya.
// Dipisah dari tampilan (uat.js) supaya bisa diuji tanpa browser (tests_js/uat.test.mjs).
import { halamanPeran } from "./akses.js";

export const HASIL = [
  ["lulus", "Lulus"],
  ["sebagian", "Sebagian"],
  ["gagal", "Gagal"],
  ["tidak_diuji", "Tidak diuji"],
];

export const SKALA_MAKS = 10;

/** Skenario dari sudut pandang pengguna akhir. `halaman` mengarah ke halaman yang diuji dan dipakai untuk menyaring per peran. */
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
  { id: "s15", judul: "Mencatat harga harian di pasar", halaman: "input.html", label: "Catat Harga",
    langkah: "Buka Catat Harga, pilih pasar, isi harga satu komoditas, lalu simpan atau kirim.", harapan: "Formulir mudah diisi di ponsel, dan data tersimpan aman meski sinyal lemah." },
  { id: "s16", judul: "Memeriksa dan memvalidasi mutu data", halaman: "kualitas.html", label: "Cek Data",
    langkah: "Buka Cek Data, periksa antrean observasi atau unggah berkas, lalu simpan keputusan.", harapan: "Temuan anomali jelas dan keputusan terima/tolak tersimpan dengan benar." },
  { id: "s17", judul: "Memantau asal data dan AI Data Finder", halaman: "sumber.html", label: "Sumber",
    langkah: "Buka Sumber, lihat status sumber data serta kandidat sumber baru.", harapan: "Status pembaruan sumber jelas dan mudah dinilai." },
  { id: "s18", judul: "Mengelola akun, peran, dan hak akses", halaman: "pengguna.html", label: "Pengguna",
    langkah: "Buka Pengguna, lihat daftar akun serta matriks hak akses per peran.", harapan: "Peran, status akun, dan hak akses mudah diatur serta dipantau." },
  { id: "s19", judul: "Mengatur sistem dan menjalankan pembaruan", halaman: "pengaturan.html", label: "Pengaturan",
    langkah: "Buka Pengaturan, tinjau tab konfigurasi dan status sambungan sistem.", harapan: "Pengaturan tertata rapi dan tombol pembaruan mudah ditemukan." },
];

/** Skenario uji yang sesuai dengan hak akses peran terpilih (mengacu pada akses.js). */
export function skenarioUntukPeran(peran) {
  const boleh = halamanPeran(peran, null);
  return SKENARIO.filter((s) => boleh.has(s.halaman));
}

/** 10 pernyataan kemudahan pakai (semua bernada positif, skala 1–10; semakin besar semakin baik). */
export const SUS = [
  { id: "sus1", teks: "Saya ingin memakai sistem ini secara rutin untuk mendukung pekerjaan saya." },
  { id: "sus2", teks: "Alur dan struktur sistem ini terasa sederhana serta tidak rumit." },
  { id: "sus3", teks: "Saya merasa sistem ini mudah dipakai." },
  { id: "sus4", teks: "Saya dapat memakai sistem ini secara mandiri tanpa bantuan orang teknis." },
  { id: "sus5", teks: "Fitur-fitur dalam sistem ini tersusun dengan baik dan saling terhubung." },
  { id: "sus6", teks: "Tampilan dan istilah di berbagai halaman terasa konsisten." },
  { id: "sus7", teks: "Saya yakin kebanyakan orang akan cepat belajar memakai sistem ini." },
  { id: "sus8", teks: "Navigasi dan penyajian informasi di sistem ini jelas, tidak membingungkan." },
  { id: "sus9", teks: "Saya merasa percaya diri saat memakai sistem ini." },
  { id: "sus10", teks: "Saya bisa langsung memakai sistem ini tanpa perlu banyak pelatihan sebelumnya." },
];

/** Penilaian per aspek (skala 1–10). */
export const ASPEK = [
  { id: "asp_bahasa", teks: "Bahasa dan istilah mudah dimengerti." },
  { id: "asp_tampilan", teks: "Tampilan nyaman dilihat dan rapi, juga di ponsel." },
  { id: "asp_kecepatan", teks: "Halaman terbuka dengan cepat." },
];

export const KESIMPULAN = ["layak", "layak_dengan_catatan", "belum_layak"];
export const TEKS_KESIMPULAN = { layak: "Layak dipakai", layak_dengan_catatan: "Layak dengan catatan", belum_layak: "Belum layak" };

/** Skor kemudahan pakai 10 sampai 100 (jumlah langsung dari 10 pernyataan positif skala 1–10); null bila belum lengkap. */
export function skorSUS(skor) {
  let jumlah = 0;
  for (const b of SUS) {
    const r = Number(skor?.[b.id]);
    if (!Number.isInteger(r) || r < 1 || r > SKALA_MAKS) return null;
    jumlah += r;
  }
  return jumlah;
}

/** Sebutan skor (rentang 10–100): baik (>= 70), cukup (>= 50), selain itu kurang. */
export function sebutanSkor(nilai) {
  if (nilai == null) return "";
  return nilai >= 70 ? "baik" : nilai >= 50 ? "cukup" : "kurang";
}

/** Jumlah skenario yang sudah dipilih hasilnya dari daftar skenario aktif. */
export function jumlahDiisi(skenario, daftar = SKENARIO) {
  return daftar.filter((s) => HASIL.some(([k]) => k === skenario?.[s.id]?.hasil)).length;
}

/** Daftar hal yang masih kurang sebelum boleh dikirim. Kosong berarti siap. */
export function periksa(h, daftar = h.peran_uji ? skenarioUntukPeran(h.peran_uji) : SKENARIO) {
  const m = [];
  if (!String(h.penguji || "").trim()) m.push("Isi nama lengkap penguji.");
  if (!/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(h.tanggal_uji || "")) m.push("Isi tanggal uji.");
  const diisi = jumlahDiisi(h.skenario, daftar);
  if (diisi === 0) m.push("Pilih hasil untuk minimal satu skenario.");
  if (skorSUS(h.skor) === null) m.push("Jawab semua 10 pernyataan kemudahan pakai (skala 1–10).");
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

/** Salinan CSV: satu baris per skenario sesuai peran ditambah nilai, kendala, dan saran. */
export function barisCSV(h) {
  const skor = skorSUS(h.skor);
  const daftar = h.peran_uji ? skenarioUntukPeran(h.peran_uji) : SKENARIO;
  const dasar = {
    id: h.id_klien, penguji: h.penguji, instansi: h.instansi, jabatan: h.jabatan, peran_uji: h.peran_uji, tanggal_uji: h.tanggal_uji,
    perangkat: h.perangkat, peramban: h.peramban, skor_kemudahan: skor ?? "", nps: h.nps ?? "", kesimpulan: h.kesimpulan || "",
  };
  const baris = daftar.map((s) => ({ ...dasar, jenis: "skenario", kode: s.id, butir: s.judul, nilai: h.skenario?.[s.id]?.hasil || "", catatan: h.skenario?.[s.id]?.catatan || "" }));
  SUS.concat(ASPEK).forEach((b) => baris.push({ ...dasar, jenis: "nilai", kode: b.id, butir: b.teks, nilai: h.skor?.[b.id] ?? "", catatan: "" }));
  baris.push({ ...dasar, jenis: "kendala", kode: "kendala", butir: "Kendala yang dialami", nilai: "", catatan: h.kendala || "" });
  baris.push({ ...dasar, jenis: "saran", kode: "saran", butir: "Saran perbaikan", nilai: "", catatan: h.saran || "" });
  return baris;
}

export const KOLOM_CSV = ["id", "penguji", "instansi", "jabatan", "peran_uji", "tanggal_uji", "perangkat", "peramban", "skor_kemudahan", "nps",
  "kesimpulan", "jenis", "kode", "butir", "nilai", "catatan"];

/**
 * Ringkasan rekap seluruh kiriman UAT untuk panel Administrator:
 * total responden, sebaran per peran, rata-rata skor kemudahan pakai, dan persentase kelayakan.
 */
export function ringkasRekapUat(daftar) {
  const list = Array.isArray(daftar) ? daftar : [];
  const perPeran = {};
  const skorValid = [];
  let layak = 0;
  let layakCatatan = 0;
  let belumLayak = 0;
  for (const d of list) {
    const p = d?.peran_uji || "lainnya";
    perPeran[p] = (perPeran[p] || 0) + 1;
    const s = skorSUS(d?.skor);
    if (s != null) skorValid.push(s);
    if (d?.kesimpulan === "layak") layak += 1;
    else if (d?.kesimpulan === "layak_dengan_catatan") layakCatatan += 1;
    else if (d?.kesimpulan === "belum_layak") belumLayak += 1;
  }
  const total = list.length;
  const rataSkor = skorValid.length ? Math.round((skorValid.reduce((a, b) => a + b, 0) / skorValid.length) * 10) / 10 : null;
  const persenLayak = total ? Math.round(((layak + layakCatatan) / total) * 1000) / 10 : null;
  const persenLayakPenuh = total ? Math.round((layak / total) * 1000) / 10 : null;
  return { total, perPeran, rataSkor, layak, layakCatatan, belumLayak, persenLayak, persenLayakPenuh };
}

export const KOLOM_REKAP_CSV = [
  "waktu", "id", "penguji", "instansi", "jabatan", "peran_uji", "kontak", "tanggal_uji", "perangkat", "browser",
  "lulus", "sebagian", "gagal", "tidak_diuji", "skor_kemudahan", "nps", "kesimpulan", "kendala", "saran",
];

/** Ubah daftar seluruh responden UAT menjadi baris CSV rekap (1 baris per responden). */
export function barisRekapCSV(daftar) {
  return (Array.isArray(daftar) ? daftar : []).map((d) => {
    const skn = Object.values(d?.skenario || {});
    const hitung = (h) => skn.filter((x) => x?.hasil === h).length;
    const waktu = d?.diterima instanceof Date ? d.diterima.toISOString() : (d?.diterima || d?.tanggal_uji || "");
    return {
      waktu, id: d?.id_klien || d?.id || "", penguji: d?.penguji || "", instansi: d?.instansi || "",
      jabatan: d?.jabatan || "", peran_uji: d?.peran_uji || "", kontak: d?.kontak || "",
      tanggal_uji: d?.tanggal_uji || "", perangkat: d?.perangkat || "", browser: d?.peramban || "",
      lulus: hitung("lulus"), sebagian: hitung("sebagian"), gagal: hitung("gagal"), tidak_diuji: hitung("tidak_diuji"),
      skor_kemudahan: skorSUS(d?.skor) ?? "", nps: d?.nps ?? "", kesimpulan: d?.kesimpulan || "",
      kendala: d?.kendala || "", saran: d?.saran || "",
    };
  });
}
