# CASN Analytics

Dashboard analitik interaktif untuk memantau statistik pelamar, rasio keketatan instansi, dan eksplorasi ribuan formasi seleksi CASN/CPNS nasional secara real-time dan responsif.

![CASN Analytics Preview](./public/og-image.png)

## ✨ Fitur Utama

- **Ringkasan Nasional & Tren Pelamar:** Menampilkan KPI agregat (total formasi, kuota kursi, pelamar, dan berkas submit) lengkap dengan riwayat pertumbuhan antar-rilis statistik BKN.
- **Top 5 & Peringkat Lengkap Peluang Instansi:** Peringkat instansi berdasarkan rasio kuota berbanding berkas submit (mode *Peluang Tertinggi* / paling longgar maupun *Terendah* / paling ketat), dilengkapi panel pencarian interaktif dan sinkronisasi filter langsung ke tabel utama.
- **Eksplorasi Formasi dengan Cascading Filter:**
  - Filter bertingkat otomatis (*Instansi*, *Jenis Formasi*, *Kualifikasi Pendidikan*, *Nama Jabatan*, dan *Lokasi Penempatan*) yang saling menyesuaikan opsi yang tersedia.
  - Dropdown pencarian cepat (*morph search select*) yang ramah layar sentuh tanpa memicu keyboard virtual secara tidak sengaja.
  - Ringkasan otomatis jumlah instansi, posisi, dan total kuota kursi saat memilih kualifikasi pendidikan tertentu.
- **Tabel Dinamis & Detail Rincian Jabatan:**
  - Pengaturan visibilitas kolom (*Instansi, Penempatan, Pendidikan, Jenjang, Formasi, Pengadaan, Rentang Gaji, Batas Usia, Keketatan Instansi*) yang tersimpan otomatis di `localStorage`.
  - Pengurutan (*sorting*) berdasarkan Kuota, Rentang Gaji, maupun Keketatan Instansi, serta pagination dengan navigasi cepat ke halaman spesifik.
  - Panel rincian jabatan (*Responsive Sheet*: muncul dari bawah pada mobile `< 740px` dan dari sisi kanan pada desktop) untuk melihat detail unit penempatan, syarat STR, aksesibilitas disabilitas, dan daftar lengkap jurusan yang diterima.

## 🛠️ Teknologi yang Digunakan

- **Framework:** [Astro](https://astro.build/) (Island Architecture)
- **UI & Interaktivitas:** [React](https://react.dev/) & TypeScript
- **Styling & Komponen:** [Tailwind CSS](https://tailwindcss.com/), [shadcn/ui](https://ui.shadcn.com/), [Lucide Icons](https://lucide.dev/)
- **Data Pipeline:** Python (agregasi data formasi SSCASN & riwayat snapshot pelamar CSV ke JSON statis berkinerja tinggi)

## 📂 Struktur Proyek

```text
casn-analytics/
├── public/
│   ├── data/
│   │   ├── casn_nasional_2026.json   # Dataset rincian formasi jabatan nasional
│   │   └── stats_2026.json           # Agregat KPI nasional, peringkat instansi & riwayat pelamar
│   ├── favicon.svg
│   └── og-image.png
├── scripts/
│   └── build_dataset.py              # Skrip pemrosesan & pembaruan dataset JSON
├── src/
│   ├── components/
│   │   ├── ui/                       # Komponen dasar shadcn/ui (Sheet, Button, Input, dll)
│   │   ├── NasionalSummaryCard.tsx   # Bento kiri atas: KPI & tren pelamar nasional
│   │   ├── TopPeluangCard.tsx        # Bento kanan atas: Peringkat peluang & keketatan instansi
│   │   └── FormasiExplorer.tsx       # Bento bawah: Tabel eksplorasi & filter formasi
│   ├── layouts/
│   │   └── MainLayout.astro          # Layout utama, SEO/Open Graph meta, & footer
│   └── pages/
│       └── index.astro               # Halaman utama dashboard
└── package.json
```

## 🚀 Instalasi & Pengembangan Lokal

1. **Clone repositori ini:**
   ```bash
   git clone https://github.com/username-anda/casn-analytics.git
   cd casn-analytics
   ```

2. **Instal dependensi Node.js:**
   ```bash
   npm install
   ```

3. **Jalankan server pengembangan:**
   ```bash
   npm run dev
   ```
   Buka `http://localhost:4321` di browser Anda.

## 🔄 Memperbarui Data Statistik Pelamar

Setiap kali ada pembaruan rilis statistik pelamar dari BKN:

1. Tambahkan baris data terbaru ke dalam file CSV snapshot pelamar dengan format:
   ```csv
   tanggal,instansi,pelamar,submit
   2026-12-04 11:00,Kementerian Kehutanan,97788,36262
   ```
2. Jalankan ulang skrip pembangun dataset untuk memperbarui `public/data/stats_2026.json`:
   ```bash
   python scripts/build_dataset.py
   ```
3. Build proyek untuk produksi:
   ```bash
   npm run build
   ```

## 📌 Sumber Data & Disclaimer

- Seluruh data formasi dan statistik pelamar bersumber dari portal resmi **SSCASN** dan publikasi statistik **Badan Kepegawaian Negara (BKN)**.
- Aplikasi ini bersifat independen (non-afiliasi) dan dibuat untuk membantu calon pelamar menganalisis sebaran formasi serta tingkat persaingan secara lebih mudah.

## 👤 Kredit

Dirancang dan dikembangkan oleh **[Helmi Arimbawa](https://helmiari.my.id)**.