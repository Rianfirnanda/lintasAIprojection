import test from "node:test";
import assert from "node:assert/strict";
import { SKENARIO, SUS, skorSUS, sebutanSkor, jumlahDiisi, periksa, buatId, barisCSV } from "../site/assets/uat-data.js";
import { PERAN, HALAMAN_UAT, menuPeran, bolehAkses } from "../site/assets/akses.js";

const jawab = (fn) => Object.fromEntries(SUS.map((b, i) => [b.id, fn(i)]));
const lengkap = () => ({
  penguji: "Penguji Uji", tanggal_uji: "2026-12-09", skenario: { s01: { hasil: "lulus", catatan: "" } },
  skor: jawab((i) => (i % 2 === 0 ? 5 : 1)), kesimpulan: "layak", kendala: "", saran: "",
});

test("skor kemudahan pakai: jawaban terbaik 100, terburuk 0, tengah 50", () => {
  assert.equal(skorSUS(jawab((i) => (i % 2 === 0 ? 5 : 1))), 100);
  assert.equal(skorSUS(jawab((i) => (i % 2 === 0 ? 1 : 5))), 0);
  assert.equal(skorSUS(jawab(() => 3)), 50);
  assert.equal(skorSUS({ sus1: 5 }), null);
  assert.equal(skorSUS(jawab(() => 6)), null);
});

test("sebutan skor", () => {
  assert.equal(sebutanSkor(80), "baik");
  assert.equal(sebutanSkor(55), "cukup");
  assert.equal(sebutanSkor(20), "kurang");
  assert.equal(sebutanSkor(null), "");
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

test("salinan CSV memuat semua skenario, nilai, kendala, dan saran", () => {
  const baris = barisCSV({ ...lengkap(), id_klien: "x", kendala: "k", saran: "s" });
  assert.equal(baris.filter((b) => b.jenis === "skenario").length, SKENARIO.length);
  assert.equal(baris.filter((b) => b.jenis === "nilai").length, SUS.length + 3);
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

test("halaman uat.html memuat kepanjangan UAT dan bebas badge status koneksi", async () => {
  const fs = await import("node:fs");
  const html = fs.readFileSync(new URL("../site/uat.html", import.meta.url), "utf8");
  const js = fs.readFileSync(new URL("../site/assets/uat.js", import.meta.url), "utf8");
  const css = fs.readFileSync(new URL("../site/assets/uat.css", import.meta.url), "utf8");
  assert.match(html, /<title>e-Form UAT \(User Acceptance Testing\)/);
  assert.match(html, /<h1>e-Form UAT \(User Acceptance Testing\)<\/h1>/);
  assert.doesNotMatch(html, /uat-status/);
  assert.doesNotMatch(js, /uat-status|Tersambung ke Firestore/);
  assert.doesNotMatch(css, /\.uat-status/);
});
