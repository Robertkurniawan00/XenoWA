# XenoWA 2.4

**Hardened, Modular Multi-Account WhatsApp Web Desktop Client (Electron)**

[![Platform](https://img.shields.io/badge/Platform-Windows%2010%20%7C%2011-0078D6?logo=windows)](https://microsoft.com/windows)
[![Electron](https://img.shields.io/badge/Framework-Electron%2045.3-47848F?logo=electron)](https://www.electronjs.org/)
[![Node.js](https://img.shields.io/badge/Node.js-18%2B-339933?logo=nodedotjs)](https://nodejs.org)
[![License](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)

XenoWA adalah desktop client WhatsApp Web berbasis Electron dengan isolasi sesi multi-akun, keamanan proses utama yang diperketat, arsitektur modular yang mudah dipelihara, dan utilitas produktivitas yang jujur (tanpa gimmick atau klaim palsu).

---

## Fitur Utama

### 1. Keamanan & Stabilitas Electron
* **Single Instance Lock**: Mencegah bentrok sesi dan duplikasi ikon tray saat aplikasi dibuka dua kali.
* **Validasi Origin IPC & URL Ketat**: Setiap IPC handler memverifikasi origin `https://web.whatsapp.com`, `will-navigate` dan `shell.openExternal` memvalidasi skema protokol, serta `downloadURL` memvalidasi `https:`, `http:`, `blob:https://...whatsapp...`, dan `data:image/`.
* **Renderer Sandboxed**: `sandbox: true`, `contextIsolation: true`, `nodeIntegration: false`, `webSecurity: true`.
* **Recovery Crash & Offline**: Handler `render-process-gone` menawarkan dialog *Muat Ulang*, halaman offline otomatis (`did-fail-load`), dan fallback tampil jendela 3 detik agar tidak pernah terjebak tersembunyi.
* **Deduplikasi CSS Injection**: Melacak CSS key per jendela (`removeInsertedCSS`) agar reload berulang tidak menumpuk stylesheet.
* **Persistensi Ukuran Jendela & Zoom**: Menyimpan posisi, ukuran (anti-offscreen), dan skala zoom (`Ctrl + +/-/0`) per profil.
* **Kontrol Desktop Lengkap**: *Always on Top* (juga tersedia di menu tray), *Launch at Login*, toggle *Hardware Acceleration (GPU)*, pilihan bahasa spellcheck (`id,en-US`, `id`, `en-US`), badge unread taskbar (`app.setBadgeCount`), dan menu klik kanan native.

### 2. Multi-Akun & System Tray
* Mendukung hingga 6 profil terisolasi dengan **Tambah**, **Ubah Nama**, **Buka**, dan **Hapus** profil tambahan langsung dari tab Desktop.
* Seluruh perubahan profil tersinkron instan ke judul jendela dan menu tray.
* Tooltip tray dan badge taskbar menampilkan total pesan belum dibaca.

### 3. Privasi & Keamanan Layar
* **Privacy Blur Independen**: Tiga toggle terpisah untuk menyamarkan **Nama & Foto Kontak**, **Isi Pesan**, dan **Foto & Video** (`Ctrl + Shift + B`).
* **PIN Lock SHA-256**: PIN 4-digit disimpan menggunakan **SHA-256 + salt acak** (migrasi otomatis dari plaintext lama), dilengkapi **brute-force cooldown** (5 gagal = tunggu 30 detik), **idle auto-lock**, `Ctrl + Shift + L`, dan *Kunci Semua Akun*.

### 4. Produktivitas & Mini CRM Lokal
* **Multi-Akun & Reset Sesi**: Tambah (maks. 6), ubah nama, pilih profil **Saat Mulai** (*startup*), **Reset Sesi** (logout & scan ulang QR per profil), atau hapus profil tambahan beserta pembersihan `window-state.json`.
* **Catatan Kontak & Pengingat Lokal (Tab Catatan)**: Simpan catatan tindak lanjut dan label (`Umum`, `VIP`, `Follow Up`, `Menunggu`, `Lunas`), autofill dari chat aktif, pencarian/filter, ekspor CSV, serta **Pengingat Lokal Desktop** (notifikasi sistem saat aplikasi aktif, bukan penjadwalan server).
* **Bulk Sender & Number Checker Re-attachable**: State job, progres, log, dan hasil tetap tersimpan & terhubung live meskipun modal ditutup dan dibuka kembali, disertai guard anti *double-start*, **Preset Pesan Siaran**, deduplikasi, impor TXT/CSV, laporan CSV, klasifikasi jujur 3 status, dan floating progress pill.
* **Auto-Responder Draft-Safe**: Melindungi draf yang sedang diketik pengguna (melewati auto-reply bila composer tidak kosong), memverifikasi ulang chat aktif sebelum menekan kirim, mengabaikan riwayat lama & grup, serta mencatat jumlah pemakaian (`hits`) per aturan.
* **Status Downloader & Voice Note**: Memilih media terbesar di status viewer (menghindari thumbnail avatar) dan mengunci ulang kecepatan Voice Note (`1x`–`3x`) pada event `play`.
* **Reset Total Setelan**: Mengembalikan seluruh setelan/data XenoWA ke bawaan tanpa menghapus sesi login WhatsApp.
* **Autotext Cepat (`/`)**: Navigasi keyboard penuh (`Panah`, `Tab`, `Enter`, `Esc`), hanya mengganti token `/shortcut` terakhir, mendukung variabel `{tanggal}`/`{waktu}`, pencarian, deteksi duplikat, dan impor/ekspor JSON.
* **Direct Chat Cerdas**: Preset kode negara (`+62`, `+60`, `+65`, `+1`, `+44`, `+91`, `+81`, `+61`) atau kustom + riwayat 10 nomor terakhir sebagai chip cepat.
* **Kontrol Kecepatan & Unduh Voice Note**: Mengatur `playbackRate` audio langsung (`1x`–`3x`) + kecepatan default + tombol unduh file audio.
* **Filter Kategori Chat**: Bilah `Semua`, `Belum Dibaca`, `Grup`, dan `Pribadi` dengan penghitung live otomatis (tidak mengganggu pencarian native WhatsApp).
* **Pewarnaan Kode Single-Pass**: Membedakan blok `<pre>`/multi-baris (dengan tombol *Salin*) dan potongan inline `<code>` tanpa merusak tag HTML.

### 5. Alat Kerja & Diagnostik
* **Bulk Sender & Number Checker**: Deduplikasi otomatis, impor TXT/CSV, pratinjau spintax/variabel, pesan multi-baris, statistik *Terkirim/Gagal/Sisa*, batas log 300 baris agar tetap ringan, laporan CSV (dengan batas array 5000 baris), klasifikasi jujur 3 status (*Valid*, *Tidak Terdaftar*, *Timeout/Tidak Pasti*), serta **floating progress pill** saat modal ditutup.
* **Auto-Responder**: Mengabaikan riwayat lama saat ganti obrolan, berhenti selama Bulk/Checker berjalan, memverifikasi ulang chat aktif & status grup sebelum menekan kirim (mencegah salah kirim), tipe cocok `contains`/`exact`/`startsWith`/`word`, multi keyword (koma), dan **simulator uji aturan**.
* **Ekspor Kontak**: Filter pencarian hasil, CSV (UTF-8 BOM + proteksi formula injection), TXT, vCard (`.vcf`), salin clipboard, dan transfer satu klik.
* **Cadangkan, Gabungkan, atau Pulihkan JSON**: Mendukung mode *Ganti Semua* maupun *Gabungkan Cadangan* untuk Autotext, Auto-Reply, Catatan Kontak, dan riwayat Direct Chat.
* **Diagnostik Selector DOM**: Memeriksa secara langsung apakah selector WhatsApp Web yang dipakai XenoWA terlihat di sesi aktif, lengkap dengan tombol *Salin Laporan*.

### 6. Catatan Teknis Jujur (Batasan Protokol)
* **Ghost Mode / Block Status Read Receipt**: Tidak disertakan karena WhatsApp Web menggunakan frame biner terenkripsi (Noise/protobuf) sehingga intersepsi string JSON WebSocket tidak pernah bekerja.
* **View-Once Media**: Hanya menampilkan tombol pratinjau/simpan saat penanda view-once terdeteksi dan media benar-benar tersedia di DOM aktif.

---

## Shortcut Keyboard

| Shortcut | Fungsi |
| :--- | :--- |
| `Ctrl + Shift + S` | Buka / tutup Pengaturan XenoWA |
| `Ctrl + Shift + K` | Buka Command Palette cepat |
| `Ctrl + Shift + L` | Kunci layar PIN |
| `Ctrl + Shift + B` | Toggle sensor privasi (blur) |
| `Ctrl + (+ / - / 0)` | Zoom in / out / reset 100% |

---

## Struktur Proyek

```text
XenoWA/
├── assets/                  # Ikon aplikasi dan logo
├── lib/                     # Modul keamanan, window state, dan config store (Electron main)
├── scripts/
│   ├── build-enhancer.js    # Bundler zero-dependency (src/modules -> src/enhancer.js)
│   └── check.js             # Validasi sintaks seluruh berkas JS
├── src/
│   ├── modules/             # Kode sumber modular enhancer (01-core .. 07-modal-and-init)
│   ├── enhancer.css         # Design system lengkap (Dark & Light theme)
│   └── enhancer.js          # Hasil bundle (dihasilkan oleh `npm run build`)
├── tests/                   # Unit test otomatis berbasis Node `node:test`
├── main.js                  # Entry point Electron
├── preload.js               # IPC bridge terisolasi dengan unsubscribe handler
├── package.json
├── LICENSE
└── README.md
```

---

## Perintah Pengembangan

```bash
npm install     # Pasang dependensi (electron, electron-builder)
npm run build   # Gabungkan src/modules/ menjadi src/enhancer.js
npm run check   # Validasi sintaks seluruh berkas JavaScript
npm test        # Jalankan seluruh unit test otomatis
npm start       # Build & jalankan XenoWA
npm run dist    # Build & kemas installer Windows (.exe)
```

---

## Lisensi

Didistribusikan di bawah lisensi [MIT](LICENSE).
