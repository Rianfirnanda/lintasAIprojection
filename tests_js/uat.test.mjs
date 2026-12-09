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

test("menu Laporan: e-Form UAT tepat di bawah Akurasi", async () => {
  const src = await import("node:fs").then((f) => f.readFileSync(new URL("../site/assets/app.js", import.meta.url), "utf8"));
  assert.match(src, /label: "Laporan", isi: \["laporan\.html", "kebijakan\.html", "kinerja\.html", "model\.html", "uat\.html"\]/);
  assert.ok(menuPeran("tpid").lainnya.some((m) => m.href === "uat.html"));
});
