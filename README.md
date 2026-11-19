# XenoWA

**Privacy-First, Professional Desktop Client Suite for WhatsApp built on Electron**

[![Platform](https://img.shields.io/badge/Platform-Windows%2010%20%7C%2011-0078D6?logo=windows)](https://microsoft.com/windows)
[![Electron](https://img.shields.io/badge/Framework-Electron%2045.3-47848F?logo=electron)](https://www.electronjs.org/)
[![Node.js](https://img.shields.io/badge/Node.js-18%2B-339933?logo=nodedotjs)](https://nodejs.org)
[![License](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)

XenoWA is a dedicated desktop client for WhatsApp Web engineered with native desktop integration, isolated multi-account session management, system tray background execution, and a suite of productivity utilities with zero gimmicks.

---

## Fitur Utama (Key Features)

### 1. Pengirim Pesan Massal (Bulk Sender)
* **Jeda Aman Anti-Blokir**: Mengirim pesan siaran berurutan dengan jeda waktu acak (misalnya: 6-12 detik per kontak) untuk keamanan akun.
* **Dukungan Spintax**: Variasi kata otomatis `{Halo|Hai|Selamat Siang}` agar pesan tidak terdeteksi sebagai pengulangan identik.
* **Konsol Progres**: Pemantauan progres real-time dengan kontrol jeda (*pause*), lanjutkan (*resume*), dan batalkan (*cancel*).

### 2. Pengecek Nomor WhatsApp Massal (Bulk Number Checker)
* **Validasi Nomor**: Masukkan daftar nomor telepon secara massal untuk mengecek status pendaftaran akun WhatsApp secara otomatis.
* **Pemisahan Kategori**: Memisahkan hasil menjadi daftar *Nomor Terdaftar (Valid)* dan *Nomor Tidak Terdaftar (Invalid)*.
* **Integrasi Satu Klik**: Salin hasil ke clipboard atau langsung transfer nomor terdaftar ke tab Bulk Sender.

### 3. Manajer Autotext (Quick Replies via /)
* **Kustomisasi Penuh**: Tambah, ubah, dan hapus template pesan instan dengan pemicu shortcut (seperti `/rek`, `/alamat`, `/info`).
* **Pemilih Cepat di Chat**: Ketik `/` di kolom input pesan untuk memilih template secara instan dengan navigasi keyboard (`Panah`, `Tab`, `Enter`).

### 4. Mode Siluman & Unduh Media Status (Ghost Mode Story Viewer)
* **Mode Siluman (Incognito)**: Melihat status tanpa mengirimkan tanda telah dilihat (*read receipt*).
* **Unduh Media Status**: Unduh foto dan video status kualitas asli secara langsung.

### 5. Pemutar Ulang Media Sekali Lihat (View-Once Replayer)
* Mencegah foto dan video sekali lihat hangus otomatis, serta menyediakan opsi penyimpanan langsung ke komputer.

### 6. Kontrol Kecepatan Audio Voice Note
* Pilihan kecepatan pemutaran rekaman suara hingga 3x (`1x`, `1.5x`, `2x`, `2.5x`, `3x`) dan tombol unduh audio.

### 7. Filter Kategori Chat & Obrolan Langsung
* **Filter Chat**: Navigasi cepat di atas daftar obrolan (`Semua`, `Belum Dibaca`, `Grup`, `Pribadi`).
* **Direct Chat**: Mulai percakapan ke nomor baru tanpa perlu menyimpan nomor ke daftar kontak perangkat.

### 8. Keamanan Desktop (PIN Lock & Screen Blur)
* **PIN Lock**: Kunci layar 4-digit untuk mengamankan obrolan saat meninggalkan komputer (shortcut: `Ctrl + Shift + L`).
* **Screen Blur**: Menyamarkan teks obrolan dan nama kontak secara otomatis saat kursor tidak berada di atasnya.

---

## Struktur Proyek

```text
XenoWA/
├── assets/                  # Ikon aplikasi dan grafis identitas
├── scripts/                 # Skrip pembangun enhancer internal
├── src/                     # Kode sumber styling CSS dan enhancer UI/UX
├── main.js                  # Entry point Electron dan manajemen jendela/tray
├── package.json             # Konfigurasi dependensi dan build metadata
├── preload.js               # IPC bridge berinsulasi
├── LICENSE                  # Lisensi MIT
└── README.md                # Dokumentasi proyek
```

---

## Panduan Instalasi & Menjalankan

### Prasyarat
* Node.js v18 atau versi lebih baru
* npm atau yarn

### Menjalankan dari Source Code (Development)

1. Clone repositori:
   ```bash
   git clone https://github.com/Robertkurniawan00/XenoWA.git
   cd XenoWA
   ```

2. Pasang dependensi:
   ```bash
   npm install
   ```

3. Jalankan aplikasi:
   ```bash
   npm start
   ```

### Membangun Installer Mandiri (Build Distribution)

Untuk membuat file installer Windows (.exe):
```bash
npm run dist
```
File installer `XenoWA Setup 1.0.0.exe` akan dihasilkan secara otomatis di dalam direktori `dist/`.

---

## Keamanan & Privasi

* **Koneksi Langsung**: Berkomunikasi langsung ke server resmi `web.whatsapp.com`.
* **Privasi Data**: Seluruh kredensial sesi disimpan secara lokal di mesin pengguna dalam partisi terisolasi.
* **Lisensi**: Didistribusikan di bawah lisensi [MIT](LICENSE).
