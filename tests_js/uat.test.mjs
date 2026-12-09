import test from "node:test";
import assert from "node:assert/strict";
import { SKENARIO, SUS, skenarioUntukPeran, skorSUS, sebutanSkor, jumlahDiisi, periksa, buatId, barisCSV, ringkasRekapUat, barisRekapCSV, KOLOM_REKAP_CSV } from "../site/assets/uat-data.js";
import { PERAN, HALAMAN_UAT, halamanPeran, menuPeran, bolehAkses } from "../site/assets/akses.js";

const jawab = (fn) => Object.fromEntries(SUS.map((b, i) => [b.id, fn(i)]));
const lengkap = () => ({
  penguji: "Penguji Uji", peran_uji: "tpid", tanggal_uji: "2026-12-09", skenario: { s01: { hasil: "lulus", catatan: "" } },
  skor: jawab(() => 10), kesimpulan: "layak", kendala: "", saran: "",
});

test("skor kemudahan pakai (skala 1–10 positif): semua 10 -> 100, semua 1 -> 10, semua 5 -> 50", () => {
  assert.equal(skorSUS(jawab(() => 10)), 100);
  assert.equal(skorSUS(jawab(() => 1)), 10);
  assert.equal(skorSUS(jawab(() => 5)), 50);
  assert.equal(skorSUS(jawab((i) => i + 1)), 55);
  assert.equal(skorSUS({ sus1: 10 }), null);
  assert.equal(skorSUS(jawab(() => 0)), null);
  assert.equal(skorSUS(jawab(() => 11)), null);
});

test("sebutan skor", () => {
  assert.equal(sebutanSkor(80), "baik");
  assert.equal(sebutanSkor(70), "baik");
  assert.equal(sebutanSkor(55), "cukup");
  assert.equal(sebutanSkor(35), "kurang");
  assert.equal(sebutanSkor(null), "");
});

test("skenario uji otomatis difilter sesuai hak akses tiap peran di akses.js", () => {
  for (const peran of Object.keys(PERAN)) {
    const daftar = skenarioUntukPeran(peran);
    const boleh = halamanPeran(peran, null);
    assert.ok(daftar.length > 0, `${peran} harus memiliki minimal satu skenario`);
    for (const s of daftar) assert.ok(boleh.has(s.halaman), `${peran} tidak boleh melihat skenario ${s.id} (${s.halaman})`);
  }
  assert.ok(skenarioUntukPeran("petugas").some((s) => s.halaman === "input.html"));
  assert.ok(!skenarioUntukPeran("petugas").some((s) => s.halaman === "pengaturan.html"));
  assert.ok(skenarioUntukPeran("operator").some((s) => s.halaman === "kualitas.html"));
  assert.ok(!skenarioUntukPeran("masyarakat").some((s) => s.halaman === "dasbor.html"));
  assert.ok(skenarioUntukPeran("tpid").some((s) => s.halaman === "kebijakan.html"));
  assert.ok(!skenarioUntukPeran("tpid").some((s) => s.halaman === "pengguna.html"));
  assert.equal(skenarioUntukPeran("admin").length, SKENARIO.length);
});

test("skenario punya ID unik dan tidak melebihi batas aturan Firestore (30)", () => {
  const id = SKENARIO.map((s) => s.id);
  assert.equal(new Set(id).size, id.length);
  assert.ok(id.length <= 30 && id.every((x) => x.length <= 20));
  assert.ok(SUS.length + 3 <= 15, "skor + aspek tidak boleh lebih dari 15 butir");
});

test("pemeriksaan sebelum kirim", () => {
  assert.deepEqual(periksa(lengkap()), []);
  assert.equal(jumlahDiisi(lengkap().skenario), 1);
  assert.ok(periksa({ ...lengkap(), penguji: " " }).length);
  assert.ok(periksa({ ...lengkap(), skenario: {} }).length);
  assert.ok(periksa({ ...lengkap(), skor: {} }).length);
  assert.ok(periksa({ ...lengkap(), kesimpulan: "" }).length);
  assert.ok(periksa({ ...lengkap(), kesimpulan: "belum_layak" }).length, "belum layak wajib bercatatan");
  assert.deepEqual(periksa({ ...lengkap(), kesimpulan: "belum_layak", kendala: "Tombol unduh hilang" }), []);
});

test("ID kiriman unik dan muat di ID dokumen (80)", () => {
  const a = buatId("abcdefghijkl");
  assert.notEqual(a, buatId("abcdefghijkl"));
  assert.ok(a.length <= 80);
});

test("salinan CSV memuat skenario sesuai peran, nilai skala 1–10, kendala, dan saran", () => {
  const baris = barisCSV({ ...lengkap(), id_klien: "x", kendala: "k", saran: "s" });
  assert.equal(baris.filter((b) => b.jenis === "skenario").length, skenarioUntukPeran("tpid").length);
  assert.equal(baris.filter((b) => b.jenis === "nilai").length, SUS.length + 3);
  assert.equal(baris[0].skor_kemudahan, 100);
  assert.ok(baris.some((b) => b.jenis === "kendala" && b.catatan === "k"));
});

test("e-Form UAT terbuka untuk semua peran, bukan halaman khusus admin", () => {
  for (const peran of Object.keys(PERAN)) assert.ok(bolehAkses(peran, HALAMAN_UAT, null), `${peran} harus boleh membuka ${HALAMAN_UAT}`);
  assert.ok(bolehAkses("tpid", HALAMAN_UAT, ["harga.html"]), "izin halaman pribadi tidak boleh menutup e-Form UAT");
  assert.ok(!bolehAkses("tpid", "pengaturan.html", null), "halaman admin tetap tertutup");
});

test("menu navigasi: e-Form UAT muncul di semua peran (dropdown Laporan atau tautan langsung)", async () => {
  const fs = await import("node:fs");
  const appSrc = fs.readFileSync(new URL("../site/assets/app.js", import.meta.url), "utf8");
  assert.match(appSrc, /label: "Laporan", isi: \["laporan\.html", "kebijakan\.html", "kinerja\.html", "model\.html", "uat\.html"\]/);
  assert.match(appSrc, /"uat\.html": "User Acceptance Testing · Uji coba dari sisi pengguna"/);

  const isiLaporan = ["laporan.html", "kebijakan.html", "kinerja.html", "model.html", "uat.html"];
  const grupLaporan = (peran, izin = null) => {
    const { utama, lainnya } = menuPeran(peran, izin);
    const boleh = new Set([...utama, ...lainnya].map((m) => m.href));
    return isiLaporan.filter((h) => boleh.has(h));
  };

  // Peran dengan dropdown Laporan: admin, analis, tpid, dan masyarakat (memuat Laporan + e-Form UAT)
  for (const peran of ["admin", "analis", "tpid", "masyarakat"]) {
    const isi = grupLaporan(peran);
    assert.ok(isi.length >= 2 && isi.includes("uat.html"), `${peran} harus menampilkan dropdown Laporan berisi uat.html`);
  }
  // Peran tanpa menu Laporan lain (petugas, operator): grup berisi 1 item (uat.html) -> tautan langsung di navbar
  for (const peran of ["petugas", "operator"]) {
    assert.deepEqual(grupLaporan(peran), ["uat.html"], `${peran} harus menampilkan tautan langsung e-Form UAT di navbar`);
  }
  // Bahkan dengan izin pribadi terbatas (tersimpan di Firestore), e-Form UAT tetap tampil di navbar untuk semua 6 peran
  for (const peran of Object.keys(PERAN)) {
    const isi = grupLaporan(peran, ["harga.html"]);
    assert.ok(isi.includes("uat.html"), `${peran} dengan izin terbatas harus tetap menampilkan uat.html`);
    const isiKosong = grupLaporan(peran, []);
    assert.ok(isiKosong.includes("uat.html"), `${peran} dengan izin kosong harus tetap menampilkan uat.html`);
  }
});

test("halaman uat.html memuat kepanjangan UAT, label akrab, skala 1–10 responsif, kiriman 1–10, dan panel rekap khusus admin", async () => {
  const fs = await import("node:fs");
  const html = fs.readFileSync(new URL("../site/uat.html", import.meta.url), "utf8");
  const js = fs.readFileSync(new URL("../site/assets/uat.js", import.meta.url), "utf8");
  const css = fs.readFileSync(new URL("../site/assets/uat.css", import.meta.url), "utf8");
  const kiriman = fs.readFileSync(new URL("../site/assets/kiriman.js", import.meta.url), "utf8");
  const rules = fs.readFileSync(new URL("../firestore.rules", import.meta.url), "utf8");
  assert.match(html, /<title>e-Form UAT \(User Acceptance Testing\)/);
  assert.match(html, /<h1>e-Form UAT \(User Acceptance Testing\)<\/h1>/);
  assert.match(html, /Kontak \(Email atau WhatsApp\)/);
  assert.match(html, /<label>Browser<input/);
  assert.doesNotMatch(html, /surel|Peramban/);
  assert.match(html, /<b>10<\/b> = sangat setuju/);
  assert.match(html, /id="u-rekap"[^>]*hidden/);
  assert.match(html, /<h2 id="j-rekap">Rekap Hasil e-Form UAT<\/h2>/);
  assert.doesNotMatch(html, /Khusus Administrator/);
  assert.match(html, /<p id="u-rekap-ket">Menampilkan seluruh kiriman responden\.<\/p>/);
  assert.doesNotMatch(js, /dari Firestore \(/);
  assert.match(html, /<th>Aksi<\/th>/);
  assert.match(html, /Unduh Rekap Semua \(CSV\)/);
  assert.match(js, /const adalahAdmin = peranAktif\(\) === "admin"/);
  assert.match(js, /panelRekap\?\.remove\(\)/);
  assert.match(js, /data-hapus-uat=/);
  assert.match(js, /hapusUatAdmin/);
  assert.match(css, /grid-template-columns:\s*repeat\(5,/);
  assert.match(kiriman, /Math\.min\(10,/);
  assert.match(kiriman, /export async function pantauUatAdmin/);
  assert.match(kiriman, /export async function hapusUatAdmin/);
  assert.match(rules, /match \/lbp_uat\/\{id\}\s*\{\s*allow read: if \(masuk\(\) && resource\.data\.oleh_uid == request\.auth\.uid\) \|\| adminAktif\(\);/);
  assert.match(rules, /match \/lbp_uat\/\{id\}[\s\S]*?allow update: if false;\s*allow delete: if adminAktif\(\);/);
  assert.doesNotMatch(html, /uat-status/);
  assert.doesNotMatch(js, /uat-status|Tersambung ke Firestore/);
  assert.doesNotMatch(css, /\.uat-status/);
});

test("ringkasRekapUat dan barisRekapCSV menghitung ringkasan dan ekspor seluruh responden", () => {
  const kosong = ringkasRekapUat([]);
  assert.equal(kosong.total, 0);
  assert.equal(kosong.rataSkor, null);
  assert.equal(kosong.persenLayak, null);

  const data = [
    { ...lengkap(), id_klien: "u1", peran_uji: "tpid", skor: jawab(() => 9), kesimpulan: "layak", skenario: { s01: { hasil: "lulus" }, s02: { hasil: "gagal" } }, peramban: "Chrome 130", kendala: "lambat", saran: "percepat" },
    { ...lengkap(), id_klien: "u2", peran_uji: "petugas", skor: jawab(() => 7), kesimpulan: "layak_dengan_catatan", skenario: { s01: { hasil: "sebagian" } }, peramban: "Safari 18" },
    { ...lengkap(), id_klien: "u3", peran_uji: "tpid", skor: jawab(() => 5), kesimpulan: "belum_layak", skenario: {} },
  ];
  const r = ringkasRekapUat(data);
  assert.equal(r.total, 3);
  assert.equal(r.perPeran.tpid, 2);
  assert.equal(r.perPeran.petugas, 1);
  assert.equal(r.rataSkor, 70);
  assert.equal(r.layak, 1);
  assert.equal(r.layakCatatan, 1);
  assert.equal(r.belumLayak, 1);
  assert.equal(r.persenLayak, 66.7);
  assert.equal(r.persenLayakPenuh, 33.3);

  const csv = barisRekapCSV(data);
  assert.equal(csv.length, 3);
  assert.equal(csv[0].skor_kemudahan, 90);
  assert.equal(csv[0].lulus, 1);
  assert.equal(csv[0].gagal, 1);
  assert.equal(csv[0].browser, "Chrome 130");
  assert.ok(KOLOM_REKAP_CSV.includes("browser") && KOLOM_REKAP_CSV.includes("skor_kemudahan"));
});
