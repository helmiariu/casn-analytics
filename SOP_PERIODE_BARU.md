# SOP Pembukaan Periode Seleksi CASN Baru (Panduan 5 Menit)

Dokumen ini adalah panduan cepat untuk menyiapkan repositori `casn-analytics` saat seleksi CPNS/CASN periode tahun baru resmi dibuka.

---

## 1. Perbarui `config/pipeline.json`

1. Ubah `active_year` ke tahun seleksi yang baru (misalnya `2027`).
2. Pada array `periods`, ubah entri tahun sebelumnya menjadi `"status": "archived"` (dan sesuaikan `label` jika perlu, misalnya `"CASN 2026 (Arsip)"`).
3. Tambahkan entri baru untuk tahun aktif di `periods`:

```json
{
  "active_year": 2027,
  "event_keyword": "Nasional",
  "min_formasi_rows": 1000,
  "required_raw_columns": [
    "id",
    "instansi",
    "nama_jabatan",
    "jumlah",
    "penghasilan_min",
    "penghasilan_max"
  ],
  "periods": [
    {
      "year": 2027,
      "label": "CASN 2027 (Aktif)",
      "status": "active",
      "stats_file": "stats_2027.json",
      "formasi_file": "casn_nasional_2027.json"
    },
    {
      "year": 2026,
      "label": "CASN 2026 (Arsip)",
      "status": "archived",
      "stats_file": "stats_2026.json",
      "formasi_file": "casn_nasional_2026.json"
    }
  ]
}
```

---

## 2. Kunci Aturan Cache Tahun Arsip di `public/_headers`

1. Ubah aturan cache tahun lama menjadi `immutable` agar CDN/browser menyimpan arsip secara permanen.
2. Tambahkan aturan cache `max-age=300, must-revalidate` untuk tahun aktif yang baru:

```text
/data/periods.json
  Cache-Control: public, max-age=300, must-revalidate

/data/*2027.json
  Cache-Control: public, max-age=300, must-revalidate

/data/*2026.json
  Cache-Control: public, max-age=31536000, immutable
```

---

## 3. Buat File CSV Snapshot Pelamar Baru

Buat file baru di `raw-data/pelamar_snapshots/pelamar_<tahun>.csv` (contoh: `pelamar_2027.csv`) dengan header standar:

```csv
tanggal,instansi,pelamar,submit
```

---

## 4. Verifikasi Endpoint API SSCASN lewat DevTools

Sebelum menarik data formasi secara otomatis, pastikan struktur API BKN tidak berubah:

1. Buka portal resmi SSCASN di browser, lalu buka **DevTools** (`F12`) -> tab **Network**.
2. Cari dan periksa respons dari:
   - `https://api-rekrutmen.bkn.go.id/portal/api/event` — pastikan ada event yang mengandung kata kunci `"Nasional"` (sesuai `event_keyword` di `config/pipeline.json`) dan catat nilai `id`-nya.
   - `https://api-rekrutmen.bkn.go.id/portal/api/spf/{id}` — pastikan respons mengembalikan daftar formasi dengan kolom wajib (`id`, `instansi`, `nama_jabatan`, `jumlah`, `penghasilan_min`, `penghasilan_max`).
3. Jika struktur API sudah sesuai, commit & push perubahan di atas ke GitHub, lalu buka tab **Actions** -> pilih workflow **Sync & Deploy CASN Analytics** -> klik **Run workflow** (`workflow_dispatch`).
