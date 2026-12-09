// Utilitas bersama dashboard (ES module, tanpa build step).
import { PERAN, menuPeran, peranAktif, sesi, periksaAkses, keluar, izinAktif, simpanSesiFirebase } from "./akses.js";
import { pasangGerak } from "./gerak.js";

const BULAN = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
const BULAN_PANJANG = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];


export const JENIS_SINYAL = {
  anomali_harga: "Harga janggal",
  proyeksi_naik: "Diperkirakan naik",
  risiko_hari_raya: "Risiko hari raya",
  data_terlambat: "Data terlambat",
  data_beku: "Data tidak diperbarui",
  drift: "Pola berubah",
};

export const STATUS_SINYAL = {
  baru: "Baru",
  perlu_verifikasi: "Perlu dicek",
  terverifikasi: "Sudah dicek, benar",
  false_alarm: "Salah peringatan",
  ditindaklanjuti: "Sedang ditangani",
  selesai: "Selesai",
};

// Galat yang terjadi sebelum pencatat galat (galat-klien.js) termuat ditampung dulu, paling banyak tiga.
const galatAwal = [];
const tampungGalat = (e) => { if (galatAwal.length < 3 && (e.type !== "error" || e.target === window)) galatAwal.push(e); };
addEventListener("error", tampungGalat);
addEventListener("unhandledrejection", tampungGalat);

let metaCache = null;

/* ---------- data dashboard
 * Bila situs memakai login Firebase, data hasil olahan dibaca langsung dari Firestore (koleksi lbp_data, ditulis
 * mesin pengolah), jadi hanya akun yang sudah disetujui yang bisa membukanya dan perubahan langsung terlihat.
 * Berkas di hosting hanya cadangan (masa peralihan) dan untuk berkas publik seperti meta.json dan master.json. */
const BERKAS_PUBLIK = new Set(["meta.json", "firebase.json", "pengguna.json", "pengaturan.json", "skema_pengaturan.json", "master.json", "ai_prompt.json"]);
const modeFirebase = () => metaCache?.login === "firebase";

/* Simpanan data di perangkat (Cache Storage), per akun dan per versi data (meta.dibuat). Membuka halaman berikutnya
 * tidak perlu membaca Firestore lagi selama datanya belum berganti, jadi halaman tampil jauh lebih cepat. Dihapus saat keluar. */
const AWALAN_SIMPANAN = "lbp-data-";
const namaSimpanan = () => `${AWALAN_SIMPANAN}${sesi()?.uid || sesi()?.id || "umum"}`;
const kunciSimpanan = (nama) => `/__lbp-data/${encodeURIComponent(nama)}`;
async function bacaSimpanan(nama) {
  try {
    if (!("caches" in window)) return null;
    const r = await (await caches.open(namaSimpanan())).match(kunciSimpanan(nama));
    return r ? { versi: r.headers.get("x-versi") || "", teks: await r.text() } : null;
  } catch { return null; }
}
async function tulisSimpanan(nama, versi, teks) {
  try {
    if (!("caches" in window) || !versi) return;
    await (await caches.open(namaSimpanan())).put(kunciSimpanan(nama),
      new Response(teks, { headers: { "content-type": "application/json", "x-versi": versi } }));
  } catch { /* simpanan hanya mempercepat; gagal menyimpan tidak apa-apa */ }
}
/** Hapus semua data tersimpan di perangkat (dipanggil saat keluar). */
export async function hapusSimpananData() {
  try {
    if (!("caches" in window)) return;
    for (const k of await caches.keys()) if (k.startsWith(AWALAN_SIMPANAN)) await caches.delete(k);
  } catch { /* abaikan */ }
}

async function teksDariFirestore(nama) {
  try {
    const fk = await import("./firebase-klien.js");
    if (!(await fk.penggunaKini())) return null;
    const { fb, db } = await fk.firebaseSiap();
    const id = nama.replaceAll("/", "~");
    const d = await fb.getDoc(fb.doc(db, "lbp_data", id));
    if (!d.exists()) return null;
    const { isi, bagian = 1 } = d.data();
    const sisa = await Promise.all(Array.from({ length: bagian - 1 }, (_, i) => fb.getDoc(fb.doc(db, "lbp_data", `${id}@${i + 2}`))));
    return isi + sisa.map((b) => b.data()?.isi || "").join("");
  } catch (e) {
    console.warn(`data/${nama} tidak bisa dibaca dari Firestore:`, e?.code || e);
    return null;
  }
}

async function muatBerkas(nama) {
  const versi = metaCache?.dibuat ? `?v=${encodeURIComponent(metaCache.dibuat)}` : `?t=${Date.now()}`;
  const r = await fetch(`data/${nama}${versi}`, { cache: "no-cache" });
  if (!r.ok) {
    throw new Error(r.status === 404 && modeFirebase()
      ? "data hanya bisa dibuka setelah masuk dengan akun yang sudah disetujui"
      : `Gagal memuat data/${nama} (HTTP ${r.status})`);
  }
  return r;
}

/** Isi berkas data sebagai teks (misalnya CSV unduhan). */
export async function muatTeks(nama) {
  if (!metaCache && nama !== "meta.json") await muatMeta().catch(() => null);
  if (modeFirebase() && !BERKAS_PUBLIK.has(nama)) {
    const t = await teksDariFirestore(nama);
    if (t !== null) return t;
  }
  return (await muatBerkas(nama)).text();
}

export async function muatJSON(nama) {
  // Halaman kadang memuat data bersamaan dengan pasangKerangka; mode situs dan versi data (meta) harus pasti dulu, supaya
  // simpanan data di perangkat tidak dipakai dengan versi yang keliru.
  if (nama !== "meta.json") await muatMeta().catch(() => null);
  if (modeFirebase() && !BERKAS_PUBLIK.has(nama)) {
    const versi = String(metaCache?.dibuat || "");
    const simpan = versi && sesi()?.sumber === "firebase" ? await bacaSimpanan(nama) : null;
    if (simpan && simpan.versi === versi) return JSON.parse(simpan.teks);
    const t = await teksDariFirestore(nama);
    if (t !== null) {
      tulisSimpanan(nama, versi, t);
      return JSON.parse(t);
    }
  }
  return (await muatBerkas(nama)).json();
}

/** Muat pustaka peta (Leaflet) hanya saat peta benar-benar ditampilkan, supaya halaman lain tidak ikut menanggung bebannya. */
let janjiLeaflet = null;
export function muatLeaflet() {
  if (window.L) return Promise.resolve(window.L);
  janjiLeaflet ||= new Promise((selesai, gagal) => {
    const css = document.createElement("link");
    css.rel = "stylesheet";
    css.href = "vendor/leaflet/leaflet.css";
    document.head.append(css);
    const s = document.createElement("script");
    s.src = "vendor/leaflet/leaflet.js";
    s.onload = () => selesai(window.L);
    s.onerror = () => { janjiLeaflet = null; gagal(new Error("pustaka peta tidak termuat")); };
    document.head.append(s);
  });
  return janjiLeaflet;
}

let janjiMeta = null;
/** Catat meta data terbaru (dipakai Mode Videotron yang memperbarui isinya tanpa memuat ulang halaman). */
export function catatMetaBaru(baru) {
  if (baru?.dibuat && String(baru.dibuat) > String(metaCache?.dibuat || "")) metaCache = { ...(metaCache || {}), ...baru, login: metaCache?.login ?? baru.login };
}

export function muatMeta() {
  janjiMeta ||= (async () => {
    const m = await (await muatBerkas("meta.json")).json();
    metaCache = m;
    // meta.json di Firestore selalu yang terbaru (ditulis mesin begitu data baru siap, sebelum situs terbit ulang).
    // Bila meta yang tersimpan di perangkat sudah sama baru dengan yang di hosting, pakai itu langsung supaya halaman
    // tidak menunggu Firebase; pantauDataBaru tetap memeriksa Firestore dan memuat ulang bila ada data lebih baru.
    if (m.login === "firebase" && sesi()?.sumber === "firebase") {
      const simpan = await bacaSimpanan("meta.json");
      let baru = null;
      try { baru = simpan ? JSON.parse(simpan.teks) : null; } catch { baru = null; }
      if (!baru || String(baru.dibuat || "") < String(m.dibuat || "")) {
        const t = await teksDariFirestore("meta.json");
        baru = t !== null ? JSON.parse(t) : null;
        if (baru) tulisSimpanan("meta.json", String(baru.dibuat || ""), t);
      }
      // Cara masuk situs (login) selalu mengikuti meta di hosting, yang terbit bersama halaman ini.
      if (baru && String(baru.dibuat || "") > String(m.dibuat || "")) metaCache = { ...m, ...baru, login: m.login };
    }
    return metaCache;
  })();
  janjiMeta.catch(() => { janjiMeta = null; metaCache = null; });
  return janjiMeta;
}

/** Safari sebelum 15.4 belum mengenal <dialog>: beri showModal, close, dan open sederhana pada elemen ini supaya jendela
 *  rincian dan pencarian cepat tetap bisa dibuka dan ditutup. Peramban lain tidak berubah. */
export function pastikanDialog(d) {
  if (typeof d.showModal === "function") return d;
  Object.defineProperty(d, "open", { get: () => d.hasAttribute("open"), configurable: true });
  d.showModal = () => { d.setAttribute("open", ""); d.classList.add("dialog-cadangan"); };
  d.close = () => {
    if (!d.hasAttribute("open")) return;
    d.removeAttribute("open");
    d.dispatchEvent(new Event("close"));
  };
  d.addEventListener("keydown", (e) => { if (e.key === "Escape") d.close(); });
  return d;
}

export function esc(s) {
  return String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
}

export function rp(x) {
  if (x === null || x === undefined || Number.isNaN(x)) return "–";
  return "Rp" + Math.round(x).toLocaleString("id-ID");
}

/** Rentang prakiraan dalam rupiah. Bila batas bawah dan atas sama, harga diperkirakan tetap (harga yang jarang berubah). */
export function rentangRp(bawah, atas, pemisah = "–") {
  if (bawah === null || bawah === undefined || atas === null || atas === undefined) return "–";
  return Math.round(bawah) === Math.round(atas) ? `tetap ${rp(bawah)}` : `${rp(bawah)}${pemisah}${rp(atas)}`;
}

export function angka(x, digit = 0) {
  if (x === null || x === undefined || Number.isNaN(x)) return "–";
  return Number(x).toLocaleString("id-ID", { minimumFractionDigits: digit, maximumFractionDigits: digit });
}

export function persen(x, digit = 1, bertanda = false) {
  if (x === null || x === undefined || Number.isNaN(x)) return "–";
  const t = Number(x).toLocaleString("id-ID", { minimumFractionDigits: digit, maximumFractionDigits: digit });
  return (bertanda && x > 0 ? "+" : "") + t + "%";
}

export function tgl(iso, panjang = false) {
  if (!iso) return "–";
  const [y, m, d] = iso.slice(0, 10).split("-").map(Number);
  return `${d} ${(panjang ? BULAN_PANJANG : BULAN)[m - 1]} ${y}`;
}

export function waktu(iso) {
  if (!iso) return "–";
  const d = new Date(iso);
  return `${tgl(iso.slice(0, 10))} ${String(d.getHours()).padStart(2, "0")}.${String(d.getMinutes()).padStart(2, "0")}`;
}

export function lencanaKeparahan(k) {
  if (!k) return "";
  const label = { tinggi: "Tinggi", sedang: "Sedang", rendah: "Rendah" }[k] || k;
  return `<span class="lencana ${esc(k)}">${esc(label)}</span>`;
}

export function lencanaStatus(s) {
  const kelas = { terverifikasi: "tinggi", ditindaklanjuti: "info", selesai: "baik", false_alarm: "polos" }[s] || "";
  return `<span class="lencana ${kelas}">${esc(STATUS_SINYAL[s] || s)}</span>`;
}

export function kelasPerubahan(x, ambang = 5) {
  if (x === null || x === undefined) return "";
  if (x >= ambang * 2) return "sel-naik-kuat";
  if (x >= ambang) return "sel-naik";
  if (x <= -ambang * 2) return "sel-turun-kuat";
  if (x <= -ambang) return "sel-turun";
  return "";
}

// ---------- tema: "dark" (bawaan), "light", atau "auto" (mengikuti perangkat). Pemasangan awal ada di tema-awal.js.
const KUNCI_TEMA = "tema-tampilan";
export function modeTema() {
  try { const t = localStorage.getItem(KUNCI_TEMA); return ["light", "dark", "auto"].includes(t) ? t : "dark"; } catch { return "dark"; }
}
const gelapPerangkat = () => matchMedia("(prefers-color-scheme: dark)").matches;
function terapkanTema() {
  const m = modeTema();
  if (m === "dark" || (m === "auto" && gelapPerangkat())) document.documentElement.dataset.theme = "dark";
  else delete document.documentElement.dataset.theme;
}
terapkanTema();

export function temaGelap() {
  return document.documentElement.dataset.theme === "dark";
}

const pendengarTema = new Set();
export function saatTemaBerubah(fn) { pendengarTema.add(fn); }

export function warna(nama) {
  return getComputedStyle(document.documentElement).getPropertyValue(`--${nama}`).trim();
}

// Gaya bawaan Chart.js mengikuti token tema (huruf Plex, garis tipis, tooltip datar).
function aturGayaGrafik() {
  const C = window.Chart;
  if (!C) return;
  C.defaults.font.family = warna("sans") || "sans-serif";
  C.defaults.font.size = 11;
  C.defaults.color = warna("muted");
  C.defaults.borderColor = warna("grid");
  const tip = C.defaults.plugins.tooltip;
  Object.assign(tip, {
    backgroundColor: warna("kaca-atas"), titleColor: warna("ink"), bodyColor: warna("ink-2"),
    borderColor: warna("rule-2"), borderWidth: 1, cornerRadius: 10, padding: 10, boxPadding: 4,
    titleFont: { family: warna("sans"), size: 12, weight: "600" }, bodyFont: { family: warna("sans"), size: 12 },
  });
}
aturGayaGrafik();

export function setTema(mode) {
  try { localStorage.setItem(KUNCI_TEMA, mode); } catch { /* abaikan */ }
  terapkanTema();
  aturGayaGrafik();
  pendengarTema.forEach((f) => f());
}
matchMedia("(prefers-color-scheme: dark)").addEventListener("change", () => {
  if (modeTema() === "auto") setTema("auto");
});

// ---------- kerangka halaman
/** Kelompok menu bilah atas. Isi tiap kelompok disaring sesuai halaman yang boleh dibuka peran. */
const GRUP_MENU = [
  { label: "Pantau", isi: ["dasbor.html", "harga.html", "sinyal.html", "berita.html"] },
  { label: "Data", isi: ["input.html", "kualitas.html", "sumber.html", "kamus.html"] },
  { label: "Laporan", isi: ["laporan.html", "kebijakan.html", "kinerja.html", "model.html", "uat.html"] },
  { label: "Kelola", isi: ["pengaturan.html", "pengguna.html"] },
  { label: "Info", isi: ["alur.html", "tentang.html"] },
];
// Ponsel: menu cepat di bawah layar. Beranda, lalu paling banyak tiga halaman pertama dari daftar ini yang boleh dibuka
// peran, ditambah tombol Menu untuk semua halaman lain.
const MENU_CEPAT = [
  ["input.html", "catat", "Catat"], ["harga.html", "keranjang", "Harga"], ["sinyal.html", "lonceng", "Peringatan"],
  ["dasbor.html", "batang", "Dasbor"], ["laporan.html", "dokumen", "Laporan"], ["kamus.html", "dokumen", "Kamus"],
];
const KET_MENU = {
  "dasbor.html": "Ringkasan untuk rapat", "harga.html": "Harga tiap komoditas", "sinyal.html": "Harga yang perlu diwaspadai",
  "berita.html": "Kabar harga dari media lokal", "input.html": "Isi harga dari pasar", "kualitas.html": "Periksa data sebelum dipakai",
  "sumber.html": "Asal data dan AI Data Finder", "kamus.html": "Arti istilah dan satuan", "laporan.html": "Mingguan sampai tahunan",
  "kebijakan.html": "Rekomendasi dan tindak lanjut TPID", "kinerja.html": "Target kinerja program", "model.html": "Ketepatan prakiraan", "uat.html": "User Acceptance Testing · Uji coba dari sisi pengguna",
  "pengaturan.html": "Atur sistem dan jalankan proses", "pengguna.html": "Akun, peran, dan izin",
};

export const NAMA_SISTEM = "Takar Pangan 10•21";
// Untuk tampilan: titik di antara 10 dan 21 dikecilkan supaya mirip titik pada logo.
const NAMA_TAMPIL = 'Takar Pangan 10<span class="titik-merek">•</span>21';
// Logo Takar Pangan 10•21 dan logo mini Lintas Benteng (dokumen Branding Takar Pangan). Latar kotak-kotak pada gambar
// aslinya sudah dibersihkan menjadi transparan.
const LOGO = `<img class="merek-ikon" src="assets/logo-takar-pangan.webp" alt="" width="44" height="42">`;
const LOGO_MINI = `<img class="logo-mini" src="assets/logo-lintas-benteng.webp" alt="" width="9" height="13">`;
const tundaSelamanya = () => new Promise(() => {});

// Pasang di ponsel seperti aplikasi: peramban yang mendukung memberi tahu lewat "beforeinstallprompt". Ajakannya disimpan
// lalu tombol "Pasang aplikasi" ditampilkan di kaki halaman.
let ajakanPasang = null;
window.addEventListener("beforeinstallprompt", (e) => {
  e.preventDefault();
  ajakanPasang = e;
  document.dispatchEvent(new Event("lbp-bisa-dipasang"));
});
window.addEventListener("appinstalled", () => { ajakanPasang = null; document.querySelector("[data-pasang]")?.remove(); });

// Layar pembuka (lihat app.css): tampil sekali per sesi browser. Pada halaman berikutnya langsung dilewati.
const KUNCI_PEMBUKA = "lbp-pembuka-tampil";
const pembukaSudah = (() => { try { return sessionStorage.getItem(KUNCI_PEMBUKA) === "1"; } catch { return false; } })();
if (pembukaSudah) document.documentElement.classList.add("lewati-pembuka");

/** Tandai halaman siap. Pada pembukaan pertama, layar pembuka tampil paling sedikit 1,4 detik supaya animasinya utuh;
 *  halaman tidak ditahan, isinya tetap dimuat di belakang layar pembuka. */
function tandaiSiap() {
  const sisa = pembukaSudah ? 0 : 1400 - performance.now();
  const selesai = () => {
    try { sessionStorage.setItem(KUNCI_PEMBUKA, "1"); } catch { /* abaikan */ }
    document.body.classList.add("siap");
    document.documentElement.classList.add("halaman-siap"); // untuk peramban tanpa :has() (Safari di bawah 15.4)
  };
  if (sisa > 0) setTimeout(selesai, sisa); else selesai();
}

async function ikonUI(nama, ukuran) {
  const { ikon } = await import("./dashboard.js");
  return ikon(nama, ukuran);
}

/** Memasang bilah atas dan kaki halaman, memeriksa hak akses, lalu mengembalikan data meta. */
export async function pasangKerangka(aktif) {
  // Aplikasi terpasang dibuka petugas tanpa sinyal (pasar blank spot): langsung ke formulir Catat Harga yang bisa luring.
  if (aktif === "index.html" && navigator.onLine === false && sesi()?.peran === "petugas") {
    location.replace("input.html");
    return tundaSelamanya();
  }
  // Situs dengan login Google: semua orang, termasuk masyarakat, wajib masuk dulu. Sebelum masuk, yang tampil hanya
  // halaman Masuk, tanpa menu.
  let wajibMasuk = false;
  if (!sesi()) {
    const m = await muatMeta().catch(() => null);
    if (m?.login === "firebase") {
      if (aktif !== "masuk.html") {
        location.replace(`masuk.html?lanjut=${encodeURIComponent(aktif)}`);
        return tundaSelamanya();
      }
      wajibMasuk = true;
      document.body.classList.add("tanpa-kepala");
    }
  }
  const izin = periksaAkses(aktif);
  if (izin === "masuk") {
    location.replace(`masuk.html?lanjut=${encodeURIComponent(aktif)}`);
    return tundaSelamanya();
  }
  const peran = peranAktif();
  const pengguna = sesi();
  const { utama: menuUtama, lainnya } = menuPeran(peran, izinAktif());
  const boleh = new Set([...menuUtama, ...lainnya].map((m) => m.href));
  const LABEL = Object.fromEntries([...menuUtama, ...lainnya].map((m) => [m.href, m.label]));
  // Pastikan e-Form UAT selalu muncul di navigasi untuk semua peran (di dropdown Laporan atau tautan langsung).
  boleh.add("uat.html");
  if (!LABEL["uat.html"]) LABEL["uat.html"] = "e-Form UAT";
  // Menu dikelompokkan supaya bilah atas ringkas: paling banyak lima tombol. Kelompok yang isinya satu halaman tampil
  // sebagai tautan biasa; halaman Info masuk ke menu akun bila sudah masuk.
  const masuk = Boolean(pengguna);
  const grup = GRUP_MENU.map((g) => ({ ...g, isi: g.isi.filter((h) => boleh.has(h)) }))
    .filter((g) => g.isi.length && !(masuk && g.label === "Info"));
  const info = masuk ? GRUP_MENU.find((g) => g.label === "Info").isi.filter((h) => boleh.has(h)) : [];
  const tautanMenu = (h) => `<a href="${h}"${h === aktif ? ' aria-current="page"' : ""}><b>${esc(LABEL[h])}</b>${KET_MENU[h] ? `<small>${esc(KET_MENU[h])}</small>` : ""}</a>`;
  const tombolGrup = (g) => g.isi.length === 1
    ? `<a class="nav-tautan" href="${g.isi[0]}"${g.isi[0] === aktif ? ' aria-current="page"' : ""}>${esc(LABEL[g.isi[0]])}</a>`
    : `<div class="grup-nav"><button class="grup-tombol${g.isi.includes(aktif) ? " aktif" : ""}" type="button" aria-expanded="false" aria-haspopup="true">${esc(g.label)}<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M3 4.5l3 3 3-3"/></svg></button>
        <div class="menu-jatuh grup-menu" hidden><span class="grup-judul">${esc(g.label)}</span>${g.isi.map(tautanMenu).join("")}</div></div>`;

  const kepala = document.createElement("header");
  kepala.className = "kepala";
  kepala.innerHTML = `
    <div class="kepala-dalam">
      <a class="merek" href="index.html" aria-label="${NAMA_SISTEM}, beranda">
        ${LOGO}
        <span class="merek-teks"><span class="merek-nama">${NAMA_TAMPIL}</span><span class="merek-sub">powered by ${LOGO_MINI} Lintas Benteng</span></span>
      </a>
      <nav class="navigasi" id="navigasi" aria-label="Menu utama">
        <a class="nav-tautan" href="index.html"${aktif === "index.html" ? ' aria-current="page"' : ""}>Beranda</a>
        ${grup.map(tombolGrup).join("")}
      </nav>
      <div class="kepala-kanan">
        <span class="status-mini" id="status-mini" hidden><i></i><span></span></span>
        ${wajibMasuk ? "" : `<button class="tombol-cari" type="button" aria-label="Cari (Ctrl+K)" title="Cari barang, peringatan, atau halaman (Ctrl+K)">
          <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5L21 21"/></svg><span>Cari</span><kbd>Ctrl K</kbd></button>`}
        <button class="menu-ponsel" type="button" aria-expanded="false" aria-controls="navigasi"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3 5.5h14M3 10h14M3 14.5h14"/></svg><span>Menu</span></button>
        ${pengguna ? `<div class="akun"><button class="akun-tombol" type="button" aria-expanded="false" aria-haspopup="true" title="${esc(pengguna.nama)} · ${esc(PERAN[peran].nama)}">
            <span class="avatar" data-huruf="${esc((pengguna.nama || "?").trim().charAt(0).toUpperCase())}">${pengguna.foto
              ? `<img src="${esc(pengguna.foto)}" alt="" width="30" height="30" referrerpolicy="no-referrer" decoding="async">`
              : esc((pengguna.nama || "?").trim().charAt(0).toUpperCase())}</span>
            <span class="akun-nama"><span class="akun-label">${esc(pengguna.nama)}</span><small>${esc(PERAN[peran].nama)}</small></span></button>
          <div class="menu-jatuh" hidden>
            <div class="kepala-menu"><b>${esc(pengguna.nama)}</b><span>${esc(pengguna.id && pengguna.id !== pengguna.nama ? `${pengguna.id} · ` : "")}${esc(PERAN[peran].nama)}</span></div>
            ${info.map((h) => `<a href="${h}"${h === aktif ? ' aria-current="page"' : ""}>${esc(LABEL[h])}</a>`).join("")}
            <button type="button" data-keluar>Keluar</button>
          </div></div>`
        : `<a class="tombol utama-aksi tombol-masuk" href="masuk.html?lanjut=${encodeURIComponent(aktif)}">Masuk</a>`}
      </div>
    </div>`;
  if (!wajibMasuk) document.body.prepend(kepala);

  // menu tarik-turun: buka/tutup, tutup saat klik di luar atau tekan Esc
  const pasangMenu = (tombol) => {
    const menu = tombol.nextElementSibling;
    tombol.addEventListener("click", (e) => {
      e.stopPropagation();
      const buka = menu.hidden;
      document.querySelectorAll(".menu-jatuh").forEach((m) => { m.hidden = true; });
      menu.hidden = !buka;
      tombol.setAttribute("aria-expanded", String(buka));
    });
  };
  kepala.querySelectorAll(".akun-tombol, .grup-tombol").forEach(pasangMenu);
  // Ponsel: semua kelompok menu tampil dalam satu panel yang dibuka tombol Menu.
  const tombolPonsel = kepala.querySelector(".menu-ponsel");
  tombolPonsel.addEventListener("click", (e) => {
    e.stopPropagation();
    const buka = !kepala.classList.contains("nav-buka");
    kepala.classList.toggle("nav-buka", buka);
    tombolPonsel.setAttribute("aria-expanded", String(buka));
  });
  kepala.querySelector(".navigasi").addEventListener("click", (e) => e.stopPropagation());
  // Foto akun Google gagal dimuat (luring atau tautan kedaluwarsa): kembali ke huruf awal nama.
  kepala.querySelector(".avatar img")?.addEventListener("error", (e) => {
    const av = e.target.parentElement;
    av.textContent = av.dataset.huruf;
  }, { once: true });
  const tutupSemua = () => {
    kepala.querySelectorAll(".menu-jatuh").forEach((m) => { m.hidden = true; });
    kepala.querySelectorAll("[aria-expanded]").forEach((b) => b.setAttribute("aria-expanded", "false"));
    kepala.classList.remove("nav-buka");
    document.querySelector(".nav-bawah [data-buka-menu]")?.setAttribute("aria-expanded", "false");
  };
  // Pencarian cepat: tombol di bilah atas, Ctrl+K (⌘K), atau "/" saat tidak sedang mengetik.
  const daftarHalaman = [...menuUtama, ...lainnya].map((m) => ({ href: m.href, label: m.label, ket: KET_MENU[m.href] || "" }));
  const bukaCari = () => import("./cari-cepat.js").then((m) => m.bukaCariCepat(daftarHalaman));
  kepala.querySelector(".tombol-cari")?.addEventListener("click", bukaCari);
  document.addEventListener("keydown", (e) => {
    const mengetik = /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) || e.target.isContentEditable;
    if (((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") || (e.key === "/" && !mengetik)) {
      if (wajibMasuk) return;
      e.preventDefault();
      bukaCari();
    }
  });
  if (!wajibMasuk) {
    const { ikon } = await import("./dashboard.js");
    const cepat = [["index.html", "rumah", "Beranda"], ...MENU_CEPAT.filter(([h]) => boleh.has(h)).slice(0, 3)];
    const bawah = document.createElement("nav");
    bawah.className = "nav-bawah";
    bawah.setAttribute("aria-label", "Menu cepat");
    bawah.innerHTML = cepat.map(([h, i, t]) => `<a href="${h}"${h === aktif ? ' aria-current="page"' : ""}>${ikon(i, 22)}<span>${t}</span></a>`).join("") +
      `<button type="button" data-buka-menu aria-controls="navigasi" aria-expanded="false">${ikon("menu", 22)}<span>Menu</span></button>`;
    document.body.append(bawah);
    document.body.classList.add("ada-nav-bawah");
    bawah.querySelector("[data-buka-menu]").addEventListener("click", (e) => {
      e.stopPropagation();
      tombolPonsel.click();
      e.currentTarget.setAttribute("aria-expanded", String(kepala.classList.contains("nav-buka")));
    });
  }
  document.addEventListener("click", tutupSemua);
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") tutupSemua(); });
  // Keluar lewat halaman Masuk (yang membersihkan sesi lalu kembali ke beranda), supaya halaman dengan CSP ketat tidak perlu memuat pustaka pihak lain.
  kepala.querySelector("[data-keluar]")?.addEventListener("click", () => { location.href = "masuk.html?keluar=1"; });

  const kaki = document.createElement("footer");
  kaki.className = "kaki";
  document.body.append(kaki);
  const IKON_TEMA = {
    auto: '<circle cx="12" cy="12" r="8"/><path d="M12 4v16" /><path d="M12 4a8 8 0 010 16z" fill="currentColor"/>',
    light: '<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6L7 7M17 17l1.4 1.4M5.6 18.4L7 17M17 7l1.4-1.4"/>',
    dark: '<path d="M20 14.5A8 8 0 019.5 4 8 8 0 1020 14.5z"/>',
  };
  const NAMA_TEMA = { auto: "Otomatis", light: "Terang", dark: "Gelap" };
  const pasangTema = () => {
    const tombol = kaki.querySelector("[data-tema-ganti]");
    // Ikon menunjukkan tampilan yang sedang terlihat (bukan "otomatis"), supaya setiap klik jelas berubah.
    const m = temaGelap() ? "dark" : "light";
    tombol.innerHTML = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${IKON_TEMA[m]}</svg>`;
    tombol.title = `Tampilan: ${NAMA_TEMA[m]}. Klik untuk ganti ke ${m === "dark" ? "terang" : "gelap"}.`;
    tombol.setAttribute("aria-label", tombol.title);
  };

  if (izin === "tolak") {
    document.querySelector("main")?.replaceChildren();
    const ikonKunci = await ikonUI("gembokPerisai", 26);
    document.querySelector("main").innerHTML = `<section class="kartu tolak"><span class="ind-ikon merah">${ikonKunci}</span>
      <h1>Halaman ini bukan untuk peran Anda</h1><p>Anda masuk sebagai ${esc(PERAN[peran].nama)}. Gunakan menu di atas.</p>
      <a class="tombol utama-aksi" href="index.html">Ke beranda saya</a></section>`;
  }

  let meta = null;
  try {
    meta = await muatMeta();
  } catch (e) {
    kaki.innerHTML = `<div class="kaki-baris"><p>Data belum tersedia: ${esc(e.message)}. Jalankan pipeline di GitHub Actions terlebih dahulu.</p>
      <section class="kaki-status" aria-label="Status jaringan dan layanan"></section></div>`;
    pasangStatus(kaki, null);
    tandaiSiap();
    return izin === "tolak" ? tundaSelamanya() : null;
  }
  const umurJam = (Date.now() - new Date(meta.dibuat).getTime()) / 3.6e6;
  const status = kepala.querySelector("#status-mini");
  status.hidden = false;
  status.classList.toggle("tua", umurJam >= 36);
  status.title = `Data terakhir ${tgl(meta.tanggal_data_terakhir)} · versi ${meta.versi}`;
  status.lastElementChild.textContent = umurJam < 36 ? `Diperbarui ${waktu(meta.dibuat)}` : `Belum diperbarui ${Math.round(umurJam / 24)} hari`;
  if (meta.mode_demo && !wajibMasuk) {
    const b = document.createElement("div");
    b.className = "pita-contoh";
    b.setAttribute("role", "status");
    b.innerHTML = `<b>Data contoh.</b> Angka di sini masih untuk uji coba, bukan angka resmi. Tanda ini hilang sendiri setelah harga asli pertama dari petugas masuk.`;
    kepala.after(b);
  }
  const layanan = tautanLayanan(meta.layanan);
  kaki.innerHTML = `
    <div class="kaki-baris">
      <div class="kaki-logo">${LOGO}<div><strong>${NAMA_TAMPIL}</strong><span>powered by ${LOGO_MINI} Lintas Benteng · BPS Kab. Bengkulu Tengah · bukan angka resmi BPS</span></div></div>
      <section class="kaki-status" aria-label="Status jaringan dan layanan"></section>
      <div class="kaki-kanan">
        ${layanan ? `<nav class="kaki-tautan" aria-label="Layanan pengguna">${layanan}</nav>` : ""}
        <button type="button" class="tema-ikon" data-tema-ganti></button>
      </div>
    </div>
    <p class="kaki-catatan">Sumber: BPS, SP2KP Kemendag, PIHPS Bank Indonesia, BMKG, Pemda, Open-Meteo (CC BY 4.0), peta © OpenStreetMap · © ${new Date().getFullYear()}${meta.versi ? ` · v${esc(meta.versi)}` : ""}</p>`;
  pasangStatus(kaki, meta);
  const tampilPasang = () => {
    if (!ajakanPasang || kaki.querySelector("[data-pasang]")) return;
    const b = document.createElement("button");
    b.type = "button";
    b.className = "tombol kecil utama-aksi";
    b.dataset.pasang = "";
    b.textContent = "Pasang aplikasi";
    b.title = "Pasang Takar Pangan di layar utama ponsel atau komputer";
    b.addEventListener("click", async () => {
      ajakanPasang?.prompt();
      const pilih = await ajakanPasang?.userChoice.catch(() => null);
      if (pilih?.outcome === "accepted") b.remove();
      ajakanPasang = null;
    });
    kaki.querySelector(".kaki-kanan")?.prepend(b);
  };
  tampilPasang();
  document.addEventListener("lbp-bisa-dipasang", tampilPasang);
  kaki.querySelector("[data-tema-ganti]").addEventListener("click", () => {
    // Matikan animasi warna sesaat supaya semua bagian berganti serentak, tanpa kedip.
    const akar = document.documentElement;
    akar.classList.add("ganti-tema");
    setTema(temaGelap() ? "light" : "dark");
    pasangTema();
    requestAnimationFrame(() => requestAnimationFrame(() => akar.classList.remove("ganti-tema")));
  });
  pasangTema();
  // Grafik kanvas baru memakai huruf Plex setelah berkasnya termuat.
  try { await document.fonts?.ready; } catch { /* abaikan */ }
  tandaiSiap();
  pasangPembaruan(meta);
  pasangHitungNaik();
  pasangGerak();
  pasangGulirTabel();
  // Tombol "Tanya" (chatbot Tanya Takar) di pojok kanan bawah semua halaman.
  if (!wajibMasuk) import("./tanya.js").then((m) => m.pasangTombolTanya(meta)).catch(() => {});
  if (pengguna?.sumber === "firebase") {
    segarkanSesiFirebase(pengguna);
    // Galat di perangkat ini dicatat untuk Administrator (beranda admin, panel Galat di perangkat pengguna).
    import("./galat-klien.js").then((m) => {
      removeEventListener("error", tampungGalat);
      removeEventListener("unhandledrejection", tampungGalat);
      m.pasangCatatGalat(pengguna, galatAwal.splice(0));
    }).catch(() => {});
  }
  return izin === "tolak" ? tundaSelamanya() : meta;
}

/* ---------- akun Firebase: cocokkan sesi lokal dengan data akun terbaru di Firestore
 * Kalau admin mengubah peran atau izin, menonaktifkan, atau menghapus akun, perubahan itu berlaku saat halaman dibuka. */
// Akun diperiksa ulang paling sering tiap 3 menit per tab (bukan tiap halaman), supaya kuota baca Firestore hemat.
// Hak akses yang sebenarnya tetap dijaga aturan Firestore di server, jadi jeda ini hanya memengaruhi menu yang tampil.
const JEDA_CEK_AKUN_MS = 3 * 60e3;
async function segarkanSesiFirebase(lama) {
  const kunciCek = `lbp-cek-akun-${lama.uid || lama.id}`;
  let terakhir = 0;
  try { terakhir = Number(sessionStorage.getItem(kunciCek)) || 0; } catch { /* abaikan */ }
  if (Date.now() - terakhir < JEDA_CEK_AKUN_MS) {
    import("./kehadiran.js").then((m) => m.pasangKehadiran(lama)).catch(() => {});
    return;
  }
  try {
    const fk = await import("./firebase-klien.js");
    const user = await fk.penggunaKini();
    let akun = null;
    if (user) {
      const { fb, db } = await fk.firebaseSiap();
      const d = await fb.getDoc(fb.doc(db, fk.KOLEKSI_PENGGUNA, user.uid));
      akun = d.exists() ? { uid: user.uid, ...d.data() } : null;
    }
    if (!user || !akun || akun.status !== "aktif" || !PERAN[akun.peran]) {
      await keluar();
      location.replace(`masuk.html?status=${encodeURIComponent(akun?.status || (user ? "hilang" : "keluar"))}`);
      return;
    }
    catatPemakaian(fk, user.uid);
    const baru = await fk.sesiAkun(akun);
    try { sessionStorage.setItem(kunciCek, String(Date.now())); } catch { /* abaikan */ }
    const beda = baru.peran !== lama.peran || JSON.stringify(baru.halaman) !== JSON.stringify(lama.halaman ?? null) || baru.nama !== lama.nama;
    // Kehadiran dan log aktivitas (dilihat Administrator di beranda); lokasi hanya bila pengguna memilih membagikan.
    if (!beda) import("./kehadiran.js").then((m) => m.pasangKehadiran(baru)).catch(() => {});
    if (beda) {
      simpanSesiFirebase(baru);
      location.reload();
    } else if ((baru.foto || null) !== (lama.foto || null)) {
      simpanSesiFirebase(baru); // foto akun Google tampil mulai halaman berikutnya
    }
  } catch (e) {
    // Tanpa sinyal atau Firebase sedang bermasalah: tetap pakai sesi yang ada, dicoba lagi saat halaman berikutnya.
    console.warn("Akun belum bisa diperiksa", e);
  }
}

/**
 * Catat sekali sehari bahwa akun ini memakai sistem (waktu server). Dipakai untuk indikator pemakaian (adopsi) di
 * halaman Capaian; yang diterbitkan hanya jumlah akun aktif, bukan siapa atau kapan.
 */
async function catatPemakaian(fk, uid) {
  const kunci = `lbp-aktif-${uid}`;
  const hari = new Date().toISOString().slice(0, 10);
  try { if (localStorage.getItem(kunci) === hari) return; } catch { return; }
  try {
    const { fb, db } = await fk.firebaseSiap();
    await fb.updateDoc(fb.doc(db, fk.KOLEKSI_PENGGUNA, uid), { terakhir_aktif: fb.serverTimestamp() });
    localStorage.setItem(kunci, hari);
  } catch { /* dicoba lagi saat halaman berikutnya */ }
}

/* ---------- tabel lebar yang digeser ke samping bisa dijangkau keyboard (Tab lalu panah kiri/kanan), WCAG 2.1 */
function tandaiGulir(akar) {
  for (const el of akar.querySelectorAll?.(".gulir-tabel:not([tabindex])") || []) {
    const judul = el.closest("section, .kartu")?.querySelector("h2, h3")?.textContent?.trim();
    el.tabIndex = 0;
    el.setAttribute("role", "region");
    el.setAttribute("aria-label", `${judul ? `${judul}: ` : ""}tabel, geser ke samping untuk melihat semua kolom`);
  }
}
function pasangGulirTabel() {
  tandaiGulir(document);
  new MutationObserver((ubah) => {
    for (const u of ubah) for (const n of u.addedNodes) if (n.nodeType === 1) tandaiGulir(n.parentElement || n);
  }).observe(document.body, { childList: true, subtree: true });
}

/* ---------- angka indikator menghitung naik saat muncul (mis. 0 → 92%) */
const POLA_ANGKA = /^(\d{1,3}(?:\.\d{3})*|\d+)(?:,(\d+))?(%?)$/;
function hitungNaik(el) {
  const teks = [...el.childNodes].find((n) => n.nodeType === 3 && n.textContent.trim());
  const m = teks?.textContent.trim().match(POLA_ANGKA);
  if (!m) return;
  const desimal = m[2] ? m[2].length : 0;
  const tujuan = Number(`${m[1].replace(/\./g, "")}.${m[2] || 0}`);
  if (!(tujuan > 0)) return;
  const tulis = (x) => `${x.toLocaleString("id-ID", { minimumFractionDigits: desimal, maximumFractionDigits: desimal })}${m[3]}`;
  const akhir = teks.textContent;
  const mulai = performance.now(), lama = 900;
  const langkah = (kini) => {
    const t = Math.min(1, (kini - mulai) / lama);
    const nilai = tujuan * (1 - Math.pow(1 - t, 3));
    teks.textContent = t < 1 ? tulis(desimal ? nilai : Math.round(nilai)) : akhir;
    if (t < 1) requestAnimationFrame(langkah);
  };
  requestAnimationFrame(langkah);
}
function pasangHitungNaik() {
  if (!window.matchMedia || matchMedia("(prefers-reduced-motion: reduce)").matches || !("MutationObserver" in window)) return;
  const sudah = new WeakSet();
  const pindai = (akar) => akar.querySelectorAll?.(".kpi-angka, .ind-nilai, .dsb-k-atas strong, .kpi .nilai, .ringkas-angka").forEach((el) => {
    if (sudah.has(el)) return;
    sudah.add(el);
    hitungNaik(el);
  });
  pindai(document);
  new MutationObserver((daftar) => daftar.forEach((d) => d.addedNodes.forEach((n) => { if (n.nodeType === 1) pindai(n.parentElement || n); })))
    .observe(document.body, { childList: true, subtree: true });
}

/* ---------- pembaruan situs
 * GitHub Pages mengizinkan browser menyimpan berkas sampai 10 menit, jadi perangkat lain bisa sempat melihat versi lama.
 * Service worker memaksa browser selalu menanyakan versi terbaru ke server (murah, cukup dicek tanda versinya),
 * dan halaman yang sedang terbuka memeriksa meta.json berkala lalu menawarkan muat ulang bila ada versi baru. */
const tandaVersi = (m) => `${m?.commit || ""}|${m?.dibuat || ""}`;
function pasangPembaruan(meta) {
  if ("serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost")) {
    navigator.serviceWorker.register("sw.js", { updateViaCache: "none" }).catch(() => {});
  }
  if (!meta) return;
  if (meta.login === "firebase" && sesi()?.sumber === "firebase") pantauDataBaru(meta);
  const awal = tandaVersi(meta);
  let sudahDitawarkan = false;
  const periksa = async () => {
    if (sudahDitawarkan || document.visibilityState !== "visible") return;
    try {
      const r = await fetch(`data/meta.json?t=${Date.now()}`, { cache: "no-store" });
      if (!r.ok) return;
      if (tandaVersi(await r.json()) === awal) return;
    } catch { return; }
    sudahDitawarkan = true;
    const p = document.createElement("div");
    p.className = "pita-baru";
    p.setAttribute("role", "status");
    p.innerHTML = `<span>Ada versi terbaru dari situs ini.</span><button type="button" class="tombol utama-aksi">Muat ulang</button>`;
    p.querySelector("button").addEventListener("click", () => location.reload());
    document.body.append(p);
  };
  setInterval(periksa, 3 * 60 * 1000);
  document.addEventListener("visibilitychange", periksa);
}

/**
 * Ada isian yang sudah diubah orang tapi belum disimpan? Kalau ada, halaman jangan dimuat ulang otomatis.
 * Yang dihitung hanya isian yang benar-benar diubah orang (bukan yang diisi program, misalnya pilihan grafik),
 * berada di dalam formulir atau berupa kotak teks, dan isinya kini berbeda dari saat mulai disentuh.
 */
const nilaiAwalIsian = new WeakMap();
const isianDisentuh = new Set();
const nilaiIsian = (el) => (el.type === "checkbox" || el.type === "radio" ? String(el.checked) : el.value);
document.addEventListener("focusin", (e) => {
  const el = e.target;
  if (el.matches?.("input, textarea, select") && !nilaiAwalIsian.has(el)) nilaiAwalIsian.set(el, nilaiIsian(el));
}, true);
document.addEventListener("input", (e) => { if (e.isTrusted && e.target.matches?.("input, textarea, select")) isianDisentuh.add(e.target); }, true);
document.addEventListener("submit", (e) => { e.target.querySelectorAll?.("input, textarea, select").forEach((el) => isianDisentuh.delete(el)); }, true);
function adaIsianBelumDisimpan() {
  if (document.querySelector("dialog[open], [data-belum-disimpan]")) return true;
  return [...isianDisentuh].some((el) => el.isConnected && (el.closest("form") || el.matches("textarea, input:not([type]), input[type=text], input[type=number], input[type=email], input[type=password]"))
    && nilaiIsian(el) !== nilaiAwalIsian.get(el));
}

const KUNCI_GULIR = "lbp-gulir-muat-ulang";
try {
  const g = JSON.parse(sessionStorage.getItem(KUNCI_GULIR) || "null");
  if (g && g.url === location.href) {
    sessionStorage.removeItem(KUNCI_GULIR);
    addEventListener("load", () => setTimeout(() => scrollTo(0, g.y), 300), { once: true });
  }
} catch { /* abaikan */ }

/**
 * Data langsung: pantau dokumen lbp_data/meta.json. Begitu mesin selesai mengolah data baru, halaman dimuat ulang
 * sendiri (posisi gulir dipertahankan). Bila sedang ada isian yang belum disimpan, cukup tampilkan pita pemberitahuan.
 */
async function pantauDataBaru(meta) {
  try {
    const fk = await import("./firebase-klien.js");
    if (!(await fk.penggunaKini())) return;
    const { fb, db } = await fk.firebaseSiap();
    let ditawarkan = false;
    fb.onSnapshot(fb.doc(db, "lbp_data", "meta.json"), async (d) => {
      if (!d.exists()) return;
      let baru;
      try { baru = JSON.parse(d.data().isi); } catch { return; }
      if (!baru.dibuat || String(baru.dibuat) <= String(meta.dibuat)) return;
      // Simpan dulu (ditunggu) sebelum memuat ulang, supaya halaman berikutnya memakai versi data yang baru.
      await tulisSimpanan("meta.json", String(baru.dibuat), d.data().isi);
      // Mode Videotron memperbarui isinya sendiri, supaya layar penuh tidak terputus oleh muat ulang.
      if (document.querySelector(".videotron")) {
        catatMetaBaru(baru);
        meta = { ...meta, dibuat: baru.dibuat };
        window.dispatchEvent(new CustomEvent("lbp:data-baru", { detail: baru }));
        return;
      }
      const muatUlang = () => {
        try { sessionStorage.setItem(KUNCI_GULIR, JSON.stringify({ url: location.href, y: scrollY })); } catch { /* abaikan */ }
        location.reload();
      };
      if (document.visibilityState === "visible" && !adaIsianBelumDisimpan()) { muatUlang(); return; }
      if (document.visibilityState !== "visible") {
        document.addEventListener("visibilitychange", () => { if (!adaIsianBelumDisimpan()) muatUlang(); }, { once: true });
      }
      if (ditawarkan) return;
      ditawarkan = true;
      const p = document.createElement("div");
      p.className = "pita-baru";
      p.setAttribute("role", "status");
      p.innerHTML = `<span>Data baru sudah masuk (${esc(waktu(baru.dibuat))}).</span><button type="button" class="tombol utama-aksi">Tampilkan</button>`;
      p.querySelector("button").addEventListener("click", muatUlang);
      document.body.append(p);
    }, (e) => console.warn("pantau data baru berhenti:", e?.code || e));
  } catch (e) {
    console.warn("pantau data baru tidak jalan:", e?.code || e);
  }
}

// Tautan unduhan berkas data (misalnya CSV harga) di mode Firebase: ambil dari Firestore, bukan dari hosting.
document.addEventListener("click", async (e) => {
  const a = e.target.closest?.('a[href^="data/"][download]');
  if (!a || !modeFirebase()) return;
  const nama = a.getAttribute("href").slice(5).split("?")[0];
  if (BERKAS_PUBLIK.has(nama)) return;
  e.preventDefault();
  try {
    const isi = await muatTeks(nama);
    unduhTeks(nama.split("/").pop(), isi, nama.endsWith(".csv") ? "text/csv" : "application/json");
  } catch (galat) {
    alert(`Berkas belum bisa diunduh: ${galat.message || galat}`);
  }
});

/** Panel status jaringan dan layanan di kaki halaman (dimuat terpisah supaya halaman tidak menunggu). */
function pasangStatus(kaki, meta) {
  const wadah = kaki.querySelector(".kaki-status");
  if (!wadah) return;
  muatMeta().catch(() => null).then((m) => {
    const firebase = (m || meta)?.login === "firebase";
    return import("./status-layanan.js").then((s) => s.pasangStatusLayanan(wadah, { meta, firebase, masuk: firebase && sesi()?.sumber === "firebase" }));
  }).catch(() => { wadah.hidden = true; });
}

function tautanLayanan(l) {
  if (!l) return "";
  const t = [];
  if (l.url_pengaduan_eksternal) t.push(`<a href="${esc(l.url_pengaduan_eksternal)}">Pengaduan</a>`);
  else if (l.url_pengaduan) t.push(`<a href="${esc(l.url_pengaduan)}">Laporkan data</a>`);
  if (l.url_survei_eksternal) t.push(`<a href="${esc(l.url_survei_eksternal)}">Survei kepuasan</a>`);
  else if (l.url_survei) t.push(`<a href="${esc(l.url_survei)}">Survei kepuasan</a>`);
  return t.join("");
}

export function tampilkanGalat(wadah, e) {
  wadah.innerHTML = `<div class="pesan galat">Gagal memuat data: ${esc(e.message || e)}</div>`;
}

export function unduhTeks(namaBerkas, isi, tipe = "text/csv") {
  const blob = new Blob([isi], { type: `${tipe};charset=utf-8` });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = namaBerkas;
  document.body.append(a);
  a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
}

export function keCSV(kolom, baris) {
  const kutip = (v) => {
    const s = String(v ?? "");
    return /[",\n;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return [kolom.join(","), ...baris.map((b) => kolom.map((k) => kutip(b[k])).join(","))].join("\n") + "\n";
}
