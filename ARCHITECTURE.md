# Arsitektur Proyek `casn-analytics`

Dokumen ini menjelaskan struktur folder utama, skema JSON dataset yang digunakan aplikasi, serta alur pemrosesan data mulai dari input API/CSV hingga proses build Astro.

---

## 1. Struktur Folder Utama

```text
casn-analytics/
├── .github/
│   └── workflows/
│       └── sync-casn.yml        # GitHub Actions: sync dataset, ringkasan eksekusi, build Astro, & deploy Cloudflare
├── config/
│   └── pipeline.json            # Konfigurasi tahun aktif, daftar periode, & validasi kolom API SSCASN
├── raw-data/
│   ├── pelamar_snapshots/
│   │   └── pelamar_2026.csv     # Input CSV snapshot pelamar & submit per instansi (tanggal,instansi,pelamar,submit)
│   ├── instansi_alias.csv       # Mapping alias nama instansi sosmed/BKN -> nama instansi resmi
│   └── sscasn_portal-sscasn_kv.json  # Dump formasi mentah hasil fetch API (di-ignore Git)
├── scripts/
│   ├── fetch_sscasn.py          # Mengambil data formasi Nasional dari API BKN & memangkas kolom berat
│   └── build_dataset.py         # Menggabungkan formasi + CSV pelamar menjadi JSON agregasi & dataset utama
├── public/
│   ├── _headers                 # Aturan Cache-Control Cloudflare (revalidate tahun aktif, immutable arsip)
│   └── data/
│       ├── periods.json         # Daftar periode seleksi aktif & arsip hasil generate pipeline
│       ├── stats_2026.json      # Ringkasan KPI, meta timestamp, instansi_summary, top_jabatan, pelamar_history
│       └── casn_nasional_2026.json # Dataset lengkap seluruh formasi Nasional untuk eksplorasi client-side
├── src/
│   ├── layouts/
│   │   └── MainLayout.astro     # Kerangka layout utama halaman
│   ├── pages/
│   │   └── index.astro          # Entry page: membaca stats_2026.json saat build & merender dashboard
│   ├── components/
│   │   ├── NasionalSummaryCard.tsx  # Kartu ringkasan KPI nasional & grafik riwayat pelamar
│   │   ├── TopPeluangCard.tsx       # Kartu peringkat peluang/rasio keketatan per instansi
│   │   ├── FormasiExplorer.tsx      # Tabel interaktif pencari formasi (fetch casn_nasional_2026.json)
│   │   └── ui/                      # Komponen UI dasar (card, table, input, select, sheet, dll.)
│   ├── lib/
│   │   └── utils.ts             # Fungsi utilitas frontend
│   └── styles/
│       └── global.css           # Konfigurasi gaya global & Tailwind CSS
├── astro.config.mjs             # Konfigurasi Astro (adapter Cloudflare, integrasi React & Tailwind v4)
├── package.json                 # Dependensi dan skrip npm (dev, build, preview, deploy)
└── wrangler.jsonc               # Konfigurasi deployment Cloudflare
```

---

## 2. Contoh 1 Baris Skema JSON

Dataset output di `public/data/` terdiri dari dua file utama: daftar formasi lengkap (`casn_nasional_2026.json`) dan ringkasan statistik (`stats_2026.json`).

### A. `public/data/casn_nasional_2026.json` (1 baris record formasi)

```json
{
  "id": "00261547-6a04-4ea1-adc5-eb20c1e42ddc",
  "instansi": "Badan Gizi Nasional",
  "jenis_pengadaan": "CPNS",
  "jenis_formasi": "UMUM",
  "jabatan_kode": "JP4291044",
  "nama_jabatan": "PENELAAH TEKNIS KEBIJAKAN",
  "group_pendidikan": "Diploma IV | S-1/Sarjana",
  "nama_pendidikan": "D-IV AKUNTANSI | S-1 SISTEM INFORMASI | S-1 TEKNIK INFORMATIKA | S-1 AKUNTANSI | S-1 ILMU EKONOMI | S-1 EKONOMI | S-1 MANAJEMEN | S-1 HUKUM | S-1 EKONOMI PEMBANGUNAN | S-1 TEKNOLOGI INFORMASI | S-1 ADMINISTRASI PUBLIK | S-1 ILMU HUKUM | S-1 ILMU PEMERINTAHAN",
  "lokasi_formasi": "Badan Gizi Nasional | KPPG Kelas II Penajam Paser Utara | Subbagian Tata Usaha KPPG Kelas II Penajam Paser Utara",
  "is_disabilitas": "0",
  "jumlah": 3,
  "usia_min": 18,
  "usia_max": 35,
  "penghasilan_min": 6360320.0,
  "penghasilan_max": 7700650.0,
  "is_butuh_str": null
}
```

### B. `public/data/stats_2026.json` (1 baris item `instansi_summary`)

```json
{
  "instansi": "Kementerian Kehutanan",
  "total_formasi": 3782,
  "total_kuota": 70000,
  "gaji_min_avg": 2491462,
  "gaji_max_avg": 6921867,
  "gaji_tertinggi": 8500000.0,
  "pelamar": 234001,
  "submit": 123684,
  "rasio_ketat": 1.77,
  "persen_submit": 52.9,
  "peluang_persen": 56.6
}
```

---

## 3. Alur Singkat: Input CSV / API sampai Build Astro

```mermaid
flowchart LR
    API["API SSCASN BKN<br/>(event & spf)"] -->|"scripts/fetch_sscasn.py<br/>(manual / workflow_dispatch)"| RAW["raw-data/sscasn_portal-sscasn_kv.json"]
    CSV["raw-data/pelamar_snapshots/*.csv<br/>(snapshot pelamar)"] --> BUILD_PY["scripts/build_dataset.py"]
    RAW --> BUILD_PY
    FALLBACK["Fallback: public/data/casn_nasional_2026.json<br/>(jika dump mentah tidak ada)"] -.-> BUILD_PY
    BUILD_PY --> STATS["public/data/stats_2026.json"]
    BUILD_PY --> FULL["public/data/casn_nasional_2026.json"]
    BUILD_PY --> PERIODS["public/data/periods.json"]
    STATS -->|"import statis saat build"| ASTRO["Astro Build (src/pages/index.astro)<br/>-> dist/ (Cloudflare Workers)"]
    FULL -->|"fetch() di browser"| EXPLORER["FormasiExplorer.tsx"]
    ASTRO -->|"wrangler-action@v3"| CF["Cloudflare Workers"]
```

1. **Pengambilan Data Formasi (`scripts/fetch_sscasn.py`)**
   - Mengambil daftar event dari `https://api-rekrutmen.bkn.go.id/portal/api/event` untuk menemukan ID event `"Nasional"`, lalu mengunduh seluruh formasi dari endpoint `/portal/api/spf/{id}`.
   - Membuang kolom teks berukuran besar (`jobdesc`, `persyaratan`, `event_id`, `rekrutmen_id`, `nama_event`, `periode`) dan menyimpan hasilnya ke `raw-data/sscasn_portal-sscasn_kv.json` (tidak di-commit ke Git).
   - Dijalankan manual secara lokal atau melalui trigger `workflow_dispatch` pada `.github/workflows/sync-casn.yml`.

2. **Input Snapshot Pelamar (`raw-data/pelamar_snapshots/*.csv`)**
   - Berisi data historis pelamar per instansi dengan kolom `tanggal,instansi,pelamar,submit`.
   - Setiap kali ada `push` yang mengubah file CSV di folder ini, GitHub Actions otomatis menjalankan langkah build dataset tanpa perlu scraping ulang API BKN.

3. **Pemrosesan & Agregasi (`scripts/build_dataset.py`)**
   - Membaca konfigurasi `config/pipeline.json` untuk menentukan `active_year` dan daftar periode.
   - `load_formasi_nasional()` membaca `raw-data/sscasn_portal-sscasn_kv.json`, atau otomatis memakai fallback dari `public/data/casn_nasional_<tahun>.json` dan `public/data/stats_<tahun>.json` apabila file dump mentah tidak tersedia.
   - `load_and_match_pelamar()` menggabungkan seluruh CSV snapshot dan mencocokkan nama instansi menggunakan `raw-data/instansi_alias.csv` serta pencocokan fuzzy (`difflib.get_close_matches`).
   - `build_outputs()` menghitung KPI nasional, agregasi per instansi (`rasio_ketat`, `persen_submit`, `peluang_persen`), `top_jabatan`, serta `pelamar_history`, lalu menulis `public/data/stats_<tahun>.json`, `public/data/casn_nasional_<tahun>.json` (beserta format lookup dictionary untuk efisiensi ukuran data), dan `public/data/periods.json`.

4. **Build Astro, Cache Headers & Deploy Cloudflare (`sync-casn.yml`)**
   - Saat `npm run build` (`astro build`), `src/pages/index.astro` mengimpor `public/data/stats_<tahun>.json` secara langsung dan meneruskan datanya ke komponen React (`NasionalSummaryCard`, `TopPeluangCard`, `FormasiExplorer`) dengan adapter `@astrojs/cloudflare`.
   - Saat halaman dibuka pengguna, `FormasiExplorer.tsx` mengambil `/data/casn_nasional_<tahun>.json` melalui `fetch()` dengan aturan cache dari `public/_headers` (singkat untuk tahun aktif, `immutable` untuk tahun arsip).
   - GitHub Actions otomatis menuliskan ringkasan eksekusi ke `$GITHUB_STEP_SUMMARY`, melakukan commit & push perubahan data ke GitHub, lalu menjalankan `npm run build` dan deploy langsung ke Cloudflare Workers via `cloudflare/wrangler-action@v3`.
