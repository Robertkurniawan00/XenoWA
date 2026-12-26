<div align="center">
  <img src="assets/icon.png" alt="XenoWA Logo" width="128" height="128">
  <h1>XenoWA</h1>
  <p><strong>Hardened, Modular Multi-Account WhatsApp Web Desktop Client (Electron)</strong></p>

  [![Version](https://img.shields.io/badge/Version-3.0.0-00a884)](package.json)
  [![Platform](https://img.shields.io/badge/Platform-Windows%2010%20%7C%2011-0078D6?logo=windows)](https://microsoft.com/windows)
  [![Electron](https://img.shields.io/badge/Framework-Electron%2045.3-47848F?logo=electron)](https://www.electronjs.org/)
  [![Node.js](https://img.shields.io/badge/Node.js-22%2B-339933?logo=nodedotjs)](https://nodejs.org)
  [![License](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)
</div>

XenoWA adalah desktop client WhatsApp Web berbasis Electron dengan isolasi sesi multi-akun, keamanan proses utama yang diperketat, arsitektur modular yang mudah dipelihara, dan utilitas produktivitas yang jujur — **tanpa gimmick, tanpa klaim palsu**.

---

## Fitur Utama

### 1. Keamanan & Stabilitas Electron
* **Single Instance Lock**: Mencegah bentrok sesi dan duplikasi ikon tray saat aplikasi dibuka dua kali.
* **Validasi Origin IPC & URL Ketat**: Setiap IPC handler memverifikasi origin `https://web.whatsapp.com`, `will-navigate` dan `shell.openExternal` memvalidasi skema `http:`/`https:`, serta `downloadURL` membatasi hanya `https:`, `http:`, `blob:https://...whatsapp...`, dan `data:image/`.
* **Renderer Sandboxed**: `sandbox: true`, `contextIsolation: true`, `nodeIntegration: false`, `webSecurity: true`.
* **Recovery Crash & Offline**: Dialog *Muat Ulang* pada `render-process-gone`, halaman offline otomatis (`did-fail-load`) dengan tombol coba lagi ke `https://web.whatsapp.com`, serta fallback tampil jendela 3 detik agar tidak pernah terjebak tersembunyi.
* **Aset Tray Unpacked (`asarUnpack`)**: Ikon `.ico`/`.png` di-unpack ke `app.asar.unpacked/assets/` dan dimuat via `nativeImage` agar tray, notifikasi, dan shortcut selalu tampil tajam di Windows.
* **Deduplikasi CSS Injection**: Melacak CSS key per jendela (`removeInsertedCSS`) agar reload tidak menumpuk stylesheet.
* **Kontrol Desktop Lengkap**: *Always on Top* (sinkron dengan menu tray), *Launch at Login*, toggle *Hardware Acceleration (GPU)*, skala zoom per profil (`0.5x`–`2.5x`), pilihan bahasa spellcheck (`id,en-US`, `id`, `en-US`), badge unread taskbar, dan menu klik kanan native.

### 2. Multi-Akun & System Tray
* Mendukung hingga **6 profil terisolasi** dengan **Tambah**, **Ubah Nama**, **Buka**, pilih profil **Saat Mulai** (*startup*), **Reset Sesi** (logout & scan ulang QR per profil), dan **Hapus** profil tambahan (termasuk pembersihan `window-state.json`).
* Perubahan profil langsung tersinkron ke judul jendela, tooltip tray, dan menu tray.
* Dropdown profil di header juga menyediakan akses cepat ke *Pengaturan XenoWA*, *Command Palette*, dan *Kunci Layar*.

### 3. Privasi & Keamanan Layar
* **Privacy Blur Independen**: Tiga toggle terpisah untuk menyamarkan **Nama & Foto Kontak**, **Isi Pesan**, dan **Foto & Video** (shortcut cepat: `Ctrl + Shift + B`).
* **Screen-Capture Protection (Anti-Screenshot)**: Menggunakan OS Content Protection (`setContentProtection`) sehingga jendela tersembunyi dari screenshot dan screen-sharing.
* **Global Boss Key (`Ctrl + Alt + W`)**: Pintasan sistem global (dapat diaktifkan/dinonaktifkan di tab Desktop) untuk menyembunyikan atau menampilkan kembali seluruh jendela XenoWA seketika.
* **Window Opacity (40%–100%)**: Slider transparansi jendela real-time untuk multitasking berdampingan.
* **Mode Fokus / Zen Mode (`Ctrl + Shift + Z`)**: Menyembunyikan sidebar daftar obrolan dan bar filter untuk fokus penuh pada chat aktif (tombol cepat di header modal, Command Palette, atau shortcut).
* **PIN Lock SHA-256**: PIN 4-digit disimpan sebagai **hash SHA-256 + salt acak** (migrasi otomatis dari plaintext lama), dilengkapi **brute-force cooldown** (5 gagal = tunggu 30 detik), **idle auto-lock** (`1`, `5`, `15`, `30`, `60` menit), `Ctrl + Shift + L`, tombol kunci cepat di header modal, dan *Kunci Semua Akun*.

### 4. Produktivitas, Utilitas Lokal & Mini CRM
* **Quick Command Palette (`Ctrl + Shift + K`)**: Lompat cepat ke tab mana pun (termasuk tab *Alat*), ganti profil, toggle sensor privasi, toggle *Mode Fokus*, **buka chat langsung dari nomor di clipboard**, kunci layar, atau jalankan diagnostik selector DOM.
* **Tab Alat (Power-User Local Utilities)**:
  * **Kalkulator Himpunan Daftar Nomor**: Hitung `A − B` (kurangi yang sudah dikirim), `A ∩ B` (irisan), `A ∪ B` (gabung unik), dan `B − A`, lalu salin atau kirim langsung ke *Pesan Massal*.
  * **Transformer Teks & Pembersih Tautan**: 12 aksi cepat (`*Bold*`, `_Italic_`, `~Strike~`, `` `Mono` ``, ```` ```Code``` ````, Plain/Strip, UPPER, lower, Title, Dedup baris, Urut A–Z, Trim), **Pembersih Parameter Pelacak URL** (`utm_*`, `mc_*`, `pk_*`, `oly_*`, `fbclid`, `gclid`, `dclid`, `msclkid`, `igsh`, `igshid`, `si`, `ref`, `ref_src`, `spm`), serta tombol *Masukkan ke Chat Aktif*.
  * **Pemecah Pesan Panjang**: Membagi pengumuman panjang menjadi bagian bernomor `(1/N)` pada batas paragraf/baris/spasi (100–4000 karakter).
  * **Ekstraktor Entitas & Statistik Chat Aktif**: Mengambil statistik pesan (total, masuk/keluar, kata, media) serta mengekstrak URL, nomor telepon, email, dan hashtag unik dari DOM `#main` aktif — kirim nomor langsung ke *Cek Nomor*.
  * **Pembuat Tautan `wa.me` Click-to-Chat**: Membuat URL `https://wa.me/<nomor>?text=...` siap salin.
* **Catatan Kontak & Pengingat Lokal (Tab Catatan)**: Simpan catatan tindak lanjut dan label (`Umum`, `VIP`, `Follow Up`, `Menunggu`, `Lunas`), autofill dari chat aktif, pencarian/filter, ekspor CSV, serta **Pengingat Lokal Desktop** dengan preset waktu cepat (`+15m`, `+1j`, `+3j`, `Besok 09:00`).
* **Autotext Cepat (`/`)**: Navigasi keyboard penuh (`Panah`, `Tab`, `Enter`, `Esc`), hanya mengganti token `/shortcut` terakhir, mendukung variabel `{hari}`, `{tanggal}`, `{waktu}`, pencarian, deteksi duplikat, dan impor/ekspor JSON.
* **Direct Chat Cerdas + Tempel Clipboard**: Preset kode negara (`+62`, `+60`, `+65`, `+1`, `+44`, `+91`, `+81`, `+61`) atau input kustom, tombol **Tempel Clipboard** yang mengekstrak nomor otomatis, serta riwayat 10 nomor terakhir sebagai chip cepat.
* **Menu Klik Kanan Native (URL Bersih & Simpan Media)**: Dilengkapi **Salin Tautan Bersih (Tanpa Pelacak)** serta **Simpan Video / Simpan Audio** yang tervalidasi oleh `isSafeDownloadUrl`.
* **Kontrol Kecepatan & Unduh Voice Note**: Mengatur `playbackRate` audio langsung (`1x`, `1.25x`, `1.5x`, `2x`, `2.5x`, `3x`), mengunci ulang kecepatan pada event `play`, kecepatan bawaan, dan tombol unduh audio.
* **Status Downloader**: Memilih elemen `<video>`/`<img>` terbesar di status viewer (menghindari thumbnail avatar kecil) dengan tombol unduh blob-safe.
* **Filter Kategori Chat**: Bilah `Semua`, `Belum Dibaca`, `Grup`, dan `Pribadi` dengan penghitung live otomatis (non-destruktif terhadap pencarian native WhatsApp).
* **Pewarnaan Kode Single-Pass**: Membedakan blok `<pre>`/multi-baris (dengan tombol *Salin*) dan potongan inline `<code>` tanpa merusak tag HTML.

### 5. Alat Kerja, Backup, Jaringan & Diagnostik
* **Bulk Sender Re-attachable, Personalisasi & Analisis Risiko**: Mendukung `nomor,nama` / `nama|nomor` / `nomor;nama` (skip header CSV), variabel `{nama}`, `{nomor}`, `{hari}`, `{tanggal}`, `{waktu}`, spintax `{Halo|Hai}`, **Analisis Risiko & Spintax** lokal deterministik (skor 0–100, hitung kombinasi spintax, contoh variasi, deteksi kurung kurawal tidak seimbang, variabel tak dikenal, huruf kapital berlebihan, tanda baca berulang, terlalu banyak tautan, pesan terlalu panjang), **Preset Pesan Siaran** (maks. 50), deduplikasi, impor TXT/CSV, laporan CSV, dan **floating progress pill** saat modal ditutup.
* **Number Checker (3 Status Jujur)**: Memisahkan hasil menjadi **Valid**, **Tidak Terdaftar**, dan **Timeout/Tidak Pasti**, lengkap dengan ekspor CSV dan transfer satu klik ke Bulk Sender.
* **Auto-Responder Draft-Safe & Jadwal Jam Aktif**: Melindungi draf pengguna, mengabaikan riwayat lama saat ganti obrolan, berhenti selama Bulk/Checker berjalan, memverifikasi ulang chat aktif & status grup sebelum menekan kirim, **penjadwalan jam kerja / *after-hours*** (mendukung rentang lintas tengah malam & pilihan hari), multi keyword (koma), tipe cocok `contains`/`exact`/`startsWith`/`word`, statistik pemakaian (`hits`), serta **simulator uji aturan**.
* **Ekspor Kontak + Pengurutan**: Filter pencarian, pengurutan (`Nama A–Z`, `Nama Z–A`, `Nomor`, `Admin Dulu`), **CSV (UTF-8 BOM + proteksi formula injection)**, **TXT**, **vCard (`.vcf`)**, salin clipboard, dan transfer satu klik.
* **Per-Profile Proxy & Audio Mute**: Konfigurasi proxy terisolasi per akun (`direct`, `http://`, `https://`, `socks4://`, `socks5://`) serta tombol **Bisukan / Aktifkan Suara** per profil.
* **Disk Usage Inspector per Profil**: Menghitung ukuran folder partisi sesi & cache masing-masing akun di disk.
* **Backup, Merge, Restore, Reset & Auto-Snapshot Rollback**: Cadangkan ke JSON, pulihkan dengan mode **Ganti Semua** atau **Gabungkan Cadangan**, **5 snapshot otomatis** sebelum pemulihan/penggabungan/reset/rollback dengan tombol **Rollback** satu klik, atau **Reset Semua Setelan XenoWA** tanpa menghapus sesi login WhatsApp.
* **Diagnostik Selector DOM**: Memeriksa secara langsung visibilitas selector WhatsApp Web di sesi aktif, lengkap dengan *Salin Laporan* dan **Simpan Laporan Diagnostik (`.txt`)**.

### 6. UI/UX
* Adaptasi otomatis tema **Dark & Light** mengikuti WhatsApp Web.
* Antarmuka **bilingual penuh (ID / EN)** dengan paritas key 100% dan pelestarian input saat ganti bahasa.
* Badge versi (`v3.0.0`), badge jumlah pada tab (`Autotext`, `Catatan`, `Auto-Reply`), indikator live dot saat Bulk/Checker berjalan, status footer Auto-Reply, serta ring `:focus-visible` untuk navigasi keyboard.
* Nol pemanggilan `alert()` / `confirm()` / `prompt()` blocking — semua memakai toast dan dialog kustom non-blocking.

### 7. Catatan Teknis Jujur (Batasan Protokol)
* **Ghost Mode / Block Status Read Receipt**: Tidak disertakan karena WhatsApp Web menggunakan frame biner terenkripsi (Noise/protobuf), sehingga intersepsi string JSON WebSocket tidak pernah bekerja.
* **View-Once Media**: Hanya menampilkan tombol pratinjau/simpan saat penanda view-once terdeteksi dan media benar-benar tersedia di DOM aktif. Media yang kedaluwarsa atau ditahan server WhatsApp tidak dapat diambil.
* **Pengingat Lokal**: Berjalan sebagai notifikasi desktop selama aplikasi XenoWA aktif di layar atau system tray (bukan penjadwalan server saat komputer mati).

---

## Shortcut Keyboard

| Shortcut | Fungsi |
| :--- | :--- |
| `Ctrl + Shift + S` | Buka / tutup Pengaturan XenoWA |
| `Ctrl + Shift + K` | Buka Command Palette cepat |
| `Ctrl + Shift + L` | Kunci layar PIN |
| `Ctrl + Shift + B` | Toggle sensor privasi (blur) |
| `Ctrl + Shift + Z` | Toggle Mode Fokus / Zen (sembunyikan sidebar) |
| `Ctrl + Alt + W` | Global Boss Key (sembunyikan / tampilkan semua jendela) |
| `Ctrl + (+ / - / 0)` | Zoom in / out / reset 100% |

---

## Struktur Proyek

```text
XenoWA/
├── assets/                  # Ikon aplikasi (icon.png, icon.ico, logo_b64.txt)
├── lib/
│   ├── config-store.js      # Persistensi atomik profil, zoom, proxy, mute, & preferensi desktop
│   ├── security.js          # Validasi URL/protokol/IPC, UA dinamis, sanitasi profil
│   ├── system-tools.js      # Ukuran disk, format byte, validasi proxy, opacity, URL cleaner
│   └── window-state.js      # Persistensi posisi/ukuran jendela anti-offscreen
├── scripts/
│   ├── build-enhancer.js    # Bundler zero-dependency (src/modules -> src/enhancer.js)
│   └── check.js             # Validasi sintaks seluruh berkas JS
├── src/
│   ├── modules/             # Sumber modular (01-core .. 07-modal-and-init)
│   ├── enhancer.css         # Design system lengkap (Dark & Light theme)
│   └── enhancer.js          # Hasil bundle (dibangun oleh `npm run build`)
├── tests/                   # 40 unit & consistency test berbasis `node:test`
├── main.js                  # Entry point Electron
├── preload.js               # IPC bridge terisolasi dengan unsubscribe handler
├── package.json
├── LICENSE
└── README.md
```

---

## Instalasi & Perintah Pengembangan

```bash
npm install     # Pasang dependensi (electron, electron-builder)
npm run build   # Gabungkan src/modules/ menjadi src/enhancer.js
npm run check   # Validasi sintaks seluruh berkas JavaScript (19/19)
npm test        # Jalankan seluruh unit & consistency test (40/40)
npm start       # Build & jalankan XenoWA
npm run pack    # Build folder aplikasi unpacked di dist/win-unpacked/
npm run dist    # Build & kemas installer Windows (.exe) di dist/
```

---

## Lisensi

Didistribusikan di bawah lisensi [MIT](LICENSE).
