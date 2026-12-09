// Halaman e-Form UAT: formulir uji penerimaan pengguna akhir.
// Alur: isi → draf otomatis di perangkat → kirim. Dengan login Firebase, kiriman masuk ke Firestore (lbp_uat).
// Tanpa Firebase (mode contoh/lokal), kiriman disimpan di perangkat dan bisa diunduh sebagai CSV.
import { pasangKerangka, esc, unduhTeks, keCSV } from "./app.js";
import { sesi, PERAN, URUT_PERAN, peranAktif } from "./akses.js";
import {
  HASIL, SKALA_MAKS, SUS, ASPEK, TEKS_KESIMPULAN, skenarioUntukPeran, skorSUS, sebutanSkor, jumlahDiisi, periksa, buatId,
  barisCSV, KOLOM_CSV, ringkasRekapUat, barisRekapCSV, KOLOM_REKAP_CSV,
} from "./uat-data.js";

const meta = await pasangKerangka("uat.html");
const pengguna = sesi();
const lewatFirebase = meta?.login === "firebase" && pengguna?.sumber === "firebase";
const KUNCI_DRAF = `lintas-uat-draf-v2:${pengguna?.id || "tamu"}`;
const KUNCI_ANTREAN = "lintas-uat-kiriman-v1";

const $ = (id) => document.getElementById(id);
const form = $("uat-form");

/* ---------- penyimpanan lokal (aman bila penyimpanan diblokir) */
const baca = (k, awal) => { try { const v = JSON.parse(localStorage.getItem(k)); return v ?? awal; } catch { return awal; } };
const tulis = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } };
const hapus = (k) => { try { localStorage.removeItem(k); } catch { /* abaikan */ } };

/* ---------- keadaan isian */
const hariIni = () => { const d = new Date(); return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10); };
const namaPeramban = () => {
  const u = navigator.userAgent;
  const v = (re) => (u.match(re) || [])[1];
  if (/Edg\//.test(u)) return `Edge ${v(/Edg\/(\d+)/)}`;
  if (/OPR\//.test(u)) return `Opera ${v(/OPR\/(\d+)/)}`;
  if (/Firefox\//.test(u)) return `Firefox ${v(/Firefox\/(\d+)/)}`;
  if (/CriOS|Chrome\//.test(u)) return `Chrome ${v(/(?:Chrome|CriOS)\/(\d+)/)}`;
  if (/Safari\//.test(u)) return `Safari ${v(/Version\/(\d+)/) || ""}`.trim();
  return "";
};
const perangkatAwal = () => (matchMedia("(max-width: 700px)").matches ? "ponsel" : matchMedia("(max-width: 1100px)").matches ? "tablet" : "laptop");

const awal = () => ({
  penguji: pengguna?.nama || "", instansi: "", jabatan: "", peran_uji: peranAktif(), kontak: pengguna?.email || "",
  tanggal_uji: hariIni(), perangkat: perangkatAwal(), peramban: namaPeramban(),
  skenario: {}, skor: {}, nps: null, kendala: "", saran: "", kesimpulan: "",
});
let isi = { ...awal(), ...baca(KUNCI_DRAF, {}) };

/* ---------- pembangun tampilan */
$("u-peran").innerHTML = URUT_PERAN.map((p) => `<option value="${p}">${esc(PERAN[p].nama)}</option>`).join("");

let daftarAktif = [];
function gambarSkenario(peran) {
  daftarAktif = skenarioUntukPeran(peran);
  const namaPeran = PERAN[peran]?.nama || "pengguna";
  $("u-ket-skenario").textContent = `Daftar skenario di bawah disesuaikan otomatis untuk peran ${namaPeran} (${daftarAktif.length} skenario). Buka halaman yang disebut, ikuti langkahnya, lalu pilih hasilnya.`;
  $("u-daftar").innerHTML = daftarAktif.map((s) => `
  <li class="uat-skn" data-id="${s.id}">
    <div class="uat-skn-kepala">
      <div>
        <h3>${esc(s.judul)} <a class="uat-skn-halaman" href="${esc(s.halaman)}" target="_blank" rel="noopener">${esc(s.label)} ↗</a></h3>
        <p><b>Langkah:</b> ${esc(s.langkah)}<br><b>Seharusnya:</b> ${esc(s.harapan)}</p>
      </div>
    </div>
    <fieldset class="uat-hasil"><legend>Hasil: ${esc(s.judul)}</legend>
      ${HASIL.map(([k, t]) => `<label><input type="radio" name="h-${s.id}" value="${k}"><span>${t}</span></label>`).join("")}
    </fieldset>
    <input type="text" class="uat-skn-catatan" data-catatan="${s.id}" maxlength="300" placeholder="Catatan singkat (wajib bila Sebagian atau Gagal)" aria-label="Catatan untuk ${esc(s.judul)}" hidden>
  </li>`).join("");
  for (const s of daftarAktif) {
    const h = isi.skenario[s.id];
    const r = form.querySelector(`input[name="h-${s.id}"][value="${h?.hasil}"]`);
    if (r) r.checked = true;
    form.querySelector(`[data-catatan="${s.id}"]`).value = h?.catatan || "";
  }
  $("u-dari").textContent = `/ ${daftarAktif.length}`;
}

const ANGKA_SKALA = Array.from({ length: SKALA_MAKS }, (_, i) => i + 1);
const skala = (b) => `<div class="uat-butir"><span id="t-${b.id}">${esc(b.teks)}</span>
  <fieldset class="uat-skala" aria-labelledby="t-${b.id}"><legend>${esc(b.teks)}</legend>
    ${ANGKA_SKALA.map((n) => `<label><input type="radio" name="n-${b.id}" value="${n}"><span>${n}</span></label>`).join("")}
  </fieldset></div>`;
$("u-likert").innerHTML = SUS.map(skala).join("");
$("u-aspek").innerHTML = ASPEK.map(skala).join("");
$("u-nps").innerHTML = Array.from({ length: 11 }, (_, n) => `<label><input type="radio" name="nps" value="${n}"><span>${n}</span></label>`).join("");

/* ---------- isi tampilan dari keadaan, dan sebaliknya */
const TEKS = { penguji: "u-nama", instansi: "u-instansi", jabatan: "u-jabatan", peran_uji: "u-peran", kontak: "u-kontak",
  tanggal_uji: "u-tanggal", perangkat: "u-perangkat", peramban: "u-peramban", kendala: "u-kendala", saran: "u-saran" };

function tampilkan() {
  for (const [k, id] of Object.entries(TEKS)) $(id).value = isi[k] ?? "";
  gambarSkenario(isi.peran_uji);
  for (const r of form.querySelectorAll('input[type="radio"]:not([name^="h-"])')) r.checked = false;
  for (const b of [...SUS, ...ASPEK]) {
    const r = form.querySelector(`input[name="n-${b.id}"][value="${isi.skor[b.id]}"]`);
    if (r) r.checked = true;
  }
  const n = form.querySelector(`input[name="nps"][value="${isi.nps}"]`);
  if (n) n.checked = true;
  const k = form.querySelector(`input[name="u-kesimpulan"][value="${isi.kesimpulan}"]`);
  if (k) k.checked = true;
  segarkan();
}

function baca_isian() {
  for (const [k, id] of Object.entries(TEKS)) isi[k] = $(id).value;
  for (const s of daftarAktif) {
    const r = form.querySelector(`input[name="h-${s.id}"]:checked`);
    if (r) isi.skenario[s.id] = { hasil: r.value, catatan: form.querySelector(`[data-catatan="${s.id}"]`).value.trim() };
    else delete isi.skenario[s.id];
  }
  isi.skor = {};
  for (const b of [...SUS, ...ASPEK]) {
    const r = form.querySelector(`input[name="n-${b.id}"]:checked`);
    if (r) isi.skor[b.id] = Number(r.value);
  }
  const n = form.querySelector('input[name="nps"]:checked');
  isi.nps = n ? Number(n.value) : null;
  isi.kesimpulan = form.querySelector('input[name="u-kesimpulan"]:checked')?.value || "";
}

/** Perbarui kemajuan, skor, hitungan huruf, dan kotak catatan skenario. */
function segarkan() {
  const diisi = jumlahDiisi(isi.skenario, daftarAktif);
  $("u-diisi").textContent = String(diisi);
  $("u-bar").style.width = `${daftarAktif.length ? Math.round((diisi / daftarAktif.length) * 100) : 0}%`;
  for (const li of document.querySelectorAll(".uat-skn")) {
    const h = isi.skenario[li.dataset.id]?.hasil || "";
    li.dataset.hasil = h;
    li.querySelector(".uat-skn-catatan").hidden = !(h === "sebagian" || h === "gagal");
  }
  const nilai = skorSUS(isi.skor);
  const kotak = $("u-skor");
  kotak.dataset.nilai = sebutanSkor(nilai);
  kotak.querySelector("b").textContent = nilai == null ? "–" : String(nilai);
  kotak.querySelector("small").textContent = nilai == null ? "jawab semua 10 pernyataan" : `dari 100 · ${sebutanSkor(nilai)}`;
  for (const c of document.querySelectorAll(".uat-hitung")) {
    const t = $(c.dataset.untuk);
    c.textContent = `${t.value.length} / ${t.maxLength}`;
  }
}

/* ---------- draf otomatis */
let jamDraf;
const simpanDraf = () => {
  clearTimeout(jamDraf);
  jamDraf = setTimeout(() => {
    const ok = tulis(KUNCI_DRAF, isi);
    $("u-draf").textContent = ok ? `Draf tersimpan di perangkat ini pukul ${new Date().toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" })}.` : "Draf tidak bisa disimpan: penyimpanan perangkat diblokir.";
  }, 400);
};
const saatBerubah = (e) => {
  baca_isian();
  if (e?.target?.id === "u-peran") gambarSkenario(isi.peran_uji);
  segarkan();
  simpanDraf();
  $("u-galat").hidden = true;
};
form.addEventListener("input", saatBerubah);
form.addEventListener("change", saatBerubah);

/* ---------- kiriman */
const antrean = () => baca(KUNCI_ANTREAN, []).filter((x) => x?.data?.id_klien);
const simpanAntrean = (a) => tulis(KUNCI_ANTREAN, a.slice(-20));

function labelStatus(x) {
  return x.status === "terkirim" ? '<span class="lencana baik">Terkirim</span>'
    : x.status === "lokal" ? '<span class="lencana">Tersimpan di perangkat</span>'
    : '<span class="lencana tinggi">Belum terkirim</span>';
}

function gambarRiwayat() {
  const a = antrean().slice().reverse();
  $("u-riwayat").hidden = a.length === 0;
  $("u-riwayat-isi").innerHTML = a.map((x) => `<tr>
    <td>${esc(new Date(x.waktu).toLocaleString("id-ID", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }))}</td>
    <td>${esc(x.data.penguji)}</td><td class="angka">${esc(String(skorSUS(x.data.skor) ?? "–"))}</td>
    <td>${esc(TEKS_KESIMPULAN[x.data.kesimpulan] || "–")}</td><td>${labelStatus(x)}</td>
    <td>${x.status === "gagal" ? `<button type="button" class="tombol" data-ulang="${esc(x.data.id_klien)}">Kirim ulang</button>` : ""}
      <button type="button" class="tombol" data-csv="${esc(x.data.id_klien)}">CSV</button></td></tr>`).join("");
}

async function kirimKeFirestore(data) {
  const { kirimUat, pesanKiriman } = await import("./kiriman.js");
  try { await kirimUat(data); return { ok: true }; } catch (e) { return { ok: false, pesan: pesanKiriman(e) }; }
}

function ketKirim() {
  $("u-ket-kirim").textContent = lewatFirebase
    ? "Hasil dikirim langsung ke sistem dan hanya dapat dibaca oleh Anda serta admin. Setelah terkirim, isian tidak dapat diubah."
    : "Anda sedang memakai mode lokal tanpa Firebase: hasil disimpan di perangkat ini dan dapat diunduh sebagai CSV. Pengiriman ke sistem aktif setelah Firebase tersambung dan Anda masuk dengan Google.";
}

function tampilkanGalat(daftar) {
  const g = $("u-galat");
  g.innerHTML = daftar.length === 1 ? esc(daftar[0]) : `<b>Lengkapi dulu:</b><ul>${daftar.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>`;
  g.hidden = false;
  g.scrollIntoView({ block: "center", behavior: "smooth" });
}

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  baca_isian();
  // Hanya kirim dan periksa skenario yang tampil untuk peran terpilih.
  const skenarioAktif = Object.fromEntries(daftarAktif.filter((s) => isi.skenario[s.id]).map((s) => [s.id, isi.skenario[s.id]]));
  const tanpaCatatan = daftarAktif.filter((s) => ["sebagian", "gagal"].includes(skenarioAktif[s.id]?.hasil) && !skenarioAktif[s.id].catatan);
  const dataUji = { ...isi, skenario: skenarioAktif };
  const masalah = periksa(dataUji, daftarAktif);
  if (tanpaCatatan.length) masalah.push(`Beri catatan singkat untuk skenario yang Sebagian atau Gagal: ${tanpaCatatan.map((s) => s.judul).join("; ")}.`);
  if (masalah.length) return tampilkanGalat(masalah);

  const tombol = $("u-kirim");
  tombol.disabled = true;
  tombol.textContent = "Mengirim…";
  const data = { ...dataUji, id_klien: buatId(pengguna?.id), nps: isi.nps };
  const catat = { waktu: Date.now(), data, status: "lokal" };
  if (lewatFirebase) {
    const h = await kirimKeFirestore(data);
    catat.status = h.ok ? "terkirim" : "gagal";
    if (!h.ok) tampilkanGalat([h.pesan || "Gagal mengirim. Hasil tetap aman di perangkat ini, coba lagi dengan Kirim ulang."]);
  }
  simpanAntrean([...antrean(), catat]);
  tombol.disabled = false;
  tombol.textContent = "Kirim hasil UAT";
  gambarRiwayat();
  if (catat.status !== "gagal") {
    hapus(KUNCI_DRAF);
    isi = awal();
    tampilkan();
    $("u-draf").textContent = "";
    const ok = document.createElement("div");
    ok.className = "uat-ok";
    ok.setAttribute("role", "status");
    ok.textContent = catat.status === "terkirim" ? "Terima kasih. Hasil uji Anda sudah terkirim." : "Terima kasih. Hasil uji tersimpan di perangkat ini; unduh CSV bila perlu mengirimnya manual.";
    $("u-ket-kirim").before(ok);
    setTimeout(() => ok.remove(), 12000);
    $("u-riwayat").scrollIntoView({ block: "start", behavior: "smooth" });
  }
});

const unduh = (data) => unduhTeks(`uat-${(data.penguji || "penguji").toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 30)}-${data.tanggal_uji}.csv`, keCSV(KOLOM_CSV, barisCSV(data)));
$("u-unduh").addEventListener("click", () => { baca_isian(); unduh({ ...isi, id_klien: "draf" }); });
$("u-kosong").addEventListener("click", () => {
  if (!confirm("Kosongkan semua isian? Draf di perangkat ini juga dihapus.")) return;
  hapus(KUNCI_DRAF);
  isi = awal();
  tampilkan();
  $("u-draf").textContent = "Isian dikosongkan.";
});

$("u-riwayat-isi").addEventListener("click", async (e) => {
  const ulang = e.target.closest("[data-ulang]")?.dataset.ulang;
  const csv = e.target.closest("[data-csv]")?.dataset.csv;
  const a = antrean();
  if (csv) { const x = a.find((y) => y.data.id_klien === csv); if (x) unduh(x.data); return; }
  const x = a.find((y) => y.data.id_klien === ulang);
  if (!x) return;
  e.target.disabled = true;
  const h = lewatFirebase ? await kirimKeFirestore(x.data) : { ok: false, pesan: "Belum tersambung ke Firebase. Masuk dengan Google dulu." };
  if (h.ok) x.status = "terkirim"; else tampilkanGalat([h.pesan]);
  simpanAntrean(a);
  gambarRiwayat();
});

ketKirim();
tampilkan();
gambarRiwayat();

/* ---------- rekap hasil UAT khusus Administrator */
const adalahAdmin = peranAktif() === "admin";
const panelRekap = $("u-rekap");
if (!adalahAdmin) {
  panelRekap?.remove();
} else if (panelRekap) {
  panelRekap.hidden = false;
  document.querySelector(".uat-langkah")?.insertAdjacentHTML("beforeend", '<a href="#u-rekap"><b>5</b>Rekap Admin</a>');
  const filterPeran = $("u-rekap-filter");
  filterPeran.innerHTML = '<option value="">Semua peran</option>'
    + URUT_PERAN.map((p) => `<option value="${p}">${esc(PERAN[p].nama)}</option>`).join("");

  let semuaRekap = [];
  const formatWaktuRekap = (d) => {
    const t = d.diterima instanceof Date ? d.diterima : d.diterima ? new Date(d.diterima) : null;
    if (t && !Number.isNaN(t.getTime())) {
      return t.toLocaleString("id-ID", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
    }
    return d.tanggal_uji || "–";
  };

  function gambarRekapAdmin() {
    const pilih = filterPeran.value;
    const baris = pilih ? semuaRekap.filter((d) => d.peran_uji === pilih) : semuaRekap;
    const r = ringkasRekapUat(baris);
    const semuaRingkas = ringkasRekapUat(semuaRekap);
    $("u-rekap-ringkas").innerHTML = `
      <div class="uat-rekap-kpi"><span>Total responden</span><b>${r.total}</b><small>${pilih ? `dari ${semuaRingkas.total} total kiriman` : "dari seluruh peran"}</small></div>
      <div class="uat-rekap-kpi"><span>Rata-rata skor kemudahan</span><b>${r.rataSkor == null ? "–" : r.rataSkor}</b><small>${r.rataSkor == null ? "belum ada skor" : `dari 100 · ${sebutanSkor(r.rataSkor)}`}</small></div>
      <div class="uat-rekap-kpi"><span>Persentase kelayakan</span><b>${r.persenLayak == null ? "–" : `${r.persenLayak}%`}</b><small>${r.total ? `${r.layak} layak · ${r.layakCatatan} dgn catatan · ${r.belumLayak} belum` : "belum ada data"}</small></div>
      <div class="uat-rekap-kpi"><span>Layak penuh</span><b>${r.persenLayakPenuh == null ? "–" : `${r.persenLayakPenuh}%`}</b><small>${r.layak} dari ${r.total} responden</small></div>`;
    $("u-rekap-peran").innerHTML = URUT_PERAN.map((p) => `<span class="uat-rekap-pil">${esc(PERAN[p].nama)} <b>${semuaRingkas.perPeran[p] || 0}</b></span>`).join("");
    $("u-rekap-csv").disabled = baris.length === 0;
    $("u-rekap-isi").innerHTML = baris.length
      ? baris.map((d) => {
          const idDok = d.id || d.id_klien || "";
          const skor = skorSUS(d.skor);
          const catatan = [d.kendala ? `<b>Kendala:</b> ${esc(d.kendala)}` : "", d.saran ? `<b>Saran:</b> ${esc(d.saran)}` : ""].filter(Boolean).join("<br>") || '<span class="meta-kecil">–</span>';
          const lencana = d.kesimpulan === "layak" ? "baik" : d.kesimpulan === "belum_layak" ? "tinggi" : "sedang";
          return `<tr>
            <td>${esc(formatWaktuRekap(d))}</td>
            <td><b>${esc(d.penguji || "–")}</b>${d.jabatan ? `<br><small class="meta-kecil">${esc(d.jabatan)}</small>` : ""}</td>
            <td>${esc(d.instansi || "–")}</td>
            <td>${esc(PERAN[d.peran_uji]?.nama || d.peran_uji || "–")}</td>
            <td class="angka">${esc(skor == null ? "–" : String(skor))}</td>
            <td><span class="lencana ${lencana}">${esc(TEKS_KESIMPULAN[d.kesimpulan] || "–")}</span></td>
            <td class="uat-rekap-catatan">${catatan}</td>
            <td><button type="button" class="tombol uat-hapus" data-hapus-uat="${esc(idDok)}">Hapus</button></td>
          </tr>`;
        }).join("")
      : `<tr><td colspan="8" class="meta-kecil">${pilih ? "Belum ada kiriman untuk peran yang dipilih." : "Belum ada kiriman UAT yang tercatat."}</td></tr>`;
  }

  filterPeran.addEventListener("change", gambarRekapAdmin);
  $("u-rekap-csv").addEventListener("click", () => {
    const pilih = filterPeran.value;
    const baris = pilih ? semuaRekap.filter((d) => d.peran_uji === pilih) : semuaRekap;
    if (!baris.length) return;
    const akhiran = pilih ? `-${pilih}` : "-semua";
    unduhTeks(`rekap-uat${akhiran}-${hariIni()}.csv`, keCSV(KOLOM_REKAP_CSV, barisRekapCSV(baris)));
  });

  $("u-rekap-isi").addEventListener("click", async (e) => {
    const tombol = e.target.closest("[data-hapus-uat]");
    const idDok = tombol?.dataset.hapusUat;
    if (!idDok) return;
    const d = semuaRekap.find((x) => (x.id || x.id_klien) === idDok);
    if (!d) return;
    const nama = d.penguji || "responden";
    const waktu = formatWaktuRekap(d);
    if (!confirm(`Hapus kiriman UAT dari ${nama} (${waktu})? Data yang dihapus tidak dapat dikembalikan.`)) return;
    tombol.disabled = true;
    tombol.textContent = "Menghapus…";
    $("u-rekap-galat").hidden = true;
    if (lewatFirebase) {
      try {
        const { hapusUatAdmin } = await import("./kiriman.js");
        await hapusUatAdmin(idDok);
        semuaRekap = semuaRekap.filter((x) => (x.id || x.id_klien) !== idDok);
        gambarRekapAdmin();
      } catch (err) {
        const { pesanKiriman } = await import("./kiriman.js");
        const g = $("u-rekap-galat");
        g.textContent = `Gagal menghapus kiriman UAT: ${pesanKiriman(err)}`;
        g.hidden = false;
        tombol.disabled = false;
        tombol.textContent = "Hapus";
      }
    } else {
      simpanAntrean(antrean().filter((x) => x.data.id_klien !== idDok));
      semuaRekap = semuaRekap.filter((x) => (x.id || x.id_klien) !== idDok);
      gambarRiwayat();
      gambarRekapAdmin();
    }
  });

  if (lewatFirebase) {
    $("u-rekap-ket").textContent = "Memuat seluruh kiriman responden…";
    import("./kiriman.js").then(({ pantauUatAdmin, pesanKiriman }) => pantauUatAdmin(
      (daftar) => {
        semuaRekap = daftar;
        $("u-rekap-galat").hidden = true;
        $("u-rekap-ket").textContent = "Menampilkan seluruh kiriman responden.";
        gambarRekapAdmin();
      },
      (err) => {
        const g = $("u-rekap-galat");
        g.textContent = `Gagal memuat rekap UAT: ${pesanKiriman(err)}`;
        g.hidden = false;
      },
    ));
  } else {
    $("u-rekap-ket").textContent = "Menampilkan seluruh kiriman responden.";
    const muatLokal = () => {
      semuaRekap = antrean().slice().reverse().map((x) => ({ ...x.data, diterima: new Date(x.waktu) }));
      gambarRekapAdmin();
    };
    muatLokal();
    form.addEventListener("submit", () => setTimeout(muatLokal, 50));
  }
}
