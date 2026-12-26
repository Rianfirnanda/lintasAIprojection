# Takar Pangan 10•21 (Lintas Benteng Projection)

Pemantauan dan prakiraan harga pangan Kabupaten Bengkulu Tengah untuk Tim Pengendalian Inflasi Daerah (TPID), dibuat di lingkungan BPS Kabupaten Bengkulu Tengah.

**Situs:** https://takarpangan.web.app

> **Repositori ini adalah versi awal.** Pengembangan dan penerbitan situs sekarang berlangsung di [BPS-BengkuluTengah/TakarPangan](https://github.com/BPS-BengkuluTengah/TakarPangan). Alur otomatis di sini sudah dimatikan dan datanya berhenti diperbarui pada 9 Desember 2026.

Nama 10•21 berarti 10 komoditas pokok dan 21 variannya: beras, daging ayam, telur ayam, daging sapi, bawang merah, bawang putih, cabai merah, cabai rawit, minyak goreng, dan gula pasir.

## Fitur

- **Dasbor TPID dan halaman harga:** harga terakhir, perubahan, grafik, serta perbandingan dengan Kepahiang, Kota Bengkulu, dan Provinsi Bengkulu.
- **Prakiraan 7, 14, dan 30 hari** dengan rentang 80%, termasuk menjelang hari raya. Tiap varian diberi status *Valid* atau *Eksperimen* menurut hasil uji pada data lama.
- **Peringatan harga** untuk lonjakan, risiko hari raya, dan data yang terlambat, dengan notifikasi Telegram dan email.
- **Pemeriksaan mutu data:** data ganda, harga tidak wajar, harga yang tidak diperbarui, dan antrean validasi manusia.
- **Catat Harga** untuk petugas pasar, tetap bisa dipakai tanpa sinyal.
- **Berita lokal** tentang harga pangan yang dicari dan dinilai otomatis. Harga dari berita tidak masuk ke data resmi.
- **Laporan** mingguan sampai tahunan, bahan rapat TPID, **Tanya Takar**, dan **Mode Videotron**.
- **Akses per peran:** Masyarakat, Petugas Lapangan, Operator Data, Analis, TPID, dan Administrator.

Prakiraan dan rekomendasi adalah bahan pertimbangan, bukan angka resmi. Keputusan tetap di tangan manusia.

## Sumber data

| Sumber | Isi |
|---|---|
| SP2KP Kementerian Perdagangan | Harga harian pasar acuan |
| PIHPS Bank Indonesia | Harga Provinsi dan Kota Bengkulu |
| BPS Web API | Inflasi dan Nilai Tukar Petani |
| Petugas BPS dan Pemda | Harga pasar, stok, dan pasokan (unggahan) |
| BMKG dan Open-Meteo | Prakiraan cuaca dan riwayat cuaca |

AI (Gemini dengan cadangan lain, dibantu pencarian Tavily) dipakai untuk mencari kandidat sumber data dan menilai berita. Kandidat tetap harus diverifikasi analis.

## Cara kerja

```
Sumber data → pipeline Python (GitHub Actions) → cek mutu → analisis → situs statis (Firebase Hosting)
                                                                          ↕
                                                       Firestore: login dan kiriman petugas
```

## Menjalankan di komputer sendiri

Perlu Python 3.11.

```bash
pip install -r requirements.txt
python -m pipeline jalankan --keluaran site/data --tanpa-github
python -m http.server 8000 --directory site
```

Lalu buka http://localhost:8000.

## Pengujian

```bash
python -m pytest -q      # mesin pengolahan data
npm test                 # skrip situs (Node.js)
npm install
npm run uji:aturan       # aturan Firestore, perlu Java 21
```

## Isi repositori

| Folder | Isi |
|---|---|
| `pipeline/` | Pengambilan data, cek mutu, prakiraan, peringatan, laporan |
| `site/` | Halaman web |
| `config/` | Komoditas, pasar, wilayah, sumber, dan pengaturan |
| `data/` | Data harga, konteks, validasi, dan registri model |
| `tests/`, `tests_js/`, `tests_firebase/` | Pengujian |
| `.github/workflows/` | Alur otomatis |

## Dokumentasi

- [Panduan operasional per peran](docs/PANDUAN_OPERASIONAL.md)
- [Pemasangan Firebase](docs/FIREBASE.md)
- [Daftar cek peluncuran](docs/PELUNCURAN.md)
- [Kebijakan model](docs/KEBIJAKAN_MODEL.md), [model musiman](docs/MODEL_MUSIMAN.md), dan [kriteria trust cabai](docs/KRITERIA_TRUST_CABAI.md)

## Privasi

Repositori ini publik. Jangan mengunggah nama, NIK, nomor HP, atau alamat pedagang, dan jangan menaruh kunci API di kode. Kunci disimpan di GitHub Secrets.
