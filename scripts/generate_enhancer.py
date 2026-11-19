import os

with open('assets/logo_b64.txt', 'r', encoding='utf-8') as f:
    logo_b64 = f.read().strip()

template = r'''/**
 * XenoWA - Professional WhatsApp Web Client Suite
 * Publisher: RK
 * Clean, Native WhatsApp Web UI/UX (Bilingual: ID & EN via clean toggle)
 * Strictly zero gimmicks, zero emojis, zero dual-language slashes.
 */

(function () {
  'use strict';

  // ========================================================
  // State & Settings Management
  // ========================================================
  const STATE_KEY = 'xenowa_settings';
  const LANG_KEY = 'xenowa_language';

  let currentLang = localStorage.getItem(LANG_KEY) || 'id';

  const DEFAULT_QUICK_REPLIES = [
    { id: '1', trigger: '/rek', text: 'Silakan transfer pembayaran ke Rekening BCA: 123-456-7890 a.n. RK' },
    { id: '2', trigger: '/alamat', text: 'Alamat workshop: Jl. Raya Utama No. 88, Jakarta Selatan 12345' },
    { id: '3', trigger: '/terimakasih', text: 'Terima kasih banyak telah menghubungi kami! Semoga harimu menyenangkan.' },
    { id: '4', trigger: '/info', text: 'Halo! Ada yang bisa kami bantu? Silakan sampaikan pertanyaan atau kebutuhan Anda.' },
    { id: '5', trigger: '/closing', text: 'Pesanan Anda telah kami catat dan segera diproses. Nomor resi pengiriman akan kami infokan secepatnya.' }
  ];

  const DEFAULT_AUTO_REPLY_RULES = [
    {
      id: '1',
      keyword: 'harga',
      matchType: 'contains',
      replyText: 'Halo! Untuk info daftar harga dan paket layanan lengkap kami silakan cek melalui katalog ini.',
      enabled: true
    },
    {
      id: '2',
      keyword: 'alamat',
      matchType: 'contains',
      replyText: 'Alamat workshop kami: Jl. Raya Utama No. 88, Jakarta Selatan. Buka setiap hari kerja pukul 09.00 - 18.00 WIB.',
      enabled: true
    },
    {
      id: '3',
      keyword: 'rekening',
      matchType: 'contains',
      replyText: 'Pembayaran dapat ditransfer ke Bank BCA No. Rek: 123-456-7890 a.n. RK.',
      enabled: true
    }
  ];

  const DEFAULT_SETTINGS = {
    // Privacy & Security
    blurContacts: false,
    blurMessages: false,
    blurMedia: false,
    pinLockEnabled: false,
    pinCode: '7777',

    // Core Utilities
    unlockViewOnce: true,
    enableQuickReplies: true,
    enableSyntaxHighlight: true,

    // Status & Stories
    incognitoStatus: true,
    enableStoryDownload: true,

    // Productivity
    enhanceVoiceNotes: true,
    enableChatFilters: true,

    // Bulk Sender
    blastMinDelay: 6,
    blastMaxDelay: 12,

    // Number Checker
    checkerDelay: 2,

    // Auto-Responder
    enableAutoResponder: false,
    autoResponderCooldown: 5,
    autoReplyRules: DEFAULT_AUTO_REPLY_RULES,

    // Quick Replies
    quickReplies: DEFAULT_QUICK_REPLIES
  };

  let settings = loadSettings();
  let isLocked = false;
  let enteredPin = '';
  let activeChatFilter = 'all';

  // Bulk Sender Engine State
  let isBlastRunning = false;
  let isBlastPaused = false;
  let shouldAbortBlast = false;

  // Bulk Number Checker State
  let isCheckerRunning = false;
  let isCheckerPaused = false;
  let shouldAbortChecker = false;
  let validNumbersList = [];
  let invalidNumbersList = [];

  // Exporter State
  let exportedContactsList = [];

  // Auto-Responder Cooldown Tracker (senderPhone + '_' + ruleId -> timestamp)
  const autoReplyCooldownMap = new Map();

  function loadSettings() {
    try {
      const saved = localStorage.getItem(STATE_KEY);
      if (!saved) return { ...DEFAULT_SETTINGS };
      const parsed = JSON.parse(saved);
      return {
        ...DEFAULT_SETTINGS,
        ...parsed,
        quickReplies: Array.isArray(parsed.quickReplies) && parsed.quickReplies.length > 0
          ? parsed.quickReplies
          : DEFAULT_QUICK_REPLIES,
        autoReplyRules: Array.isArray(parsed.autoReplyRules) && parsed.autoReplyRules.length > 0
          ? parsed.autoReplyRules
          : DEFAULT_AUTO_REPLY_RULES
      };
    } catch (e) {
      return { ...DEFAULT_SETTINGS };
    }
  }

  function saveSettings() {
    try {
      localStorage.setItem(STATE_KEY, JSON.stringify(settings));
    } catch (e) {}
    applyPrivacyClasses();
  }

  // ========================================================
  // Professional I18N Dictionary (ID & EN)
  // Clean, natural typography without slashes or emojis
  // ========================================================
  const I18N = {
    id: {
      title: 'Pengaturan XenoWA',
      headerBtnTooltip: 'Pengaturan XenoWA',
      tabs: {
        general: 'Fitur',
        autotext: 'Autotext',
        blast: 'Pesan Massal',
        checker: 'Cek Nomor',
        autoReply: 'Auto-Reply',
        export: 'Ekspor Kontak'
      },
      sections: {
        directChat: 'Kirim Pesan Langsung Tanpa Simpan Nomor',
        statusStories: 'Fitur Status dan Cerita',
        privacySecurity: 'Privasi dan Keamanan',
        productivity: 'Produktivitas dan Tampilan',
        backup: 'Pencadangan dan Sinkronisasi Setelan',
        storage: 'Penyimpanan dan Cache Memori'
      },
      directChat: {
        placeholder: 'Nomor telepon internasional (contoh: 628123456789)',
        button: 'Buka Obrolan'
      },
      features: {
        incognitoStatus: {
          title: 'Lihat Status Tanpa Ketahuan',
          desc: 'Mencegah pengiriman tanda dilihat (view receipt) saat melihat status kontak.'
        },
        storyDownload: {
          title: 'Tombol Unduh Status Otomatis',
          desc: 'Menampilkan tombol unduh untuk menyimpan foto dan video status ke komputer Anda.'
        },
        viewOnce: {
          title: 'Buka Media Sekali Lihat Tanpa Batas',
          desc: 'Izinkan membuka, memutar ulang, dan mengunduh foto serta video sekali lihat (view-once).'
        },
        privacyBlur: {
          title: 'Sensor Tampilan (Privacy Blur)',
          desc: 'Menyamarkan isi pesan, media, dan nama kontak saat kursor tidak berada di atasnya.'
        },
        quickReplies: {
          title: 'Sistem Pesan Cepat Autotext',
          desc: 'Akses template balasan pesan dengan mengetik garis miring (/) di kolom obrolan.'
        },
        voiceNotes: {
          title: 'Kontrol Audio Voice Note',
          desc: 'Pilihan kecepatan pemutaran hingga 3x serta tombol unduh file audio rekaman VN.'
        },
        chatFilters: {
          title: 'Bilah Filter Kategori Chat',
          desc: 'Bilah navigasi cepat di atas daftar chat (Semua, Belum Dibaca, Grup, Pribadi).'
        },
        syntaxHighlight: {
          title: 'Format Kode Pemrograman',
          desc: 'Otomatis memformat dan mewarnai blok kode program di dalam pesan obrolan.'
        }
      },
      security: {
        changePin: 'Ubah PIN',
        lockNow: 'Kunci Layar Sekarang',
        autoLockTitle: 'Kunci PIN Saat Memulai',
        autoLockDesc: 'Otomatis mengunci layar dengan PIN saat aplikasi XenoWA dibuka.',
        pinUpdated: 'PIN Berhasil Diperbarui',
        pinUpdatedDesc: 'PIN keamanan Anda telah diperbarui dengan aman.',
        modalTitle: 'Ubah PIN Keamanan',
        modalDesc: 'Gunakan 4 digit angka untuk mengamankan akses ke pesan Anda. PIN bawaan adalah 7777 jika belum pernah diubah.',
        currentPinLabel: 'PIN Saat Ini',
        currentPinPlaceholder: 'Masukkan PIN saat ini',
        newPinLabel: 'PIN Baru (4 Digit)',
        newPinPlaceholder: 'Masukkan 4 digit PIN baru',
        confirmPinLabel: 'Konfirmasi PIN Baru',
        confirmPinPlaceholder: 'Ulangi 4 digit PIN baru',
        savePinBtn: 'Simpan PIN',
        cancelBtn: 'Batal',
        errorWrongCurrent: 'PIN saat ini salah.',
        errorInvalidNew: 'PIN baru harus tepat 4 digit angka.',
        errorMismatch: 'Konfirmasi PIN baru tidak sesuai.'
      },
      autotext: {
        total: 'Total Template',
        addNew: 'Tambah Template',
        editTitle: 'Edit Template',
        addTitle: 'Tambah Template Baru',
        triggerLabel: 'Shortcut Pemicu (awali dengan /, contoh: /rek)',
        textLabel: 'Isi Pesan Template',
        cancel: 'Batal',
        save: 'Simpan',
        reset: 'Reset ke Bawaan',
        resetConfirm: 'Kembalikan daftar template autotext ke setelan awal?',
        deleteConfirm: 'Hapus template autotext ini?',
        emptyNotice: 'Belum ada autotext tersimpan. Klik tombol Tambah Template di atas.',
        editBtn: 'Edit',
        deleteBtn: 'Hapus',
        savedToast: 'Autotext Disimpan',
        resetToast: 'Autotext Direset'
      },
      blast: {
        guardTitle: 'Proteksi Anti-Spam Aktif',
        guardDesc: 'Pesan dikirim berurutan dengan jeda waktu acak untuk menjaga keamanan akun Anda.',
        numbersLabel: 'Daftar Nomor Penerima',
        numbersCount: 'nomor terdeteksi',
        numbersPlaceholder: 'Masukkan nomor telepon (satu per baris atau pisahkan koma):\n628123456789\n085712345678',
        messageLabel: 'Isi Pesan Siaran',
        messagePlaceholder: '{Halo|Hai} Kak! Kami ingin menginfokan pembaruan layanan minggu ini.',
        spintaxHint: 'Variasi kata: {Halo|Hai|Selamat Pagi}',
        minDelay: 'Jeda Minimal (detik)',
        maxDelay: 'Jeda Maksimal (detik)',
        statusReady: 'Status: Siap',
        statusSending: 'Status: Mengirim...',
        statusPaused: 'Status: Dijeda',
        statusStopped: 'Status: Dihentikan',
        statusFinished: 'Status: Selesai',
        startBtn: 'Mulai Pengiriman',
        pauseBtn: 'Jeda',
        resumeBtn: 'Lanjutkan',
        stopBtn: 'Hentikan',
        stopConfirm: 'Hentikan proses pengiriman pesan massal?',
        readyLog: 'Sistem siap untuk pengiriman.',
        startLog: 'Memulai pengiriman pesan ke {count} kontak...',
        sentLog: '[{current}/{total}] Terkirim ke +{phone}',
        failLog: '[{current}/{total}] Gagal ke +{phone}: {error}',
        delayLog: 'Jeda aman: menunggu {sec} detik...',
        abortLog: 'Pengiriman dihentikan oleh pengguna.',
        emptyNumbersAlert: 'Silakan masukkan nomor telepon penerima terlebih dahulu.',
        emptyMessageAlert: 'Silakan isi pesan siaran sebelum memulai pengiriman.'
      },
      checker: {
        title: 'Pemeriksa Nomor WhatsApp Terdaftar',
        desc: 'Verifikasi validitas nomor telepon secara otomatis sebelum melakukan pengiriman siaran.',
        inputLabel: 'Daftar Nomor yang Akan Diperiksa',
        inputPlaceholder: 'Masukkan daftar nomor telepon (satu per baris):\n628123456789\n081298765432',
        inputCount: 'nomor terdeteksi',
        delayLabel: 'Jeda Pemeriksaan (detik)',
        startBtn: 'Mulai Pemeriksaan',
        pauseBtn: 'Jeda',
        resumeBtn: 'Lanjutkan',
        stopBtn: 'Hentikan',
        statusReady: 'Status: Siap Memeriksa',
        statusChecking: 'Status: Memeriksa Nomor...',
        statusPaused: 'Status: Pemeriksaan Dijeda',
        statusStopped: 'Status: Dihentikan',
        statusFinished: 'Status: Selesai Diperiksa',
        validLabel: 'Nomor Terdaftar (Valid)',
        invalidLabel: 'Tidak Terdaftar (Invalid)',
        copyValidBtn: 'Salin Nomor Valid',
        sendToBlastBtn: 'Kirim ke Pesan Massal',
        emptyAlert: 'Silakan masukkan nomor telepon yang ingin diperiksa.',
        copiedToast: 'Nomor valid disalin ke papan klip.',
        sentToBlastToast: '{count} nomor valid dipindahkan ke tab Pesan Massal.'
      },
      autoReply: {
        title: 'Penjawab Otomatis Pesan Masuk',
        desc: 'Balas pesan masuk secara otomatis berdasarkan kata kunci yang cocok secara lokal.',
        enableSwitch: 'Aktifkan Penjawab Otomatis',
        cooldownLabel: 'Jeda Anti-Spam per Kontak (Menit)',
        cooldownDesc: 'Pesan balasan yang sama tidak akan dikirim ulang ke kontak yang sama dalam rentang menit ini.',
        addNewTitle: 'Tambah Aturan Balasan Baru',
        keywordLabel: 'Kata Kunci Pemicu',
        keywordPlaceholder: 'Contoh: harga, alamat, rekening',
        matchTypeLabel: 'Tipe Pencocokan',
        matchContains: 'Mengandung Kata Kunci',
        matchExact: 'Tepat Sama Persis',
        replyTextLabel: 'Isi Pesan Balasan Otomatis',
        replyPlaceholder: 'Ketik pesan balasan yang akan otomatis dikirim...',
        saveRuleBtn: 'Simpan Aturan',
        activeRulesTitle: 'Daftar Aturan Balasan Aktif',
        emptyNotice: 'Belum ada aturan auto-reply tersimpan. Tambah aturan baru di atas.',
        toastSaved: 'Aturan auto-reply berhasil disimpan.',
        toastDeleted: 'Aturan auto-reply telah dihapus.',
        toastSent: 'Auto-reply berhasil dikirim untuk kata kunci: '
      },
      export: {
        groupTitle: 'Ekspor Anggota Grup WhatsApp',
        groupDesc: 'Ambil seluruh nomor dan nama peserta dari obrolan grup WhatsApp yang sedang Anda buka.',
        fetchGroupBtn: 'Ambil Anggota Grup Aktif',
        chatTitle: 'Ekspor Kontak Obrolan Aktif',
        chatDesc: 'Ekstrak nomor telepon dari daftar obrolan aktif yang sedang dimuat.',
        fetchChatsBtn: 'Ambil Daftar Kontak Obrolan',
        tableColName: 'Nama / Kontak',
        tableColPhone: 'Nomor Telepon',
        tableColRole: 'Status',
        downloadCsvBtn: 'Unduh CSV (Excel)',
        downloadTxtBtn: 'Unduh TXT (Nomor Saja)',
        sendToBlastBtn: 'Pindahkan ke Pesan Massal',
        sendToCheckerBtn: 'Pindahkan ke Cek Nomor',
        noGroupOpenAlert: 'Silakan buka salah satu obrolan grup WhatsApp terlebih dahulu.',
        noMembersFound: 'Tidak ada peserta yang ditemukan. Pastikan obrolan grup sedang terbuka.',
        membersFoundToast: '{count} nomor berhasil diambil.',
        transferredToast: '{count} nomor dipindahkan ke tab {tab}.'
      },
      backup: {
        title: 'Pencadangan dan Sinkronisasi Setelan',
        desc: 'Cadangkan seluruh konfigurasi, template autotext, dan aturan auto-reply ke file JSON untuk dipindahkan atau disimpan.',
        backupBtn: 'Cadangkan Setelan (JSON)',
        restoreBtn: 'Pulihkan Setelan',
        backupToast: 'File cadangan JSON berhasil diunduh.',
        restoreToast: 'Setelan berhasil dipulihkan.'
      },
      storage: {
        title: 'Pembersih Cache dan Penyimpanan',
        desc: 'Kosongkan cache media dan temporary file aplikasi tanpa menghapus sesi login akun WhatsApp Anda.',
        clearBtn: 'Bersihkan Cache Sekarang',
        clearToast: 'Cache aplikasi berhasil dibersihkan.'
      },

      lock: {
        title: 'XenoWA Terkunci',
        subtitle: 'Masukkan 4 digit PIN keamanan',
        error: 'PIN salah. Silakan coba lagi.'
      },
      vo: {
        replayBtn: 'Buka Media Sekali Lihat',
        modalTitle: 'Media Sekali Lihat',
        saveBtn: 'Unduh Media',
        closeBtn: 'Tutup',
        loadingNotice: 'Memuat berkas media...'
      },
      profiles: {
        switchTitle: 'Pilih Profil Akun WhatsApp',
        pillLabel: 'Akun',
        p1: 'Akun 1 (Utama)',
        p2: 'Akun 2 (Bisnis)',
        p3: 'Akun 3 (Tambahan)'
      }
    },
    en: {
      title: 'XenoWA Settings',
      headerBtnTooltip: 'XenoWA Settings',
      tabs: {
        general: 'Features',
        autotext: 'Autotext',
        blast: 'Bulk Sender',
        checker: 'Check Numbers',
        autoReply: 'Auto-Reply',
        export: 'Export Contacts'
      },
      sections: {
        directChat: 'Direct Chat Without Saving Contact',
        statusStories: 'Status and Stories Features',
        privacySecurity: 'Privacy and Security',
        productivity: 'Productivity and Appearance',
        backup: 'Backup and Synchronize Config',
        storage: 'Storage and Memory Cache'
      },
      directChat: {
        placeholder: 'International phone number (e.g. 628123456789)',
        button: 'Open Chat'
      },
      features: {
        incognitoStatus: {
          title: 'Ghost Mode Status Viewer',
          desc: 'View statuses without notifying the creator or sending read receipts.'
        },
        storyDownload: {
          title: 'Status Downloader Button',
          desc: 'Download status photos and videos directly to your computer.'
        },
        viewOnce: {
          title: 'Unlock View Once Media',
          desc: 'Open, replay, and save one-time photos and videos without restrictions.'
        },
        privacyBlur: {
          title: 'Privacy Screen Blur',
          desc: 'Blur chat messages, media, and contact names until hovered over.'
        },
        quickReplies: {
          title: 'Quick Replies Autotext',
          desc: 'Insert message templates by typing a slash (/) in any chat box.'
        },
        voiceNotes: {
          title: 'Voice Note Audio Controls',
          desc: 'Download voice recordings and speed up playback up to 3x.'
        },
        chatFilters: {
          title: 'Chat Category Filter Bar',
          desc: 'Fast filter navigation bar above chat list (All, Unread, Groups, Personal).'
        },
        syntaxHighlight: {
          title: 'Code Syntax Highlighter',
          desc: 'Automatically color-code and format programming code blocks in chat.'
        }
      },
      security: {
        changePin: 'Change PIN',
        lockNow: 'Lock Screen Now',
        autoLockTitle: 'PIN Lock on Startup',
        autoLockDesc: 'Automatically require PIN authentication when XenoWA is opened.',
        pinUpdated: 'PIN Successfully Updated',
        pinUpdatedDesc: 'Your security PIN has been safely updated.',
        modalTitle: 'Change Security PIN',
        modalDesc: 'Use 4 digits to secure access to your chats. Default PIN is 7777 if not changed yet.',
        currentPinLabel: 'Current PIN',
        currentPinPlaceholder: 'Enter current PIN',
        newPinLabel: 'New PIN (4 Digits)',
        newPinPlaceholder: 'Enter 4-digit new PIN',
        confirmPinLabel: 'Confirm New PIN',
        confirmPinPlaceholder: 'Re-enter 4-digit new PIN',
        savePinBtn: 'Save PIN',
        cancelBtn: 'Cancel',
        errorWrongCurrent: 'Current PIN is incorrect.',
        errorInvalidNew: 'New PIN must be exactly 4 digits.',
        errorMismatch: 'PIN confirmation does not match.'
      },
      autotext: {
        total: 'Total Templates',
        addNew: 'Add Template',
        editTitle: 'Edit Template',
        addTitle: 'Add New Template',
        triggerLabel: 'Trigger Shortcut (starts with /, e.g. /info)',
        textLabel: 'Message Template Content',
        cancel: 'Cancel',
        save: 'Save',
        reset: 'Reset to Defaults',
        resetConfirm: 'Reset autotext list to default templates?',
        deleteConfirm: 'Delete this autotext template?',
        emptyNotice: 'No autotext saved. Click Add Template above to create one.',
        editBtn: 'Edit',
        deleteBtn: 'Delete',
        savedToast: 'Autotext Saved',
        resetToast: 'Autotext Reset'
      },
      blast: {
        guardTitle: 'Anti-Spam Protection Active',
        guardDesc: 'Messages are dispatched sequentially with randomized intervals for safety.',
        numbersLabel: 'Recipient Numbers',
        numbersCount: 'numbers detected',
        numbersPlaceholder: 'Enter phone numbers (one per line or comma-separated):\n628123456789\n+628987654321',
        messageLabel: 'Broadcast Message',
        messagePlaceholder: '{Hello|Hi} there! We would like to share our latest updates this week.',
        spintaxHint: 'Word variations: {Hello|Hi|Greetings}',
        minDelay: 'Min Delay (seconds)',
        maxDelay: 'Max Delay (seconds)',
        statusReady: 'Status: Ready',
        statusSending: 'Status: Sending...',
        statusPaused: 'Status: Paused',
        statusStopped: 'Status: Stopped',
        statusFinished: 'Status: Finished',
        startBtn: 'Start Sending',
        pauseBtn: 'Pause',
        resumeBtn: 'Resume',
        stopBtn: 'Stop',
        stopConfirm: 'Stop the bulk message process?',
        readyLog: 'System ready for dispatch.',
        startLog: 'Starting dispatch to {count} recipients...',
        sentLog: '[{current}/{total}] Sent to +{phone}',
        failLog: '[{current}/{total}] Failed to +{phone}: {error}',
        delayLog: 'Safe delay: waiting {sec} seconds...',
        abortLog: 'Dispatch stopped by user.',
        emptyNumbersAlert: 'Please enter recipient phone numbers first.',
        emptyMessageAlert: 'Please enter broadcast message content before starting.'
      },
      checker: {
        title: 'Bulk WhatsApp Number Validator',
        desc: 'Verify if phone numbers are registered on WhatsApp before broadcasting.',
        inputLabel: 'Phone Numbers to Verify',
        inputPlaceholder: 'Enter phone numbers (one per line):\n628123456789\n+628987654321',
        inputCount: 'numbers detected',
        delayLabel: 'Check Interval (seconds)',
        startBtn: 'Start Verification',
        pauseBtn: 'Pause',
        resumeBtn: 'Resume',
        stopBtn: 'Stop',
        statusReady: 'Status: Ready',
        statusChecking: 'Status: Verifying Numbers...',
        statusPaused: 'Status: Paused',
        statusStopped: 'Status: Stopped',
        statusFinished: 'Status: Verification Finished',
        validLabel: 'Valid Numbers (Registered)',
        invalidLabel: 'Invalid Numbers (Unregistered)',
        copyValidBtn: 'Copy Valid Numbers',
        sendToBlastBtn: 'Transfer to Bulk Sender',
        emptyAlert: 'Please enter phone numbers to check.',
        copiedToast: 'Valid numbers copied to clipboard.',
        sentToBlastToast: '{count} valid numbers transferred to Bulk Sender tab.'
      },
      autoReply: {
        title: 'Keyword Auto-Responder',
        desc: 'Automatically reply to incoming messages matching keyword rules locally.',
        enableSwitch: 'Enable Auto-Responder',
        cooldownLabel: 'Anti-Spam Cooldown per Contact (Minutes)',
        cooldownDesc: 'Identical automated replies will not be sent to the same sender within this window.',
        addNewTitle: 'Add New Auto-Reply Rule',
        keywordLabel: 'Trigger Keyword',
        keywordPlaceholder: 'e.g. price, address, info',
        matchTypeLabel: 'Match Type',
        matchContains: 'Contains Keyword',
        matchExact: 'Exact Match',
        replyTextLabel: 'Automated Response Message',
        replyPlaceholder: 'Type response message to be sent automatically...',
        saveRuleBtn: 'Save Rule',
        activeRulesTitle: 'Active Auto-Reply Rules',
        emptyNotice: 'No auto-reply rules configured yet. Add a new rule above.',
        toastSaved: 'Auto-reply rule saved.',
        toastDeleted: 'Auto-reply rule deleted.',
        toastSent: 'Auto-reply dispatched for keyword: '
      },
      export: {
        groupTitle: 'WhatsApp Group Members Exporter',
        groupDesc: 'Extract all member phone numbers and names from the open group chat.',
        fetchGroupBtn: 'Fetch Active Group Members',
        chatTitle: 'Chat Contacts Exporter',
        chatDesc: 'Extract phone numbers from currently loaded active conversations.',
        fetchChatsBtn: 'Fetch Chat List Contacts',
        tableColName: 'Name / Contact',
        tableColPhone: 'Phone Number',
        tableColRole: 'Role',
        downloadCsvBtn: 'Download CSV (Excel)',
        downloadTxtBtn: 'Download TXT (Numbers Only)',
        sendToBlastBtn: 'Transfer to Bulk Sender',
        sendToCheckerBtn: 'Transfer to Number Checker',
        noGroupOpenAlert: 'Please open a WhatsApp group conversation first.',
        noMembersFound: 'No group participants found. Ensure the group chat is currently open.',
        membersFoundToast: '{count} contacts extracted successfully.',
        transferredToast: '{count} numbers transferred to {tab} tab.'
      },
      backup: {
        title: 'Backup and Synchronize Settings',
        desc: 'Export all your configuration, autotext templates, and auto-reply rules to a JSON file to transfer or keep safe.',
        backupBtn: 'Backup Config (JSON)',
        restoreBtn: 'Restore Config',
        backupToast: 'JSON backup file downloaded successfully.',
        restoreToast: 'Settings restored successfully.'
      },
      storage: {
        title: 'Cache and Storage Cleaner',
        desc: 'Purge media cache and temporary app storage without logging you out of WhatsApp.',
        clearBtn: 'Clear Cache Now',
        clearToast: 'Application cache purged successfully.'
      },

      lock: {
        title: 'XenoWA Locked',
        subtitle: 'Enter 4-digit security PIN',
        error: 'Incorrect PIN. Please try again.'
      },
      vo: {
        replayBtn: 'View Once Media',
        modalTitle: 'View Once Media',
        saveBtn: 'Download Media',
        closeBtn: 'Close',
        loadingNotice: 'Loading media file...'
      },
      profiles: {
        switchTitle: 'Select WhatsApp Account Profile',
        pillLabel: 'Account',
        p1: 'Account 1 (Primary)',
        p2: 'Account 2 (Business)',
        p3: 'Account 3 (Extra)'
      }
    }
  };

  function getI18n() {
    return I18N[currentLang] || I18N.id;
  }

  function setLanguage(lang) {
    if (lang !== 'id' && lang !== 'en') return;
    if (currentLang === lang) return;

    currentLang = lang;
    localStorage.setItem(LANG_KEY, lang);
    const t = getI18n();

    // 1. In-place modal text update (smooth, zero flicker, preserves scroll & inputs)
    const existingModal = document.getElementById('xenowaSettingsModal');
    if (existingModal) {
      updateModalLanguage(existingModal);
    }

    // 2. Synchronize Chat Filters Bar outside modal
    const filtersBar = document.getElementById('xenowaChatFiltersBar');
    if (filtersBar) {
      const filterLabels = {
        all: currentLang === 'id' ? 'Semua' : 'All',
        unread: currentLang === 'id' ? 'Belum Dibaca' : 'Unread',
        groups: currentLang === 'id' ? 'Grup' : 'Groups',
        personal: currentLang === 'id' ? 'Pribadi' : 'Personal'
      };
      filtersBar.querySelectorAll('.rk-filter-pill-btn').forEach(btn => {
        const id = btn.dataset.filter;
        if (filterLabels[id]) btn.textContent = filterLabels[id];
      });
    }

    // 3. Synchronize Profile Badge & Menu
    const profilePill = document.getElementById('xenowaProfilePill');
    if (profilePill) {
      const pId = window.__XENOWA_PROFILE_ID || '1';
      profilePill.title = t.profiles.switchTitle;
      const span = profilePill.querySelector('span');
      if (span) span.textContent = `${t.profiles.pillLabel} ${pId}`;
    }

    const profileMenu = document.getElementById('xenowaProfileMenu');
    if (profileMenu) {
      const p1 = profileMenu.querySelector('[data-profile="1"]');
      if (p1) p1.textContent = t.profiles.p1;
      const p2 = profileMenu.querySelector('[data-profile="2"]');
      if (p2) p2.textContent = t.profiles.p2;
      const p3 = profileMenu.querySelector('[data-profile="3"]');
      if (p3) p3.textContent = t.profiles.p3;
    }

    // 4. Synchronize Header Button Tooltip
    const headerBtn = document.getElementById('xenowaHeaderBtn');
    if (headerBtn) {
      headerBtn.setAttribute('title', t.headerBtnTooltip);
      headerBtn.setAttribute('aria-label', t.headerBtnTooltip);
    }

    // 5. Synchronize Document / Window Title
    rebrandWhatsAppUI();
  }

  // ========================================================
  // In-Place Smooth Modal Language Updater
  // ========================================================
  function updateModalLanguage(backdrop) {
    const t = getI18n();

    // Language toggle pills
    backdrop.querySelectorAll('.xenowa-lang-btn').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.lang === currentLang);
    });

    // Modal title
    const modalTitleEl = backdrop.querySelector('.rk-modal-title span');
    if (modalTitleEl) modalTitleEl.textContent = t.title;

    // Tabs
    const tabMap = {
      featuresTab: t.tabs.general,
      autotextTab: t.tabs.autotext,
      blastTab: t.tabs.blast,
      checkerTab: t.tabs.checker,
      autoReplyTab: t.tabs.autoReply,
      exportTab: t.tabs.export
    };
    backdrop.querySelectorAll('.rk-tab-button').forEach(btn => {
      if (tabMap[btn.dataset.tab]) btn.textContent = tabMap[btn.dataset.tab];
    });

    // Group titles
    const setGroupText = (id, text) => {
      const el = backdrop.querySelector('#' + id);
      if (el) el.textContent = text;
    };
    setGroupText('rkDirectChatGroupTitle', t.sections.directChat);
    setGroupText('rkStatusStoriesGroupTitle', t.sections.statusStories);
    setGroupText('rkPrivacySecurityGroupTitle', t.sections.privacySecurity);
    setGroupText('rkProductivityGroupTitle', t.sections.productivity);
    setGroupText('rkBackupGroupTitle', t.sections.backup);
    setGroupText('rkStorageGroupTitle', t.sections.storage);

    // Direct chat
    const directInput = backdrop.querySelector('#rkDirectPhoneInput');
    if (directInput) directInput.placeholder = t.directChat.placeholder;
    const directBtn = backdrop.querySelector('#rkStartDirectChatBtn');
    if (directBtn) directBtn.textContent = t.directChat.button;

    // Features items (name & desc)
    const setSettingInfo = (nameId, descId, nameText, descText) => {
      const n = backdrop.querySelector('#' + nameId);
      if (n) n.textContent = nameText;
      const d = backdrop.querySelector('#' + descId);
      if (d) d.textContent = descText;
    };
    setSettingInfo('rkIncognitoStatusName', 'rkIncognitoStatusDesc', t.features.incognitoStatus.title, t.features.incognitoStatus.desc);
    setSettingInfo('rkStoryDownloadName', 'rkStoryDownloadDesc', t.features.storyDownload.title, t.features.storyDownload.desc);
    setSettingInfo('rkViewOnceName', 'rkViewOnceDesc', t.features.viewOnce.title, t.features.viewOnce.desc);
    setSettingInfo('rkPrivacyBlurName', 'rkPrivacyBlurDesc', t.features.privacyBlur.title, t.features.privacyBlur.desc);
    setSettingInfo('rkPinLockName', 'rkPinLockDesc', t.security.autoLockTitle, t.security.autoLockDesc);
    setSettingInfo('rkQuickRepliesName', 'rkQuickRepliesDesc', t.features.quickReplies.title, t.features.quickReplies.desc);
    setSettingInfo('rkVoiceNotesName', 'rkVoiceNotesDesc', t.features.voiceNotes.title, t.features.voiceNotes.desc);
    setSettingInfo('rkChatFiltersName', 'rkChatFiltersDesc', t.features.chatFilters.title, t.features.chatFilters.desc);
    setSettingInfo('rkSyntaxHighlightName', 'rkSyntaxHighlightDesc', t.features.syntaxHighlight.title, t.features.syntaxHighlight.desc);

    // PIN buttons
    const pinBtn = backdrop.querySelector('#rkConfigurePinBtn');
    if (pinBtn) pinBtn.textContent = t.security.changePin;
    const lockNowBtn = backdrop.querySelector('#rkLockNowBtn');
    if (lockNowBtn) lockNowBtn.textContent = t.security.lockNow;

    // Backup & Storage
    const backupDesc = backdrop.querySelector('#rkBackupDesc');
    if (backupDesc) backupDesc.textContent = t.backup.desc;
    const backupBtn = backdrop.querySelector('#rkBackupSettingsBtn');
    if (backupBtn) backupBtn.textContent = t.backup.backupBtn;
    const restoreBtn = backdrop.querySelector('#rkRestoreSettingsBtn');
    if (restoreBtn) restoreBtn.textContent = t.backup.restoreBtn;

    const storageDesc = backdrop.querySelector('#rkStorageDesc');
    if (storageDesc) storageDesc.textContent = t.storage.desc;
    const clearCacheBtn = backdrop.querySelector('#rkClearCacheBtn');
    if (clearCacheBtn) clearCacheBtn.textContent = t.storage.clearBtn;

    // Autotext Tab
    const autotextCountLabel = backdrop.querySelector('#rkAutotextCountLabel');
    if (autotextCountLabel) autotextCountLabel.textContent = `${t.autotext.total}: `;
    const resetAutotextBtn = backdrop.querySelector('#rkResetAutotextBtn');
    if (resetAutotextBtn) resetAutotextBtn.textContent = t.autotext.reset;
    const addNewAutotextBtn = backdrop.querySelector('#rkAddNewAutotextBtn');
    if (addNewAutotextBtn) addNewAutotextBtn.textContent = t.autotext.addNew;
    const formTitle = backdrop.querySelector('#rkFormTitle');
    if (formTitle) formTitle.textContent = t.autotext.addTitle;
    const triggerLabel = backdrop.querySelector('#rkTriggerLabel');
    if (triggerLabel) triggerLabel.textContent = t.autotext.triggerLabel;
    const textLabel = backdrop.querySelector('#rkTextLabel');
    if (textLabel) textLabel.textContent = t.autotext.textLabel;
    const cancelAutotextBtn = backdrop.querySelector('#rkCancelAutotextBtn');
    if (cancelAutotextBtn) cancelAutotextBtn.textContent = t.autotext.cancel;
    const saveAutotextBtn = backdrop.querySelector('#rkSaveAutotextBtn');
    if (saveAutotextBtn) saveAutotextBtn.textContent = t.autotext.save;
    backdrop.querySelectorAll('.edit-btn').forEach(b => b.title = t.autotext.editBtn);
    backdrop.querySelectorAll('.delete-btn').forEach(b => b.title = t.autotext.deleteBtn);

    // Bulk Blast Tab
    const blastGuardTitle = backdrop.querySelector('#blastTab .rk-blast-banner-title');
    if (blastGuardTitle) blastGuardTitle.textContent = t.blast.guardTitle;
    const blastGuardDesc = backdrop.querySelector('#blastTab .rk-blast-banner-desc');
    if (blastGuardDesc) blastGuardDesc.textContent = t.blast.guardDesc;
    const blastNumbersLabel = backdrop.querySelector('#rkBlastNumbersLabel');
    if (blastNumbersLabel) blastNumbersLabel.textContent = t.blast.numbersLabel;
    const blastNumbers = backdrop.querySelector('#rkBlastNumbers');
    if (blastNumbers) blastNumbers.placeholder = t.blast.numbersPlaceholder;
    const blastMessageLabel = backdrop.querySelector('#rkBlastMessageLabel');
    if (blastMessageLabel) blastMessageLabel.textContent = t.blast.messageLabel;
    const blastMessage = backdrop.querySelector('#rkBlastMessage');
    if (blastMessage) blastMessage.placeholder = t.blast.messagePlaceholder;
    const blastMinDelayLabel = backdrop.querySelector('#rkBlastMinDelayLabel');
    if (blastMinDelayLabel) blastMinDelayLabel.textContent = t.blast.minDelay;
    const blastMaxDelayLabel = backdrop.querySelector('#rkBlastMaxDelayLabel');
    if (blastMaxDelayLabel) blastMaxDelayLabel.textContent = t.blast.maxDelay;
    const startBlastBtn = backdrop.querySelector('#rkStartBlastBtn');
    if (startBlastBtn) startBlastBtn.textContent = t.blast.startBtn;
    const pauseBlastBtn = backdrop.querySelector('#rkPauseBlastBtn');
    if (pauseBlastBtn) pauseBlastBtn.textContent = isBlastPaused ? t.blast.resumeBtn : t.blast.pauseBtn;
    const stopBlastBtn = backdrop.querySelector('#rkStopBlastBtn');
    if (stopBlastBtn) stopBlastBtn.textContent = t.blast.stopBtn;
    const blastStatusText = backdrop.querySelector('#rkBlastStatusText');
    if (blastStatusText && !isBlastRunning) blastStatusText.textContent = t.blast.statusReady;

    // Number Checker Tab
    const checkerBannerTitle = backdrop.querySelector('#checkerTab .rk-blast-banner-title');
    if (checkerBannerTitle) checkerBannerTitle.textContent = t.checker.title;
    const checkerBannerDesc = backdrop.querySelector('#checkerTab .rk-blast-banner-desc');
    if (checkerBannerDesc) checkerBannerDesc.textContent = t.checker.desc;
    const checkerInputLabel = backdrop.querySelector('#rkCheckerInputLabel');
    if (checkerInputLabel) checkerInputLabel.textContent = t.checker.inputLabel;
    const checkerInput = backdrop.querySelector('#rkCheckerInputNumbers');
    if (checkerInput) checkerInput.placeholder = t.checker.inputPlaceholder;
    const checkerDelayLabel = backdrop.querySelector('#rkCheckerDelayLabel');
    if (checkerDelayLabel) checkerDelayLabel.textContent = `${t.checker.delayLabel}:`;
    const startCheckerBtn = backdrop.querySelector('#rkStartCheckerBtn');
    if (startCheckerBtn) startCheckerBtn.textContent = t.checker.startBtn;
    const pauseCheckerBtn = backdrop.querySelector('#rkPauseCheckerBtn');
    if (pauseCheckerBtn) pauseCheckerBtn.textContent = isCheckerPaused ? t.checker.resumeBtn : t.checker.pauseBtn;
    const stopCheckerBtn = backdrop.querySelector('#rkStopCheckerBtn');
    if (stopCheckerBtn) stopCheckerBtn.textContent = t.checker.stopBtn;
    const checkerStatusText = backdrop.querySelector('#rkCheckerStatusText');
    if (checkerStatusText && !isCheckerRunning) checkerStatusText.textContent = t.checker.statusReady;
    const checkerValidLabel = backdrop.querySelector('#rkCheckerValidLabel');
    if (checkerValidLabel) checkerValidLabel.textContent = t.checker.validLabel;
    const checkerInvalidLabel = backdrop.querySelector('#rkCheckerInvalidLabel');
    if (checkerInvalidLabel) checkerInvalidLabel.textContent = t.checker.invalidLabel;
    const copyValidBtn = backdrop.querySelector('#rkCopyValidBtn');
    if (copyValidBtn) copyValidBtn.textContent = t.checker.copyValidBtn;
    const sendValidToBlastBtn = backdrop.querySelector('#rkSendValidToBlastBtn');
    if (sendValidToBlastBtn) sendValidToBlastBtn.textContent = t.checker.sendToBlastBtn;
    const copyInvalidBtn = backdrop.querySelector('#rkCopyInvalidBtn');
    if (copyInvalidBtn) copyInvalidBtn.textContent = currentLang === 'id' ? 'Salin Nomor Invalid' : 'Copy Invalid Numbers';

    // Auto-Reply Tab
    const autoReplySwitchName = backdrop.querySelector('#rkAutoReplySwitchName');
    if (autoReplySwitchName) autoReplySwitchName.textContent = t.autoReply.enableSwitch;
    const autoReplySwitchDesc = backdrop.querySelector('#rkAutoReplySwitchDesc');
    if (autoReplySwitchDesc) autoReplySwitchDesc.textContent = t.autoReply.desc;
    const autoReplyCooldownLabel = backdrop.querySelector('#rkAutoReplyCooldownLabel');
    if (autoReplyCooldownLabel) autoReplyCooldownLabel.textContent = t.autoReply.cooldownLabel;
    const autoReplyCooldownDesc = backdrop.querySelector('#rkAutoReplyCooldownDesc');
    if (autoReplyCooldownDesc) autoReplyCooldownDesc.textContent = t.autoReply.cooldownDesc;
    const autoReplyFormTitle = backdrop.querySelector('#rkAutoReplyFormTitle');
    if (autoReplyFormTitle) autoReplyFormTitle.textContent = t.autoReply.addNewTitle;
    const autoReplyKeywordLabel = backdrop.querySelector('#rkAutoReplyKeywordLabel');
    if (autoReplyKeywordLabel) autoReplyKeywordLabel.textContent = t.autoReply.keywordLabel;
    const inputRuleKeyword = backdrop.querySelector('#rkInputRuleKeyword');
    if (inputRuleKeyword) inputRuleKeyword.placeholder = t.autoReply.keywordPlaceholder;
    const autoReplyMatchTypeLabel = backdrop.querySelector('#rkAutoReplyMatchTypeLabel');
    if (autoReplyMatchTypeLabel) autoReplyMatchTypeLabel.textContent = t.autoReply.matchTypeLabel;
    const selectRuleMatchType = backdrop.querySelector('#rkSelectRuleMatchType');
    if (selectRuleMatchType) {
      selectRuleMatchType.options[0].text = t.autoReply.matchContains;
      selectRuleMatchType.options[1].text = t.autoReply.matchExact;
    }
    const autoReplyReplyTextLabel = backdrop.querySelector('#rkAutoReplyReplyTextLabel');
    if (autoReplyReplyTextLabel) autoReplyReplyTextLabel.textContent = t.autoReply.replyTextLabel;
    const inputRuleReplyText = backdrop.querySelector('#rkInputRuleReplyText');
    if (inputRuleReplyText) inputRuleReplyText.placeholder = t.autoReply.replyPlaceholder;
    const cancelRuleBtn = backdrop.querySelector('#rkCancelRuleBtn');
    if (cancelRuleBtn) cancelRuleBtn.textContent = t.autotext.cancel;
    const saveRuleBtn = backdrop.querySelector('#rkSaveRuleBtn');
    if (saveRuleBtn) saveRuleBtn.textContent = t.autoReply.saveRuleBtn;
    const autoReplyActiveRulesTitle = backdrop.querySelector('#rkAutoReplyActiveRulesTitle');
    if (autoReplyActiveRulesTitle) autoReplyActiveRulesTitle.textContent = t.autoReply.activeRulesTitle;
    backdrop.querySelectorAll('.rk-match-pill').forEach(pill => {
      const isExact = pill.dataset.match === 'exact';
      pill.textContent = isExact ? t.autoReply.matchExact : t.autoReply.matchContains;
    });

    // Exporter Tab
    const exportGroupTitle = backdrop.querySelector('#rkExportGroupTitle');
    if (exportGroupTitle) exportGroupTitle.textContent = t.export.groupTitle;
    const exportGroupDesc = backdrop.querySelector('#rkExportGroupDesc');
    if (exportGroupDesc) exportGroupDesc.textContent = t.export.groupDesc;
    const fetchGroupMembersBtn = backdrop.querySelector('#rkFetchGroupMembersBtn');
    if (fetchGroupMembersBtn) fetchGroupMembersBtn.textContent = t.export.fetchGroupBtn;
    const exportChatTitle = backdrop.querySelector('#rkExportChatTitle');
    if (exportChatTitle) exportChatTitle.textContent = t.export.chatTitle;
    const exportChatDesc = backdrop.querySelector('#rkExportChatDesc');
    if (exportChatDesc) exportChatDesc.textContent = t.export.chatDesc;
    const fetchChatContactsBtn = backdrop.querySelector('#rkFetchChatContactsBtn');
    if (fetchChatContactsBtn) fetchChatContactsBtn.textContent = t.export.fetchChatsBtn;
    const exportResultsTitle = backdrop.querySelector('#rkExportResultsTitle');
    if (exportResultsTitle) exportResultsTitle.textContent = currentLang === 'id' ? 'Hasil Ekstraksi Kontak' : 'Contact Extraction Results';
    const exportColName = backdrop.querySelector('#rkExportColName');
    if (exportColName) exportColName.textContent = t.export.tableColName;
    const exportColPhone = backdrop.querySelector('#rkExportColPhone');
    if (exportColPhone) exportColPhone.textContent = t.export.tableColPhone;
    const exportColRole = backdrop.querySelector('#rkExportColRole');
    if (exportColRole) exportColRole.textContent = t.export.tableColRole;
    const downloadCsvBtn = backdrop.querySelector('#rkDownloadCsvBtn');
    if (downloadCsvBtn) downloadCsvBtn.textContent = t.export.downloadCsvBtn;
    const downloadTxtBtn = backdrop.querySelector('#rkDownloadTxtBtn');
    if (downloadTxtBtn) downloadTxtBtn.textContent = t.export.downloadTxtBtn;
    const exportToBlastBtn = backdrop.querySelector('#rkExportToBlastBtn');
    if (exportToBlastBtn) exportToBlastBtn.textContent = t.export.sendToBlastBtn;
    const exportToCheckerBtn = backdrop.querySelector('#rkExportToCheckerBtn');
    if (exportToCheckerBtn) exportToCheckerBtn.textContent = t.export.sendToCheckerBtn;

    // Autotext inputs & empty notice
    const inputTrigger = backdrop.querySelector('#rkInputTrigger');
    if (inputTrigger) inputTrigger.placeholder = currentLang === 'id' ? '/contoh' : '/example';
    const inputText = backdrop.querySelector('#rkInputText');
    if (inputText) inputText.placeholder = currentLang === 'id' ? 'Tulis pesan template...' : 'Write template message...';
    const emptyAutotext = backdrop.querySelector('#rkEmptyAutotextNotice');
    if (emptyAutotext) emptyAutotext.textContent = t.autotext.emptyNotice;

    // Auto-Reply empty notice & action buttons
    const emptyRules = backdrop.querySelector('#rkEmptyAutoReplyNotice');
    if (emptyRules) emptyRules.textContent = t.autoReply.noRules;
    backdrop.querySelectorAll('.edit-rule-btn').forEach(b => b.title = t.autotext.editBtn);
    backdrop.querySelectorAll('.delete-rule-btn').forEach(b => b.title = t.autotext.deleteBtn);

    // Export count badge
    const countBadge = backdrop.querySelector('#rkExportCountBadge');
    if (countBadge && typeof exportedContactsList !== 'undefined' && exportedContactsList.length > 0) {
      countBadge.textContent = `${exportedContactsList.length} ${currentLang === 'id' ? 'Kontak' : 'Contacts'}`;
    }
  }

  // ========================================================
  // Privacy Classes Injection
  // ========================================================
  function applyPrivacyClasses() {
    const root = document.documentElement;
    root.classList.toggle('rk-blur-contacts', Boolean(settings.blurContacts));
    root.classList.toggle('rk-blur-messages', Boolean(settings.blurMessages));
    root.classList.toggle('rk-blur-media', Boolean(settings.blurMedia));
  }

  // ========================================================
  // Notification Toast System (Native WhatsApp Web UI)
  // ========================================================
  function showToast(title, subtitle = '', type = 'online') {
    let container = document.getElementById('xenowaToastContainer');
    if (!container) {
      container = document.createElement('div');
      container.id = 'xenowaToastContainer';
      container.className = 'rk-toast-container';
      document.body.appendChild(container);
    }

    const toast = document.createElement('div');
    toast.className = 'rk-toast';

    const iconSvg = type === 'online'
      ? '<svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z"/></svg>'
      : '<svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-6h2v6zm0-8h-2V7h2v2z"/></svg>';

    toast.innerHTML = `
      <div class="rk-toast-icon ${type}">
        ${iconSvg}
      </div>
      <div class="rk-toast-text">
        <div class="rk-toast-title">${escapeHtml(title)}</div>
        ${subtitle ? `<div class="rk-toast-subtitle">${escapeHtml(subtitle)}</div>` : ''}
      </div>
    `;

    container.appendChild(toast);
    setTimeout(() => {
      toast.classList.add('hiding');
      setTimeout(() => toast.remove(), 250);
    }, 3500);

    // Send Electron native toast
    try {
      if (window.electronAPI && window.electronAPI.showNotification) {
        window.electronAPI.showNotification(title, subtitle);
      }
    } catch (e) {}
  }

  // ========================================================
  // Helpers
  // ========================================================
  function sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  function resolveSpintax(text) {
    const regex = /\{([^{}]+)\}/g;
    let result = text;
    while (regex.test(result)) {
      result = result.replace(regex, (match, choices) => {
        const parts = choices.split('|');
        return parts[Math.floor(Math.random() * parts.length)].trim();
      });
    }
    return result;
  }

  function parseNumbersInput(raw) {
    return raw
      .split(/[\n,;]+/)
      .map(n => n.replace(/[^\d]/g, '').trim())
      .filter(n => n.length >= 7);
  }

  function openChatForPhone(phone) {
    let cleanPhone = phone.replace(/[^\d]/g, '');
    if (cleanPhone.startsWith('0')) cleanPhone = '62' + cleanPhone.slice(1);
    const link = document.createElement('a');
    link.href = `https://web.whatsapp.com/send?phone=${cleanPhone}`;
    link.style.display = 'none';
    document.body.appendChild(link);
    link.click();
    setTimeout(() => link.remove(), 1000);
  }

  function downloadFile(content, fileName, mimeType) {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => {
      a.remove();
      URL.revokeObjectURL(url);
    }, 1000);
  }

  // ========================================================
  // Change PIN Dialog (Masked in-DOM modal, zero browser prompt)
  // ========================================================
  function openChangePinDialog() {
    const existing = document.getElementById('xenowaChangePinModal');
    if (existing) existing.remove();

    const t = getI18n();
    const modal = document.createElement('div');
    modal.id = 'xenowaChangePinModal';
    modal.className = 'rk-modal-backdrop';
    modal.style.zIndex = '100005';

    modal.innerHTML = `
      <div class="rk-modal-card" style="width: 380px; max-width: 92vw; padding: 22px;">
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom: 12px;">
          <div style="font-size: 16px; font-weight: 500; color: #e9edef;">${t.security.modalTitle}</div>
          <button class="rk-close-btn" id="rkClosePinModal">&times;</button>
        </div>
        <div style="font-size: 13px; color: #8696a0; margin-bottom: 18px; line-height: 1.4;">${t.security.modalDesc}</div>

        <div style="margin-bottom: 14px;">
          <label style="display:block; font-size: 12px; font-weight: 500; color: #8696a0; margin-bottom: 6px;">${t.security.currentPinLabel}</label>
          <input type="password" id="rkInputCurrentPin" maxlength="4" class="rk-text-input" placeholder="${t.security.currentPinPlaceholder}" inputmode="numeric" autocomplete="off" style="letter-spacing: 6px; text-align: center; font-size: 18px; font-weight: 600;">
        </div>

        <div style="margin-bottom: 14px;">
          <label style="display:block; font-size: 12px; font-weight: 500; color: #8696a0; margin-bottom: 6px;">${t.security.newPinLabel}</label>
          <input type="password" id="rkInputNewPin" maxlength="4" class="rk-text-input" placeholder="${t.security.newPinPlaceholder}" inputmode="numeric" autocomplete="off" style="letter-spacing: 6px; text-align: center; font-size: 18px; font-weight: 600;">
        </div>

        <div style="margin-bottom: 6px;">
          <label style="display:block; font-size: 12px; font-weight: 500; color: #8696a0; margin-bottom: 6px;">${t.security.confirmPinLabel}</label>
          <input type="password" id="rkInputConfirmPin" maxlength="4" class="rk-text-input" placeholder="${t.security.confirmPinPlaceholder}" inputmode="numeric" autocomplete="off" style="letter-spacing: 6px; text-align: center; font-size: 18px; font-weight: 600;">
        </div>

        <div id="rkPinErrorNotice" style="color: #ea4335; font-size: 12.5px; min-height: 18px; margin-top: 8px; text-align: center;"></div>

        <div style="display:flex; justify-content:flex-end; gap: 10px; margin-top: 20px;">
          <button class="rk-btn-secondary" id="rkCancelPinModal">${t.security.cancelBtn}</button>
          <button class="rk-btn-primary" id="rkSavePinBtn">${t.security.savePinBtn}</button>
        </div>
      </div>
    `;

    document.body.appendChild(modal);

    const inputCurrent = modal.querySelector('#rkInputCurrentPin');
    const inputNew = modal.querySelector('#rkInputNewPin');
    const inputConfirm = modal.querySelector('#rkInputConfirmPin');
    const errorNotice = modal.querySelector('#rkPinErrorNotice');
    const saveBtn = modal.querySelector('#rkSavePinBtn');
    const cancelBtn = modal.querySelector('#rkCancelPinModal');
    const closeBtn = modal.querySelector('#rkClosePinModal');

    [inputCurrent, inputNew, inputConfirm].forEach(input => {
      input.addEventListener('input', () => {
        input.value = input.value.replace(/\D/g, '').slice(0, 4);
        errorNotice.textContent = '';
      });
      input.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          saveBtn.click();
        }
      });
    });

    setTimeout(() => inputCurrent.focus(), 50);

    const closeModal = () => modal.remove();
    cancelBtn.onclick = closeModal;
    closeBtn.onclick = closeModal;
    modal.onclick = (e) => {
      if (e.target === modal) closeModal();
    };

    saveBtn.onclick = () => {
      const currentVal = inputCurrent.value.trim();
      const newVal = inputNew.value.trim();
      const confirmVal = inputConfirm.value.trim();
      const activePin = settings.pinCode || '7777';

      if (currentVal !== activePin) {
        errorNotice.textContent = t.security.errorWrongCurrent;
        inputCurrent.focus();
        inputCurrent.select();
        return;
      }

      if (!/^\d{4}$/.test(newVal)) {
        errorNotice.textContent = t.security.errorInvalidNew;
        inputNew.focus();
        return;
      }

      if (newVal !== confirmVal) {
        errorNotice.textContent = t.security.errorMismatch;
        inputConfirm.focus();
        return;
      }

      settings.pinCode = newVal;
      saveSettings();
      closeModal();
      showToast(t.security.pinUpdated, t.security.pinUpdatedDesc, 'online');
    };
  }

  // ========================================================
  // Settings Modal & Full Power Suite
  // Flat WhatsApp Web layout, no emojis, no slashes
  // ========================================================
  function openSettingsModal(targetTabId = 'featuresTab') {
    const existing = document.getElementById('xenowaSettingsModal');
    if (existing) existing.remove();

    const t = getI18n();

    const backdrop = document.createElement('div');
    backdrop.id = 'xenowaSettingsModal';
    backdrop.className = 'rk-modal-backdrop';

    backdrop.innerHTML = `
      <div class="rk-modal-card">
        <!-- Header -->
        <div class="rk-modal-header">
          <div class="rk-modal-title">
            <img src="${XENOWA_LOGO_B64}" alt="XenoWA">
            <span>${t.title}</span>
          </div>
          <div class="xenowa-header-actions">
            <div class="xenowa-lang-switch">
              <button class="xenowa-lang-btn ${currentLang === 'id' ? 'active' : ''}" data-lang="id">ID</button>
              <button class="xenowa-lang-btn ${currentLang === 'en' ? 'active' : ''}" data-lang="en">EN</button>
            </div>
            <button class="rk-close-btn" id="rkCloseModalBtn" aria-label="Close">✕</button>
          </div>
        </div>

        <!-- Clean Flat Tabs (6 Core Tabs) -->
        <div class="rk-modal-tabs">
          <button class="rk-tab-button ${targetTabId === 'featuresTab' ? 'active' : ''}" data-tab="featuresTab">
            ${t.tabs.general}
          </button>
          <button class="rk-tab-button ${targetTabId === 'autotextTab' ? 'active' : ''}" data-tab="autotextTab">
            ${t.tabs.autotext}
          </button>
          <button class="rk-tab-button ${targetTabId === 'blastTab' ? 'active' : ''}" data-tab="blastTab">
            ${t.tabs.blast}
          </button>
          <button class="rk-tab-button ${targetTabId === 'checkerTab' ? 'active' : ''}" data-tab="checkerTab">
            ${t.tabs.checker}
          </button>
          <button class="rk-tab-button ${targetTabId === 'autoReplyTab' ? 'active' : ''}" data-tab="autoReplyTab">
            ${t.tabs.autoReply}
          </button>
          <button class="rk-tab-button ${targetTabId === 'exportTab' ? 'active' : ''}" data-tab="exportTab">
            ${t.tabs.export}
          </button>
        </div>

        <!-- Modal Body -->
        <div class="rk-modal-body">
          <!-- TAB 1: General Features & Config -->
          <div class="rk-tab-pane ${targetTabId === 'featuresTab' ? 'active' : ''}" id="featuresTab">
            <!-- Direct Chat Section -->
            <div class="xenowa-group-title" id="rkDirectChatGroupTitle">${t.sections.directChat}</div>
            <div class="xenowa-direct-chat-box">
              <input type="tel" id="rkDirectPhoneInput" class="xenowa-direct-chat-input" placeholder="${t.directChat.placeholder}">
              <button class="xenowa-direct-chat-btn" id="rkStartDirectChatBtn">${t.directChat.button}</button>
            </div>

            <!-- Status & Stories Section -->
            <div class="xenowa-group-title" id="rkStatusStoriesGroupTitle">${t.sections.statusStories}</div>

            <div class="xenowa-setting-item">
              <div class="xenowa-setting-info">
                <div class="xenowa-setting-name" id="rkIncognitoStatusName">${t.features.incognitoStatus.title}</div>
                <div class="xenowa-setting-desc" id="rkIncognitoStatusDesc">${t.features.incognitoStatus.desc}</div>
              </div>
              <label class="rk-switch">
                <input type="checkbox" id="rkToggleIncognitoStatus" ${settings.incognitoStatus ? 'checked' : ''}>
                <span class="rk-slider"></span>
              </label>
            </div>

            <div class="xenowa-setting-item">
              <div class="xenowa-setting-info">
                <div class="xenowa-setting-name" id="rkStoryDownloadName">${t.features.storyDownload.title}</div>
                <div class="xenowa-setting-desc" id="rkStoryDownloadDesc">${t.features.storyDownload.desc}</div>
              </div>
              <label class="rk-switch">
                <input type="checkbox" id="rkToggleStoryDownload" ${settings.enableStoryDownload ? 'checked' : ''}>
                <span class="rk-slider"></span>
              </label>
            </div>

            <!-- Privacy & Security Section -->
            <div class="xenowa-group-title" id="rkPrivacySecurityGroupTitle">${t.sections.privacySecurity}</div>

            <div class="xenowa-setting-item">
              <div class="xenowa-setting-info">
                <div class="xenowa-setting-name" id="rkViewOnceName">${t.features.viewOnce.title}</div>
                <div class="xenowa-setting-desc" id="rkViewOnceDesc">${t.features.viewOnce.desc}</div>
              </div>
              <label class="rk-switch">
                <input type="checkbox" id="rkToggleViewOnce" ${settings.unlockViewOnce ? 'checked' : ''}>
                <span class="rk-slider"></span>
              </label>
            </div>

            <div class="xenowa-setting-item">
              <div class="xenowa-setting-info">
                <div class="xenowa-setting-name" id="rkPrivacyBlurName">${t.features.privacyBlur.title}</div>
                <div class="xenowa-setting-desc" id="rkPrivacyBlurDesc">${t.features.privacyBlur.desc}</div>
              </div>
              <label class="rk-switch">
                <input type="checkbox" id="rkToggleBlurMessages" ${settings.blurMessages ? 'checked' : ''}>
                <span class="rk-slider"></span>
              </label>
            </div>

            <div class="xenowa-setting-item">
              <div class="xenowa-setting-info">
                <div class="xenowa-setting-name" id="rkPinLockName">${t.security.autoLockTitle}</div>
                <div class="xenowa-setting-desc" id="rkPinLockDesc">${t.security.autoLockDesc}</div>
              </div>
              <label class="rk-switch">
                <input type="checkbox" id="rkTogglePinLock" ${settings.pinLockEnabled ? 'checked' : ''}>
                <span class="rk-slider"></span>
              </label>
            </div>

            <div style="display:flex; justify-content:space-between; align-items:center; padding: 8px 4px 14px 4px; border-bottom: 1px solid rgba(134, 150, 160, 0.12); gap: 10px;">
              <button class="rk-btn-secondary" id="rkConfigurePinBtn" style="flex:1;">${t.security.changePin}</button>
              <button class="rk-btn-primary" id="rkLockNowBtn" style="flex:1;">${t.security.lockNow}</button>
            </div>

            <!-- Productivity Section -->
            <div class="xenowa-group-title" id="rkProductivityGroupTitle">${t.sections.productivity}</div>

            <div class="xenowa-setting-item">
              <div class="xenowa-setting-info">
                <div class="xenowa-setting-name" id="rkQuickRepliesName">${t.features.quickReplies.title}</div>
                <div class="xenowa-setting-desc" id="rkQuickRepliesDesc">${t.features.quickReplies.desc}</div>
              </div>
              <label class="rk-switch">
                <input type="checkbox" id="rkToggleQuickReplies" ${settings.enableQuickReplies ? 'checked' : ''}>
                <span class="rk-slider"></span>
              </label>
            </div>

            <div class="xenowa-setting-item">
              <div class="xenowa-setting-info">
                <div class="xenowa-setting-name" id="rkVoiceNotesName">${t.features.voiceNotes.title}</div>
                <div class="xenowa-setting-desc" id="rkVoiceNotesDesc">${t.features.voiceNotes.desc}</div>
              </div>
              <label class="rk-switch">
                <input type="checkbox" id="rkToggleVoiceNotes" ${settings.enhanceVoiceNotes ? 'checked' : ''}>
                <span class="rk-slider"></span>
              </label>
            </div>

            <div class="xenowa-setting-item">
              <div class="xenowa-setting-info">
                <div class="xenowa-setting-name" id="rkChatFiltersName">${t.features.chatFilters.title}</div>
                <div class="xenowa-setting-desc" id="rkChatFiltersDesc">${t.features.chatFilters.desc}</div>
              </div>
              <label class="rk-switch">
                <input type="checkbox" id="rkToggleChatFilters" ${settings.enableChatFilters ? 'checked' : ''}>
                <span class="rk-slider"></span>
              </label>
            </div>

            <div class="xenowa-setting-item">
              <div class="xenowa-setting-info">
                <div class="xenowa-setting-name" id="rkSyntaxHighlightName">${t.features.syntaxHighlight.title}</div>
                <div class="xenowa-setting-desc" id="rkSyntaxHighlightDesc">${t.features.syntaxHighlight.desc}</div>
              </div>
              <label class="rk-switch">
                <input type="checkbox" id="rkToggleSyntax" ${settings.enableSyntaxHighlight ? 'checked' : ''}>
                <span class="rk-slider"></span>
              </label>
            </div>

            <!-- Backup & Restore Section -->
            <div class="xenowa-group-title" id="rkBackupGroupTitle">${t.sections.backup}</div>
            <div style="background-color: #111b21; border: 1px solid rgba(134, 150, 160, 0.15); border-radius: 8px; padding: 14px; margin-bottom: 14px;">
              <div style="font-size: 12.5px; color: #8696a0; margin-bottom: 12px; line-height: 1.4;" id="rkBackupDesc">${t.backup.desc}</div>
              <div style="display:flex; gap:10px;">
                <button class="rk-btn-secondary" id="rkBackupSettingsBtn" style="flex:1;">${t.backup.backupBtn}</button>
                <button class="rk-btn-secondary" id="rkRestoreSettingsBtn" style="flex:1;">${t.backup.restoreBtn}</button>
                <input type="file" id="rkRestoreFileInput" accept=".json" style="display:none;">
              </div>
            </div>

            <!-- Storage & Cache Section -->
            <div class="xenowa-group-title" id="rkStorageGroupTitle">${t.sections.storage}</div>
            <div style="background-color: #111b21; border: 1px solid rgba(134, 150, 160, 0.15); border-radius: 8px; padding: 14px;">
              <div style="font-size: 12.5px; color: #8696a0; margin-bottom: 12px; line-height: 1.4;" id="rkStorageDesc">${t.storage.desc}</div>
              <button class="rk-btn-secondary" id="rkClearCacheBtn" style="width:100%; justify-content:center;">${t.storage.clearBtn}</button>
            </div>
          </div>

          <!-- TAB 2: Autotext Management -->
          <div class="rk-tab-pane ${targetTabId === 'autotextTab' ? 'active' : ''}" id="autotextTab">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px;">
              <div style="font-size: 13px; color: #8696a0;">
                <span id="rkAutotextCountLabel">${t.autotext.total}: </span><strong id="rkAutotextCount" style="color:#e9edef;">0</strong>
              </div>
              <div style="display:flex; gap:8px;">
                <button class="rk-btn-secondary" id="rkResetAutotextBtn">${t.autotext.reset}</button>
                <button class="rk-btn-primary" id="rkAddNewAutotextBtn">${t.autotext.addNew}</button>
              </div>
            </div>

            <!-- Autotext Form Card -->
            <div class="rk-autotext-editor-card" id="rkAutotextFormCard" style="display: none;">
              <div style="font-weight: 600; font-size: 13.5px; margin-bottom: 12px;" id="rkFormTitle">
                ${t.autotext.addTitle}
              </div>
              <input type="hidden" id="rkEditAutotextId">
              <div class="rk-input-group">
                <label id="rkTriggerLabel">${t.autotext.triggerLabel}</label>
                <input type="text" id="rkInputTrigger" class="rk-text-input" placeholder="${currentLang === 'id' ? '/contoh' : '/example'}">
              </div>
              <div class="rk-input-group">
                <label id="rkTextLabel">${t.autotext.textLabel}</label>
                <textarea id="rkInputText" class="rk-text-input" style="height: 70px; resize: vertical;" placeholder="${currentLang === 'id' ? 'Tulis pesan template...' : 'Write template message...'}"></textarea>
              </div>
              <div style="display: flex; justify-content: flex-end; gap: 8px;">
                <button class="rk-btn-secondary" id="rkCancelAutotextBtn">${t.autotext.cancel}</button>
                <button class="rk-btn-primary" id="rkSaveAutotextBtn">${t.autotext.save}</button>
              </div>
            </div>

            <!-- Autotext List -->
            <div class="rk-autotext-list" id="rkAutotextListContainer"></div>
          </div>

          <!-- TAB 3: Bulk Message Dispatcher -->
          <div class="rk-tab-pane ${targetTabId === 'blastTab' ? 'active' : ''}" id="blastTab">
            <div class="rk-blast-banner">
              <div class="rk-blast-banner-title">${t.blast.guardTitle}</div>
              <div class="rk-blast-banner-desc">${t.blast.guardDesc}</div>
            </div>

            <div class="rk-input-group">
              <div style="display: flex; justify-content: space-between; margin-bottom: 6px;">
                <label style="margin: 0;" id="rkBlastNumbersLabel">${t.blast.numbersLabel}</label>
                <span style="font-size: 12px; color: #8696a0;" id="rkBlastDetectedCount">0 ${t.blast.numbersCount}</span>
              </div>
              <textarea id="rkBlastNumbers" class="rk-text-input" style="height: 100px; resize: vertical;" placeholder="${t.blast.numbersPlaceholder}"></textarea>
            </div>

            <div class="rk-input-group">
              <label id="rkBlastMessageLabel">${t.blast.messageLabel}</label>
              <textarea id="rkBlastMessage" class="rk-text-input" style="height: 90px; resize: vertical;" placeholder="${t.blast.messagePlaceholder}"></textarea>
              <div style="font-size: 11.5px; color: #8696a0; margin-top: 4px;">${t.blast.spintaxHint} | {nomor} / {number}</div>
            </div>

            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin-bottom: 16px;">
              <div class="rk-input-group" style="margin: 0;">
                <label id="rkBlastMinDelayLabel">${t.blast.minDelay}</label>
                <input type="number" id="rkBlastMinDelay" class="rk-text-input" value="${settings.blastMinDelay || 6}" min="2" max="60">
              </div>
              <div class="rk-input-group" style="margin: 0;">
                <label id="rkBlastMaxDelayLabel">${t.blast.maxDelay}</label>
                <input type="number" id="rkBlastMaxDelay" class="rk-text-input" value="${settings.blastMaxDelay || 12}" min="3" max="120">
              </div>
            </div>

            <div class="rk-blast-status-box">
              <div class="rk-blast-status-row">
                <span id="rkBlastStatusText">${t.blast.statusReady}</span>
                <span id="rkBlastProgressText">0 / 0 (0%)</span>
              </div>
              <div class="rk-progress-bar">
                <div class="rk-progress-fill" id="rkBlastProgressFill" style="width: 0%;"></div>
              </div>
            </div>

            <div class="rk-console-box" id="rkBlastConsole">
              <div class="rk-console-line info">[${new Date().toLocaleTimeString()}] ${t.blast.readyLog}</div>
            </div>

            <div style="display: flex; gap: 8px; margin-top: 14px;">
              <button class="rk-btn-primary" id="rkStartBlastBtn" style="flex: 2;">${t.blast.startBtn}</button>
              <button class="rk-btn-secondary" id="rkPauseBlastBtn" style="flex: 1; display: none;">${t.blast.pauseBtn}</button>
              <button class="rk-btn-secondary" id="rkStopBlastBtn" style="flex: 1; display: none; color: #ea4335; border-color: rgba(234, 67, 53, 0.3);">${t.blast.stopBtn}</button>
            </div>
          </div>

          <!-- TAB 4: Bulk WhatsApp Number Checker -->
          <div class="rk-tab-pane ${targetTabId === 'checkerTab' ? 'active' : ''}" id="checkerTab">
            <div class="rk-blast-banner">
              <div class="rk-blast-banner-title">${t.checker.title}</div>
              <div class="rk-blast-banner-desc">${t.checker.desc}</div>
            </div>

            <div class="rk-input-group">
              <div style="display: flex; justify-content: space-between; margin-bottom: 6px;">
                <label style="margin: 0;" id="rkCheckerInputLabel">${t.checker.inputLabel}</label>
                <span style="font-size: 12px; color: #8696a0;" id="rkCheckerDetectedCount">0 ${t.checker.inputCount}</span>
              </div>
              <textarea id="rkCheckerInputNumbers" class="rk-text-input" style="height: 100px; resize: vertical;" placeholder="${t.checker.inputPlaceholder}"></textarea>
            </div>

            <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 14px; gap: 12px;">
              <div style="display: flex; align-items: center; gap: 8px; flex: 1;">
                <label style="font-size: 12.5px; color: #8696a0; margin: 0; white-space: nowrap;" id="rkCheckerDelayLabel">${t.checker.delayLabel}:</label>
                <input type="number" id="rkCheckerDelay" class="rk-text-input" value="${settings.checkerDelay || 2}" min="1" max="10" style="width: 70px;">
              </div>
              <div style="display: flex; gap: 8px;">
                <button class="rk-btn-primary" id="rkStartCheckerBtn">${t.checker.startBtn}</button>
                <button class="rk-btn-secondary" id="rkPauseCheckerBtn" style="display: none;">${t.checker.pauseBtn}</button>
                <button class="rk-btn-secondary" id="rkStopCheckerBtn" style="display: none; color: #ea4335; border-color: rgba(234, 67, 53, 0.3);">${t.checker.stopBtn}</button>
              </div>
            </div>

            <div class="rk-blast-status-box">
              <div class="rk-blast-status-row">
                <span id="rkCheckerStatusText">${t.checker.statusReady}</span>
                <span id="rkCheckerProgressText">0 / 0 (0%)</span>
              </div>
              <div class="rk-progress-bar">
                <div class="rk-progress-fill" id="rkCheckerProgressFill" style="width: 0%;"></div>
              </div>
            </div>

            <div class="rk-console-box" id="rkCheckerConsole" style="height: 85px;">
              <div class="rk-console-line info">[${new Date().toLocaleTimeString()}] ${t.checker.statusReady}</div>
            </div>

            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin-top: 14px;">
              <div class="rk-checker-result-card">
                <div class="rk-checker-card-header">
                  <span id="rkCheckerValidLabel">${t.checker.validLabel}</span>
                  <span class="rk-checker-badge valid" id="rkCheckerValidCountBadge">0</span>
                </div>
                <textarea id="rkCheckerValidOutput" class="rk-checker-result-textarea" readonly placeholder="628123456789..."></textarea>
                <div style="display: flex; gap: 6px; margin-top: 8px;">
                  <button class="rk-btn-secondary" id="rkCopyValidBtn" style="flex: 1; font-size: 11px; padding: 5px 8px;">${t.checker.copyValidBtn}</button>
                  <button class="rk-btn-primary" id="rkSendValidToBlastBtn" style="flex: 1; font-size: 11px; padding: 5px 8px;">${t.checker.sendToBlastBtn}</button>
                </div>
              </div>

              <div class="rk-checker-result-card">
                <div class="rk-checker-card-header">
                  <span id="rkCheckerInvalidLabel">${t.checker.invalidLabel}</span>
                  <span class="rk-checker-badge invalid" id="rkCheckerInvalidCountBadge">0</span>
                </div>
                <textarea id="rkCheckerInvalidOutput" class="rk-checker-result-textarea" readonly placeholder="628999999999..."></textarea>
                <div style="margin-top: 8px;">
                  <button class="rk-btn-secondary" id="rkCopyInvalidBtn" style="width: 100%; font-size: 11px; padding: 5px 8px;">${currentLang === 'id' ? 'Salin Nomor Invalid' : 'Copy Invalid Numbers'}</button>
                </div>
              </div>
            </div>
          </div>

          <!-- TAB 5: Keyword Auto-Responder -->
          <div class="rk-tab-pane ${targetTabId === 'autoReplyTab' ? 'active' : ''}" id="autoReplyTab">
            <div class="xenowa-setting-item" style="margin-bottom: 14px;">
              <div class="xenowa-setting-info">
                <div class="xenowa-setting-name" id="rkAutoReplySwitchName">${t.autoReply.enableSwitch}</div>
                <div class="xenowa-setting-desc" id="rkAutoReplySwitchDesc">${t.autoReply.desc}</div>
              </div>
              <label class="rk-switch">
                <input type="checkbox" id="rkToggleAutoResponder" ${settings.enableAutoResponder ? 'checked' : ''}>
                <span class="rk-slider"></span>
              </label>
            </div>

            <div style="display:flex; align-items:center; justify-content:space-between; background-color:#111b21; border:1px solid rgba(134,150,160,0.15); border-radius:8px; padding:10px 14px; margin-bottom:14px;">
              <div>
                <div style="font-size:13px; font-weight:600; color:#e9edef;" id="rkAutoReplyCooldownLabel">${t.autoReply.cooldownLabel}</div>
                <div style="font-size:12px; color:#8696a0;" id="rkAutoReplyCooldownDesc">${t.autoReply.cooldownDesc}</div>
              </div>
              <input type="number" id="rkAutoReplyCooldown" class="rk-text-input" value="${settings.autoResponderCooldown || 5}" min="1" max="60" style="width:70px; text-align:center;">
            </div>

            <!-- Add New Rule Form -->
            <div class="rk-autoreply-form">
              <div style="font-weight:600; font-size:13.5px; margin-bottom:10px; color:#e9edef;" id="rkAutoReplyFormTitle">${t.autoReply.addNewTitle}</div>
              <input type="hidden" id="rkEditRuleId">
              <div style="display:grid; grid-template-columns: 2fr 1.5fr; gap:10px; margin-bottom:10px;">
                <div class="rk-input-group" style="margin:0;">
                  <label id="rkAutoReplyKeywordLabel">${t.autoReply.keywordLabel}</label>
                  <input type="text" id="rkInputRuleKeyword" class="rk-text-input" placeholder="${t.autoReply.keywordPlaceholder}">
                </div>
                <div class="rk-input-group" style="margin:0;">
                  <label id="rkAutoReplyMatchTypeLabel">${t.autoReply.matchTypeLabel}</label>
                  <select id="rkSelectRuleMatchType" class="rk-text-input" style="height:36px; padding:6px 10px;">
                    <option value="contains">${t.autoReply.matchContains}</option>
                    <option value="exact">${t.autoReply.matchExact}</option>
                  </select>
                </div>
              </div>
              <div class="rk-input-group">
                <label id="rkAutoReplyReplyTextLabel">${t.autoReply.replyTextLabel}</label>
                <textarea id="rkInputRuleReplyText" class="rk-text-input" style="height:70px; resize:vertical;" placeholder="${t.autoReply.replyPlaceholder}"></textarea>
              </div>
              <div style="display:flex; justify-content:flex-end; gap:8px;">
                <button class="rk-btn-secondary" id="rkCancelRuleBtn" style="display:none;">${t.autotext.cancel}</button>
                <button class="rk-btn-primary" id="rkSaveRuleBtn">${t.autoReply.saveRuleBtn}</button>
              </div>
            </div>

            <!-- Active Rules Header & List -->
            <div style="font-weight:600; font-size:13px; color:#8696a0; margin-bottom:8px; text-transform:uppercase; letter-spacing:0.5px;" id="rkAutoReplyActiveRulesTitle">
              ${t.autoReply.activeRulesTitle}
            </div>
            <div class="rk-autoreply-list" id="rkAutoReplyListContainer"></div>
          </div>

          <!-- TAB 6: Contact & Group Exporter -->
          <div class="rk-tab-pane ${targetTabId === 'exportTab' ? 'active' : ''}" id="exportTab">
            <!-- Active Group Exporter -->
            <div class="rk-export-card">
              <div class="rk-export-title" id="rkExportGroupTitle">${t.export.groupTitle}</div>
              <div class="rk-export-desc" id="rkExportGroupDesc">${t.export.groupDesc}</div>
              <button class="rk-btn-primary" id="rkFetchGroupMembersBtn" style="width:100%; justify-content:center;">${t.export.fetchGroupBtn}</button>
            </div>

            <!-- Active Chat List Exporter -->
            <div class="rk-export-card">
              <div class="rk-export-title" id="rkExportChatTitle">${t.export.chatTitle}</div>
              <div class="rk-export-desc" id="rkExportChatDesc">${t.export.chatDesc}</div>
              <button class="rk-btn-secondary" id="rkFetchChatContactsBtn" style="width:100%; justify-content:center;">${t.export.fetchChatsBtn}</button>
            </div>

            <!-- Extracted Contacts Preview & Actions -->
            <div id="rkExportResultsSection" style="display:none; background-color:#111b21; border:1px solid rgba(134,150,160,0.18); border-radius:8px; padding:14px;">
              <div style="display:flex; justify-content:space-between; align-items:center;">
                <div style="font-weight:600; font-size:13.5px; color:#e9edef;" id="rkExportResultsTitle">${currentLang === 'id' ? 'Hasil Ekstraksi Kontak' : 'Contact Extraction Results'}</div>
                <span id="rkExportCountBadge" class="rk-checker-badge valid">0 Kontak</span>
              </div>

              <div class="rk-export-preview-box">
                <table class="rk-export-preview-table">
                  <thead>
                    <tr>
                      <th style="width:30px;">#</th>
                      <th id="rkExportColName">${t.export.tableColName}</th>
                      <th id="rkExportColPhone">${t.export.tableColPhone}</th>
                      <th id="rkExportColRole">${t.export.tableColRole}</th>
                    </tr>
                  </thead>
                  <tbody id="rkExportTableBody"></tbody>
                </table>
              </div>

              <div class="rk-export-actions">
                <button class="rk-btn-secondary" id="rkDownloadCsvBtn" style="flex:1;">${t.export.downloadCsvBtn}</button>
                <button class="rk-btn-secondary" id="rkDownloadTxtBtn" style="flex:1;">${t.export.downloadTxtBtn}</button>
                <button class="rk-btn-primary" id="rkExportToBlastBtn" style="flex:1;">${t.export.sendToBlastBtn}</button>
                <button class="rk-btn-primary" id="rkExportToCheckerBtn" style="flex:1;">${t.export.sendToCheckerBtn}</button>
              </div>
            </div>
          </div>
        </div>
      </div>
    `;

    document.body.appendChild(backdrop);

    // Event Bindings
    backdrop.querySelector('#rkCloseModalBtn').onclick = () => backdrop.remove();
    backdrop.onclick = (e) => {
      if (e.target === backdrop) backdrop.remove();
    };

    // Tabs Switcher
    backdrop.querySelectorAll('.rk-tab-button').forEach(btn => {
      btn.onclick = () => {
        backdrop.querySelectorAll('.rk-tab-button').forEach(b => b.classList.remove('active'));
        backdrop.querySelectorAll('.rk-tab-pane').forEach(p => p.classList.remove('active'));
        btn.classList.add('active');
        const target = backdrop.querySelector(`#${btn.dataset.tab}`);
        if (target) target.classList.add('active');
      };
    });

    // Language Toggle
    backdrop.querySelectorAll('.xenowa-lang-btn').forEach(btn => {
      btn.onclick = () => setLanguage(btn.dataset.lang);
    });

    // Helper: Bind Checkbox
    function bindToggle(selector, key, callback) {
      const el = backdrop.querySelector(selector);
      if (el) {
        el.onchange = (e) => {
          settings[key] = e.target.checked;
          saveSettings();
          if (callback) callback(e.target.checked);
        };
      }
    }

    // Direct Chat Trigger
    const directBtn = backdrop.querySelector('#rkStartDirectChatBtn');
    const directInput = backdrop.querySelector('#rkDirectPhoneInput');
    if (directBtn && directInput) {
      directBtn.onclick = () => {
        const phone = directInput.value.trim();
        if (phone) {
          backdrop.remove();
          openChatForPhone(phone);
        }
      };
      directInput.onkeydown = (e) => {
        if (e.key === 'Enter') directBtn.click();
      };
    }

    // Feature Toggles
    bindToggle('#rkToggleIncognitoStatus', 'incognitoStatus');
    bindToggle('#rkToggleStoryDownload', 'enableStoryDownload');
    bindToggle('#rkToggleVoiceNotes', 'enhanceVoiceNotes');
    bindToggle('#rkToggleChatFilters', 'enableChatFilters', (checked) => {
      const bar = document.getElementById('xenowaChatFiltersBar');
      if (bar) bar.style.display = checked ? 'flex' : 'none';
    });
    bindToggle('#rkToggleViewOnce', 'unlockViewOnce');
    bindToggle('#rkToggleQuickReplies', 'enableQuickReplies');
    bindToggle('#rkToggleSyntax', 'enableSyntaxHighlight');
    bindToggle('#rkToggleBlurMessages', 'blurMessages', (checked) => {
      settings.blurContacts = checked;
      settings.blurMedia = checked;
      saveSettings();
    });
    bindToggle('#rkTogglePinLock', 'pinLockEnabled');

    // PIN Lock Actions
    backdrop.querySelector('#rkLockNowBtn').onclick = () => {
      backdrop.remove();
      lockApp();
    };

    backdrop.querySelector('#rkConfigurePinBtn').onclick = () => {
      openChangePinDialog();
    };

    // Backup & Restore Actions
    backdrop.querySelector('#rkBackupSettingsBtn').onclick = () => {
      const backupData = {
        app: 'XenoWA',
        version: '1.0.0',
        exportedAt: new Date().toISOString(),
        settings: settings,
        language: currentLang
      };
      const jsonStr = JSON.stringify(backupData, null, 2);
      const dateStr = new Date().toISOString().split('T')[0];
      downloadFile(jsonStr, `xenowa-backup-${dateStr}.json`, 'application/json');
      showToast(t.backup.title, t.backup.backupToast, 'online');
    };

    const restoreFileInput = backdrop.querySelector('#rkRestoreFileInput');
    backdrop.querySelector('#rkRestoreSettingsBtn').onclick = () => {
      restoreFileInput.click();
    };

    restoreFileInput.onchange = (e) => {
      const file = e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = (event) => {
        try {
          const parsed = JSON.parse(event.target.result);
          if (parsed.settings) {
            settings = { ...DEFAULT_SETTINGS, ...parsed.settings };
            saveSettings();
            if (parsed.language) setLanguage(parsed.language);
            showToast(t.backup.title, t.backup.restoreToast, 'online');
            backdrop.remove();
            openSettingsModal('featuresTab');
          }
        } catch (err) {
          alert(currentLang === 'id' ? 'Format berkas cadangan JSON tidak valid.' : 'Invalid JSON backup file format.');
        }
      };
      reader.readAsText(file);
    };

    // Cache Cleaner Action
    backdrop.querySelector('#rkClearCacheBtn').onclick = async (e) => {
      const btn = e.target;
      const originalText = btn.textContent;
      btn.textContent = 'Membersihkan...';
      btn.disabled = true;
      try {
        if (window.electronAPI && window.electronAPI.clearCache) {
          await window.electronAPI.clearCache();
        }
        showToast(t.storage.title, t.storage.clearToast, 'online');
      } catch (err) {
        showToast(t.storage.title, currentLang === 'id' ? 'Gagal membersihkan cache.' : 'Failed to clear cache.', 'revoked');
      } finally {
        btn.textContent = originalText;
        btn.disabled = false;
      }
    };

    // Autotext Render & Actions
    renderAutotextList(backdrop);

    const formCard = backdrop.querySelector('#rkAutotextFormCard');
    const inputTrigger = backdrop.querySelector('#rkInputTrigger');
    const inputText = backdrop.querySelector('#rkInputText');
    const editId = backdrop.querySelector('#rkEditAutotextId');
    const formTitle = backdrop.querySelector('#rkFormTitle');

    backdrop.querySelector('#rkAddNewAutotextBtn').onclick = () => {
      editId.value = '';
      inputTrigger.value = '';
      inputText.value = '';
      formTitle.textContent = t.autotext.addTitle;
      formCard.style.display = 'block';
      inputTrigger.focus();
    };

    backdrop.querySelector('#rkCancelAutotextBtn').onclick = () => {
      formCard.style.display = 'none';
    };

    backdrop.querySelector('#rkSaveAutotextBtn').onclick = () => {
      let trigger = inputTrigger.value.trim();
      const text = inputText.value.trim();
      const id = editId.value;

      if (!trigger) {
        alert(currentLang === 'id' ? 'Shortcut pemicu tidak boleh kosong (contoh: /rek).' : 'Trigger shortcut cannot be empty (e.g. /info).');
        return;
      }
      if (!trigger.startsWith('/')) trigger = '/' + trigger;
      if (!text) {
        alert(currentLang === 'id' ? 'Isi pesan tidak boleh kosong.' : 'Message content cannot be empty.');
        return;
      }

      if (id) {
        const item = settings.quickReplies.find(q => q.id === id);
        if (item) {
          item.trigger = trigger;
          item.text = text;
        }
      } else {
        settings.quickReplies.push({
          id: Date.now().toString(),
          trigger,
          text
        });
      }

      saveSettings();
      formCard.style.display = 'none';
      renderAutotextList(backdrop);
      showToast(t.autotext.savedToast, trigger, 'online');
    };

    backdrop.querySelector('#rkResetAutotextBtn').onclick = () => {
      if (confirm(t.autotext.resetConfirm)) {
        settings.quickReplies = [...DEFAULT_QUICK_REPLIES];
        saveSettings();
        renderAutotextList(backdrop);
        showToast(t.autotext.resetToast, '', 'online');
      }
    };

    // Bulk Message Dispatcher Setup
    initBlastSuite(backdrop);

    // Bulk Number Checker Setup
    initCheckerSuite(backdrop);

    // Auto-Responder Setup
    initAutoReplySuite(backdrop);

    // Contact Exporter Setup
    initExportSuite(backdrop);
  }

  // ========================================================
  // Autotext List Renderer
  // ========================================================
  function renderAutotextList(backdrop) {
    const container = backdrop.querySelector('#rkAutotextListContainer');
    const countEl = backdrop.querySelector('#rkAutotextCount');
    const t = getI18n();

    countEl.textContent = settings.quickReplies.length;

    if (settings.quickReplies.length === 0) {
      container.innerHTML = `
        <div style="text-align: center; padding: 28px 16px; color: #8696a0; font-size: 13px;" id="rkEmptyAutotextNotice">
          ${t.autotext.emptyNotice}
        </div>
      `;
      return;
    }

    container.innerHTML = settings.quickReplies.map(item => `
      <div class="rk-autotext-item" data-id="${item.id}">
        <div class="rk-autotext-content">
          <div class="rk-autotext-trigger">${escapeHtml(item.trigger)}</div>
          <div class="rk-autotext-text">${escapeHtml(item.text)}</div>
        </div>
        <div class="rk-autotext-actions">
          <button class="rk-action-icon-btn edit-btn" data-id="${item.id}" title="${t.autotext.editBtn}">
            <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor">
              <path d="M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25zM20.71 7.04c.39-.39.39-1.02 0-1.41l-2.34-2.34c-.39-.39-1.02-.39-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83z"/>
            </svg>
          </button>
          <button class="rk-action-icon-btn delete delete-btn" data-id="${item.id}" title="${t.autotext.deleteBtn}">
            <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor">
              <path d="M6 19c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7H6v12zM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4z"/>
            </svg>
          </button>
        </div>
      </div>
    `).join('');

    container.querySelectorAll('.edit-btn').forEach(btn => {
      btn.onclick = () => {
        const id = btn.dataset.id;
        const item = settings.quickReplies.find(q => q.id === id);
        if (item) {
          const formCard = backdrop.querySelector('#rkAutotextFormCard');
          backdrop.querySelector('#rkEditAutotextId').value = item.id;
          backdrop.querySelector('#rkInputTrigger').value = item.trigger;
          backdrop.querySelector('#rkInputText').value = item.text;
          backdrop.querySelector('#rkFormTitle').textContent = t.autotext.editTitle;
          formCard.style.display = 'block';
          backdrop.querySelector('#rkInputTrigger').focus();
        }
      };
    });

    container.querySelectorAll('.delete-btn').forEach(btn => {
      btn.onclick = () => {
        const id = btn.dataset.id;
        if (confirm(t.autotext.deleteConfirm)) {
          settings.quickReplies = settings.quickReplies.filter(q => q.id !== id);
          saveSettings();
          renderAutotextList(backdrop);
        }
      };
    });
  }

  // ========================================================
  // Auto-Reply Suite
  // ========================================================
  function initAutoReplySuite(backdrop) {
    const t = getI18n();
    const listContainer = backdrop.querySelector('#rkAutoReplyListContainer');
    const formCard = backdrop.querySelector('.rk-autoreply-form');
    const inputKeyword = backdrop.querySelector('#rkInputRuleKeyword');
    const selectMatchType = backdrop.querySelector('#rkSelectRuleMatchType');
    const inputReplyText = backdrop.querySelector('#rkInputRuleReplyText');
    const editRuleId = backdrop.querySelector('#rkEditRuleId');
    const saveRuleBtn = backdrop.querySelector('#rkSaveRuleBtn');
    const cancelRuleBtn = backdrop.querySelector('#rkCancelRuleBtn');
    const cooldownInput = backdrop.querySelector('#rkAutoReplyCooldown');

    if (cooldownInput) {
      cooldownInput.onchange = (e) => {
        settings.autoResponderCooldown = parseInt(e.target.value) || 5;
        saveSettings();
      };
    }

    function renderRules() {
      if (!settings.autoReplyRules || settings.autoReplyRules.length === 0) {
        listContainer.innerHTML = `<div style="text-align:center; padding:20px; color:#8696a0; font-size:12.5px;">${t.autoReply.emptyNotice}</div>`;
        return;
      }

      listContainer.innerHTML = settings.autoReplyRules.map(rule => `
        <div class="rk-autoreply-item" data-id="${rule.id}">
          <div style="display:flex; align-items:center; gap:8px;">
            <label class="rk-switch" style="transform:scale(0.85); margin:0;">
              <input type="checkbox" class="rk-rule-toggle" data-id="${rule.id}" ${rule.enabled ? 'checked' : ''}>
              <span class="rk-slider"></span>
            </label>
            <span class="rk-autoreply-keyword">${escapeHtml(rule.keyword)}</span>
            <span class="rk-match-pill" data-match="${rule.matchType}">${rule.matchType === 'exact' ? t.autoReply.matchExact : t.autoReply.matchContains}</span>
          </div>
          <div class="rk-autoreply-text" title="${escapeHtml(rule.replyText)}">${escapeHtml(rule.replyText)}</div>
          <div style="display:flex; gap:6px;">
            <button class="rk-action-icon-btn edit-rule-btn" data-id="${rule.id}" title="${t.autotext.editBtn}">
              <svg viewBox="0 0 24 24" width="15" height="15" fill="currentColor"><path d="M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25zM20.71 7.04c.39-.39.39-1.02 0-1.41l-2.34-2.34c-.39-.39-1.02-.39-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83z"/></svg>
            </button>
            <button class="rk-action-icon-btn delete delete-rule-btn" data-id="${rule.id}" title="${t.autotext.deleteBtn}">
              <svg viewBox="0 0 24 24" width="15" height="15" fill="currentColor"><path d="M6 19c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7H6v12zM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4z"/></svg>
            </button>
          </div>
        </div>
      `).join('');

      listContainer.querySelectorAll('.rk-rule-toggle').forEach(sw => {
        sw.onchange = (e) => {
          const rule = settings.autoReplyRules.find(r => r.id === sw.dataset.id);
          if (rule) {
            rule.enabled = e.target.checked;
            saveSettings();
          }
        };
      });

      listContainer.querySelectorAll('.edit-rule-btn').forEach(btn => {
        btn.onclick = () => {
          const rule = settings.autoReplyRules.find(r => r.id === btn.dataset.id);
          if (rule) {
            editRuleId.value = rule.id;
            inputKeyword.value = rule.keyword;
            selectMatchType.value = rule.matchType || 'contains';
            inputReplyText.value = rule.replyText;
            cancelRuleBtn.style.display = 'inline-block';
            inputKeyword.focus();
          }
        };
      });

      listContainer.querySelectorAll('.delete-rule-btn').forEach(btn => {
        btn.onclick = () => {
          settings.autoReplyRules = settings.autoReplyRules.filter(r => r.id !== btn.dataset.id);
          saveSettings();
          renderRules();
          showToast(t.autoReply.title, t.autoReply.toastDeleted, 'online');
        };
      });
    }

    renderRules();

    cancelRuleBtn.onclick = () => {
      editRuleId.value = '';
      inputKeyword.value = '';
      inputReplyText.value = '';
      cancelRuleBtn.style.display = 'none';
    };

    saveRuleBtn.onclick = () => {
      const keyword = inputKeyword.value.trim().toLowerCase();
      const matchType = selectMatchType.value;
      const replyText = inputReplyText.value.trim();
      const id = editRuleId.value;

      if (!keyword || !replyText) {
        alert(currentLang === 'id' ? 'Kata kunci dan pesan balasan tidak boleh kosong.' : 'Keyword and reply message cannot be empty.');
        return;
      }

      if (id) {
        const rule = settings.autoReplyRules.find(r => r.id === id);
        if (rule) {
          rule.keyword = keyword;
          rule.matchType = matchType;
          rule.replyText = replyText;
        }
      } else {
        settings.autoReplyRules.push({
          id: Date.now().toString(),
          keyword,
          matchType,
          replyText,
          enabled: true
        });
      }

      saveSettings();
      cancelRuleBtn.click();
      renderRules();
      showToast(t.autoReply.title, t.autoReply.toastSaved, 'online');
    };
  }

  // ========================================================
  // Contact & Group Exporter Suite
  // ========================================================
  function initExportSuite(backdrop) {
    const t = getI18n();
    const fetchGroupBtn = backdrop.querySelector('#rkFetchGroupMembersBtn');
    const fetchChatsBtn = backdrop.querySelector('#rkFetchChatContactsBtn');
    const resultsSection = backdrop.querySelector('#rkExportResultsSection');
    const tableBody = backdrop.querySelector('#rkExportTableBody');
    const countBadge = backdrop.querySelector('#rkExportCountBadge');

    const downloadCsvBtn = backdrop.querySelector('#rkDownloadCsvBtn');
    const downloadTxtBtn = backdrop.querySelector('#rkDownloadTxtBtn');
    const exportToBlastBtn = backdrop.querySelector('#rkExportToBlastBtn');
    const exportToCheckerBtn = backdrop.querySelector('#rkExportToCheckerBtn');

    function renderExportTable(list) {
      exportedContactsList = list;
      countBadge.textContent = `${list.length} Kontak`;
      tableBody.innerHTML = list.map((c, i) => `
        <tr>
          <td style="color:#8696a0;">${i + 1}</td>
          <td>${escapeHtml(c.name || 'Tanpa Nama')}</td>
          <td style="font-family:monospace; color:var(--rk-emerald);">${escapeHtml(c.phone)}</td>
          <td style="color:#8696a0;">${escapeHtml(c.role || 'Anggota')}</td>
        </tr>
      `).join('');
      resultsSection.style.display = 'block';
      resultsSection.scrollIntoView({ behavior: 'smooth' });
    }

    // 1. Fetch Active Group Members
    fetchGroupBtn.onclick = async () => {
      const chatHeader = document.querySelector('#main header');
      if (!chatHeader) {
        alert(t.export.noGroupOpenAlert);
        return;
      }

      fetchGroupBtn.textContent = 'Mengekstrak Anggota...';
      fetchGroupBtn.disabled = true;

      try {
        const extracted = new Map();

        // Method A: Check header subtitle for phone numbers
        const subtitleEl = chatHeader.querySelector('span[title]');
        if (subtitleEl && subtitleEl.title) {
          const rawParts = subtitleEl.title.split(',');
          rawParts.forEach(p => {
            const clean = p.replace(/[^\d]/g, '');
            if (clean.length >= 8) {
              extracted.set(clean, { phone: clean, name: p.trim(), role: 'Anggota' });
            }
          });
        }

        // Method B: Click header to open drawer if drawer is not open
        let drawer = document.querySelector('span[data-testid="group-info-drawer"]') ||
                     document.querySelector('div[data-testid="chat-info-drawer"]') ||
                     document.querySelector('section');

        if (!drawer) {
          chatHeader.click();
          await sleep(600);
          drawer = document.querySelector('span[data-testid="group-info-drawer"]') ||
                   document.querySelector('div[data-testid="chat-info-drawer"]') ||
                   document.querySelector('section');
        }

        if (drawer) {
          const participantItems = drawer.querySelectorAll('div[role="listitem"]');
          participantItems.forEach(item => {
            const text = item.textContent || '';
            const phoneMatch = text.match(/(\+?\d[\d\s-]{7,}\d)/);
            const nameEl = item.querySelector('span[dir="auto"]') || item.querySelector('span[title]');
            const name = nameEl ? nameEl.textContent.trim() : 'Kontak';
            const isAdmin = text.toLowerCase().includes('admin');

            if (phoneMatch) {
              const clean = phoneMatch[0].replace(/[^\d]/g, '');
              if (clean.length >= 8) {
                extracted.set(clean, {
                  phone: clean,
                  name: name !== clean ? name : 'Kontak',
                  role: isAdmin ? 'Admin' : 'Anggota'
                });
              }
            }
          });
        }

        const list = Array.from(extracted.values());
        if (list.length === 0) {
          alert(t.export.noMembersFound);
        } else {
          renderExportTable(list);
          showToast(t.export.groupTitle, t.export.membersFoundToast.replace('{count}', list.length), 'online');
        }
      } catch (err) {
        alert((currentLang === 'id' ? 'Gagal mengambil anggota grup: ' : 'Failed to fetch group members: ') + err.message);
      } finally {
        fetchGroupBtn.textContent = t.export.fetchGroupBtn;
        fetchGroupBtn.disabled = false;
      }
    };

    // 2. Fetch Chat List Contacts
    fetchChatsBtn.onclick = () => {
      fetchChatsBtn.textContent = 'Mengekstrak Kontak...';
      fetchChatsBtn.disabled = true;

      try {
        const extracted = new Map();
        const chatItems = document.querySelectorAll('#pane-side div[role="listitem"]');

        chatItems.forEach(item => {
          const titleEl = item.querySelector('span[title]') || item.querySelector('span[dir="auto"]');
          if (titleEl) {
            const rawTitle = titleEl.title || titleEl.textContent || '';
            const clean = rawTitle.replace(/[^\d]/g, '');
            if (clean.length >= 8 && clean.length <= 15) {
              extracted.set(clean, { phone: clean, name: rawTitle.trim(), role: 'Kontak' });
            } else {
              // Might be saved contact name, check aria-label
              const label = item.getAttribute('aria-label') || '';
              const match = label.match(/(\+?\d[\d\s-]{7,}\d)/);
              if (match) {
                const pClean = match[0].replace(/[^\d]/g, '');
                extracted.set(pClean, { phone: pClean, name: rawTitle.trim(), role: 'Kontak' });
              }
            }
          }
        });

        const list = Array.from(extracted.values());
        if (list.length === 0) {
          alert(currentLang === 'id' ? 'Tidak ada kontak yang terdeteksi di panel obrolan.' : 'No contacts detected in chat panel.');
        } else {
          renderExportTable(list);
          showToast(t.export.chatTitle, t.export.membersFoundToast.replace('{count}', list.length), 'online');
        }
      } catch (err) {
        alert((currentLang === 'id' ? 'Gagal mengambil daftar kontak: ' : 'Failed to fetch contact list: ') + err.message);
      } finally {
        fetchChatsBtn.textContent = t.export.fetchChatsBtn;
        fetchChatsBtn.disabled = false;
      }
    };

    // Actions
    downloadCsvBtn.onclick = () => {
      if (exportedContactsList.length === 0) return;
      let csv = 'Nama,Nomor Telepon,Status\n';
      exportedContactsList.forEach(c => {
        csv += `"${(c.name || '').replace(/"/g, '""')}","${c.phone}","${c.role || ''}"\n`;
      });
      downloadFile(csv, `kontak-wa-${Date.now()}.csv`, 'text/csv;charset=utf-8;');
    };

    downloadTxtBtn.onclick = () => {
      if (exportedContactsList.length === 0) return;
      const txt = exportedContactsList.map(c => c.phone).join('\n');
      downloadFile(txt, `nomor-wa-${Date.now()}.txt`, 'text/plain;charset=utf-8;');
    };

    exportToBlastBtn.onclick = () => {
      if (exportedContactsList.length === 0) return;
      const txt = exportedContactsList.map(c => c.phone).join('\n');
      const blastTabBtn = backdrop.querySelector('.rk-tab-button[data-tab="blastTab"]');
      const blastNumbers = backdrop.querySelector('#rkBlastNumbers');
      if (blastTabBtn && blastNumbers) {
        blastNumbers.value = txt;
        blastNumbers.dispatchEvent(new Event('input'));
        blastTabBtn.click();
        showToast(t.export.groupTitle, t.export.transferredToast.replace('{count}', exportedContactsList.length).replace('{tab}', t.tabs.blast), 'online');
      }
    };

    exportToCheckerBtn.onclick = () => {
      if (exportedContactsList.length === 0) return;
      const txt = exportedContactsList.map(c => c.phone).join('\n');
      const checkerTabBtn = backdrop.querySelector('.rk-tab-button[data-tab="checkerTab"]');
      const checkerNumbers = backdrop.querySelector('#rkCheckerInputNumbers');
      if (checkerTabBtn && checkerNumbers) {
        checkerNumbers.value = txt;
        checkerNumbers.dispatchEvent(new Event('input'));
        checkerTabBtn.click();
        showToast(t.export.groupTitle, t.export.transferredToast.replace('{count}', exportedContactsList.length).replace('{tab}', t.tabs.checker), 'online');
      }
    };
  }

  // ========================================================
  // Bulk Message Dispatcher Suite
  // ========================================================
  function initBlastSuite(backdrop) {
    const t = getI18n();
    const numbersArea = backdrop.querySelector('#rkBlastNumbers');
    const messageArea = backdrop.querySelector('#rkBlastMessage');
    const minDelayInput = backdrop.querySelector('#rkBlastMinDelay');
    const maxDelayInput = backdrop.querySelector('#rkBlastMaxDelay');
    const startBtn = backdrop.querySelector('#rkStartBlastBtn');
    const pauseBtn = backdrop.querySelector('#rkPauseBlastBtn');
    const stopBtn = backdrop.querySelector('#rkStopBlastBtn');
    const statusLabel = backdrop.querySelector('#rkBlastStatusText');
    const progressText = backdrop.querySelector('#rkBlastProgressText');
    const progressFill = backdrop.querySelector('#rkBlastProgressFill');
    const consoleEl = backdrop.querySelector('#rkBlastConsole');
    const detectedCount = backdrop.querySelector('#rkBlastDetectedCount');

    numbersArea.addEventListener('input', () => {
      const numbers = parseNumbersInput(numbersArea.value);
      detectedCount.textContent = `${numbers.length} ${t.blast.numbersCount}`;
    });

    function appendBlastLog(msg, type = 'info') {
      const time = new Date().toLocaleTimeString();
      const line = document.createElement('div');
      line.className = `rk-console-line ${type}`;
      line.textContent = `[${time}] ${msg}`;
      consoleEl.appendChild(line);
      consoleEl.scrollTop = consoleEl.scrollHeight;
    }

    startBtn.onclick = async () => {
      const rawNumbers = numbersArea.value.trim();
      const rawMessage = messageArea.value.trim();
      const minD = parseInt(minDelayInput.value, 10) || 6;
      const maxD = parseInt(maxDelayInput.value, 10) || 12;

      if (!rawNumbers) {
        alert(t.blast.emptyNumbersAlert);
        return;
      }
      if (!rawMessage) {
        alert(t.blast.emptyMessageAlert);
        return;
      }

      const numbers = parseNumbersInput(rawNumbers);
      if (numbers.length === 0) {
        alert(t.blast.emptyNumbersAlert);
        return;
      }

      settings.blastMinDelay = minD;
      settings.blastMaxDelay = maxD;
      saveSettings();

      isBlastRunning = true;
      isBlastPaused = false;
      shouldAbortBlast = false;

      startBtn.style.display = 'none';
      pauseBtn.style.display = 'inline-flex';
      stopBtn.style.display = 'inline-flex';
      numbersArea.disabled = true;

      statusLabel.textContent = t.blast.statusSending;
      appendBlastLog(t.blast.startLog.replace('{count}', numbers.length), 'info');

      for (let i = 0; i < numbers.length; i++) {
        if (shouldAbortBlast) {
          appendBlastLog(t.blast.abortLog, 'warn');
          break;
        }

        while (isBlastPaused) {
          statusLabel.textContent = t.blast.statusPaused;
          await sleep(500);
          if (shouldAbortBlast) break;
        }
        if (shouldAbortBlast) break;

        const phone = numbers[i];
        const personalizedMsg = resolveSpintax(rawMessage).replace(/\{nomor\}|\{number\}/gi, phone);

        statusLabel.textContent = `${t.blast.statusSending} (+${phone} ${i + 1}/${numbers.length})`;

        try {
          await sendChatMessage(phone, personalizedMsg);
          const logMsg = t.blast.sentLog
            .replace('{current}', i + 1)
            .replace('{total}', numbers.length)
            .replace('{phone}', phone);
          appendBlastLog(logMsg, 'success');
        } catch (err) {
          const logErr = t.blast.failLog
            .replace('{current}', i + 1)
            .replace('{total}', numbers.length)
            .replace('{phone}', phone)
            .replace('{error}', err.message);
          appendBlastLog(logErr, 'error');
        }

        const pct = Math.round(((i + 1) / numbers.length) * 100);
        progressText.textContent = `${i + 1} / ${numbers.length} (${pct}%)`;
        progressFill.style.width = `${pct}%`;

        if (i < numbers.length - 1 && !shouldAbortBlast) {
          const delaySec = Math.floor(Math.random() * (maxD - minD + 1)) + minD;
          appendBlastLog(t.blast.delayLog.replace('{sec}', delaySec), 'warn');
          for (let d = 0; d < delaySec; d++) {
            if (shouldAbortBlast) break;
            await sleep(1000);
          }
        }
      }

      isBlastRunning = false;
      startBtn.style.display = 'inline-flex';
      pauseBtn.style.display = 'none';
      stopBtn.style.display = 'none';
      numbersArea.disabled = false;
      statusLabel.textContent = shouldAbortBlast ? t.blast.statusStopped : t.blast.statusFinished;
    };

    pauseBtn.onclick = () => {
      isBlastPaused = !isBlastPaused;
      pauseBtn.textContent = isBlastPaused ? t.blast.resumeBtn : t.blast.pauseBtn;
    };

    stopBtn.onclick = () => {
      if (confirm(t.blast.stopConfirm)) {
        shouldAbortBlast = true;
      }
    };
  }

  // ========================================================
  // Bulk Number Checker Suite
  // ========================================================
  function initCheckerSuite(backdrop) {
    const t = getI18n();
    const inputArea = backdrop.querySelector('#rkCheckerInputNumbers');
    const delayInput = backdrop.querySelector('#rkCheckerDelay');
    const startBtn = backdrop.querySelector('#rkStartCheckerBtn');
    const pauseBtn = backdrop.querySelector('#rkPauseCheckerBtn');
    const stopBtn = backdrop.querySelector('#rkStopCheckerBtn');
    const statusLabel = backdrop.querySelector('#rkCheckerStatusText');
    const progressText = backdrop.querySelector('#rkCheckerProgressText');
    const progressFill = backdrop.querySelector('#rkCheckerProgressFill');
    const consoleEl = backdrop.querySelector('#rkCheckerConsole');
    const detectedCount = backdrop.querySelector('#rkCheckerDetectedCount');

    const validOutput = backdrop.querySelector('#rkCheckerValidOutput');
    const invalidOutput = backdrop.querySelector('#rkCheckerInvalidOutput');
    const validBadge = backdrop.querySelector('#rkCheckerValidCountBadge');
    const invalidBadge = backdrop.querySelector('#rkCheckerInvalidCountBadge');

    const copyValidBtn = backdrop.querySelector('#rkCopyValidBtn');
    const copyInvalidBtn = backdrop.querySelector('#rkCopyInvalidBtn');
    const sendToBlastBtn = backdrop.querySelector('#rkSendValidToBlastBtn');

    inputArea.addEventListener('input', () => {
      const numbers = parseNumbersInput(inputArea.value);
      detectedCount.textContent = `${numbers.length} ${t.checker.inputCount}`;
    });

    function appendCheckerLog(msg, type = 'info') {
      const time = new Date().toLocaleTimeString();
      const line = document.createElement('div');
      line.className = `rk-console-line ${type}`;
      line.textContent = `[${time}] ${msg}`;
      consoleEl.appendChild(line);
      consoleEl.scrollTop = consoleEl.scrollHeight;
    }

    async function checkSinglePhone(phone) {
      openChatForPhone(phone);

      for (let attempts = 0; attempts < 12; attempts++) {
        await sleep(350);

        const invalidDialog = document.querySelector('div[data-testid="popup-contents"]') ||
                              document.querySelector('div[role="alertdialog"]');
        if (invalidDialog) {
          const text = (invalidDialog.textContent || '').toLowerCase();
          if (text.includes('tidak valid') || text.includes('invalid') || text.includes('tidak terdaftar') || text.includes('not on whatsapp')) {
            const okBtn = invalidDialog.querySelector('button');
            if (okBtn) okBtn.click();
            await sleep(150);
            return false;
          }
        }

        const inputEl = document.querySelector('#main footer div[contenteditable="true"]') ||
                        document.querySelector('footer div[role="textbox"]');
        const chatHeader = document.querySelector('#main header');

        if (inputEl || chatHeader) {
          return true;
        }
      }

      const lateDialog = document.querySelector('div[data-testid="popup-contents"]') ||
                         document.querySelector('div[role="alertdialog"]');
      if (lateDialog) {
        const okBtn = lateDialog.querySelector('button');
        if (okBtn) okBtn.click();
        return false;
      }

      return true;
    }

    startBtn.onclick = async () => {
      const raw = inputArea.value.trim();
      const delaySec = parseInt(delayInput.value, 10) || 2;

      if (!raw) {
        alert(t.checker.emptyAlert);
        return;
      }

      const numbers = parseNumbersInput(raw);
      if (numbers.length === 0) {
        alert(t.checker.emptyAlert);
        return;
      }

      settings.checkerDelay = delaySec;
      saveSettings();

      isCheckerRunning = true;
      isCheckerPaused = false;
      shouldAbortChecker = false;
      validNumbersList = [];
      invalidNumbersList = [];

      validOutput.value = '';
      invalidOutput.value = '';
      validBadge.textContent = '0';
      invalidBadge.textContent = '0';

      startBtn.style.display = 'none';
      pauseBtn.style.display = 'inline-flex';
      stopBtn.style.display = 'inline-flex';
      inputArea.disabled = true;

      statusLabel.textContent = t.checker.statusChecking;
      appendCheckerLog(`Memeriksa ${numbers.length} nomor...`, 'info');

      for (let i = 0; i < numbers.length; i++) {
        if (shouldAbortChecker) {
          appendCheckerLog('Pemeriksaan dihentikan oleh pengguna.', 'warn');
          break;
        }

        while (isCheckerPaused) {
          statusLabel.textContent = t.checker.statusPaused;
          await sleep(500);
          if (shouldAbortChecker) break;
        }
        if (shouldAbortChecker) break;

        const phone = numbers[i];
        statusLabel.textContent = `${t.checker.statusChecking} (+${phone} ${i + 1}/${numbers.length})`;

        const isValid = await checkSinglePhone(phone);

        if (isValid) {
          validNumbersList.push(phone);
          validOutput.value = validNumbersList.join('\n');
          validBadge.textContent = validNumbersList.length;
          appendCheckerLog(`[${i + 1}/${numbers.length}] +${phone} - Terdaftar (Valid)`, 'success');
        } else {
          invalidNumbersList.push(phone);
          invalidOutput.value = invalidNumbersList.join('\n');
          invalidBadge.textContent = invalidNumbersList.length;
          appendCheckerLog(`[${i + 1}/${numbers.length}] +${phone} - Tidak Terdaftar (Invalid)`, 'error');
        }

        const pct = Math.round(((i + 1) / numbers.length) * 100);
        progressText.textContent = `${i + 1} / ${numbers.length} (${pct}%)`;
        progressFill.style.width = `${pct}%`;

        if (i < numbers.length - 1 && !shouldAbortChecker) {
          for (let d = 0; d < delaySec; d++) {
            if (shouldAbortChecker) break;
            await sleep(1000);
          }
        }
      }

      isCheckerRunning = false;
      startBtn.style.display = 'inline-flex';
      pauseBtn.style.display = 'none';
      stopBtn.style.display = 'none';
      inputArea.disabled = false;
      statusLabel.textContent = shouldAbortChecker ? t.checker.statusStopped : t.checker.statusFinished;
    };

    pauseBtn.onclick = () => {
      isCheckerPaused = !isCheckerPaused;
      pauseBtn.textContent = isCheckerPaused ? t.checker.resumeBtn : t.checker.pauseBtn;
    };

    stopBtn.onclick = () => {
      shouldAbortChecker = true;
    };

    copyValidBtn.onclick = () => {
      if (validNumbersList.length === 0) return;
      navigator.clipboard.writeText(validNumbersList.join('\n'));
      showToast(t.checker.title, t.checker.copiedToast, 'online');
    };

    copyInvalidBtn.onclick = () => {
      if (invalidNumbersList.length === 0) return;
      navigator.clipboard.writeText(invalidNumbersList.join('\n'));
      showToast(t.checker.title, currentLang === 'id' ? 'Nomor invalid disalin ke papan klip.' : 'Invalid numbers copied to clipboard.', 'online');
    };

    sendToBlastBtn.onclick = () => {
      if (validNumbersList.length === 0) return;
      const blastTabBtn = backdrop.querySelector('.rk-tab-button[data-tab="blastTab"]');
      const blastNumbers = backdrop.querySelector('#rkBlastNumbers');
      if (blastTabBtn && blastNumbers) {
        blastNumbers.value = validNumbersList.join('\n');
        blastNumbers.dispatchEvent(new Event('input'));
        blastTabBtn.click();
        showToast(t.checker.title, t.checker.sentToBlastToast.replace('{count}', validNumbersList.length), 'online');
      }
    };
  }

  // ========================================================
  // Low-Level Chat Message Sender
  // ========================================================
  async function sendChatMessage(phone, text) {
    openChatForPhone(phone);

    let inputEl = null;
    for (let attempts = 0; attempts < 20; attempts++) {
      await sleep(500);

      const invalidDialog = document.querySelector('div[data-testid="popup-contents"]') ||
                            document.querySelector('div[role="alertdialog"]');
      if (invalidDialog && (invalidDialog.textContent.includes('tidak valid') || invalidDialog.textContent.includes('invalid'))) {
        const okBtn = invalidDialog.querySelector('button');
        if (okBtn) okBtn.click();
        throw new Error(currentLang === 'id' ? 'Nomor tidak terdaftar di WhatsApp' : 'Number not registered on WhatsApp');
      }

      inputEl = document.querySelector('#main footer div[contenteditable="true"]') ||
                document.querySelector('footer div[role="textbox"]');

      if (inputEl) break;
    }

    if (!inputEl) {
      throw new Error(currentLang === 'id' ? 'Kolom input chat tidak merespons' : 'Chat input box timed out');
    }

    inputEl.focus();
    document.execCommand('insertText', false, text);
    await sleep(400);

    const sendBtn = document.querySelector('#main footer button span[data-icon="send"]') ||
                    document.querySelector('footer span[data-icon="send"]') ||
                    document.querySelector('footer button[aria-label="Send" i]') ||
                    document.querySelector('footer button[aria-label="Kirim" i]');

    if (sendBtn) {
      const clickTarget = sendBtn.closest('button') || sendBtn;
      clickTarget.click();
    } else {
      const enterEvent = new KeyboardEvent('keydown', {
        key: 'Enter',
        code: 'Enter',
        keyCode: 13,
        which: 13,
        bubbles: true,
        cancelable: true
      });
      inputEl.dispatchEvent(enterEvent);
    }

    await sleep(600);
  }

  // ========================================================
  // Auto-Responder Engine (Incoming Message Observer)
  // ========================================================
  function initAutoResponderEngine() {
    const observer = new MutationObserver((mutations) => {
      if (!settings.enableAutoResponder || !settings.autoReplyRules || settings.autoReplyRules.length === 0) {
        return;
      }

      for (const m of mutations) {
        for (const node of m.addedNodes) {
          if (node.nodeType !== Node.ELEMENT_NODE) continue;

          // Check for incoming message container
          const isIncoming = node.classList?.contains('message-in') ||
                             node.querySelector?.('.message-in') ||
                             node.getAttribute?.('data-testid') === 'msg-container';

          if (isIncoming) {
            const msgEl = node.classList?.contains('message-in') ? node : (node.querySelector('.message-in') || node);
            if (msgEl.dataset.rkAutoReplied) continue;

            const textEl = msgEl.querySelector('.selectable-text') || msgEl.querySelector('span[dir="ltr"]');
            if (!textEl) continue;

            const text = (textEl.textContent || '').trim().toLowerCase();
            if (!text) continue;

            // Find matching rule
            const matchedRule = settings.autoReplyRules.find(rule => {
              if (!rule.enabled) return false;
              const kw = (rule.keyword || '').trim().toLowerCase();
              if (!kw) return false;
              if (rule.matchType === 'exact') {
                return text === kw;
              }
              return text.includes(kw);
            });

            if (matchedRule) {
              msgEl.dataset.rkAutoReplied = 'true';

              // Get sender or current chat id
              const chatHeader = document.querySelector('#main header');
              const titleEl = chatHeader ? chatHeader.querySelector('span[title]') : null;
              const contactKey = titleEl ? titleEl.title : 'active_chat';
              const cooldownKey = contactKey + '_' + matchedRule.id;

              const cooldownMs = (settings.autoResponderCooldown || 5) * 60 * 1000;
              const lastTime = autoReplyCooldownMap.get(cooldownKey) || 0;

              if (Date.now() - lastTime < cooldownMs) {
                continue; // Cooldown active, skip duplicate reply
              }

              autoReplyCooldownMap.set(cooldownKey, Date.now());

              // Send reply after natural delay
              setTimeout(async () => {
                const inputEl = document.querySelector('#main footer div[contenteditable="true"]') ||
                                document.querySelector('footer div[role="textbox"]');
                if (inputEl) {
                  inputEl.focus();
                  document.execCommand('insertText', false, matchedRule.replyText);
                  await sleep(400);
                  const sendBtn = document.querySelector('#main footer button span[data-icon="send"]') ||
                                  document.querySelector('footer span[data-icon="send"]');
                  if (sendBtn) {
                    (sendBtn.closest('button') || sendBtn).click();
                  } else {
                    inputEl.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', keyCode: 13, bubbles: true }));
                  }
                  const t = getI18n();
                  showToast(t.autoReply.title, t.autoReply.toastSent + matchedRule.keyword, 'online');
                }
              }, 1200);
            }
          }
        }
      }
    });

    observer.observe(document.body, { childList: true, subtree: true });
  }

  // ========================================================
  // Header Button & Profile Switcher Injection
  // ========================================================
  function injectHeaderButton() {
    if (document.getElementById('xenowaHeaderBtn')) return;

    const header = document.querySelector('#side header');
    if (!header) return;

    const actionContainer = header.querySelector('div:last-child') || header;

    const btn = document.createElement('button');
    btn.id = 'xenowaHeaderBtn';
    btn.className = 'rk-header-btn';
    btn.setAttribute('aria-label', 'Pengaturan XenoWA');
    btn.setAttribute('title', t.headerBtnTooltip);

    btn.innerHTML = `
      <img src="${XENOWA_LOGO_B64}" alt="XenoWA" style="width: 22px; height: 22px; border-radius: 4px; display: block;">
    `;

    btn.onclick = () => openSettingsModal('featuresTab');

    const t = getI18n();

    // Multi-Account Profile Pill
    const profileId = window.__XENOWA_PROFILE_ID || '1';
    const profileWrapper = document.createElement('div');
    profileWrapper.className = 'xenowa-profile-wrapper';

    profileWrapper.innerHTML = `
      <div class="xenowa-profile-pill" id="xenowaProfilePill" title="${t.profiles.switchTitle}">
        <span>${t.profiles.pillLabel} ${profileId}</span>
        <svg viewBox="0 0 24 24" width="12" height="12" fill="currentColor"><path d="M7 10l5 5 5-5z"/></svg>
      </div>
      <div class="xenowa-profile-menu" id="xenowaProfileMenu">
        <div class="xenowa-profile-item ${profileId === '1' ? 'active' : ''}" data-profile="1">${t.profiles.p1}</div>
        <div class="xenowa-profile-item ${profileId === '2' ? 'active' : ''}" data-profile="2">${t.profiles.p2}</div>
        <div class="xenowa-profile-item ${profileId === '3' ? 'active' : ''}" data-profile="3">${t.profiles.p3}</div>
      </div>
    `;

    const pill = profileWrapper.querySelector('#xenowaProfilePill');
    const menu = profileWrapper.querySelector('#xenowaProfileMenu');

    pill.onclick = (e) => {
      e.stopPropagation();
      menu.classList.toggle('open');
    };

    document.addEventListener('click', () => {
      menu.classList.remove('open');
    });

    profileWrapper.querySelectorAll('.xenowa-profile-item').forEach(item => {
      item.onclick = (e) => {
        e.stopPropagation();
        menu.classList.remove('open');
        const pId = item.dataset.profile;
        if (window.electronAPI && window.electronAPI.openProfile) {
          window.electronAPI.openProfile(pId);
        }
      };
    });

    actionContainer.prepend(profileWrapper);
    actionContainer.prepend(btn);
  }

  // ========================================================
  // Chat Category Filter Bar Injection
  // ========================================================
  function injectChatFilterBar() {
    if (document.getElementById('xenowaChatFiltersBar')) return;
    if (!settings.enableChatFilters) return;

    const side = document.querySelector('#side');
    if (!side) return;

    const searchBar = side.querySelector('div[data-testid="chat-list-search"]') ||
                      side.querySelector('div[contenteditable="true"]')?.closest('div[tabindex="-1"]') ||
                      side.querySelector('header');
    if (!searchBar) return;

    const bar = document.createElement('div');
    bar.id = 'xenowaChatFiltersBar';
    bar.className = 'rk-chat-filters-bar';

    const filters = [
      { id: 'all', label: currentLang === 'id' ? 'Semua' : 'All' },
      { id: 'unread', label: currentLang === 'id' ? 'Belum Dibaca' : 'Unread' },
      { id: 'groups', label: currentLang === 'id' ? 'Grup' : 'Groups' },
      { id: 'personal', label: currentLang === 'id' ? 'Pribadi' : 'Personal' }
    ];

    bar.innerHTML = filters.map(f => `
      <button class="rk-filter-pill-btn ${activeChatFilter === f.id ? 'active' : ''}" data-filter="${f.id}">
        ${f.label}
      </button>
    `).join('');

    bar.querySelectorAll('.rk-filter-pill-btn').forEach(btn => {
      btn.onclick = () => {
        bar.querySelectorAll('.rk-filter-pill-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        activeChatFilter = btn.dataset.filter;
        applyChatFilter(activeChatFilter);
      };
    });

    searchBar.parentNode.insertBefore(bar, searchBar.nextSibling);
  }

  function applyChatFilter(filterId) {
    const chatList = document.querySelectorAll('#pane-side div[role="listitem"]');
    chatList.forEach(chat => {
      if (filterId === 'all') {
        chat.style.display = '';
        return;
      }
      const hasUnread = chat.querySelector('span[data-testid="icon-unread-count"]') ||
                        chat.querySelector('span[aria-label*="unread" i]') ||
                        chat.querySelector('span[aria-label*="belum dibaca" i]');
      const isGroup = chat.querySelector('span[data-testid="default-group"]') ||
                      chat.querySelector('span[data-icon="default-group"]');

      if (filterId === 'unread') {
        chat.style.display = hasUnread ? '' : 'none';
      } else if (filterId === 'groups') {
        chat.style.display = isGroup ? '' : 'none';
      } else if (filterId === 'personal') {
        chat.style.display = !isGroup ? '' : 'none';
      }
    });
  }

  // ========================================================
  // Autotext Quick Replies Inline Selector
  // ========================================================
  function initQuickReplies() {
    let popup = null;

    document.addEventListener('input', (e) => {
      if (!settings.enableQuickReplies) return;
      const target = e.target;
      if (!target || !target.matches('div[contenteditable="true"]')) return;

      const text = target.innerText || target.textContent || '';
      const match = text.match(/\/([a-zA-Z0-9_-]*)$/);

      if (match) {
        const query = match[1].toLowerCase();
        const matches = settings.quickReplies.filter(q =>
          q.trigger.toLowerCase().replace('/', '').startsWith(query)
        );

        if (matches.length > 0) {
          showQuickReplyPopup(target, matches);
        } else {
          hideQuickReplyPopup();
        }
      } else {
        hideQuickReplyPopup();
      }
    });

    document.addEventListener('keydown', (e) => {
      if (!popup) return;
      if (e.key === 'Escape') {
        hideQuickReplyPopup();
      }
    });

    function showQuickReplyPopup(inputTarget, matches) {
      hideQuickReplyPopup();

      popup = document.createElement('div');
      popup.id = 'xenowaQuickReplyPopup';
      popup.className = 'rk-quick-reply-popup';

      popup.innerHTML = matches.map((m, idx) => `
        <div class="rk-quick-reply-item ${idx === 0 ? 'selected' : ''}" data-text="${escapeHtml(m.text)}">
          <div class="rk-quick-reply-trigger">${escapeHtml(m.trigger)}</div>
          <div class="rk-quick-reply-preview">${escapeHtml(m.text)}</div>
        </div>
      `).join('');

      document.body.appendChild(popup);

      const rect = inputTarget.getBoundingClientRect();
      popup.style.left = `${rect.left}px`;
      popup.style.bottom = `${window.innerHeight - rect.top + 8}px`;

      popup.querySelectorAll('.rk-quick-reply-item').forEach(item => {
        item.onclick = () => {
          insertTemplateText(inputTarget, item.dataset.text);
          hideQuickReplyPopup();
        };
      });
    }

    function hideQuickReplyPopup() {
      if (popup) {
        popup.remove();
        popup = null;
      }
    }

    function insertTemplateText(inputTarget, text) {
      inputTarget.focus();
      document.execCommand('selectAll', false, null);
      document.execCommand('delete', false, null);
      document.execCommand('insertText', false, text);
    }
  }

  // ========================================================
  // Story / Status Incognito Interceptor
  // ========================================================
  function initIncognitoInterceptor() {
    if (window._xenowaIncognitoInitialized) return;
    window._xenowaIncognitoInitialized = true;

    // Hook WebSocket to suppress status view receipts
    const originalSend = WebSocket.prototype.send;
    WebSocket.prototype.send = function (data) {
      if (settings.incognitoStatus && typeof data === 'string') {
        if (data.includes('"action":"status"') || data.includes('readreceipt') || data.includes('receipt')) {
          if (data.includes('status@broadcast')) {
            return; // Dropped status view receipt
          }
        }
      }
      return originalSend.apply(this, arguments);
    };
  }

  // ========================================================
  // 1-Click Status Downloader
  // ========================================================
  function observeStoryViewer() {
    const observer = new MutationObserver(() => {
      if (!settings.enableStoryDownload) return;

      const storyContainer = document.querySelector('div[data-testid="status-v3-main"]') ||
                             document.querySelector('div[aria-label="Status view" i]') ||
                             document.querySelector('div[role="region"][aria-label*="Status" i]');

      if (!storyContainer) return;
      if (document.getElementById('xenowaStoryDownloadBtn')) return;

      const mediaEl = storyContainer.querySelector('video') || storyContainer.querySelector('img');
      if (!mediaEl) return;

      const downloadBtn = document.createElement('button');
      downloadBtn.id = 'xenowaStoryDownloadBtn';
      downloadBtn.className = 'rk-status-download-btn';
      downloadBtn.title = 'Unduh Status';
      downloadBtn.innerHTML = `
        <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor">
          <path d="M19.35 10.04C18.67 6.59 15.64 4 12 4 9.11 4 6.6 5.64 5.35 8.04 2.34 8.36 0 10.91 0 14c0 3.31 2.69 6 6 6h13c2.76 0 5-2.24 5-5 0-2.64-2.05-4.78-4.65-4.96zM17 13l-5 5-5-5h3V9h4v4h3z"/>
        </svg>
      `;

      downloadBtn.onclick = (e) => {
        e.stopPropagation();
        triggerMediaDownload(mediaEl);
      };

      storyContainer.appendChild(downloadBtn);
    });

    observer.observe(document.body, { childList: true, subtree: true });
  }

  function triggerMediaDownload(mediaEl) {
    const src = mediaEl.src;
    if (!src) return;

    const isVideo = mediaEl.tagName.toLowerCase() === 'video';
    const ext = isVideo ? 'mp4' : 'jpg';
    const filename = `status_${Date.now()}.${ext}`;

    const a = document.createElement('a');
    a.href = src;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => a.remove(), 1000);
  }

  // ========================================================
  // Voice Notes Controls & Download
  // ========================================================
  function observeVoiceNotes() {
    const observer = new MutationObserver(() => {
      if (!settings.enhanceVoiceNotes) return;

      document.querySelectorAll('audio').forEach(audio => {
        const container = audio.closest('div[data-testid="audio-player"]') || audio.parentElement;
        if (!container || container.dataset.rkVnEnhanced) return;
        container.dataset.rkVnEnhanced = 'true';

        const btn = document.createElement('button');
        btn.className = 'rk-vn-download-btn';
        btn.title = 'Unduh Voice Note';
        btn.innerHTML = `
          <svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor">
            <path d="M19 9h-4V3H9v6H5l7 7 7-7zM5 18v2h14v-2H5z"/>
          </svg>
        `;

        btn.onclick = (e) => {
          e.stopPropagation();
          const src = audio.src;
          if (src) {
            const a = document.createElement('a');
            a.href = src;
            a.download = `voicenote_${Date.now()}.ogg`;
            document.body.appendChild(a);
            a.click();
            setTimeout(() => a.remove(), 1000);
          }
        };

        container.appendChild(btn);
      });
    });

    observer.observe(document.body, { childList: true, subtree: true });
  }

  // ========================================================
  // View Once Unlocker
  // ========================================================
  function observeViewOnceMessages() {
    const observer = new MutationObserver(() => {
      if (!settings.unlockViewOnce) return;

      document.querySelectorAll('div[data-testid="msg-container"]').forEach(container => {
        if (container.dataset.rkProcessed) return;

        const isViewOnce = container.querySelector('span[data-icon="view-once"]') ||
                           container.innerText.includes('1 photo') ||
                           container.innerText.includes('1 video') ||
                           container.querySelector('div[aria-label*="View Once" i]') ||
                           container.querySelector('div[aria-label*="Sekali Lihat" i]');

        if (isViewOnce) {
          container.dataset.rkProcessed = 'true';

          const img = container.querySelector('img');
          const video = container.querySelector('video');
          const mediaSrc = img ? img.src : (video ? video.src : null);

          const t = getI18n();
          const btn = document.createElement('button');
          btn.className = 'rk-vo-button';
          btn.innerHTML = `
            <svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor">
              <path d="M12 4.5C7 4.5 2.73 7.61 1 12c1.73 4.39 6 7.5 11 7.5s9.27-3.11 11-7.5c-1.73-4.39-6-7.5-11-7.5zM12 17c-2.76 0-5-2.24-5-5s2.24-5 5-5 5 2.24 5 5-2.24 5-5 5zm0-8c-1.66 0-3 1.34-3 3s1.34 3 3 3 3-1.34 3-3-1.34-3-3-3z"/>
            </svg>
            <span>${t.vo.replayBtn}</span>
          `;

          btn.onclick = (e) => {
            e.stopPropagation();
            openMediaLightbox(mediaSrc, img, video);
          };

          container.appendChild(btn);
        }
      });
    });

    observer.observe(document.body, { childList: true, subtree: true });
  }

  function openMediaLightbox(src, imgEl, videoEl) {
    const t = getI18n();
    const finalSrc = src || (imgEl ? imgEl.src : null);
    if (!finalSrc) {
      alert(t.vo.loadingNotice);
      return;
    }

    const backdrop = document.createElement('div');
    backdrop.className = 'rk-vo-modal-backdrop';

    const isVideo = (videoEl !== null) || finalSrc.includes('.mp4');

    backdrop.innerHTML = `
      <div class="rk-vo-modal-card">
        <div class="rk-vo-modal-header">
          <div class="rk-vo-modal-title">${t.vo.modalTitle}</div>
          <button class="rk-close-btn" id="rkCloseLightbox">✕</button>
        </div>
        <div class="rk-vo-media-body">
          ${isVideo
            ? `<video src="${finalSrc}" controls autoplay class="rk-vo-media"></video>`
            : `<img src="${finalSrc}" class="rk-vo-media" alt="View Once">`
          }
        </div>
        <div class="rk-vo-modal-actions">
          <button class="rk-btn-secondary" id="rkCloseLightboxBtn">${t.vo.closeBtn}</button>
          <button class="rk-btn-primary" id="rkSaveMediaBtn">${t.vo.saveBtn}</button>
        </div>
      </div>
    `;

    document.body.appendChild(backdrop);

    const close = () => backdrop.remove();
    backdrop.querySelector('#rkCloseLightbox').onclick = close;
    backdrop.querySelector('#rkCloseLightboxBtn').onclick = close;
    backdrop.onclick = (e) => {
      if (e.target === backdrop) close();
    };

    backdrop.querySelector('#rkSaveMediaBtn').onclick = () => {
      const a = document.createElement('a');
      a.href = finalSrc;
      a.download = `view_once_${Date.now()}.${isVideo ? 'mp4' : 'jpg'}`;
      document.body.appendChild(a);
      a.click();
      setTimeout(() => a.remove(), 1000);
    };
  }

  // ========================================================
  // Code Syntax Highlighter
  // ========================================================
  function highlightCodeBlocks() {
    if (!settings.enableSyntaxHighlight) return;

    document.querySelectorAll('code, pre').forEach(el => {
      if (el.dataset.rkHighlighted) return;
      el.dataset.rkHighlighted = 'true';
      el.classList.add('rk-code-block');
      el.innerHTML = applySyntaxColoring(el.innerText || el.textContent);
    });
  }

  function applySyntaxColoring(code) {
    return escapeHtml(code)
      .replace(/(\/\/[^\n]*)/g, '<span class="rk-hl-comment">$1</span>')
      .replace(/(["'`].*?["'`])/g, '<span class="rk-hl-string">$1</span>')
      .replace(/\b(const|let|var|function|return|if|else|for|while|import|export|class|def|async|await|try|catch|new)\b/g, '<span class="rk-hl-keyword">$1</span>')
      .replace(/\b(\d+)\b/g, '<span class="rk-hl-number">$1</span>');
  }

  // ========================================================
  // Lock Screen & PIN
  // ========================================================
  function lockApp() {
    if (isLocked || document.getElementById('xenowaLockScreen')) return;
    isLocked = true;
    enteredPin = '';

    const t = getI18n();
    const lock = document.createElement('div');
    lock.id = 'xenowaLockScreen';
    lock.className = 'rk-lock-screen';

    lock.innerHTML = `
      <div class="rk-lock-icon-circle">
        <svg viewBox="0 0 24 24"><path d="M18 8h-1V6c0-2.76-2.24-5-5-5S7 3.24 7 6v2H6c-1.1 0-2 .9-2 2v10c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V10c0-1.1-.9-2-2-2zm-6 9c-1.1 0-2-.9-2-2s.9-2 2-2 2 .9 2 2-.9 2-2 2zm3.1-9H8.9V6c0-1.71 1.39-3.1 3.1-3.1 1.71 0 3.1 1.39 3.1 3.1v2z"/></svg>
      </div>
      <div class="rk-lock-title">${t.lock.title}</div>
      <div class="rk-lock-subtitle">${t.lock.subtitle}</div>
      <div class="rk-pin-dots">
        <div class="rk-pin-dot" id="rkPinDot0"></div>
        <div class="rk-pin-dot" id="rkPinDot1"></div>
        <div class="rk-pin-dot" id="rkPinDot2"></div>
        <div class="rk-pin-dot" id="rkPinDot3"></div>
      </div>
      <div class="rk-keypad">
        <button class="rk-key-btn" data-key="1">1</button>
        <button class="rk-key-btn" data-key="2">2</button>
        <button class="rk-key-btn" data-key="3">3</button>
        <button class="rk-key-btn" data-key="4">4</button>
        <button class="rk-key-btn" data-key="5">5</button>
        <button class="rk-key-btn" data-key="6">6</button>
        <button class="rk-key-btn" data-key="7">7</button>
        <button class="rk-key-btn" data-key="8">8</button>
        <button class="rk-key-btn" data-key="9">9</button>
        <button class="rk-key-btn" data-key="C" style="color:#ea4335;">C</button>
        <button class="rk-key-btn" data-key="0">0</button>
        <button class="rk-key-btn" data-key="OK" style="color:var(--rk-emerald); font-size:15px; font-weight:700;">OK</button>
      </div>
    `;

    document.body.appendChild(lock);

    const updateDots = () => {
      for (let i = 0; i < 4; i++) {
        const dot = document.getElementById(`rkPinDot${i}`);
        if (dot) dot.classList.toggle('filled', i < enteredPin.length);
      }
    };

    const verifyPin = () => {
      const correct = settings.pinCode || '7777';
      if (enteredPin === correct) {
        isLocked = false;
        window.removeEventListener('keydown', keyListener);
        lock.remove();
      } else {
        enteredPin = '';
        updateDots();
        const subtitle = lock.querySelector('.rk-lock-subtitle');
        if (subtitle) {
          subtitle.textContent = t.lock.error;
          subtitle.style.color = '#ea4335';
          setTimeout(() => {
            if (isLocked && subtitle) {
              subtitle.textContent = t.lock.subtitle;
              subtitle.style.color = '';
            }
          }, 1500);
        }
      }
    };

    const handleDigit = (digit) => {
      if (digit === 'C') {
        enteredPin = '';
      } else if (digit === 'BACK') {
        enteredPin = enteredPin.slice(0, -1);
      } else if (digit === 'OK') {
        verifyPin();
        return;
      } else if (/^\d$/.test(digit)) {
        if (enteredPin.length < 4) {
          enteredPin += digit;
        }
      }
      updateDots();
      if (enteredPin.length === 4) {
        setTimeout(verifyPin, 120);
      }
    };

    lock.querySelectorAll('.rk-key-btn').forEach(btn => {
      btn.onclick = () => handleDigit(btn.dataset.key);
    });

    const keyListener = (e) => {
      if (!isLocked) {
        window.removeEventListener('keydown', keyListener);
        return;
      }
      if (e.key >= '0' && e.key <= '9') {
        handleDigit(e.key);
      } else if (e.key === 'Backspace') {
        handleDigit('BACK');
      } else if (e.key.toLowerCase() === 'c' || e.key === 'Escape') {
        handleDigit('C');
      } else if (e.key === 'Enter') {
        verifyPin();
      }
    };
    window.addEventListener('keydown', keyListener);
  }

  // Ctrl+Shift+L Quick Lock
  window.addEventListener('keydown', (e) => {
    if (e.ctrlKey && e.shiftKey && e.key.toLowerCase() === 'l') {
      e.preventDefault();
      lockApp();
    }
  });

  if (window.electronAPI && window.electronAPI.onTriggerPanic) {
    window.electronAPI.onTriggerPanic(() => lockApp());
  }

  // ========================================================
  // XenoWA Branding Engine (In-Page Logo & Title Rebrand)
  // ========================================================
  const XENOWA_LOGO_B64 = "data:image/png;base64,{{LOGO_B64}}";

  function rebrandWhatsAppUI() {
    const profileId = window.__XENOWA_PROFILE_ID || '1';
    const profileName = profileId === '1' ? 'Akun 1' : (profileId === '2' ? 'Akun 2' : 'Akun 3');

    if (!document.title.includes('XenoWA')) {
      const unreadMatch = document.title.match(/^\((\d+)\)/);
      document.title = unreadMatch ? `(${unreadMatch[1]}) XenoWA - ${profileName}` : `XenoWA - ${profileName}`;
    }

    try {
      const links = document.querySelectorAll("link[rel*='icon']");
      links.forEach(l => {
        l.href = XENOWA_LOGO_B64;
      });
    } catch (e) {}
  }

  // Hook Document Title Descriptor
  try {
    const originalTitleDescriptor = Object.getOwnPropertyDescriptor(Document.prototype, 'title') || {
      get() { return document.getElementsByTagName('title')[0]?.innerText || ''; },
      set(val) {
        let t = document.getElementsByTagName('title')[0];
        if (!t) {
          t = document.createElement('title');
          document.head.appendChild(t);
        }
        t.innerText = val;
      }
    };
    Object.defineProperty(document, 'title', {
      get() {
        return originalTitleDescriptor.get.call(this);
      },
      set(val) {
        const pId = window.__XENOWA_PROFILE_ID || '1';
        const pName = pId === '1' ? 'Akun 1' : (pId === '2' ? 'Akun 2' : 'Akun 3');
        let newTitle = `XenoWA - ${pName}`;
        const unreadMatch = (val || '').match(/^\((\d+)\)/);
        if (unreadMatch) {
          newTitle = `(${unreadMatch[1]}) XenoWA - ${pName}`;
        }
        originalTitleDescriptor.set.call(this, newTitle);
      }
    });
  } catch (e) {}

  // ========================================================
  // Core Initializer
  // ========================================================
  function init() {
    initIncognitoInterceptor();
    applyPrivacyClasses();
    initQuickReplies();
    observeStoryViewer();
    observeVoiceNotes();
    observeViewOnceMessages();
    initAutoResponderEngine();

    if (settings.pinLockEnabled) {
      lockApp();
    }

    setInterval(() => {
      injectHeaderButton();
      injectChatFilterBar();
      highlightCodeBlocks();
      rebrandWhatsAppUI();
    }, 1000);
  }

  function escapeHtml(str) {
    if (!str) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
'''

full_code = template.replace('{{LOGO_B64}}', logo_b64)

with open('src/enhancer.js', 'w', encoding='utf-8') as f:
    f.write(full_code)

print("Successfully generated src/enhancer.js, size:", os.path.getsize('src/enhancer.js'))
