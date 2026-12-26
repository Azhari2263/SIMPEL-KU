/**

 * ========================================================================

 * SISTEM MONITORING PELAYANAN, KEAMANAN & KEBERSIHAN UMUM (SIMPEL-KU)

 * BPS Provinsi Kalimantan Barat

 * COMPILED MASTER BACKEND - GOOGLE APPS SCRIPT

 * ========================================================================

 */


// >>>>>>>>>> MODUL: config/Config.gs >>>>>>>>>>

/**
 * ========================================================================
 * SIMPEL-KU - CONFIGURATION MODULE (BACKEND)
 * Sistem Monitoring Pelayanan, Keamanan & Kebersihan Umum
 * BPS Provinsi Kalimantan Barat
 * ========================================================================
 */

// SPREADSHEET ID: Fallback jika tidak terikat ke container
var SPREADSHEET_ID = "1c2XUeoYFt_UEqJruBSciKPAIiPEdNoJvTO9epLWVTqs";
// GOOGLE DRIVE ROOT FOLDER ID: Folder Induk Penyimpanan Bukti Dukung Foto
// URL Folder: https://drive.google.com/drive/folders/1WvFEHzdredv8wQEBRivNY9iDk5C6iktR?usp=sharing
var GOOGLE_DRIVE_ROOT_FOLDER_ID = "1WvFEHzdredv8wQEBRivNY9iDk5C6iktR";
// Nama Folder Cadangan (Fallback) jika Folder Eksternal belum dibagikan langsung ke email deployer:
var GOOGLE_DRIVE_FALLBACK_FOLDER_NAME = "[SIMPEL-KU] Bukti Dukung Foto";
var SESSION_DURATION_SEC = 21600; // Durasi sesi login: 6 Jam
var CACHE_TTL_SEC = 60;           // Cache script data: 60 detik

// Tahun dasar legacy (sheet tanpa akhiran tahun tetap dipakai untuk 2026)
var BASE_LEGACY_YEAR = 2026;

// Nama-nama sheet standar dalam spreadsheet
var SHEET_NAMES = {
  USERS: 'Users',
  JADWAL_SECURITY: 'JadwalPiketSecurity',
  INSPEKSI_MUTU: 'InspeksiMutu',
  BUKTI_DUKUNG: 'ValidasiDanBuktiDukung',
  DOKUMEN_GENERATED: 'DokumenGenerated',
  TAHUN_KEGIATAN: 'TahunKegiatan',
  HARI_LIBUR: 'HariLibur'
};

// Daftar resmi Hari Libur Nasional & Cuti Bersama Tahun 2027 (seed awal, dapat diubah Admin dari aplikasi)
var SEED_HARI_LIBUR_2027 = [
  // Hari Libur Nasional 2027 (17 butir / 18 tanggal)
  { tahun: 2027, tanggal: '2027-01-01', jenis: 'LIBUR_NASIONAL', keterangan: 'Tahun Baru 2027 Masehi' },
  { tahun: 2027, tanggal: '2027-01-05', jenis: 'LIBUR_NASIONAL', keterangan: 'Isra Mikraj Nabi Muhammad saw.' },
  { tahun: 2027, tanggal: '2027-02-06', jenis: 'LIBUR_NASIONAL', keterangan: 'Tahun Baru Imlek 2578 Kongzili' },
  { tahun: 2027, tanggal: '2027-03-08', jenis: 'LIBUR_NASIONAL', keterangan: 'Hari Suci Nyepi (Tahun Baru Saka 1949)' },
  { tahun: 2027, tanggal: '2027-03-10', jenis: 'LIBUR_NASIONAL', keterangan: 'Idulfitri 1448 Hijriah' },
  { tahun: 2027, tanggal: '2027-03-11', jenis: 'LIBUR_NASIONAL', keterangan: 'Idulfitri 1448 Hijriah' },
  { tahun: 2027, tanggal: '2027-03-26', jenis: 'LIBUR_NASIONAL', keterangan: 'Wafat Yesus Kristus' },
  { tahun: 2027, tanggal: '2027-03-28', jenis: 'LIBUR_NASIONAL', keterangan: 'Hari Kebangkitan Yesus Kristus (Paskah)' },
  { tahun: 2027, tanggal: '2027-05-01', jenis: 'LIBUR_NASIONAL', keterangan: 'Hari Buruh Internasional' },
  { tahun: 2027, tanggal: '2027-05-06', jenis: 'LIBUR_NASIONAL', keterangan: 'Kenaikan Yesus Kristus' },
  { tahun: 2027, tanggal: '2027-05-17', jenis: 'LIBUR_NASIONAL', keterangan: 'Iduladha 1448 Hijriah' },
  { tahun: 2027, tanggal: '2027-05-20', jenis: 'LIBUR_NASIONAL', keterangan: 'Hari Raya Waisak 2571 BE' },
  { tahun: 2027, tanggal: '2027-06-01', jenis: 'LIBUR_NASIONAL', keterangan: 'Hari Lahir Pancasila' },
  { tahun: 2027, tanggal: '2027-06-06', jenis: 'LIBUR_NASIONAL', keterangan: '1 Muharam Tahun Baru Islam 1449 Hijriah' },
  { tahun: 2027, tanggal: '2027-08-15', jenis: 'LIBUR_NASIONAL', keterangan: 'Maulid Nabi Muhammad SAW' },
  { tahun: 2027, tanggal: '2027-08-17', jenis: 'LIBUR_NASIONAL', keterangan: 'Proklamasi Kemerdekaan' },
  { tahun: 2027, tanggal: '2027-12-25', jenis: 'LIBUR_NASIONAL', keterangan: 'Kelahiran Yesus Kristus (Natal)' },
  { tahun: 2027, tanggal: '2027-12-26', jenis: 'LIBUR_NASIONAL', keterangan: 'Isra Mikraj Nabi Muhammad saw.' },
  // Cuti Bersama 2027 (6 butir / 8 tanggal)
  { tahun: 2027, tanggal: '2027-02-05', jenis: 'CUTI_BERSAMA', keterangan: 'Cuti Bersama Tahun Baru Imlek 2578 Kongzili' },
  { tahun: 2027, tanggal: '2027-03-09', jenis: 'CUTI_BERSAMA', keterangan: 'Cuti Bersama Hari Raya Idulfitri 1448 Hijriah' },
  { tahun: 2027, tanggal: '2027-03-12', jenis: 'CUTI_BERSAMA', keterangan: 'Cuti Bersama Hari Raya Idulfitri 1448 Hijriah' },
  { tahun: 2027, tanggal: '2027-03-15', jenis: 'CUTI_BERSAMA', keterangan: 'Cuti Bersama Hari Raya Idulfitri 1448 Hijriah' },
  { tahun: 2027, tanggal: '2027-03-25', jenis: 'CUTI_BERSAMA', keterangan: 'Cuti Bersama Wafat Yesus Kristus' },
  { tahun: 2027, tanggal: '2027-05-18', jenis: 'CUTI_BERSAMA', keterangan: 'Cuti Bersama Iduladha 1448 H' },
  { tahun: 2027, tanggal: '2027-05-19', jenis: 'CUTI_BERSAMA', keterangan: 'Cuti Bersama Waisak 2571 BE' },
  { tahun: 2027, tanggal: '2027-12-24', jenis: 'CUTI_BERSAMA', keterangan: 'Cuti Bersama Kelahiran Yesus Kristus (Natal)' }
];

// Mapping Bulan Bahasa Indonesia
var MONTH_MAP_ID = {
  'JANUARI': 1, 'PEBRUARI': 2, 'FEBRUARI': 2, 'MARET': 3,
  'APRIL': 4, 'MEI': 5, 'JUNI': 6, 'JULI': 7,
  'AGUSTUS': 8, 'SEPTEMBER': 9, 'OKTOBER': 10,
  'NOPEMBER': 11, 'NOVEMBER': 11, 'DESEMBER': 12
};

// Array Nama Bulan Standar Bahasa Indonesia
var MONTH_NAMES_ID = [
  '', 'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
];

// Daftar kata kunci header yang diabaikan saat pencarian nama pegawai
var IGNORE_HEADER_WORDS = [
  'JADWAL', 'PIKET', 'PETUGAS', 'BULAN', 'TAHUN', 'SHIFT', 'PAGI', 'SIANG',
  'SORE', 'MALAM', 'LIBUR', 'HARI', 'TANGGAL', 'NO', 'NAMA', 'KEGIATAN',
  'RUANGAN', 'LOKASI', 'STANDAR', 'PELAYANAN', 'KEBERSIHAN', 'KEAMANAN',
  'REKAP', 'REKAPITULASI', 'TOTAL', 'JUMLAH', 'PERSEN', 'STATUS',
  'URAIAN', 'CHECKLIST', 'MONITORING', 'BPS', 'PROVINSI', 'KALIMANTAN', 'BARAT'
];

// Daftar baris kegiatan yang dilewati dalam sheet checklist
var SKIP_ROW_KEYWORDS = [
  'NO', 'RUANGAN', 'NAMA RUANGAN', 'KEGIATAN', 'URAIAN KEGIATAN',
  'JADWAL', 'BULAN', 'TAHUN', 'TANGGAL', 'HARI', 'SUB TOTAL', 'TOTAL',
  'PARAF', 'KETERANGAN', 'CHECKLIST', 'CATATAN', 'STANDAR',
  'HITUNG SKOR', 'HITUNG_SKOR', 'HITUNGSKOR'
];

// Role dan Kewenangan Akses
var ROLE_PERMISSIONS = {
  'Admin': { canManageUsers: true, canManageYears: true, canEditAllShifts: true, canViewAll: true, canInspect: true, canValidateChecklist: true },
  'Supervisor': { canManageUsers: false, canManageYears: false, canEditAllShifts: true, canViewAll: true, canInspect: true, canValidateChecklist: true },
  'Tim Umum dan Humas': { canManageUsers: false, canManageYears: false, canEditAllShifts: true, canViewAll: true, canInspect: true, canValidateChecklist: true },
  'Koordinator Lapangan': { canManageUsers: false, canManageYears: false, canEditAllShifts: true, canViewAll: true, canInspect: true, canValidateChecklist: true },
  'Petugas Kebersihan': { canManageUsers: false, canManageYears: false, canEditAllShifts: false, canViewAll: false, canInspect: false, canValidateChecklist: false },
  'Petugas Pelayanan': { canManageUsers: false, canManageYears: false, canEditAllShifts: false, canViewAll: false, canInspect: false, canValidateChecklist: false },
  'Petugas Keamanan': { canManageUsers: false, canManageYears: false, canEditAllShifts: false, canViewAll: false, canInspect: false, canValidateChecklist: false }
};

// <<<<<<<<<< END MODUL: config/Config.gs <<<<<<<<<<


// >>>>>>>>>> MODUL: utils/Utils.gs >>>>>>>>>>

/**
 * ========================================================================
 * SIMPEL-KU - UTILITIES MODULE (BACKEND)
 * ========================================================================
 */

/**
 * Normalisasi string nama (menghapus gelar/nomor urut/tanda baca)
 */
function normalizeName(s) {
  if (!s) return '';
  return String(s)
    .toLowerCase()
    .replace(/^(bpk|bapak|ibu|pak|bu|sdr|sdri|danru|anggota|petugas|satpam|security)[\.\s]+/gi, '')
    .replace(/^[0-9]+[\.\-\s\)\/]+/g, '')
    .replace(/\(.*?\)/g, '')
    .replace(/[\.\,\-\_\/\:\;\*\#]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function getAlphaOnly(s) {
  return normalizeName(s).replace(/[^a-z0-9]/g, '');
}

function cleanPass(p) {
  if (p === null || p === undefined) return '';
  return String(p).replace(/[\r\n\u00a0\u200b\t]/g, '').trim();
}

function cleanStr(s) {
  if (s === null || s === undefined) return '';
  return String(s).replace(/[\r\n\u00a0\u200b\t]/g, ' ').trim();
}

function isUserAliasMatch(inputAlpha, targetAlpha) {
  if (!inputAlpha || !targetAlpha) return false;
  if (inputAlpha === targetAlpha) return true;
  
  var aliases = {
    'syreza': ['syarif', 'reza', 'syarifreza', 'syarifrezanopriadrianalkadri', 'syarifrezanopriadrian', 'syarifrezaalkadri', 'nopriadrian', 'kadri', 'syarifrezanopriadrianalkadrial'],
    'syarifreza': ['syreza', 'syarif', 'reza', 'syarifrezanopriadrianalkadri', 'kadri', 'nopriadrian'],
    'syarifrezanopriadrianalkadri': ['syreza', 'syarifreza', 'syarif', 'reza', 'kadri', 'nopriadrian'],
    'reza': ['syreza', 'syarifreza', 'syarifrezanopriadrianalkadri', 'syarif'],
    'syarif': ['syreza', 'syarifreza', 'syarifrezanopriadrianalkadri', 'reza'],
    'nopriadrian': ['syreza', 'syarifreza', 'syarifrezanopriadrianalkadri', 'reza'],
    'kadri': ['syreza', 'syarifreza', 'syarifrezanopriadrianalkadri', 'reza'],
    'nurramadhanial': ['dede', 'nurramadhani', 'ramadhanial', 'dedenurramadhanial'],
    'dede': ['nurramadhanial', 'nurramadhani', 'ramadhanial'],
    'muhammadsyukri': ['msyukri', 'syukri', 'muhsyukri', 'syukrimuhammad'],
    'msyukri': ['muhammadsyukri', 'syukri', 'muhsyukri'],
    'syukri': ['muhammadsyukri', 'msyukri', 'muhsyukri'],
    'alfianaayuni': ['fifi', 'alfiana', 'ayuni', 'fifialfiana'],
    'fifi': ['alfianaayuni', 'alfiana', 'ayuni'],
    'ranianailahusna': ['rania', 'naila', 'husna'],
    'rania': ['ranianailahusna', 'naila', 'husna'],
    'slametriyadi': ['slamet', 'riyadi'],
    'slamet': ['slametriyadi', 'riyadi'],
    'yunijuniarti': ['yuni', 'juniarti'],
    'yuni': ['yunijuniarti', 'juniarti'],
    'agustetriansyah': ['agus', 'tetriansyah', 'aira'],
    'agus': ['agustetriansyah', 'tetriansyah'],
    'eddysuryadi': ['eddy', 'suryadi', 'edi'],
    'eddy': ['eddysuryadi', 'suryadi', 'edi'],
    'ekoprasetyo': ['eko', 'prasetyo'],
    'eko': ['ekoprasetyo', 'prasetyo'],
    'feriyustami': ['feri', 'yustami', 'ferry'],
    'feri': ['feriyustami', 'yustami', 'ferry'],
    'rizkifadil': ['rizki', 'fadil', 'kiki'],
    'rizki': ['rizkifadil', 'fadil', 'kiki'],
    'mawardi': ['ardi', 'mawardiardi'],
    'ardi': ['mawardi', 'mawardiardi'],
    'ramadhan': ['rama', 'ramadhani'],
    'rama': ['ramadhan', 'ramadhani']
  };

  if (aliases[inputAlpha] && aliases[inputAlpha].indexOf(targetAlpha) >= 0) return true;
  if (aliases[targetAlpha] && aliases[targetAlpha].indexOf(inputAlpha) >= 0) return true;
  return false;
}

function calculateMatchScore(cellVal, user) {
  if (!cellVal) return 0;

  var rawClean = cleanStr(cellVal);
  if (!rawClean) return 0;

  var upper = rawClean.toUpperCase();
  // Filter baris header umum secara aman tanpa menyaring nama orang yang panjang
  var headerPhrases = [
    'JADWAL PIKET', 'BPS PROVINSI', 'KEAMANAN KANTOR', 'REKAPITULASI',
    'SUB TOTAL', 'SELAMA JAM KERJA', 'SHIFT PAGI', 'SHIFT SORE', 'SHIFT MALAM', 'CHECKLIST MONITORING'
  ];
  for (var h = 0; h < headerPhrases.length; h++) {
    if (upper.indexOf(headerPhrases[h]) >= 0) return 0;
  }

  var cellNorm = normalizeName(rawClean);
  var cellAlpha = getAlphaOnly(rawClean);
  if (!cellAlpha || cellAlpha.length < 2) return 0;

  var userFull = normalizeName(user.namaPegawai);
  var userFullAlpha = getAlphaOnly(user.namaPegawai);
  var usernameAlpha = getAlphaOnly(user.username);
  var sheetAlpha = getAlphaOnly(user.namaSheet);

  // 1. Exact Alpha Match
  if (userFullAlpha && cellAlpha === userFullAlpha) return 100;
  if (usernameAlpha && cellAlpha === usernameAlpha) return 98;
  if (sheetAlpha && cellAlpha === sheetAlpha) return 96;

  // 2. Alias Match
  if ((userFullAlpha && isUserAliasMatch(cellAlpha, userFullAlpha)) ||
      (usernameAlpha && isUserAliasMatch(cellAlpha, usernameAlpha)) ||
      (sheetAlpha && isUserAliasMatch(cellAlpha, sheetAlpha))) {
    return 95;
  }

  // 3. Substring & Containment Match
  if ((usernameAlpha && usernameAlpha.length >= 4 && (usernameAlpha.indexOf(cellAlpha) >= 0 || cellAlpha.indexOf(usernameAlpha) >= 0)) ||
      (userFullAlpha && userFullAlpha.length >= 4 && (userFullAlpha.indexOf(cellAlpha) >= 0 || cellAlpha.indexOf(userFullAlpha) >= 0)) ||
      (sheetAlpha && sheetAlpha.length >= 4 && (sheetAlpha.indexOf(cellAlpha) >= 0 || cellAlpha.indexOf(sheetAlpha) >= 0))) {
    return 92;
  }

  // 4. Token & Prefix Matching (panjang token minimal 2 untuk menangani prefix seperti 'sy', 'al', 'm')
  var userTokens = userFull.split(' ').filter(function(t) { return t.length >= 2; });
  if (usernameAlpha && usernameAlpha.length >= 3 && userTokens.indexOf(usernameAlpha) === -1) {
    userTokens.push(usernameAlpha);
  }
  if (sheetAlpha && sheetAlpha.length >= 3 && userTokens.indexOf(sheetAlpha) === -1) {
    userTokens.push(sheetAlpha);
  }

  var cellTokens = cellNorm.split(' ').filter(function(t) { return t.length >= 2; });
  var matchCount = 0;

  for (var i = 0; i < cellTokens.length; i++) {
    var cTok = cellTokens[i];
    var cTokAlpha = getAlphaOnly(cTok);
    for (var j = 0; j < userTokens.length; j++) {
      var uTok = userTokens[j];
      var uTokAlpha = getAlphaOnly(uTok);
      if (cTok === uTok || isUserAliasMatch(cTokAlpha, uTokAlpha)) {
        matchCount++;
        break;
      } else if (uTokAlpha.length >= 3 && cTokAlpha.length >= 3 && (cTokAlpha.indexOf(uTokAlpha) === 0 || uTokAlpha.indexOf(cTokAlpha) === 0)) {
        matchCount++;
        break;
      }
    }
  }

  if (matchCount >= 2) return 90;
  if (matchCount === 1) return 88;

  // 5. Singkatan / Inisial Gabungan (minimal 3 huruf untuk mencegah tabrakan inisial 2 huruf)
  var testAbbr = usernameAlpha || userFullAlpha;
  if (testAbbr && cellTokens.length >= 2) {
    var firstLetters = '';
    for (var k = 0; k < cellTokens.length; k++) {
      firstLetters += cellTokens[k].charAt(0);
    }
    if (firstLetters.length >= 3 && (firstLetters === testAbbr || testAbbr.indexOf(firstLetters) === 0)) {
      return 86;
    }
  }

  return 0;
}

/**
 * Memeriksa apakah sesi memiliki hak akses Admin penuh (pengelolaan tahun kegiatan, konfigurasi sistem)
 */
function isAdminSession(session) {
  if (!session) return false;
  var r = String(session.role || '').toLowerCase();
  var u = String(session.username || '').toLowerCase();
  return r.indexOf('admin') >= 0 || u === 'admin';
}

/**
 * Memeriksa apakah sesi memiliki hak akses manajerial (Admin / Supervisor / Humas / Korlap)
 */
function isManagerSession(session) {
  if (!session) return false;
  var r = String(session.role || '').toLowerCase();
  var u = String(session.username || '').toLowerCase();
  var j = String(session.jenis || '').toLowerCase();
  return (
    r.indexOf('admin') >= 0 ||
    r.indexOf('supervisor') >= 0 ||
    r.indexOf('kabag') >= 0 ||
    r.indexOf('humas') >= 0 ||
    r.indexOf('korlap') >= 0 ||
    r.indexOf('koordinator') >= 0 ||
    j.indexOf('manajemen') >= 0 ||
    u === 'admin' ||
    u === 'supervisor'
  );
}

/**
 * Memeriksa apakah record user termasuk akun manajemen (bukan petugas lapangan teknis)
 */
function isManagementUser(u) {
  if (!u) return false;
  var r = String(u.role || '').toLowerCase();
  var un = String(u.username || '').toLowerCase();
  var j = String(u.jenis || '').toUpperCase();
  var ns = String(u.namaSheet || '').toLowerCase().trim();
  return (
    j === 'MANAJEMEN' ||
    ns === 'users' ||
    r.indexOf('admin') >= 0 ||
    r.indexOf('supervisor') >= 0 ||
    r.indexOf('kabag') >= 0 ||
    r.indexOf('humas') >= 0 ||
    r.indexOf('korlap') >= 0 ||
    r.indexOf('koordinator') >= 0 ||
    un === 'admin' ||
    un === 'supervisor'
  );
}

/**
 * Mengekstrak akhiran tahun 4-digit dari nama sheet (contoh: "YuniJuniarti_2027" -> 2027)
 */
function extractSheetYearSuffix(sheetName) {
  if (!sheetName) return null;
  var m = String(sheetName).trim().match(/(?:_|\s|-)(20\d{2})$/);
  return m ? Number(m[1]) : null;
}

/**
 * Menghapus akhiran tahun 4-digit dari nama sheet (contoh: "YuniJuniarti_2027" -> "YuniJuniarti")
 */
function getBaseSheetName(sheetName) {
  if (!sheetName) return '';
  return String(sheetName).trim().replace(/(?:_|\s|-)(20\d{2})$/, '').trim();
}

/**
 * Memeriksa apakah nama sheet merupakan sheet sistem (bukan sheet checklist personal pegawai)
 */
function isSystemSheetName(sheetName) {
  if (!sheetName) return false;
  var baseName = getBaseSheetName(sheetName);
  var alpha = getAlphaOnly(baseName);
  var upper = String(baseName).toUpperCase().trim();
  if (!alpha) return false;
  if (
    alpha === 'users' || alpha === 'user' || alpha === 'pengguna' || alpha === 'datausers' ||
    alpha === 'jadwalpiketsecurity' || alpha === 'jadwalpiket' || alpha === 'jadwalkeamanan' ||
    alpha === 'inspeksimutu' || alpha === 'loginspeksimutu' ||
    alpha === 'validasidanbuktidukung' || alpha === 'buktidukung' ||
    alpha === 'dokumengenerated' ||
    alpha === 'tahunkegiatan' || alpha === 'konfigurasitahun' ||
    alpha === 'harilibur' || alpha === 'hariliburnasional' || alpha === 'liburnasional'
  ) {
    return true;
  }
  if (upper.indexOf('JADWAL') >= 0 && (upper.indexOf('PIKET') >= 0 || upper.indexOf('SECURITY') >= 0 || upper.indexOf('SATPAM') >= 0)) {
    return true;
  }
  return false;
}

var _scriptLockDepth = 0;

/**
 * Mengakuisisi ScriptLock secara aman dan reentrant dalam satu eksekusi GAS
 */
function acquireScriptLockSafe(timeoutMs) {
  if (_scriptLockDepth > 0) {
    _scriptLockDepth++;
    return { lock: null, acquired: true, isOuter: false };
  }
  var lock = LockService.getScriptLock();
  var ok = lock.tryLock(timeoutMs || 15000);
  if (ok) {
    _scriptLockDepth = 1;
    return { lock: lock, acquired: true, isOuter: true };
  }
  return { lock: null, acquired: false, isOuter: false };
}

/**
 * Melepaskan ScriptLock hanya pada pemilik terluar
 */
function releaseScriptLockSafe(lockCtx) {
  if (!lockCtx || !lockCtx.acquired) return;
  if (_scriptLockDepth > 0) {
    _scriptLockDepth--;
  }
  if (lockCtx.isOuter && _scriptLockDepth === 0 && lockCtx.lock) {
    try { lockCtx.lock.releaseLock(); } catch (eLock) {}
  }
}

/**
 * Memeriksa apakah suatu tugas checklist keamanan sesuai dengan kode shift tertentu.
 * Aturan Shift:
 *   'P' = Pagi (06.00 - 16.00 WIB): Meliputi tugas PAGI (06.00-07.30) dan SELAMA JAM KERJA (07.30-16.00)
 *   'S' = Sore (15.30 - 23.30 WIB): Meliputi tugas SORE dan MALAM (penutupan kantor/patroli)
 *   'M' = Malam (23.00 - 07.30 WIB): Meliputi tugas MALAM (23.00-07.30)
 *   'O' = Libur (Bebas Tugas): Tidak ada tugas
 */
function isKeamananTaskForShift(t, kodeShift) {
  if (!kodeShift || kodeShift === 'O') return false;
  var combined = (String((t && t.ruangan) || '') + ' ' + String((t && t.kegiatan) || '') + ' ' + String((t && t.item) || '')).toUpperCase();

  var hasPagi = combined.indexOf('PAGI') >= 0 || combined.indexOf('JAM KERJA') >= 0 || combined.indexOf('SIANG') >= 0 || combined.indexOf('SHIFT P') >= 0;
  var hasSore = combined.indexOf('SORE') >= 0 || combined.indexOf('SHIFT S') >= 0;
  var hasMalam = combined.indexOf('MALAM') >= 0 || combined.indexOf('SHIFT M') >= 0;

  // Jika tugas umum yang tidak memiliki penanda shift spesifik sama sekali, berlaku untuk semua shift aktif (P, S, M)
  if (!hasPagi && !hasSore && !hasMalam) {
    return true;
  }

  if (kodeShift === 'P') {
    // Shift Pagi: hanya tugas pagi/jam kerja, tidak tugas malam atau sore
    if (hasMalam || hasSore) return false;
    return hasPagi;
  } else if (kodeShift === 'S') {
    // Shift Sore: tugas sore atau malam, tidak tugas pagi
    if (hasPagi) return false;
    return hasSore || hasMalam;
  } else if (kodeShift === 'M') {
    // Shift Malam: tugas malam, tidak tugas pagi
    if (hasPagi) return false;
    return hasMalam;
  }

  return false;
}

// <<<<<<<<<< END MODUL: utils/Utils.gs <<<<<<<<<<


// >>>>>>>>>> MODUL: backend/Database.gs >>>>>>>>>>

/**
 * ========================================================================
 * SIMPEL-KU - DATABASE & SHEET ACCESS MODULE
 * ========================================================================
 */

function getDb() {
  if (_cachedDb) return _cachedDb;

  try {
    _cachedDb = SpreadsheetApp.getActiveSpreadsheet();
    if (_cachedDb) return _cachedDb;
  } catch (e) { /* ignore */ }

  try {
    if (typeof SPREADSHEET_ID !== 'undefined' && SPREADSHEET_ID && SPREADSHEET_ID !== "MASUKKAN_SPREADSHEET_ID_ANDA_DI_SINI") {
      _cachedDb = SpreadsheetApp.openById(SPREADSHEET_ID);
      return _cachedDb;
    }
  } catch (e) { /* ignore */ }

  return null;
}

var _cachedDb = null;
var _cachedSheetsList = null;
var _cachedSheetsMap = null;
var _cachedUserList = null;
var _cachedParsedMonitoring = {};
var _cachedJadwalRawValues = {};
var _cachedJadwalDispValues = {};
var _cachedJadwalGrid = {};
var _cachedBuktiDukungMap = {};
var _cachedTahunConfigMap = null;
var _cachedHariLiburByYear = {};

function resetMemoryCache() {
  _cachedSheetsList = null;
  _cachedSheetsMap = null;
  _cachedUserList = null;
  _cachedParsedMonitoring = {};
  _cachedJadwalRawValues = {};
  _cachedJadwalDispValues = {};
  _cachedJadwalGrid = {};
  _cachedBuktiDukungMap = {};
  _cachedTahunConfigMap = null;
  _cachedHariLiburByYear = {};
}

function getCachedSheets(ss) {
  if (_cachedSheetsList && _cachedSheetsMap) {
    return { list: _cachedSheetsList, map: _cachedSheetsMap };
  }
  if (!ss) ss = getDb();
  if (!ss) return { list: [], map: {} };

  _cachedSheetsList = ss.getSheets();
  _cachedSheetsMap = {};
  for (var i = 0; i < _cachedSheetsList.length; i++) {
    var sh = _cachedSheetsList[i];
    var raw = sh.getName();
    _cachedSheetsMap[raw] = sh;
    _cachedSheetsMap[raw.toLowerCase()] = sh;
    _cachedSheetsMap[getAlphaOnly(raw)] = sh;
  }
  return { list: _cachedSheetsList, map: _cachedSheetsMap };
}

function getScriptCacheData(key) {
  try {
    var c = CacheService.getScriptCache();
    var val = c.get(key);
    if (val) return JSON.parse(val);
  } catch (e) { /* ignore */ }
  return null;
}

function putScriptCacheData(key, data, ttlSeconds) {
  try {
    var c = CacheService.getScriptCache();
    var str = JSON.stringify(data);
    if (str.length < 95000) {
      c.put(key, str, ttlSeconds || 120);
    }
  } catch (e) { /* ignore */ }
}

function clearScriptCacheKeys(keys) {
  try {
    var c = CacheService.getScriptCache();
    if (keys && keys.length) {
      var validKeys = [];
      for (var i = 0; i < keys.length; i++) {
        if (keys[i] && typeof keys[i] === 'string') {
          validKeys.push(keys[i]);
        }
      }
      if (validKeys.length > 0) {
        c.removeAll(validKeys);
      }
    }
  } catch (e) { /* ignore */ }
}

/**
 * Mencari Sheet secara fleksibel (toleran spasi, huruf besar/kecil, dan alias nama)
 */
function findSheet(ss, sheetName) {
  if (!ss || !sheetName) return null;
  var sName = String(sheetName).trim();
  var sNameLower = sName.toLowerCase();
  var sNameAlpha = getAlphaOnly(sName);

  var cs = getCachedSheets(ss);
  if (cs.map[sName]) return cs.map[sName];
  if (cs.map[sNameLower]) return cs.map[sNameLower];
  if (sNameAlpha && cs.map[sNameAlpha]) return cs.map[sNameAlpha];

  var sNameUpper = sName.toUpperCase();
  var aliases = [sName];
  if (sNameUpper === 'USERS' || sNameUpper === 'USER') {
    aliases = ['Users', 'users', 'User', 'user', 'Pengguna', 'Data Users', 'Data User', 'Daftar User', 'Akun', 'Login'];
  } else if (sNameUpper.includes('JADWAL') || sNameUpper.includes('SECURITY') || sNameUpper.includes('KEAMANAN') || sNameUpper.includes('SATPAM')) {
    aliases = [
      'JadwalPiketSecurity', 'Jadwal Piket Security', 'JadwalPiket', 'Jadwal Piket',
      'Jadwal Keamanan', 'Jadwal Piket Keamanan', 'Jadwal Security', 'Jadwal Satpam',
      'Piket Keamanan', 'Piket Security', 'Jadwal_Piket', 'Jadwal_Piket_Security',
      'Security', 'Keamanan', 'Jadwal'
    ];
  } else if (sNameUpper.includes('INSPEKSI') || sNameUpper.includes('MUTU')) {
    aliases = ['InspeksiMutu', 'Inspeksi Mutu', 'Log Inspeksi Mutu', 'Data Inspeksi Mutu', 'Inspeksi'];
  }

  for (var a = 0; a < aliases.length; a++) {
    var al = aliases[a];
    if (cs.map[al]) return cs.map[al];
    if (cs.map[al.toLowerCase()]) return cs.map[al.toLowerCase()];
    var alAlpha = getAlphaOnly(al);
    if (alAlpha && cs.map[alAlpha]) return cs.map[alAlpha];
  }

  // Exact alpha match in list
  for (var i = 0; i < cs.list.length; i++) {
    var shNorm = getAlphaOnly(cs.list[i].getName());
    if (shNorm === sNameAlpha) return cs.list[i];
  }

  // Substring match
  if (sNameAlpha && sNameAlpha.length >= 4) {
    for (var i = 0; i < cs.list.length; i++) {
      var shNorm = getAlphaOnly(cs.list[i].getName());
      if (shNorm && (shNorm.indexOf(sNameAlpha) >= 0 || sNameAlpha.indexOf(shNorm) >= 0)) {
        return cs.list[i];
      }
    }
  }

  return null;
}

function getBaseLegacyYear() {
  return (typeof BASE_LEGACY_YEAR !== 'undefined' && BASE_LEGACY_YEAR) ? Number(BASE_LEGACY_YEAR) : 2026;
}

function getTargetSheetNameForYear(baseSheetName, year) {
  var cleanBase = getBaseSheetName(baseSheetName || '');
  var targetYear = year ? Number(year) : getBaseLegacyYear();
  if (!cleanBase) return '';
  if (targetYear === getBaseLegacyYear()) return cleanBase;
  return cleanBase + '_' + targetYear;
}

function getTargetJadwalSheetNameForYear(year) {
  var base = (typeof SHEET_NAMES !== 'undefined' && SHEET_NAMES.JADWAL_SECURITY) ? SHEET_NAMES.JADWAL_SECURITY : 'JadwalPiketSecurity';
  return getTargetSheetNameForYear(base, year);
}

function isSheetMatchingYear(sheetName, targetYear) {
  var baseYear = getBaseLegacyYear();
  var yr = targetYear ? Number(targetYear) : baseYear;
  var suffixYear = extractSheetYearSuffix(sheetName);
  if (yr === baseYear) {
    // Tahun dasar 2026: cocokkan sheet tanpa akhiran tahun atau eksplisit _2026
    return suffixYear === null || suffixYear === baseYear;
  }
  // Tahun dinamis (2027, 2028, ...): WAJIB memiliki akhiran tahun yang persis sama
  return suffixYear === yr;
}

function findJadwalSheet(ss, year) {
  if (!ss) ss = getDb();
  if (!ss) return null;

  var baseYear = getBaseLegacyYear();
  var targetYear = year ? Number(year) : baseYear;
  var cs = getCachedSheets(ss);

  // 1. Cari sheet dengan nama eksplisit tahun terlebih dahulu (misal: JadwalPiketSecurity_2027)
  var explicitName = 'JadwalPiketSecurity_' + targetYear;
  if (cs.map[explicitName]) return cs.map[explicitName];
  if (cs.map[explicitName.toLowerCase()]) return cs.map[explicitName.toLowerCase()];

  // 2. Untuk tahun dasar 2026, gunakan sheet legacy tanpa akhiran tahun
  if (targetYear === baseYear) {
    var sh = findSheet(ss, "JadwalPiketSecurity");
    if (sh && isSheetMatchingYear(sh.getName(), targetYear)) return sh;

    for (var i = 0; i < cs.list.length; i++) {
      var sName = cs.list[i].getName();
      if (!isSheetMatchingYear(sName, targetYear)) continue;
      var nameUpper = sName.toUpperCase();
      if (nameUpper.includes('JADWAL') || nameUpper.includes('SECURITY') || nameUpper.includes('KEAMANAN') || nameUpper.includes('SATPAM')) {
        return cs.list[i];
      }
    }
    return null;
  }

  // 3. Untuk tahun dinamis (>= 2027 / non-2026), JANGAN pernah fallback ke sheet 2026
  var explicitAlpha = getAlphaOnly(explicitName);
  if (explicitAlpha && cs.map[explicitAlpha]) return cs.map[explicitAlpha];

  for (var j = 0; j < cs.list.length; j++) {
    var sName2 = cs.list[j].getName();
    if (!isSheetMatchingYear(sName2, targetYear)) continue;
    var baseUpper = getBaseSheetName(sName2).toUpperCase();
    if (baseUpper.includes('JADWAL') && (baseUpper.includes('SECURITY') || baseUpper.includes('KEAMANAN') || baseUpper.includes('SATPAM') || baseUpper.includes('PIKET'))) {
      return cs.list[j];
    }
  }
  return null;
}

function findEmployeeSheet(ss, namaSheet, namaPegawai, username, year) {
  if (!ss) return null;
  var baseYear = getBaseLegacyYear();
  var targetYear = year ? Number(year) : baseYear;
  var cs = getCachedSheets(ss);

  var cleanBaseSheet = getBaseSheetName(namaSheet || '');
  var candidates = [cleanBaseSheet, namaPegawai, username].filter(function(x) {
    return x && !isSystemSheetName(x);
  });

  // 1. Cek kecocokan nama eksplisit dengan akhiran tahun (contoh: YuniJuniarti_2027, juga _2026 bila ada)
  for (var ci = 0; ci < candidates.length; ci++) {
    var cName = String(candidates[ci]).trim();
    var cAlpha = getAlphaOnly(getBaseSheetName(cName));
    var explicitName = getBaseSheetName(cName) + '_' + targetYear;
    if (cs.map[explicitName] && !isSystemSheetName(cs.map[explicitName].getName())) return cs.map[explicitName];
    if (cs.map[explicitName.toLowerCase()] && !isSystemSheetName(cs.map[explicitName.toLowerCase()].getName())) return cs.map[explicitName.toLowerCase()];

    var explicitAlpha = cAlpha + String(targetYear);
    if (cAlpha && cs.map[explicitAlpha] && !isSystemSheetName(cs.map[explicitAlpha].getName())) return cs.map[explicitAlpha];
  }

  // 2. Filter daftar sheet hanya yang sesuai dengan tahun target
  var yearSheets = cs.list.filter(function(sh) {
    var rn = sh.getName();
    return !isSystemSheetName(rn) && isSheetMatchingYear(rn, targetYear);
  });

  if (yearSheets.length === 0) return null;

  var uAlpha = getAlphaOnly(username || '');
  var pAlpha = getAlphaOnly(namaPegawai || '');
  var sAlpha = getAlphaOnly(cleanBaseSheet || '');

  // 3. Exact base name / alpha match pada sheet tahun target
  for (var i = 0; i < yearSheets.length; i++) {
    var rawName = yearSheets[i].getName();
    var baseRaw = getBaseSheetName(rawName);
    var sNameNorm = getAlphaOnly(baseRaw);
    if (!sNameNorm) continue;
    if ((sAlpha && sNameNorm === sAlpha) || (pAlpha && sNameNorm === pAlpha) || (uAlpha && sNameNorm === uAlpha)) {
      return yearSheets[i];
    }
    if ((uAlpha && isUserAliasMatch(sNameNorm, uAlpha)) || (pAlpha && isUserAliasMatch(sNameNorm, pAlpha)) || (sAlpha && isUserAliasMatch(sNameNorm, sAlpha))) {
      return yearSheets[i];
    }
  }

  // 4. Token / substring fallback hanya dalam sheet tahun target (tidak pernah lintas tahun!)
  if (sAlpha && sAlpha.length >= 4) {
    for (var k = 0; k < yearSheets.length; k++) {
      var sBaseNorm = getAlphaOnly(getBaseSheetName(yearSheets[k].getName()));
      if (sBaseNorm && (sBaseNorm.indexOf(sAlpha) >= 0 || sAlpha.indexOf(sBaseNorm) >= 0)) {
        return yearSheets[k];
      }
    }
  }

  if (namaPegawai) {
    var tokens = normalizeName(namaPegawai).split(/\s+/).filter(function(t) { return t.length >= 3; });
    for (var m = 0; m < yearSheets.length; m++) {
      var sNameNorm2 = getAlphaOnly(getBaseSheetName(yearSheets[m].getName()));
      for (var t = 0; t < tokens.length; t++) {
        var tokNorm = getAlphaOnly(tokens[t]);
        if (tokNorm.length >= 3 && sNameNorm2.indexOf(tokNorm) >= 0) {
          return yearSheets[m];
        }
      }
    }
  }
  return null;
}

// <<<<<<<<<< END MODUL: backend/Database.gs <<<<<<<<<<


// >>>>>>>>>> MODUL: backend/TahunKegiatan.gs >>>>>>>>>>

/**
 * ========================================================================
 * SIMPEL-KU - DYNAMIC YEAR & ACTIVITY CONFIGURATION MODULE (ADMIN)
 * Mendukung pengelolaan tahun kegiatan berkelanjutan (2026, 2027, 2028, ...)
 * tanpa perubahan kode manual dan tanpa mengganggu data tahun sebelumnya.
 * ========================================================================
 */

var TAHUN_STATUS = {
  AKTIF: 'AKTIF',
  PERSIAPAN: 'PERSIAPAN',
  ARSIP: 'ARSIP'
};

var DAY_NAMES_SHORT_ID = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];

/**
 * Inisialisasi sheet TahunKegiatan jika belum ada (tidak mengubah sheet lama)
 */
function setupTahunKegiatanSheet(ss) {
  if (!ss) ss = getDb();
  if (!ss) return null;

  var sheetName = (typeof SHEET_NAMES !== 'undefined' && SHEET_NAMES.TAHUN_KEGIATAN) ? SHEET_NAMES.TAHUN_KEGIATAN : 'TahunKegiatan';
  var sh = findSheet(ss, sheetName);
  if (!sh) {
    sh = ss.insertSheet(sheetName);
    var headers = [
      'Tahun', 'Status', 'SumberTahun', 'BulanMulai', 'BulanSelesai',
      'Keterangan', 'TanggalDibuat', 'DibuatOleh', 'TanggalUpdate', 'DiupdateOleh'
    ];
    sh.appendRow(headers);
    sh.getRange(1, 1, 1, headers.length)
      .setBackground('#1e40af')
      .setFontColor('#ffffff')
      .setFontWeight('bold');
    sh.setFrozenRows(1);

    // Daftarkan tahun dasar 2026 sebagai AKTIF secara otomatis
    var baseYear = getBaseLegacyYear();
    var nowIso = new Date().toISOString();
    sh.appendRow([
      baseYear,
      TAHUN_STATUS.AKTIF,
      '',
      1,
      12,
      'Tahun dasar (sheet existing tanpa akhiran tahun)',
      nowIso,
      'System',
      nowIso,
      'System'
    ]);
    resetMemoryCache();
  }
  return sh;
}

/**
 * Membaca peta konfigurasi semua tahun kegiatan (cached in-memory + ScriptCache)
 * Tahun dasar 2026 selalu tersedia sebagai fallback AKTIF (1-12)
 */
function getTahunConfigMap(ss) {
  if (_cachedTahunConfigMap) return _cachedTahunConfigMap;

  var cached = getScriptCacheData('cache_tahun_config_map');
  if (cached && typeof cached === 'object') {
    _cachedTahunConfigMap = cached;
    return cached;
  }

  var baseYear = getBaseLegacyYear();
  var map = {};
  map[baseYear] = {
    rowIndex: -1,
    tahun: baseYear,
    status: TAHUN_STATUS.AKTIF,
    sumberTahun: null,
    bulanMulai: 1,
    bulanSelesai: 12,
    keterangan: 'Tahun dasar (data existing 2026)',
    tanggalDibuat: '',
    dibuatOleh: 'System',
    tanggalUpdate: '',
    diupdateOleh: 'System',
    isLegacyBase: true
  };

  if (!ss) ss = getDb();
  if (ss) {
    var sheetName = (typeof SHEET_NAMES !== 'undefined' && SHEET_NAMES.TAHUN_KEGIATAN) ? SHEET_NAMES.TAHUN_KEGIATAN : 'TahunKegiatan';
    var sh = findSheet(ss, sheetName);
    if (sh && sh.getLastRow() >= 2) {
      var values = sh.getDataRange().getValues();
      for (var r = 1; r < values.length; r++) {
        var row = values[r];
        var yr = Number(row[0] || 0);
        if (!yr || yr < 2020 || yr > 2100) continue;
        var statusRaw = String(row[1] || TAHUN_STATUS.PERSIAPAN).trim().toUpperCase();
        var validStatus = (statusRaw === TAHUN_STATUS.AKTIF || statusRaw === TAHUN_STATUS.ARSIP)
          ? statusRaw
          : TAHUN_STATUS.PERSIAPAN;
        var bMulai = Math.max(1, Math.min(12, Number(row[3] || 1)));
        var bSelesai = Math.max(bMulai, Math.min(12, Number(row[4] || 12)));
        map[yr] = {
          rowIndex: r + 1,
          tahun: yr,
          status: validStatus,
          sumberTahun: row[2] ? Number(row[2]) : null,
          bulanMulai: bMulai,
          bulanSelesai: bSelesai,
          keterangan: cleanStr(row[5] || ''),
          tanggalDibuat: row[6] ? String(row[6]) : '',
          dibuatOleh: cleanStr(row[7] || ''),
          tanggalUpdate: row[8] ? String(row[8]) : '',
          diupdateOleh: cleanStr(row[9] || ''),
          isLegacyBase: (yr === baseYear)
        };
      }
    }

    // Deteksi juga apabila ada sheet tahun lain yang dibuat manual di Spreadsheet (misal: YuniJuniarti_2027)
    var cs = getCachedSheets(ss);
    for (var i = 0; i < cs.list.length; i++) {
      var sYr = extractSheetYearSuffix(cs.list[i].getName());
      if (sYr && sYr >= 2020 && sYr <= 2100 && !map[sYr]) {
        map[sYr] = {
          rowIndex: -1,
          tahun: sYr,
          status: TAHUN_STATUS.PERSIAPAN,
          sumberTahun: null,
          bulanMulai: 1,
          bulanSelesai: 12,
          keterangan: 'Terdeteksi dari tab sheet berakhiran _' + sYr,
          tanggalDibuat: '',
          dibuatOleh: '',
          tanggalUpdate: '',
          diupdateOleh: '',
          isLegacyBase: (sYr === baseYear)
        };
      }
    }
  }

  _cachedTahunConfigMap = map;
  putScriptCacheData('cache_tahun_config_map', map, 120);
  return map;
}

/**
 * Mengambil konfigurasi 1 tahun kegiatan
 */
function getTahunConfig(ss, year) {
  var yr = Number(year) || getBaseLegacyYear();
  var map = getTahunConfigMap(ss);
  if (map[yr]) return map[yr];
  return null;
}

/**
 * Memeriksa izin akses baca/tulis untuk tahun tertentu berdasarkan status (AKTIF / PERSIAPAN / ARSIP)
 * Mengembalikan { allowed: boolean, message: string, config: object|null }
 */
function checkYearAccess(ss, year, session, isWrite) {
  var yr = Number(year);
  if (!yr || isNaN(yr) || yr < 2020 || yr > 2100) {
    return { allowed: false, message: 'Tahun kegiatan tidak valid: ' + year, config: null };
  }

  var cfg = getTahunConfig(ss, yr);
  var isAdmin = isAdminSession(session);

  if (!cfg) {
    if (yr === getBaseLegacyYear()) {
      return { allowed: true, message: '', config: null };
    }
    if (!isWrite) {
      return { allowed: true, message: '', config: null };
    }
    return {
      allowed: false,
      message: 'Tahun kegiatan ' + yr + ' belum dikonfigurasi oleh Admin. Silakan siapkan tahun ' + yr + ' melalui menu Tahun Kegiatan.',
      config: null
    };
  }

  if (isWrite) {
    if (cfg.status === TAHUN_STATUS.ARSIP) {
      return {
        allowed: false,
        message: 'Tahun kegiatan ' + yr + ' berstatus ARSIP (hanya baca). Data historis dikunci untuk menjaga keutuhan arsip.',
        config: cfg
      };
    }
    if (cfg.status === TAHUN_STATUS.PERSIAPAN && !isAdmin) {
      return {
        allowed: false,
        message: 'Tahun kegiatan ' + yr + ' masih berstatus PERSIAPAN dan belum diaktifkan oleh Admin.',
        config: cfg
      };
    }
  } else {
    if (cfg.status === TAHUN_STATUS.PERSIAPAN && !isAdmin) {
      return {
        allowed: false,
        message: 'Tahun kegiatan ' + yr + ' masih dalam tahap persiapan oleh Admin.',
        config: cfg
      };
    }
  }

  return { allowed: true, message: '', config: cfg };
}

/**
 * Menghapus cache konfigurasi tahun kegiatan (termasuk cache monitoring sheet pegawai bila diberikan)
 */
function invalidateTahunCaches(year, sheetNames) {
  _cachedTahunConfigMap = null;
  var keys = ['cache_tahun_config_map'];
  if (year) {
    var yr = Number(year);
    for (var m = 1; m <= 12; m++) {
      keys.push('cache_spv_dash_' + m + '_' + yr);
      keys.push('cache_rekap_terpadu_' + m + '_' + yr);
      keys.push('cache_sec_matrix_' + m + '_' + yr);
      if (Array.isArray(sheetNames)) {
        for (var si = 0; si < sheetNames.length; si++) {
          if (sheetNames[si]) keys.push('cache_m_' + sheetNames[si] + '_' + m + '_' + yr);
        }
      }
    }
  }
  clearScriptCacheKeys(keys);
  resetMemoryCache();
}

/**
 * API Publik (untuk semua user login): Mengambil daftar tahun tersedia untuk dropdown global & export
 */
function getAvailableYears(token) {
  try {
    var session = getSessionUser(token);
    if (!session) {
      return { success: false, message: 'Sesi telah berakhir. Silakan login kembali.' };
    }

    var ss = getDb();
    var map = getTahunConfigMap(ss);
    var isAdmin = isAdminSession(session);
    var allYears = Object.keys(map).map(Number).sort(function(a, b) { return a - b; });

    var visible = [];
    for (var i = 0; i < allYears.length; i++) {
      var cfg = map[allYears[i]];
      if (!isAdmin && cfg.status === TAHUN_STATUS.PERSIAPAN) {
        continue;
      }
      visible.push({
        tahun: cfg.tahun,
        status: cfg.status,
        bulanMulai: cfg.bulanMulai,
        bulanSelesai: cfg.bulanSelesai,
        keterangan: cfg.keterangan
      });
    }

    // Pastikan minimal ada 1 tahun tersedia
    if (visible.length === 0) {
      var baseYear = getBaseLegacyYear();
      visible.push({ tahun: baseYear, status: TAHUN_STATUS.AKTIF, bulanMulai: 1, bulanSelesai: 12, keterangan: '' });
    }

    var currentCalYear = new Date().getFullYear();
    var defaultYear = visible[visible.length - 1].tahun;
    var activeCurrent = visible.find(function(y) { return y.tahun === currentCalYear && y.status === TAHUN_STATUS.AKTIF; });
    if (activeCurrent) {
      defaultYear = activeCurrent.tahun;
    } else {
      var activeList = visible.filter(function(y) { return y.status === TAHUN_STATUS.AKTIF; });
      if (activeList.length > 0) {
        defaultYear = activeList[activeList.length - 1].tahun;
      } else {
        var exactCal = visible.find(function(y) { return y.tahun === currentCalYear; });
        if (exactCal) defaultYear = exactCal.tahun;
      }
    }

    return {
      success: true,
      data: {
        years: visible,
        defaultYear: defaultYear,
        isAdmin: isAdmin
      }
    };
  } catch (err) {
    return { success: false, message: 'Gagal memuat daftar tahun kegiatan: ' + err.message };
  }
}

/**
 * Mengambil ringkasan seluruh tahun kegiatan beserta kesiapan sheet (Khusus Admin)
 */
function getTahunKegiatanOverview(token) {
  try {
    var session = getSessionUser(token);
    if (!session) return { success: false, message: 'Sesi telah berakhir. Silakan login kembali.' };
    if (!isAdminSession(session)) {
      return { success: false, message: 'Akses ditolak. Hanya Admin yang dapat mengelola tahun kegiatan.' };
    }

    var ss = getDb();
    if (!ss) return { success: false, message: 'Koneksi spreadsheet gagal.' };

    var map = getTahunConfigMap(ss);
    var allUsers = getAllUsersList(ss);
    var staffUsers = allUsers.filter(function(u) { return !isManagementUser(u); });
    var checklistStaff = staffUsers.filter(function(u) { return u.unit !== 'Keamanan'; });
    var securityStaff = staffUsers.filter(function(u) { return u.unit === 'Keamanan'; });

    var yearsList = Object.keys(map).map(Number).sort(function(a, b) { return a - b; });
    var overview = [];

    for (var yi = 0; yi < yearsList.length; yi++) {
      var yr = yearsList[yi];
      var cfg = map[yr];

      var readyEmpCount = 0;
      var missingEmployees = [];
      var readyEmployees = [];

      for (var ei = 0; ei < checklistStaff.length; ei++) {
        var emp = checklistStaff[ei];
        var shEmp = findEmployeeSheet(ss, emp.namaSheet, emp.namaPegawai, emp.username, yr);
        if (shEmp) {
          readyEmpCount++;
          readyEmployees.push({
            username: emp.username,
            namaPegawai: emp.namaPegawai,
            unit: emp.unit,
            sheetName: shEmp.getName()
          });
        } else {
          missingEmployees.push({
            username: emp.username,
            namaPegawai: emp.namaPegawai,
            unit: emp.unit,
            expectedSheetName: getTargetSheetNameForYear(emp.namaSheet || emp.username, yr)
          });
        }
      }

      // Cek juga apakah petugas keamanan punya sheet personal di tahun ini
      var secPersonalCount = 0;
      for (var si = 0; si < securityStaff.length; si++) {
        var secEmp = securityStaff[si];
        var shSecPersonal = findEmployeeSheet(ss, secEmp.namaSheet, secEmp.namaPegawai, secEmp.username, yr);
        if (shSecPersonal) {
          secPersonalCount++;
          readyEmployees.push({
            username: secEmp.username,
            namaPegawai: secEmp.namaPegawai,
            unit: secEmp.unit,
            sheetName: shSecPersonal.getName()
          });
        }
      }

      var shJadwal = findJadwalSheet(ss, yr);
      var dedicatedSheets = (yr === getBaseLegacyYear()) ? [] : listDedicatedSheetsForYear(ss, yr).map(function(s) { return s.getName(); });

      overview.push({
        tahun: cfg.tahun,
        status: cfg.status,
        sumberTahun: cfg.sumberTahun,
        bulanMulai: cfg.bulanMulai,
        bulanSelesai: cfg.bulanSelesai,
        keterangan: cfg.keterangan,
        tanggalDibuat: cfg.tanggalDibuat,
        dibuatOleh: cfg.dibuatOleh,
        tanggalUpdate: cfg.tanggalUpdate,
        diupdateOleh: cfg.diupdateOleh,
        isLegacyBase: Boolean(cfg.isLegacyBase),
        readiness: {
          totalChecklistStaff: checklistStaff.length,
          readyChecklistStaff: readyEmpCount,
          missingEmployees: missingEmployees,
          readyEmployees: readyEmployees,
          securityStaffCount: securityStaff.length,
          securityPersonalSheetCount: secPersonalCount,
          jadwalExists: Boolean(shJadwal),
          jadwalSheetName: shJadwal ? shJadwal.getName() : getTargetJadwalSheetNameForYear(yr),
          dedicatedSheets: dedicatedSheets
        }
      });
    }

    var staffCatalog = staffUsers.map(function(u) {
      return {
        username: u.username,
        namaPegawai: u.namaPegawai,
        unit: u.unit,
        role: u.role,
        nip: u.nip || '',
        baseSheetName: getBaseSheetName(u.namaSheet || u.username)
      };
    });

    var maxYear = yearsList.length > 0 ? yearsList[yearsList.length - 1] : getBaseLegacyYear();

    return {
      success: true,
      data: {
        years: overview,
        staffCatalog: staffCatalog,
        suggestedNextYear: Math.max(maxYear + 1, new Date().getFullYear() + 1),
        baseLegacyYear: getBaseLegacyYear()
      }
    };
  } catch (err) {
    return { success: false, message: 'Gagal memuat ringkasan tahun kegiatan: ' + err.message };
  }
}

/**
 * Mengekstrak struktur ruangan & daftar kegiatan dari sebuah sheet monitoring sumber
 */
function extractTemplateStructureFromSheet(srcSheet, sourceYear) {
  var result = {
    jenis: 'Kebersihan',
    titleText: '',
    groups: [] // [{ ruangan: '...', kegiatan: ['...', '...'] }]
  };
  if (!srcSheet) return result;

  var values = srcSheet.getDataRange().getValues();
  if (!values || values.length < 3) return result;

  function isDayVal(v) {
    if (typeof v === 'number' && v >= 1 && v <= 31) return true;
    if (typeof v === 'string' && /^\d{1,2}$/.test(v.trim())) {
      var n = Number(v.trim());
      return n >= 1 && n <= 31;
    }
    return false;
  }

  // Temukan baris tanggal
  var dateRowIdx = -1;
  var maxCount = 0;
  for (var r = 0; r < Math.min(8, values.length); r++) {
    var cnt = 0;
    for (var c = 0; c < values[r].length; c++) {
      if (isDayVal(values[r][c])) cnt++;
    }
    if (cnt >= 15) {
      dateRowIdx = r;
      maxCount = cnt;
      break;
    }
    if (cnt > maxCount) {
      maxCount = cnt;
      dateRowIdx = r;
    }
  }
  if (dateRowIdx === -1 || maxCount < 5) return result;

  // Deteksi jenis & judul dari baris header atas
  for (var rh = 0; rh < dateRowIdx; rh++) {
    for (var ch = 0; ch < Math.min(values[rh].length, 6); ch++) {
      var v = cleanStr(values[rh][ch]);
      var vUp = v.toUpperCase();
      if (!result.titleText && v && (vUp.includes('MONITORING') || vUp.includes('CHECKLIST') || vUp.includes('PIKET') || vUp.includes('RESEPSIONIS') || vUp.includes('PELAYANAN') || vUp.includes('KEBERSIHAN') || vUp.includes('KEAMANAN'))) {
        result.titleText = v;
      }
      if (vUp.includes('RESEPSIONIS') || vUp.includes('PELAYANAN') || vUp.includes('PST') || vUp.includes('STANDAR PELAYANAN')) {
        result.jenis = 'Pelayanan';
      } else if (vUp.includes('KEAMANAN') || vUp.includes('SECURITY')) {
        result.jenis = 'Keamanan';
      } else if (vUp.includes('KEBERSIHAN')) {
        result.jenis = 'Kebersihan';
      }
    }
  }

  var dateRow = values[dateRowIdx];
  var firstDateColIdx = -1;
  for (var dc = 0; dc < dateRow.length; dc++) {
    if (isDayVal(dateRow[dc])) {
      firstDateColIdx = dc;
      break;
    }
  }
  if (firstDateColIdx < 0) return result;
  var kegiatanColIdx = firstDateColIdx > 0 ? firstDateColIdx - 1 : 0;

  // Ambil sampel kolom tanggal pertama (maks 31 hari pertama) untuk membedakan header ruangan vs baris kegiatan
  var sampleCols = [];
  for (var sc = firstDateColIdx; sc < dateRow.length && sampleCols.length < 31; sc++) {
    if (isDayVal(dateRow[sc])) sampleCols.push(sc);
  }

  var dataStartRow = dateRowIdx + 1;
  if (dataStartRow < values.length) {
    var nextRow = values[dataStartRow];
    var HARI_REGEX = /^(sen|sel|rab|kam|jum|sab|min|senin|selasa|rabu|kamis|jumat|sabtu|minggu|s|r|k|j|m|ju|sa|mi|ra|ka)$/i;
    var hariCount = 0;
    for (var hc = 0; hc < nextRow.length; hc++) {
      var hCell = String(nextRow[hc] || '').trim();
      if (hCell && HARI_REGEX.test(hCell)) hariCount++;
    }
    if (hariCount >= 4) dataStartRow = dateRowIdx + 2;
  }

  var currentGroup = null;
  var groupMap = {};

  for (var dr = dataStartRow; dr < values.length; dr++) {
    var row = values[dr];
    var text = cleanStr(row[kegiatanColIdx]);
    if (!text) continue;

    var upper = text.toUpperCase();
    var skip = false;
    for (var k = 0; k < SKIP_ROW_KEYWORDS.length; k++) {
      if (upper === SKIP_ROW_KEYWORDS[k] || upper.indexOf(SKIP_ROW_KEYWORDS[k]) === 0) {
        skip = true;
        break;
      }
    }
    if (skip) continue;

    var hasCheckboxData = false;
    for (var sIdx = 0; sIdx < sampleCols.length; sIdx++) {
      var val = row[sampleCols[sIdx]];
      var valStr = String(val !== null && val !== undefined ? val : '').trim().toUpperCase();
      if (val === true || val === false || val === 1 || val === 0 || val === '1' || val === '0' || val === '✓' || valStr === 'TRUE' || valStr === 'FALSE' || valStr === 'V') {
        hasCheckboxData = true;
        break;
      }
    }

    if (!hasCheckboxData) {
      if (!groupMap[text]) {
        currentGroup = { ruangan: text, kegiatan: [] };
        groupMap[text] = currentGroup;
        result.groups.push(currentGroup);
      } else {
        currentGroup = groupMap[text];
      }
    } else {
      if (!currentGroup) {
        currentGroup = { ruangan: 'Umum', kegiatan: [] };
        groupMap['Umum'] = currentGroup;
        result.groups.push(currentGroup);
      }
      currentGroup.kegiatan.push(text);
    }
  }

  // Filter grup kosong (kecuali jika seluruh sheet hanya punya header)
  result.groups = result.groups.filter(function(g) { return g.kegiatan && g.kegiatan.length > 0; });
  return result;
}

/**
 * Membangun / menulis ulang sheet checklist pegawai untuk tahun dinamis secara batch
 * (Mendukung kabisat seperti 2028 Feb 29, checkbox native, dan preservasi nilai lama bila ada)
 */
function buildMonitoringSheetForYear(ss, targetSheetName, targetYear, bulanMulai, bulanSelesai, template, existingValuesByKey) {
  var bMulai = Math.max(1, Math.min(12, Number(bulanMulai || 1)));
  var bSelesai = Math.max(bMulai, Math.min(12, Number(bulanSelesai || 12)));

  var monthBlocks = [];
  var totalDateCols = 0;
  for (var m = bMulai; m <= bSelesai; m++) {
    var days = new Date(targetYear, m, 0).getDate(); // Otomatis menangani tahun kabisat (29 Feb di 2028!)
    monthBlocks.push({ month: m, name: MONTH_NAMES_ID[m].toUpperCase(), days: days, startColOffset: totalDateCols });
    totalDateCols += days;
  }

  var totalCols = 1 + totalDateCols;
  var groups = (template && template.groups) ? template.groups : [];
  var jenisLabel = (template && template.jenis) ? String(template.jenis).toUpperCase() : 'KEBERSIHAN';
  if (jenisLabel === 'PELAYANAN') jenisLabel = 'RESEPSIONIS / PELAYANAN';
  else if (jenisLabel === 'KEAMANAN') jenisLabel = 'KEAMANAN KANTOR';
  else jenisLabel = 'PIKET KEBERSIHAN KANTOR';

  var rowTitle = new Array(totalCols).fill('');
  rowTitle[0] = 'CHECKLIST MONITORING ' + jenisLabel + ' - TAHUN ' + targetYear;

  var rowMonths = new Array(totalCols).fill('');
  rowMonths[0] = 'BULAN / PERIODE';

  var rowDates = new Array(totalCols).fill('');
  rowDates[0] = 'RUANGAN / URAIAN KEGIATAN';

  var rowDays = new Array(totalCols).fill('');
  rowDays[0] = 'HARI';

  var holidayMap = (typeof getHariLiburMap === 'function') ? getHariLiburMap(ss, targetYear) : {};
  var colMeta = []; // metadata per date col offset
  var rowMonthsBg = new Array(totalCols).fill('#1e40af');
  var rowDatesBg = new Array(totalCols).fill('#dbeafe');
  var rowDatesFg = new Array(totalCols).fill('#1e3a8a');
  var rowDaysBg = new Array(totalCols).fill('#eff6ff');
  var rowDaysFg = new Array(totalCols).fill('#475569');
  var rowDaysNotes = new Array(totalCols).fill('');

  var colCursor = 1;
  for (var bi = 0; bi < monthBlocks.length; bi++) {
    var mb = monthBlocks[bi];
    var mBg = (bi % 2 === 0) ? '#1e40af' : '#0f766e';
    rowMonths[colCursor] = mb.name + ' ' + targetYear;
    for (var d = 1; d <= mb.days; d++) {
      rowDates[colCursor] = d;
      var dow = new Date(targetYear, mb.month - 1, d).getDay();
      var iso = targetYear + '-' + (mb.month < 10 ? '0' + mb.month : mb.month) + '-' + (d < 10 ? '0' + d : d);
      var hol = holidayMap[iso] || null;
      var isWknd = (dow === 0 || dow === 6);
      rowDays[colCursor] = DAY_NAMES_SHORT_ID[dow];
      rowMonthsBg[colCursor] = mBg;

      if (hol && hol.jenis === 'LIBUR_NASIONAL') {
        rowDatesBg[colCursor] = '#fee2e2';
        rowDatesFg[colCursor] = '#991b1b';
        rowDaysBg[colCursor] = '#fecaca';
        rowDaysFg[colCursor] = '#991b1b';
        rowDaysNotes[colCursor] = 'Libur Nasional: ' + hol.keterangan;
      } else if (hol && hol.jenis === 'CUTI_BERSAMA') {
        rowDatesBg[colCursor] = '#fef3c7';
        rowDatesFg[colCursor] = '#92400e';
        rowDaysBg[colCursor] = '#fde68a';
        rowDaysFg[colCursor] = '#92400e';
        rowDaysNotes[colCursor] = 'Cuti Bersama: ' + hol.keterangan;
      } else if (isWknd) {
        rowDatesBg[colCursor] = '#e2e8f0';
        rowDatesFg[colCursor] = '#64748b';
        rowDaysBg[colCursor] = '#f1f5f9';
        rowDaysFg[colCursor] = '#64748b';
        rowDaysNotes[colCursor] = (dow === 0 ? 'Hari Minggu (Libur)' : 'Hari Sabtu (Libur)');
      }

      colMeta.push({ month: mb.month, day: d, isOff: (isWknd || Boolean(hol)), hol: hol, isWknd: isWknd });
      colCursor++;
    }
  }

  var allRows = [rowTitle, rowMonths, rowDates, rowDays];
  var roomRowNums = [];
  var activityRowNums = [];
  var bodyBgRows = [];
  var hasExisting = existingValuesByKey && Object.keys(existingValuesByKey).length > 0;
  var isSecuritySheet = (template && String(template.jenis || '').toUpperCase().indexOf('KEAMANAN') >= 0);

  for (var gi = 0; gi < groups.length; gi++) {
    var grp = groups[gi];
    var rName = cleanStr(grp.ruangan || 'Umum');
    var kegList = grp.kegiatan || [];
    if (!rName || kegList.length === 0) continue;

    var roomRow = new Array(totalCols).fill('');
    roomRow[0] = rName;
    allRows.push(roomRow);
    roomRowNums.push(allRows.length); // 1-indexed
    bodyBgRows.push(new Array(totalCols).fill('#e0e7ff'));

    for (var ki = 0; ki < kegList.length; ki++) {
      var kText = cleanStr(kegList[ki]);
      if (!kText) continue;

      var actRow = new Array(totalCols).fill('');
      var actBg = new Array(totalCols).fill('#ffffff');
      actRow[0] = kText;

      var rKey = getAlphaOnly(rName) + '|' + getAlphaOnly(kText);
      var prevDaily = hasExisting ? existingValuesByKey[rKey] : null;

      for (var ci = 0; ci < colMeta.length; ci++) {
        var meta = colMeta[ci];
        var keyMD = meta.month + '_' + meta.day;
        var prevVal = prevDaily ? prevDaily[keyMD] : undefined;

        if (prevVal === true) {
          actRow[ci + 1] = true;
        } else if (prevVal === false) {
          actRow[ci + 1] = (!isSecuritySheet && meta.isOff) ? '' : false;
        } else if (prevVal === '-') {
          actRow[ci + 1] = '';
        } else {
          // Default: kosong ('') pada akhir pekan / libur nasional / cuti bersama untuk Kebersihan & Pelayanan
          actRow[ci + 1] = (!isSecuritySheet && meta.isOff) ? '' : false;
        }

        if (meta.hol && meta.hol.jenis === 'LIBUR_NASIONAL') {
          actBg[ci + 1] = '#fff1f2';
        } else if (meta.hol && meta.hol.jenis === 'CUTI_BERSAMA') {
          actBg[ci + 1] = '#fffbeb';
        } else if (meta.isWknd) {
          actBg[ci + 1] = '#f8fafc';
        }
      }

      allRows.push(actRow);
      activityRowNums.push(allRows.length); // 1-indexed
      bodyBgRows.push(actBg);
    }
  }

  var sh = ss.getSheetByName(targetSheetName);
  if (!sh) {
    sh = ss.insertSheet(targetSheetName);
  } else {
    sh.clear();
  }

  // Pastikan ukuran baris dan kolom mencukupi
  var maxRows = sh.getMaxRows();
  if (maxRows < allRows.length) {
    sh.insertRowsAfter(maxRows, allRows.length - maxRows);
  }
  var maxCols = sh.getMaxColumns();
  if (maxCols < totalCols) {
    sh.insertColumnsAfter(maxCols, totalCols - maxCols);
  }

  // Tulis seluruh data sekaligus (batch — cepat!)
  sh.getRange(1, 1, allRows.length, totalCols).setValues(allRows);

  // Format header & tampilan agar rapi di Google Sheets (batch calls)
  try {
    sh.getRange(1, 1, 1, Math.min(totalCols, 12)).setFontWeight('bold').setFontSize(12).setFontColor('#0f172a');
    sh.getRange(2, 1, 1, totalCols).setBackgrounds([rowMonthsBg]).setFontColor('#ffffff').setFontWeight('bold');
    sh.getRange(3, 1, 1, totalCols).setBackgrounds([rowDatesBg]).setFontColors([rowDatesFg]).setFontWeight('bold').setHorizontalAlignment('center');
    sh.getRange(4, 1, 1, totalCols).setBackgrounds([rowDaysBg]).setFontColors([rowDaysFg]).setFontWeight('bold').setHorizontalAlignment('center').setNotes([rowDaysNotes]);
    sh.getRange(3, 1, 2, 1).setHorizontalAlignment('left');

    for (var mbi = 0; mbi < monthBlocks.length; mbi++) {
      var blk = monthBlocks[mbi];
      sh.getRange(2, 2 + blk.startColOffset).setHorizontalAlignment('left');
    }

    if (bodyBgRows.length > 0) {
      sh.getRange(5, 1, bodyBgRows.length, totalCols).setBackgrounds(bodyBgRows);
    }

    // Format baris ruangan
    for (var rri = 0; rri < roomRowNums.length; rri++) {
      sh.getRange(roomRowNums[rri], 1, 1, Math.min(totalCols, 10)).setFontColor('#1e3a8a').setFontWeight('bold');
    }

    // Tambahkan checkbox native hanya pada sel boolean (bukan sel kosong akhir pekan / libur)
    if (activityRowNums.length > 0 && typeof SpreadsheetApp.newDataValidation === 'function') {
      var cbRule = SpreadsheetApp.newDataValidation().requireCheckbox().build();
      var startGrp = activityRowNums[0];
      var prevGrp = activityRowNums[0];
      for (var ai = 1; ai <= activityRowNums.length; ai++) {
        var cur = ai < activityRowNums.length ? activityRowNums[ai] : -1;
        if (cur !== prevGrp + 1) {
          var rowCount = prevGrp - startGrp + 1;
          for (var cRun = 0; cRun < colMeta.length; ) {
            if (!isSecuritySheet && colMeta[cRun].isOff) {
              cRun++;
              continue;
            }
            var runStart = cRun;
            while (cRun < colMeta.length && (isSecuritySheet || !colMeta[cRun].isOff)) {
              cRun++;
            }
            sh.getRange(startGrp, 2 + runStart, rowCount, cRun - runStart).setDataValidation(cbRule);
          }
          startGrp = cur;
        }
        prevGrp = cur;
      }
    }

    // Atur lebar kolom & freeze header + kolom uraian kegiatan
    sh.setColumnWidth(1, 360);
    if (typeof sh.setColumnWidths === 'function' && totalDateCols > 0) {
      sh.setColumnWidths(2, totalDateCols, 34);
    }
    sh.setFrozenRows(4);
    sh.setFrozenColumns(1);
  } catch (eFmt) {
    // Abaikan error formatting minor di mock / domain terbatas
  }

  return sh;
}

/**
 * Membangun sheet JadwalPiketSecurity_<Tahun> baru dari tahun sumber atau daftar petugas aktif
 */
function buildJadwalSecuritySheetForYear(ss, srcJadwal, targetSheetName, sourceYear, targetYear, bulanMulai, bulanSelesai, initMode, securityStaff) {
  var bMulai = Math.max(1, Math.min(12, Number(bulanMulai || 1)));
  var bSelesai = Math.max(bMulai, Math.min(12, Number(bulanSelesai || 12)));

  var monthBlocks = [];
  var totalDateCols = 0;
  for (var m = bMulai; m <= bSelesai; m++) {
    var days = new Date(targetYear, m, 0).getDate();
    monthBlocks.push({ month: m, name: MONTH_NAMES_ID[m].toUpperCase(), days: days, startColOffset: totalDateCols });
    totalDateCols += days;
  }

  var totalCols = 2 + totalDateCols; // Col 1: No, Col 2: Nama Petugas, Col 3..: Dates

  // Siapkan daftar petugas satpam
  var officers = [];
  if (securityStaff && securityStaff.length > 0) {
    officers = securityStaff.map(function(u) {
      return { namaPegawai: u.namaPegawai, username: u.username };
    });
  }

  // Ambil data jadwal sumber jika mode COPY_PATTERN
  var srcRaw = null;
  if (srcJadwal) {
    srcRaw = srcJadwal.getDataRange().getValues();
    if (officers.length === 0) {
      var gridSample = parseJadwalGrid(srcRaw, bMulai, sourceYear);
      var startR = (gridSample && gridSample.dataStartRow) ? gridSample.dataStartRow : 4;
      for (var sr = startR; sr < srcRaw.length; sr++) {
        var nameCandidate = cleanStr(srcRaw[sr][1] || srcRaw[sr][0] || '');
        if (nameCandidate && nameCandidate.length >= 3 && !/^(no|nama|jumlah|total|keterangan)$/i.test(nameCandidate)) {
          officers.push({ namaPegawai: nameCandidate, username: nameCandidate });
        }
      }
    }
  }

  var rowTitle = new Array(totalCols).fill('');
  rowTitle[0] = 'JADWAL PIKET SECURITY / KEAMANAN KANTOR - TAHUN ' + targetYear;

  var rowMonths = new Array(totalCols).fill('');
  rowMonths[0] = 'NO';
  rowMonths[1] = 'NAMA PETUGAS';

  var rowDates = new Array(totalCols).fill('');
  rowDates[0] = '';
  rowDates[1] = 'TANGGAL';

  var rowDays = new Array(totalCols).fill('');
  rowDays[0] = '';
  rowDays[1] = 'HARI';

  var holidayMap = (typeof getHariLiburMap === 'function') ? getHariLiburMap(ss, targetYear) : {};
  var rowMonthsBg = new Array(totalCols).fill('#b45309');
  var rowDatesBg = new Array(totalCols).fill('#fef3c7');
  var rowDatesFg = new Array(totalCols).fill('#92400e');
  var rowDaysBg = new Array(totalCols).fill('#fffbeb');
  var rowDaysFg = new Array(totalCols).fill('#78350f');
  var rowDaysNotes = new Array(totalCols).fill('');

  var colCursor = 2;
  for (var bi = 0; bi < monthBlocks.length; bi++) {
    var mb = monthBlocks[bi];
    var mBg = (bi % 2 === 0) ? '#b45309' : '#92400e';
    rowMonths[colCursor] = mb.name + ' ' + targetYear;
    for (var d = 1; d <= mb.days; d++) {
      rowDates[colCursor] = d;
      var dow = new Date(targetYear, mb.month - 1, d).getDay();
      var iso = targetYear + '-' + (mb.month < 10 ? '0' + mb.month : mb.month) + '-' + (d < 10 ? '0' + d : d);
      var hol = holidayMap[iso] || null;
      rowDays[colCursor] = DAY_NAMES_SHORT_ID[dow];
      rowMonthsBg[colCursor] = mBg;
      if (hol && hol.jenis === 'LIBUR_NASIONAL') {
        rowDatesBg[colCursor] = '#fee2e2';
        rowDatesFg[colCursor] = '#991b1b';
        rowDaysBg[colCursor] = '#fecaca';
        rowDaysFg[colCursor] = '#991b1b';
        rowDaysNotes[colCursor] = 'Libur Nasional: ' + hol.keterangan + ' (Satpam tetap sesuai shift)';
      } else if (hol && hol.jenis === 'CUTI_BERSAMA') {
        rowDatesBg[colCursor] = '#fed7aa';
        rowDatesFg[colCursor] = '#9a3412';
        rowDaysBg[colCursor] = '#ffedd5';
        rowDaysFg[colCursor] = '#9a3412';
        rowDaysNotes[colCursor] = 'Cuti Bersama: ' + hol.keterangan + ' (Satpam tetap sesuai shift)';
      } else if (dow === 0 || dow === 6) {
        rowDatesBg[colCursor] = '#e2e8f0';
        rowDatesFg[colCursor] = '#475569';
        rowDaysBg[colCursor] = '#f1f5f9';
        rowDaysFg[colCursor] = '#475569';
      }
      colCursor++;
    }
  }

  var allRows = [rowTitle, rowMonths, rowDates, rowDays];

  // Siapkan peta pola sumber per bulan jika COPY_PATTERN
  var srcGridByMonth = {};
  if (initMode === 'COPY_PATTERN' && srcRaw) {
    for (var mbp = 0; mbp < monthBlocks.length; mbp++) {
      var mNum = monthBlocks[mbp].month;
      srcGridByMonth[mNum] = parseJadwalGrid(srcRaw, mNum, sourceYear);
    }
  }

  for (var oi = 0; oi < officers.length; oi++) {
    var off = officers[oi];
    var row = new Array(totalCols).fill('O');
    row[0] = oi + 1;
    row[1] = off.namaPegawai;

    if (initMode === 'COPY_PATTERN' && srcRaw) {
      var empRowIdx = findEmployeeRowInJadwal(srcRaw, { username: off.username, namaPegawai: off.namaPegawai }, 0);
      if (empRowIdx !== -1) {
        var cPos = 2;
        for (var mbi2 = 0; mbi2 < monthBlocks.length; mbi2++) {
          var blk2 = monthBlocks[mbi2];
          var sGrid = srcGridByMonth[blk2.month];
          var sMap = {};
          if (sGrid && sGrid.schedCols) {
            for (var sci = 0; sci < sGrid.schedCols.length; sci++) {
              sMap[sGrid.schedCols[sci].tanggal] = sGrid.schedCols[sci].colIdx;
            }
          }
          for (var dv = 1; dv <= blk2.days; dv++) {
            if (sMap[dv] !== undefined) {
              var rawK = String(srcRaw[empRowIdx][sMap[dv]] || 'O').trim().toUpperCase();
              if (rawK === 'P' || rawK.indexOf('PAGI') >= 0 || rawK === '1') row[cPos] = 'P';
              else if (rawK === 'S' || rawK.indexOf('SORE') >= 0 || rawK.indexOf('SIANG') >= 0 || rawK === '2') row[cPos] = 'S';
              else if (rawK === 'M' || rawK.indexOf('MALAM') >= 0 || rawK === '3') row[cPos] = 'M';
              else row[cPos] = 'O';
            }
            cPos++;
          }
        }
      }
    }

    allRows.push(row);
  }

  var sh = ss.getSheetByName(targetSheetName);
  if (!sh) {
    sh = ss.insertSheet(targetSheetName);
  } else {
    sh.clear();
  }

  var maxRows = sh.getMaxRows();
  if (maxRows < allRows.length) sh.insertRowsAfter(maxRows, allRows.length - maxRows);
  var maxCols = sh.getMaxColumns();
  if (maxCols < totalCols) sh.insertColumnsAfter(maxCols, totalCols - maxCols);

  sh.getRange(1, 1, allRows.length, totalCols).setValues(allRows);

  try {
    sh.getRange(1, 1, 1, Math.min(totalCols, 10)).setFontWeight('bold').setFontSize(12).setFontColor('#0f172a');
    sh.getRange(2, 1, 1, totalCols).setBackgrounds([rowMonthsBg]).setFontColor('#ffffff').setFontWeight('bold');
    sh.getRange(3, 1, 1, totalCols).setBackgrounds([rowDatesBg]).setFontColors([rowDatesFg]).setFontWeight('bold').setHorizontalAlignment('center');
    sh.getRange(4, 1, 1, totalCols).setBackgrounds([rowDaysBg]).setFontColors([rowDaysFg]).setFontWeight('bold').setHorizontalAlignment('center').setNotes([rowDaysNotes]);

    sh.setColumnWidth(1, 44);
    sh.setColumnWidth(2, 220);
    if (typeof sh.setColumnWidths === 'function' && totalDateCols > 0) {
      sh.setColumnWidths(3, totalDateCols, 32);
    }
    sh.setFrozenRows(4);
    sh.setFrozenColumns(2);
  } catch (eFmt) {}

  return sh;
}

/**
 * Membaca nilai checkbox existing dari sheet target (format key: ruanganAlpha|kegiatanAlpha -> { 'month_day': true })
 */
function readExistingCheckboxMap(sheet, targetYear) {
  var existing = {};
  if (!sheet) return existing;
  for (var m = 1; m <= 12; m++) {
    try {
      var parsed = readSheetMonitoring(sheet, m, targetYear);
      if (parsed && parsed.items) {
        for (var i = 0; i < parsed.items.length; i++) {
          var it = parsed.items[i];
          var rKey = getAlphaOnly(it.ruangan) + '|' + getAlphaOnly(it.kegiatan);
          if (!existing[rKey]) existing[rKey] = {};
          var ds = it.dailyStatus || {};
          for (var dKey in ds) {
            if (ds[dKey] === '1' || ds[dKey] === 1 || ds[dKey] === true) {
              existing[rKey][m + '_' + dKey] = true;
            } else if (ds[dKey] === '0' || ds[dKey] === 0 || ds[dKey] === false) {
              existing[rKey][m + '_' + dKey] = false;
            } else if (ds[dKey] === '-') {
              existing[rKey][m + '_' + dKey] = '-';
            }
          }
        }
      }
    } catch (e) {}
  }
  return existing;
}

/**
 * Membuat & mereplikasi konfigurasi tahun kegiatan baru dari tahun sebelumnya (Khusus Admin)
 * TIDAK PERNAH mengubah atau menghapus data tahun 2026 atau tahun sumber!
 */
function createAndCloneTahunKegiatan(token, payload) {
  try {
    var session = getSessionUser(token);
    if (!session) return { success: false, message: 'Sesi telah berakhir. Silakan login kembali.' };
    if (!isAdminSession(session)) {
      return { success: false, message: 'Akses ditolak. Hanya Admin yang dapat membuat dan mereplikasi tahun kegiatan baru.' };
    }

    var p = payload || {};
    var baseYear = getBaseLegacyYear();
    var targetYear = Number(p.targetYear || p.tahunTarget || 0);
    var sourceYear = Number(p.sourceYear || p.tahunSumber || baseYear);
    var bulanMulai = Math.max(1, Math.min(12, Number(p.bulanMulai || 1)));
    var bulanSelesai = Math.max(bulanMulai, Math.min(12, Number(p.bulanSelesai || 12)));
    var rawStatus = String(p.status || TAHUN_STATUS.PERSIAPAN).trim().toUpperCase();
    var status = (rawStatus === TAHUN_STATUS.AKTIF || rawStatus === TAHUN_STATUS.PERSIAPAN) ? rawStatus : TAHUN_STATUS.PERSIAPAN;
    var keterangan = cleanStr(p.keterangan || ('Konfigurasi tahun ' + targetYear + ' disalin dari ' + sourceYear));
    var cloneEmployeeSheets = (p.cloneEmployeeSheets !== false);
    var cloneSecuritySchedule = (p.cloneSecuritySchedule !== false);
    var securityInitMode = (String(p.securityInitMode || 'EMPTY').toUpperCase() === 'COPY_PATTERN') ? 'COPY_PATTERN' : 'EMPTY';
    var selectedEmployees = Array.isArray(p.selectedEmployees) && p.selectedEmployees.length > 0
      ? p.selectedEmployees.map(function(u) { return String(u).toLowerCase().trim(); })
      : null;

    if (!targetYear || targetYear < 2020 || targetYear > 2100) {
      return { success: false, message: 'Tahun target tidak valid. Masukkan tahun antara 2020 hingga 2100.' };
    }
    if (targetYear === baseYear) {
      return { success: false, message: 'Tahun dasar ' + baseYear + ' dilindungi dan tidak dapat ditimpa oleh proses replikasi.' };
    }
    if (targetYear === sourceYear) {
      return { success: false, message: 'Tahun target dan tahun sumber tidak boleh sama.' };
    }

    var ss = getDb();
    if (!ss) return { success: false, message: 'Koneksi spreadsheet gagal.' };

    var lockCtx = acquireScriptLockSafe(25000);
    if (!lockCtx.acquired) {
      return { success: false, message: 'Server sedang sibuk memproses permintaan lain. Silakan coba kembali.' };
    }

    var createdSheets = [];
    var skippedSheets = [];
    var warnings = [];

    try {
      // 1. Catat / perbarui metadata di sheet TahunKegiatan
      var shTahun = setupTahunKegiatanSheet(ss);
      var tValues = shTahun.getDataRange().getValues();
      var existingRowIdx = -1;
      for (var r = 1; r < tValues.length; r++) {
        if (Number(tValues[r][0] || 0) === targetYear) {
          existingRowIdx = r + 1;
          break;
        }
      }
      var nowIso = new Date().toISOString();
      var actor = session.namaPegawai || session.username || 'Admin';

      if (existingRowIdx > 0) {
        shTahun.getRange(existingRowIdx, 2, 1, 5).setValues([[status, sourceYear, bulanMulai, bulanSelesai, keterangan]]);
        shTahun.getRange(existingRowIdx, 9, 1, 2).setValues([[nowIso, actor]]);
      } else {
        shTahun.appendRow([targetYear, status, sourceYear, bulanMulai, bulanSelesai, keterangan, nowIso, actor, nowIso, actor]);
      }

      // 2. Replikasi struktur checklist pegawai (Kebersihan & Pelayanan, + sheet personal keamanan jika ada)
      var allUsers = getAllUsersList(ss);
      var staffUsers = allUsers.filter(function(u) { return !isManagementUser(u); });
      var securityStaff = staffUsers.filter(function(u) { return u.unit === 'Keamanan'; });

      resetMemoryCache(); // Pastikan cache sheet daftar terbaru

      if (cloneEmployeeSheets) {
        for (var i = 0; i < staffUsers.length; i++) {
          var emp = staffUsers[i];
          if (selectedEmployees && selectedEmployees.indexOf(String(emp.username || '').toLowerCase()) === -1) {
            continue;
          }

          var srcEmpSheet = findEmployeeSheet(ss, emp.namaSheet, emp.namaPegawai, emp.username, sourceYear);
          var template = null;
          if (srcEmpSheet) {
            template = extractTemplateStructureFromSheet(srcEmpSheet, sourceYear);
          } else if (emp.unit !== 'Keamanan') {
            // Untuk pegawai baru yang belum memiliki sheet pada tahun sumber, gunakan template dari rekan 1 unit
            var peerEmp = staffUsers.find(function(p) {
              return p.unit === emp.unit && p.username !== emp.username && findEmployeeSheet(ss, p.namaSheet, p.namaPegawai, p.username, sourceYear);
            });
            if (peerEmp) {
              var peerSh = findEmployeeSheet(ss, peerEmp.namaSheet, peerEmp.namaPegawai, peerEmp.username, sourceYear);
              template = extractTemplateStructureFromSheet(peerSh, sourceYear);
            } else {
              template = {
                jenis: emp.unit || 'Kebersihan',
                titleText: '',
                groups: [{ ruangan: 'Area Umum', kegiatan: ['Kegiatan operasional harian'] }]
              };
            }
          } else {
            continue;
          }

          var baseEmpName = getBaseSheetName(emp.namaSheet || (srcEmpSheet ? srcEmpSheet.getName() : emp.username));
          var targetEmpSheetName = getTargetSheetNameForYear(baseEmpName, targetYear);

          if (ss.getSheetByName(targetEmpSheetName)) {
            skippedSheets.push(targetEmpSheetName + ' (sudah ada, tidak ditimpa)');
            continue;
          }

          if (!template || !template.groups || template.groups.length === 0) {
            warnings.push('Struktur kegiatan ' + emp.namaPegawai + ' pada tahun ' + sourceYear + ' kosong atau tidak terbaca.');
            continue;
          }

          buildMonitoringSheetForYear(ss, targetEmpSheetName, targetYear, bulanMulai, bulanSelesai, template, null);
          createdSheets.push(targetEmpSheetName);
        }
      }

      // 3. Replikasi jadwal piket security
      if (cloneSecuritySchedule) {
        var targetJadwalName = getTargetJadwalSheetNameForYear(targetYear);
        if (ss.getSheetByName(targetJadwalName)) {
          skippedSheets.push(targetJadwalName + ' (sudah ada, tidak ditimpa)');
        } else {
          var srcJadwal = findJadwalSheet(ss, sourceYear);
          buildJadwalSecuritySheetForYear(
            ss,
            srcJadwal,
            targetJadwalName,
            sourceYear,
            targetYear,
            bulanMulai,
            bulanSelesai,
            securityInitMode,
            securityStaff
          );
          createdSheets.push(targetJadwalName);
        }
      }

      SpreadsheetApp.flush();
    } finally {
      releaseScriptLockSafe(lockCtx);
    }

    invalidateTahunCaches(targetYear);

    var summaryMsg = 'Tahun kegiatan ' + targetYear + ' berhasil disiapkan dari tahun ' + sourceYear + '. ' +
      createdSheets.length + ' sheet baru dibuat' +
      (skippedSheets.length > 0 ? ', ' + skippedSheets.length + ' sheet sudah ada (dipertahankan).' : '.');

    return {
      success: true,
      message: summaryMsg,
      data: {
        targetYear: targetYear,
        sourceYear: sourceYear,
        status: status,
        bulanMulai: bulanMulai,
        bulanSelesai: bulanSelesai,
        createdSheets: createdSheets,
        skippedSheets: skippedSheets,
        warnings: warnings
      }
    };
  } catch (err) {
    return { success: false, message: 'Gagal membuat tahun kegiatan: ' + err.message };
  }
}

/**
 * Mengubah status / periode aktif / keterangan tahun kegiatan (Khusus Admin)
 */
function updateTahunKegiatanConfig(token, payload) {
  try {
    var session = getSessionUser(token);
    if (!session) return { success: false, message: 'Sesi telah berakhir. Silakan login kembali.' };
    if (!isAdminSession(session)) {
      return { success: false, message: 'Akses ditolak. Hanya Admin yang dapat mengubah konfigurasi tahun kegiatan.' };
    }

    var p = payload || {};
    var targetYear = Number(p.tahun || p.targetYear || 0);
    if (!targetYear || targetYear < 2020 || targetYear > 2100) {
      return { success: false, message: 'Tahun tidak valid.' };
    }

    var rawStatus = String(p.status || TAHUN_STATUS.AKTIF).trim().toUpperCase();
    if ([TAHUN_STATUS.AKTIF, TAHUN_STATUS.PERSIAPAN, TAHUN_STATUS.ARSIP].indexOf(rawStatus) === -1) {
      return { success: false, message: 'Status tidak valid. Pilihan: AKTIF, PERSIAPAN, atau ARSIP.' };
    }

    var bulanMulai = Math.max(1, Math.min(12, Number(p.bulanMulai || 1)));
    var bulanSelesai = Math.max(bulanMulai, Math.min(12, Number(p.bulanSelesai || 12)));
    var keterangan = cleanStr(p.keterangan !== undefined ? p.keterangan : '');

    var ss = getDb();
    if (!ss) return { success: false, message: 'Koneksi spreadsheet gagal.' };

    var lockCtx = acquireScriptLockSafe(15000);
    if (!lockCtx.acquired) {
      return { success: false, message: 'Server sedang sibuk. Silakan coba kembali.' };
    }

    try {
      var sh = setupTahunKegiatanSheet(ss);
      var values = sh.getDataRange().getValues();
      var rowIdx = -1;
      for (var r = 1; r < values.length; r++) {
        if (Number(values[r][0] || 0) === targetYear) {
          rowIdx = r + 1;
          break;
        }
      }
      var nowIso = new Date().toISOString();
      var actor = session.namaPegawai || session.username || 'Admin';

      if (rowIdx > 0) {
        sh.getRange(rowIdx, 2).setValue(rawStatus);
        sh.getRange(rowIdx, 4, 1, 3).setValues([[bulanMulai, bulanSelesai, keterangan]]);
        sh.getRange(rowIdx, 9, 1, 2).setValues([[nowIso, actor]]);
      } else {
        sh.appendRow([targetYear, rawStatus, '', bulanMulai, bulanSelesai, keterangan, nowIso, actor, nowIso, actor]);
      }

      SpreadsheetApp.flush();
    } finally {
      releaseScriptLockSafe(lockCtx);
    }

    invalidateTahunCaches(targetYear);

    return {
      success: true,
      message: 'Konfigurasi tahun ' + targetYear + ' berhasil diperbarui (Status: ' + rawStatus + ').'
    };
  } catch (err) {
    return { success: false, message: 'Gagal memperbarui konfigurasi tahun: ' + err.message };
  }
}

/**
 * Mengambil daftar ruangan & kegiatan pegawai pada tahun tertentu untuk disesuaikan oleh Admin
 */
function getYearTemplateConfig(token, year, employeeUsername) {
  try {
    var session = getSessionUser(token);
    if (!session) return { success: false, message: 'Sesi telah berakhir. Silakan login kembali.' };
    if (!isAdminSession(session)) {
      return { success: false, message: 'Akses ditolak. Hanya Admin yang dapat mengakses konfigurasi kegiatan per tahun.' };
    }

    var targetYear = Number(year || 0);
    if (!targetYear || targetYear < 2020 || targetYear > 2100) {
      return { success: false, message: 'Tahun tidak valid.' };
    }

    var ss = getDb();
    if (!ss) return { success: false, message: 'Koneksi spreadsheet gagal.' };

    var allUsers = getAllUsersList(ss);
    var staffUsers = allUsers.filter(function(u) { return !isManagementUser(u); });

    var empList = staffUsers.map(function(u) {
      var sh = findEmployeeSheet(ss, u.namaSheet, u.namaPegawai, u.username, targetYear);
      return {
        username: u.username,
        namaPegawai: u.namaPegawai,
        unit: u.unit,
        hasSheet: Boolean(sh),
        sheetName: sh ? sh.getName() : getTargetSheetNameForYear(u.namaSheet || u.username, targetYear)
      };
    });

    var targetEmp = null;
    if (employeeUsername) {
      targetEmp = staffUsers.find(function(u) {
        return String(u.username || '').toLowerCase() === String(employeeUsername).toLowerCase() ||
               String(u.namaPegawai || '').toLowerCase() === String(employeeUsername).toLowerCase();
      });
    }
    if (!targetEmp) {
      targetEmp = staffUsers.find(function(u) { return u.unit !== 'Keamanan'; }) || staffUsers[0] || null;
    }

    var cfg = getTahunConfig(ss, targetYear);
    var isReadOnly = (targetYear === getBaseLegacyYear()) || (cfg && cfg.status === TAHUN_STATUS.ARSIP);

    var template = { jenis: 'Kebersihan', titleText: '', groups: [] };
    var sheetExists = false;
    var sheetName = '';

    if (targetEmp) {
      var empSh = findEmployeeSheet(ss, targetEmp.namaSheet, targetEmp.namaPegawai, targetEmp.username, targetYear);
      if (empSh) {
        sheetExists = true;
        sheetName = empSh.getName();
        template = extractTemplateStructureFromSheet(empSh, targetYear);
      } else {
        sheetName = getTargetSheetNameForYear(targetEmp.namaSheet || targetEmp.username, targetYear);
        template.jenis = targetEmp.unit || 'Kebersihan';
      }
    }

    return {
      success: true,
      data: {
        tahun: targetYear,
        status: cfg ? cfg.status : TAHUN_STATUS.PERSIAPAN,
        bulanMulai: cfg ? cfg.bulanMulai : 1,
        bulanSelesai: cfg ? cfg.bulanSelesai : 12,
        isReadOnly: Boolean(isReadOnly),
        isLegacyBase: (targetYear === getBaseLegacyYear()),
        employees: empList,
        selectedEmployee: targetEmp ? {
          username: targetEmp.username,
          namaPegawai: targetEmp.namaPegawai,
          unit: targetEmp.unit
        } : null,
        sheetExists: sheetExists,
        sheetName: sheetName,
        template: template
      }
    };
  } catch (err) {
    return { success: false, message: 'Gagal memuat struktur kegiatan: ' + err.message };
  }
}

/**
 * Menyimpan perubahan daftar ruangan & kegiatan pegawai untuk tahun dinamis (>= 2027)
 * Menjaga data tahun 2026 & tahun ARSIP agar tidak pernah terubah.
 */
function saveYearTemplateConfig(token, payload) {
  try {
    var session = getSessionUser(token);
    if (!session) return { success: false, message: 'Sesi telah berakhir. Silakan login kembali.' };
    if (!isAdminSession(session)) {
      return { success: false, message: 'Akses ditolak. Hanya Admin yang dapat mengubah struktur kegiatan per tahun.' };
    }

    var p = payload || {};
    var targetYear = Number(p.tahun || p.targetYear || 0);
    var employeeUsername = cleanStr(p.username || p.employeeUsername || '');
    var rawGroups = Array.isArray(p.groups) ? p.groups : [];

    if (!targetYear || targetYear < 2020 || targetYear > 2100) {
      return { success: false, message: 'Tahun tidak valid.' };
    }
    if (targetYear === getBaseLegacyYear()) {
      return { success: false, message: 'Struktur sheet tahun dasar 2026 dilindungi dan tidak dapat diubah dari menu ini.' };
    }

    var ss = getDb();
    if (!ss) return { success: false, message: 'Koneksi spreadsheet gagal.' };

    var cfg = getTahunConfig(ss, targetYear);
    if (cfg && cfg.status === TAHUN_STATUS.ARSIP) {
      return { success: false, message: 'Tahun ' + targetYear + ' berstatus ARSIP (hanya baca).' };
    }

    var allUsers = getAllUsersList(ss);
    var targetEmp = allUsers.find(function(u) {
      return String(u.username || '').toLowerCase() === employeeUsername.toLowerCase() ||
             String(u.namaPegawai || '').toLowerCase() === employeeUsername.toLowerCase();
    });
    if (!targetEmp) {
      return { success: false, message: 'Pegawai "' + employeeUsername + '" tidak ditemukan.' };
    }

    var cleanGroups = [];
    for (var gi = 0; gi < rawGroups.length; gi++) {
      var g = rawGroups[gi];
      var rName = cleanStr(g && g.ruangan || '');
      var kegs = Array.isArray(g && g.kegiatan) ? g.kegiatan.map(cleanStr).filter(Boolean) : [];
      if (rName && kegs.length > 0) {
        cleanGroups.push({ ruangan: rName, kegiatan: kegs });
      }
    }
    if (cleanGroups.length === 0) {
      return { success: false, message: 'Minimal harus terdapat 1 ruangan dan 1 kegiatan.' };
    }

    var baseSheetName = getBaseSheetName(targetEmp.namaSheet || targetEmp.username);
    var targetSheetName = getTargetSheetNameForYear(baseSheetName, targetYear);
    var bulanMulai = cfg ? cfg.bulanMulai : 1;
    var bulanSelesai = cfg ? cfg.bulanSelesai : 12;

    var lockCtx = acquireScriptLockSafe(20000);
    if (!lockCtx.acquired) {
      return { success: false, message: 'Server sedang sibuk. Silakan coba kembali.' };
    }

    var sheetNameToWrite = '';
    try {
      var existingSheet = findEmployeeSheet(ss, targetEmp.namaSheet, targetEmp.namaPegawai, targetEmp.username, targetYear);
      sheetNameToWrite = existingSheet ? existingSheet.getName() : targetSheetName;
      // Pastikan membaca nilai checkbox terbaru dari spreadsheet (bukan cache lama)
      if (existingSheet) {
        invalidateTahunCaches(targetYear, [sheetNameToWrite]);
      }
      var preserved = existingSheet ? readExistingCheckboxMap(existingSheet, targetYear) : null;

      buildMonitoringSheetForYear(
        ss,
        sheetNameToWrite,
        targetYear,
        bulanMulai,
        bulanSelesai,
        { jenis: cleanStr(p.jenis || targetEmp.unit || 'Kebersihan'), groups: cleanGroups },
        preserved
      );

      SpreadsheetApp.flush();
    } finally {
      releaseScriptLockSafe(lockCtx);
    }

    invalidateTahunCaches(targetYear, [sheetNameToWrite]);

    return {
      success: true,
      message: 'Konfigurasi kegiatan ' + targetEmp.namaPegawai + ' untuk tahun ' + targetYear + ' berhasil disimpan (' + cleanGroups.length + ' ruangan).'
    };
  } catch (err) {
    return { success: false, message: 'Gagal menyimpan konfigurasi kegiatan: ' + err.message };
  }
}

/**
 * Menyalin / melengkapi 1 sheet pegawai yang belum ada di tahun target (Khusus Admin)
 */
function cloneSingleEmployeeSheet(token, payload) {
  try {
    var session = getSessionUser(token);
    if (!session) return { success: false, message: 'Sesi telah berakhir. Silakan login kembali.' };
    if (!isAdminSession(session)) {
      return { success: false, message: 'Akses ditolak. Hanya Admin yang dapat menyalin sheet pegawai.' };
    }

    var p = payload || {};
    var targetYear = Number(p.targetYear || p.tahunTarget || 0);
    var sourceYear = Number(p.sourceYear || p.tahunSumber || getBaseLegacyYear());
    var username = cleanStr(p.username || '');

    if (!targetYear || targetYear === getBaseLegacyYear()) {
      return { success: false, message: 'Tahun target tidak valid atau dilindungi.' };
    }
    var ss = getDb();
    if (!ss) return { success: false, message: 'Koneksi spreadsheet gagal.' };

    var allUsers = getAllUsersList(ss);
    var emp = allUsers.find(function(u) { return String(u.username || '').toLowerCase() === username.toLowerCase(); });
    if (!emp) return { success: false, message: 'Pegawai tidak ditemukan.' };

    var srcSheet = findEmployeeSheet(ss, emp.namaSheet, emp.namaPegawai, emp.username, sourceYear);
    if (!srcSheet) return { success: false, message: 'Sheet sumber untuk ' + emp.namaPegawai + ' pada tahun ' + sourceYear + ' tidak ditemukan.' };

    var targetSheetName = getTargetSheetNameForYear(getBaseSheetName(emp.namaSheet || srcSheet.getName()), targetYear);
    if (ss.getSheetByName(targetSheetName)) {
      return { success: false, message: 'Sheet "' + targetSheetName + '" sudah ada. Gunakan menu Sesuaikan Kegiatan untuk mengubah isinya.' };
    }

    var cfg = getTahunConfig(ss, targetYear);
    var bMulai = cfg ? cfg.bulanMulai : 1;
    var bSelesai = cfg ? cfg.bulanSelesai : 12;

    var lockCtx = acquireScriptLockSafe(20000);
    if (!lockCtx.acquired) {
      return { success: false, message: 'Server sedang sibuk. Silakan coba kembali.' };
    }
    try {
      var template = extractTemplateStructureFromSheet(srcSheet, sourceYear);
      buildMonitoringSheetForYear(ss, targetSheetName, targetYear, bMulai, bSelesai, template, null);
      SpreadsheetApp.flush();
    } finally {
      releaseScriptLockSafe(lockCtx);
    }

    invalidateTahunCaches(targetYear, [targetSheetName]);
    return {
      success: true,
      message: 'Sheet "' + targetSheetName + '" berhasil dibuat dari tahun ' + sourceYear + '.'
    };
  } catch (err) {
    return { success: false, message: 'Gagal menyalin sheet pegawai: ' + err.message };
  }
}


/* ========================================================================
 * MODUL HARI LIBUR NASIONAL & CUTI BERSAMA (DINAMIS LINTAS TAHUN)
 * Sheet: HariLibur (Tahun | Tanggal YYYY-MM-DD | Jenis | Keterangan | ...)
 * ======================================================================== */

function setupHariLiburSheet(ss) {
  if (!ss) ss = getDb();
  if (!ss) return null;

  var sheetName = (typeof SHEET_NAMES !== 'undefined' && SHEET_NAMES.HARI_LIBUR) ? SHEET_NAMES.HARI_LIBUR : 'HariLibur';
  var sh = findSheet(ss, sheetName);
  if (!sh) {
    sh = ss.insertSheet(sheetName);
    var headers = ['Tahun', 'Tanggal', 'Jenis', 'Keterangan', 'TanggalUpdate', 'DiupdateOleh'];
    sh.appendRow(headers);
    sh.getRange(1, 1, 1, headers.length)
      .setBackground('#be123c')
      .setFontColor('#ffffff')
      .setFontWeight('bold');
    sh.setFrozenRows(1);

    // Seed awal resmi tahun 2027 (tidak membatasi tahun lain — Admin bebas menambah 2028, 2029, dst.)
    var seed = (typeof SEED_HARI_LIBUR_2027 !== 'undefined' && Array.isArray(SEED_HARI_LIBUR_2027)) ? SEED_HARI_LIBUR_2027 : [];
    if (seed.length > 0) {
      var nowIso = new Date().toISOString();
      var rows = seed.map(function(h) {
        return [h.tahun, h.tanggal, h.jenis, h.keterangan, nowIso, 'System'];
      });
      sh.getRange(2, 1, rows.length, 6).setValues(rows);
      sh.getRange(2, 2, rows.length, 1).setNumberFormat('@');
    }
    resetMemoryCache();
  }
  return sh;
}

function normalizeHolidayDateIso(raw) {
  if (!raw) return '';
  if (raw instanceof Date && !isNaN(raw.getTime())) {
    var y = raw.getFullYear();
    var m = raw.getMonth() + 1;
    var d = raw.getDate();
    return y + '-' + (m < 10 ? '0' + m : m) + '-' + (d < 10 ? '0' + d : d);
  }
  var s = String(raw).trim();
  var mIso = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (mIso) {
    return mIso[1] + '-' + String(Number(mIso[2])).padStart(2, '0') + '-' + String(Number(mIso[3])).padStart(2, '0');
  }
  var mId = s.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})$/);
  if (mId) {
    return mId[3] + '-' + String(Number(mId[2])).padStart(2, '0') + '-' + String(Number(mId[1])).padStart(2, '0');
  }
  return '';
}

function getHariLiburMap(ss, year) {
  var yr = year ? Number(year) : 0;
  var memKey = yr ? String(yr) : 'ALL';
  if (typeof _cachedHariLiburByYear !== 'undefined' && _cachedHariLiburByYear && _cachedHariLiburByYear[memKey]) {
    return _cachedHariLiburByYear[memKey];
  }

  var cacheKey = 'cache_hari_libur_' + memKey;
  var cached = getScriptCacheData(cacheKey);
  if (cached && typeof cached === 'object') {
    if (typeof _cachedHariLiburByYear !== 'undefined' && _cachedHariLiburByYear) _cachedHariLiburByYear[memKey] = cached;
    return cached;
  }

  var map = {};
  if (!ss) ss = getDb();
  if (ss) {
    var sheetName = (typeof SHEET_NAMES !== 'undefined' && SHEET_NAMES.HARI_LIBUR) ? SHEET_NAMES.HARI_LIBUR : 'HariLibur';
    var sh = findSheet(ss, sheetName);
    if (sh && sh.getLastRow() >= 2) {
      var values = sh.getDataRange().getValues();
      for (var r = 1; r < values.length; r++) {
        var row = values[r];
        var iso = normalizeHolidayDateIso(row[1]);
        if (!iso) continue;
        var rowYr = Number(row[0] || iso.substring(0, 4));
        if (yr && rowYr !== yr) continue;
        var jenisRaw = String(row[2] || 'LIBUR_NASIONAL').trim().toUpperCase();
        var jenis = (jenisRaw.indexOf('CUTI') >= 0) ? 'CUTI_BERSAMA' : 'LIBUR_NASIONAL';
        var parts = iso.split('-');
        map[iso] = {
          rowIndex: r + 1,
          tahun: rowYr,
          tanggal: iso,
          bulan: Number(parts[1]),
          hari: Number(parts[2]),
          jenis: jenis,
          keterangan: cleanStr(row[3] || (jenis === 'CUTI_BERSAMA' ? 'Cuti Bersama' : 'Hari Libur Nasional')),
          tanggalUpdate: row[4] ? String(row[4]) : '',
          diupdateOleh: cleanStr(row[5] || '')
        };
      }
    } else if (yr === 2027 && typeof SEED_HARI_LIBUR_2027 !== 'undefined' && Array.isArray(SEED_HARI_LIBUR_2027)) {
      // Fallback baca seed 2027 bila sheet HariLibur belum diinisialisasi di spreadsheet
      for (var si = 0; si < SEED_HARI_LIBUR_2027.length; si++) {
        var s = SEED_HARI_LIBUR_2027[si];
        var sp = s.tanggal.split('-');
        map[s.tanggal] = {
          rowIndex: -1,
          tahun: 2027,
          tanggal: s.tanggal,
          bulan: Number(sp[1]),
          hari: Number(sp[2]),
          jenis: s.jenis,
          keterangan: s.keterangan,
          tanggalUpdate: '',
          diupdateOleh: 'Seed'
        };
      }
    }
  }

  if (typeof _cachedHariLiburByYear !== 'undefined' && _cachedHariLiburByYear) _cachedHariLiburByYear[memKey] = map;
  putScriptCacheData(cacheKey, map, 180);
  return map;
}

function getHariLiburByMonthMap(ss, year, month) {
  var yr = Number(year || 0);
  var mo = Number(month || 0);
  var out = {};
  if (!yr || !mo) return out;
  var fullMap = getHariLiburMap(ss, yr);
  for (var iso in fullMap) {
    var h = fullMap[iso];
    if (h.bulan === mo) {
      out[h.hari] = {
        tanggal: h.tanggal,
        jenis: h.jenis,
        keterangan: h.keterangan
      };
    }
  }
  return out;
}

function invalidateHariLiburCaches(year) {
  if (typeof _cachedHariLiburByYear !== 'undefined') _cachedHariLiburByYear = {};
  clearScriptCacheKeys(['cache_hari_libur_ALL', year ? ('cache_hari_libur_' + year) : null]);
  invalidateTahunCaches(year);
}

/**
 * Mengambil daftar Hari Libur Nasional & Cuti Bersama untuk tahun tertentu
 */
function getHariLiburList(token, year) {
  try {
    var session = getSessionUser(token);
    if (!session) return { success: false, message: 'Sesi telah berakhir. Silakan login kembali.' };

    var targetYear = Number(year || new Date().getFullYear());
    var ss = getDb();
    var map = getHariLiburMap(ss, targetYear);
    var items = Object.keys(map).sort().map(function(k) { return map[k]; });
    return {
      success: true,
      data: {
        tahun: targetYear,
        items: items,
        totalLiburNasional: items.filter(function(i) { return i.jenis === 'LIBUR_NASIONAL'; }).length,
        totalCutiBersama: items.filter(function(i) { return i.jenis === 'CUTI_BERSAMA'; }).length
      }
    };
  } catch (err) {
    return { success: false, message: 'Gagal memuat data hari libur: ' + err.message };
  }
}

/**
 * Menambah atau memperbarui 1 data Hari Libur Nasional / Cuti Bersama (Khusus Admin)
 */
function saveHariLiburItem(token, payload) {
  try {
    var session = getSessionUser(token);
    if (!session) return { success: false, message: 'Sesi telah berakhir. Silakan login kembali.' };
    if (!isAdminSession(session)) {
      return { success: false, message: 'Akses ditolak. Hanya Admin yang dapat mengelola hari libur nasional.' };
    }

    var p = payload || {};
    var iso = normalizeHolidayDateIso(p.tanggal);
    if (!iso) {
      return { success: false, message: 'Format tanggal tidak valid. Gunakan format YYYY-MM-DD.' };
    }
    var yr = Number(iso.substring(0, 4));
    var jenisRaw = String(p.jenis || 'LIBUR_NASIONAL').trim().toUpperCase();
    var jenis = (jenisRaw.indexOf('CUTI') >= 0) ? 'CUTI_BERSAMA' : 'LIBUR_NASIONAL';
    var keterangan = cleanStr(p.keterangan || '');
    if (!keterangan) {
      return { success: false, message: 'Keterangan hari libur wajib diisi.' };
    }

    var ss = getDb();
    if (!ss) return { success: false, message: 'Koneksi spreadsheet gagal.' };

    var lockCtx = acquireScriptLockSafe(15000);
    if (!lockCtx.acquired) return { success: false, message: 'Server sedang sibuk. Silakan coba kembali.' };
    try {
      var sh = setupHariLiburSheet(ss);
      var values = sh.getDataRange().getValues();
      var foundRow = -1;
      for (var r = 1; r < values.length; r++) {
        if (normalizeHolidayDateIso(values[r][1]) === iso) {
          foundRow = r + 1;
          break;
        }
      }
      var nowIso = new Date().toISOString();
      var actor = session.namaPegawai || session.username || 'Admin';
      if (foundRow > 0) {
        sh.getRange(foundRow, 1, 1, 6).setValues([[yr, iso, jenis, keterangan, nowIso, actor]]);
        sh.getRange(foundRow, 2).setNumberFormat('@');
      } else {
        sh.appendRow([yr, iso, jenis, keterangan, nowIso, actor]);
        sh.getRange(sh.getLastRow(), 2).setNumberFormat('@');
      }
      SpreadsheetApp.flush();
    } finally {
      releaseScriptLockSafe(lockCtx);
    }

    invalidateHariLiburCaches(yr);
    return { success: true, message: 'Hari libur tanggal ' + iso + ' berhasil disimpan.' };
  } catch (err) {
    return { success: false, message: 'Gagal menyimpan hari libur: ' + err.message };
  }
}

/**
 * Menghapus 1 data Hari Libur Nasional / Cuti Bersama (Khusus Admin)
 */
function deleteHariLiburItem(token, payload) {
  try {
    var session = getSessionUser(token);
    if (!session) return { success: false, message: 'Sesi telah berakhir. Silakan login kembali.' };
    if (!isAdminSession(session)) {
      return { success: false, message: 'Akses ditolak. Hanya Admin yang dapat menghapus data hari libur.' };
    }

    var p = payload || {};
    var iso = normalizeHolidayDateIso(p.tanggal);
    if (!iso) return { success: false, message: 'Tanggal tidak valid.' };
    var yr = Number(iso.substring(0, 4));

    var ss = getDb();
    if (!ss) return { success: false, message: 'Koneksi spreadsheet gagal.' };

    var lockCtx = acquireScriptLockSafe(15000);
    if (!lockCtx.acquired) return { success: false, message: 'Server sedang sibuk. Silakan coba kembali.' };
    var deleted = false;
    try {
      var sh = setupHariLiburSheet(ss);
      var values = sh.getDataRange().getValues();
      for (var r = values.length - 1; r >= 1; r--) {
        if (normalizeHolidayDateIso(values[r][1]) === iso) {
          sh.deleteRow(r + 1);
          deleted = true;
        }
      }
      SpreadsheetApp.flush();
    } finally {
      releaseScriptLockSafe(lockCtx);
    }

    invalidateHariLiburCaches(yr);
    if (!deleted) return { success: false, message: 'Tanggal ' + iso + ' tidak ditemukan pada sheet HariLibur.' };
    return { success: true, message: 'Hari libur tanggal ' + iso + ' berhasil dihapus.' };
  } catch (err) {
    return { success: false, message: 'Gagal menghapus hari libur: ' + err.message };
  }
}

/**
 * Menyinkronkan daftar resmi Hari Libur Nasional & Cuti Bersama 2027 (tanpa menghapus data kustom)
 */
function seedHariLibur2027(token) {
  try {
    var session = getSessionUser(token);
    if (!session) return { success: false, message: 'Sesi telah berakhir. Silakan login kembali.' };
    if (!isAdminSession(session)) return { success: false, message: 'Akses ditolak. Khusus Admin.' };

    var ss = getDb();
    if (!ss) return { success: false, message: 'Koneksi spreadsheet gagal.' };

    var seed = (typeof SEED_HARI_LIBUR_2027 !== 'undefined' && Array.isArray(SEED_HARI_LIBUR_2027)) ? SEED_HARI_LIBUR_2027 : [];
    var added = 0;

    var lockCtx = acquireScriptLockSafe(15000);
    if (!lockCtx.acquired) return { success: false, message: 'Server sedang sibuk. Silakan coba kembali.' };
    try {
      var sh = setupHariLiburSheet(ss);
      var values = sh.getDataRange().getValues();
      var existing = {};
      for (var r = 1; r < values.length; r++) {
        var iso = normalizeHolidayDateIso(values[r][1]);
        if (iso) existing[iso] = true;
      }
      var nowIso = new Date().toISOString();
      var actor = session.namaPegawai || session.username || 'Admin';
      var toAdd = [];
      for (var i = 0; i < seed.length; i++) {
        if (!existing[seed[i].tanggal]) {
          toAdd.push([seed[i].tahun, seed[i].tanggal, seed[i].jenis, seed[i].keterangan, nowIso, actor]);
        }
      }
      if (toAdd.length > 0) {
        var startRow = sh.getLastRow() + 1;
        sh.getRange(startRow, 1, toAdd.length, 6).setValues(toAdd);
        sh.getRange(startRow, 2, toAdd.length, 1).setNumberFormat('@');
        added = toAdd.length;
      }
      SpreadsheetApp.flush();
    } finally {
      releaseScriptLockSafe(lockCtx);
    }

    invalidateHariLiburCaches(2027);
    return {
      success: true,
      message: added > 0
        ? (added + ' tanggal Hari Libur Nasional & Cuti Bersama 2027 berhasil ditambahkan.')
        : 'Seluruh daftar resmi Hari Libur Nasional & Cuti Bersama 2027 sudah lengkap.'
    };
  } catch (err) {
    return { success: false, message: 'Gagal menyinkronkan hari libur 2027: ' + err.message };
  }
}

/* ========================================================================
 * MERAPIKAN STRUKTUR SHEET & SINKRONISASI LIBUR (KHUSUS TAHUN >= 2027)
 * Mempertahankan 100% centang selesai (TRUE) & jadwal shift yang sudah diisi!
 * ======================================================================== */

function formatAndSyncYearSheets(token, payload) {
  try {
    var session = getSessionUser(token);
    if (!session) return { success: false, message: 'Sesi telah berakhir. Silakan login kembali.' };
    if (!isAdminSession(session)) {
      return { success: false, message: 'Akses ditolak. Hanya Admin yang dapat merapikan struktur sheet tahun kegiatan.' };
    }

    var targetYear = Number((payload && (payload.tahun || payload.targetYear)) || 0);
    if (!targetYear || targetYear === getBaseLegacyYear()) {
      return { success: false, message: 'Tahun dasar 2026 dilindungi dan tidak diubah. Pilih tahun 2027 atau berikutnya.' };
    }

    var ss = getDb();
    if (!ss) return { success: false, message: 'Koneksi spreadsheet gagal.' };

    var cfg = getTahunConfig(ss, targetYear);
    if (cfg && cfg.status === TAHUN_STATUS.ARSIP) {
      return { success: false, message: 'Tahun ' + targetYear + ' berstatus ARSIP (hanya baca).' };
    }
    var bulanMulai = cfg ? cfg.bulanMulai : 1;
    var bulanSelesai = cfg ? cfg.bulanSelesai : 12;

    var updatedSheets = [];
    var lockCtx = acquireScriptLockSafe(25000);
    if (!lockCtx.acquired) return { success: false, message: 'Server sedang sibuk. Silakan coba kembali.' };
    try {
      var allUsers = getAllUsersList(ss);
      var staffUsers = allUsers.filter(function(u) { return !isManagementUser(u); });
      var securityStaff = staffUsers.filter(function(u) { return u.unit === 'Keamanan'; });

      // 1. Rapikan setiap sheet pegawai Kebersihan & Pelayanan (mempertahankan TRUE & struktur!)
      for (var i = 0; i < staffUsers.length; i++) {
        var emp = staffUsers[i];
        var empSh = findEmployeeSheet(ss, emp.namaSheet, emp.namaPegawai, emp.username, targetYear);
        if (!empSh) continue;
        var shName = empSh.getName();
        invalidateTahunCaches(targetYear, [shName]);
        var tpl = extractTemplateStructureFromSheet(empSh, targetYear);
        if (!tpl.groups || tpl.groups.length === 0) continue;
        var preserved = readExistingCheckboxMap(empSh, targetYear);
        buildMonitoringSheetForYear(ss, shName, targetYear, bulanMulai, bulanSelesai, tpl, preserved);
        updatedSheets.push(shName);
      }

      // 2. Rapikan JadwalPiketSecurity_<Tahun> (mempertahankan seluruh kode shift & melengkapi baris satpam!)
      var jSh = findJadwalSheet(ss, targetYear);
      if (jSh) {
        var jName = jSh.getName();
        buildJadwalSecuritySheetForYear(ss, jSh, jName, targetYear, targetYear, bulanMulai, bulanSelesai, 'COPY_PATTERN', securityStaff);
        updatedSheets.push(jName);
      }

      SpreadsheetApp.flush();
    } finally {
      releaseScriptLockSafe(lockCtx);
    }

    invalidateTahunCaches(targetYear, updatedSheets);
    return {
      success: true,
      message: updatedSheets.length + ' sheet tahun ' + targetYear + ' berhasil dirapikan & disinkronkan dengan kalender hari libur nasional.'
    };
  } catch (err) {
    return { success: false, message: 'Gagal merapikan struktur sheet: ' + err.message };
  }
}

/* ========================================================================
 * EDITOR JADWAL KEBERSIHAN & PELAYANAN PER BULAN (KHUSUS ADMIN)
 * ======================================================================== */

function getEmployeeScheduleGridAdmin(token, year, month, username) {
  try {
    var session = getSessionUser(token);
    if (!session) return { success: false, message: 'Sesi telah berakhir. Silakan login kembali.' };
    if (!isAdminSession(session)) {
      return { success: false, message: 'Akses ditolak. Khusus Admin.' };
    }

    var targetYear = Number(year || 0);
    var targetMonth = Number(month || 1);
    if (!targetYear || targetYear < 2020 || targetMonth < 1 || targetMonth > 12) {
      return { success: false, message: 'Tahun atau bulan tidak valid.' };
    }

    var ss = getDb();
    if (!ss) return { success: false, message: 'Koneksi spreadsheet gagal.' };

    var allUsers = getAllUsersList(ss);
    var eligible = allUsers.filter(function(u) { return !isManagementUser(u) && u.unit !== 'Keamanan'; });
    var targetEmp = null;
    if (username) {
      targetEmp = eligible.find(function(u) {
        return String(u.username || '').toLowerCase() === String(username).toLowerCase() ||
               String(u.namaPegawai || '').toLowerCase() === String(username).toLowerCase();
      });
    }
    if (!targetEmp) targetEmp = eligible[0] || null;

    var cfg = getTahunConfig(ss, targetYear);
    var isReadOnly = (targetYear === getBaseLegacyYear()) || (cfg && cfg.status === TAHUN_STATUS.ARSIP);
    var holidays = getHariLiburByMonthMap(ss, targetYear, targetMonth);
    var daysInMonth = new Date(targetYear, targetMonth, 0).getDate();

    var empList = eligible.map(function(u) {
      var sh = findEmployeeSheet(ss, u.namaSheet, u.namaPegawai, u.username, targetYear);
      return {
        username: u.username,
        namaPegawai: u.namaPegawai,
        unit: u.unit,
        hasSheet: Boolean(sh),
        sheetName: sh ? sh.getName() : getTargetSheetNameForYear(u.namaSheet || u.username, targetYear)
      };
    });

    var rows = [];
    var sheetExists = false;
    var sheetName = '';
    if (targetEmp) {
      var shEmp = findEmployeeSheet(ss, targetEmp.namaSheet, targetEmp.namaPegawai, targetEmp.username, targetYear);
      if (shEmp) {
        sheetExists = true;
        sheetName = shEmp.getName();
        var rawValues = shEmp.getDataRange().getValues();
        var parsed = readSheetMonitoring(shEmp, targetMonth, targetYear);
        if (parsed && parsed.items) {
          rows = parsed.items.map(function(it) {
            var states = {};
            for (var d = 1; d <= daysInMonth; d++) {
              var col1 = it.colMapping ? it.colMapping[d] : 0;
              if (!col1) { states[d] = 'OFF'; continue; }
              var rawVal = (rawValues[it.sheetRowIndex - 1] && rawValues[it.sheetRowIndex - 1][col1 - 1]);
              var vs = String(rawVal !== null && rawVal !== undefined ? rawVal : '').trim().toUpperCase();
              if (rawVal === true || rawVal === 1 || rawVal === '1' || vs === 'TRUE' || vs === 'V') states[d] = 'DONE';
              else if (rawVal === false || rawVal === 0 || rawVal === '0' || vs === 'FALSE') states[d] = 'ACTIVE';
              else states[d] = 'OFF';
            }
            return {
              sheetRowIndex: it.sheetRowIndex,
              ruangan: it.ruangan,
              kegiatan: it.kegiatan,
              states: states
            };
          });
        }
      } else {
        sheetName = getTargetSheetNameForYear(targetEmp.namaSheet || targetEmp.username, targetYear);
      }
    }

    return {
      success: true,
      data: {
        tahun: targetYear,
        bulan: targetMonth,
        daysInMonth: daysInMonth,
        isReadOnly: Boolean(isReadOnly),
        holidays: holidays,
        employees: empList,
        selectedEmployee: targetEmp ? { username: targetEmp.username, namaPegawai: targetEmp.namaPegawai, unit: targetEmp.unit } : null,
        sheetExists: sheetExists,
        sheetName: sheetName,
        rows: rows
      }
    };
  } catch (err) {
    return { success: false, message: 'Gagal memuat jadwal pegawai: ' + err.message };
  }
}

function saveEmployeeScheduleGridAdmin(token, payload) {
  try {
    var session = getSessionUser(token);
    if (!session) return { success: false, message: 'Sesi telah berakhir. Silakan login kembali.' };
    if (!isAdminSession(session)) return { success: false, message: 'Akses ditolak. Khusus Admin.' };

    var p = payload || {};
    var targetYear = Number(p.tahun || 0);
    var targetMonth = Number(p.bulan || 0);
    var username = cleanStr(p.username || '');
    var updates = Array.isArray(p.updates) ? p.updates : []; // [{ sheetRowIndex, states: { 1: 'ACTIVE'|'OFF'|'DONE', ... } }]

    if (!targetYear || targetYear === getBaseLegacyYear()) {
      return { success: false, message: 'Jadwal tahun dasar 2026 dilindungi dan tidak dapat diubah dari editor ini.' };
    }
    if (!targetMonth || targetMonth < 1 || targetMonth > 12) {
      return { success: false, message: 'Bulan tidak valid.' };
    }

    var ss = getDb();
    if (!ss) return { success: false, message: 'Koneksi spreadsheet gagal.' };

    var cfg = getTahunConfig(ss, targetYear);
    if (cfg && cfg.status === TAHUN_STATUS.ARSIP) {
      return { success: false, message: 'Tahun ' + targetYear + ' berstatus ARSIP (hanya baca).' };
    }

    var allUsers = getAllUsersList(ss);
    var emp = allUsers.find(function(u) { return String(u.username || '').toLowerCase() === username.toLowerCase(); });
    if (!emp) return { success: false, message: 'Pegawai tidak ditemukan.' };

    var shEmp = findEmployeeSheet(ss, emp.namaSheet, emp.namaPegawai, emp.username, targetYear);
    if (!shEmp) return { success: false, message: 'Sheet pegawai tahun ' + targetYear + ' belum ada.' };

    var daysInMonth = new Date(targetYear, targetMonth, 0).getDate();
    var shName = shEmp.getName();
    var lockCtx = acquireScriptLockSafe(20000);
    if (!lockCtx.acquired) return { success: false, message: 'Server sedang sibuk. Silakan coba kembali.' };
    try {
      invalidateTahunCaches(targetYear, [shName]);
      var parsed = readSheetMonitoring(shEmp, targetMonth, targetYear);
      var itemByRow = {};
      if (parsed && parsed.items) {
        parsed.items.forEach(function(it) { itemByRow[it.sheetRowIndex] = it; });
      }
      var cbRule = (typeof SpreadsheetApp.newDataValidation === 'function')
        ? SpreadsheetApp.newDataValidation().requireCheckbox().build()
        : null;

      for (var i = 0; i < updates.length; i++) {
        var upd = updates[i];
        var item = itemByRow[Number(upd.sheetRowIndex)];
        if (!item || !item.colMapping || !upd.states) continue;
        var minCol = Infinity;
        var maxCol = -1;
        for (var d = 1; d <= daysInMonth; d++) {
          var c = item.colMapping[d];
          if (c) {
            if (c < minCol) minCol = c;
            if (c > maxCol) maxCol = c;
          }
        }
        if (minCol === Infinity || maxCol < minCol) continue;
        var width = maxCol - minCol + 1;
        var rowVals = shEmp.getRange(item.sheetRowIndex, minCol, 1, width).getValues()[0];
        for (var day = 1; day <= daysInMonth; day++) {
          var colNum = item.colMapping[day];
          if (!colNum) continue;
          var st = upd.states[day];
          if (!st) continue;
          var offset = colNum - minCol;
          if (st === 'DONE') rowVals[offset] = true;
          else if (st === 'ACTIVE') rowVals[offset] = false;
          else if (st === 'OFF') rowVals[offset] = '';
        }
        shEmp.getRange(item.sheetRowIndex, minCol, 1, width).setValues([rowVals]);
        if (cbRule) {
          for (var day2 = 1; day2 <= daysInMonth; day2++) {
            var col2 = item.colMapping[day2];
            if (!col2) continue;
            var st2 = upd.states[day2];
            if (st2 === 'OFF') {
              shEmp.getRange(item.sheetRowIndex, col2).clearDataValidations();
            } else if (st2 === 'ACTIVE' || st2 === 'DONE') {
              shEmp.getRange(item.sheetRowIndex, col2).setDataValidation(cbRule);
            }
          }
        }
      }
      SpreadsheetApp.flush();
    } finally {
      releaseScriptLockSafe(lockCtx);
    }

    invalidateTahunCaches(targetYear, [shName]);
    return {
      success: true,
      message: 'Jadwal ' + emp.namaPegawai + ' (' + MONTH_NAMES_ID[targetMonth] + ' ' + targetYear + ') berhasil disimpan.'
    };
  } catch (err) {
    return { success: false, message: 'Gagal menyimpan jadwal pegawai: ' + err.message };
  }
}


/* ========================================================================
 * PENGELOLAAN DAFTAR NAMA PEGAWAI DINAMIS (KHUSUS ADMIN)
 * Tersimpan permanen pada sheet Users yang sudah ada tanpa ubah skema DB!
 * ======================================================================== */

function _detectUsersSheetColumns(rawValues) {
  var cols = { headerRowIdx: 0, user: 0, nama: 1, sheet: 2, pass: 3, role: -1, unit: -1, nip: -1 };
  for (var r = 0; r < Math.min(5, rawValues.length); r++) {
    var row = rawValues[r] || [];
    var cU = -1, cN = -1, cS = -1, cP = -1, cR = -1, cUn = -1, cNi = -1, kw = 0;
    for (var c = 0; c < row.length; c++) {
      var h = cleanStr(row[c]).toLowerCase();
      if (h.indexOf('sheet') >= 0) { cS = c; kw++; }
      else if (h.indexOf('user') >= 0) { cU = c; kw++; }
      else if (h.indexOf('nama') >= 0 || h.indexOf('pegawai') >= 0) { cN = c; kw++; }
      else if (h.indexOf('pass') >= 0 || h.indexOf('sandi') >= 0) { cP = c; kw++; }
      else if (h.indexOf('role') >= 0 || h.indexOf('jabatan') >= 0) { cR = c; kw++; }
      else if (h.indexOf('unit') >= 0 || h.indexOf('kategori') >= 0) { cUn = c; kw++; }
      else if (h.indexOf('nip') >= 0 || h === 'id' || h === 'id pegawai' || h === 'id_pegawai') { cNi = c; kw++; }
    }
    if (kw >= 2 && (cU !== -1 || cN !== -1)) {
      if (cU !== -1) cols.user = cU;
      if (cN !== -1) cols.nama = cN;
      if (cS !== -1) cols.sheet = cS;
      if (cP !== -1) cols.pass = cP;
      cols.role = cR;
      cols.unit = cUn;
      cols.nip = cNi;
      cols.headerRowIdx = r;
      break;
    }
  }
  return cols;
}

function _buildSafeSheetNameFromName(namaPegawai) {
  var cleaned = String(namaPegawai || '')
    .replace(/\(.*?\)/g, '')
    .replace(/[^a-zA-Z0-9\s]/g, '')
    .trim();
  if (!cleaned) return 'PegawaiBaru';
  return cleaned.split(/\s+/).map(function(part) {
    return part.charAt(0).toUpperCase() + part.slice(1);
  }).join('').substring(0, 28);
}

function _buildSafeUsernameFromName(namaPegawai) {
  var firstWord = String(namaPegawai || '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, '')
    .trim()
    .split(/\s+/)[0] || 'pegawai';
  return firstWord.substring(0, 20);
}

function _roleFromUnit(unit) {
  var u = String(unit || '').trim().toLowerCase();
  if (u === 'pelayanan' || u.indexOf('resepsionis') >= 0) return { unit: 'Pelayanan', role: 'Petugas Pelayanan' };
  if (u === 'keamanan' || u.indexOf('security') >= 0 || u.indexOf('satpam') >= 0) return { unit: 'Keamanan', role: 'Petugas Keamanan' };
  return { unit: 'Kebersihan', role: 'Petugas Kebersihan' };
}

function _invalidateUsersCache() {
  if (typeof _cachedUserList !== 'undefined') _cachedUserList = null;
  var keys = ['cache_all_users_list'];
  try {
    var yrMap = (typeof getTahunConfigMap === 'function') ? getTahunConfigMap(getDb()) : {};
    var yrs = Object.keys(yrMap);
    for (var i = 0; i < yrs.length; i++) {
      for (var m = 1; m <= 12; m++) {
        keys.push('cache_sec_matrix_' + m + '_' + yrs[i]);
        keys.push('cache_spv_dash_' + m + '_' + yrs[i]);
        keys.push('cache_rekap_terpadu_' + m + '_' + yrs[i]);
      }
    }
  } catch (e) { /* abaikan */ }
  clearScriptCacheKeys(keys);
  resetMemoryCache();
}

/**
 * Menambah atau mengedit nama pegawai pada sheet Users (Khusus Admin)
 */
function saveStaffEmployee(token, payload) {
  try {
    var session = getSessionUser(token);
    if (!session) return { success: false, message: 'Sesi telah berakhir. Silakan login kembali.' };
    if (!isAdminSession(session)) {
      return { success: false, message: 'Akses ditolak. Hanya Admin yang dapat mengelola daftar pegawai.' };
    }

    var p = payload || {};
    var namaPegawai = cleanStr(p.namaPegawai || '');
    if (!namaPegawai || namaPegawai.length < 2) {
      return { success: false, message: 'Nama pegawai wajib diisi (minimal 2 karakter).' };
    }

    var mapped = _roleFromUnit(p.unit || 'Kebersihan');
    var originalUsername = cleanStr(p.originalUsername || '');
    var isEdit = Boolean(originalUsername);
    var requestedUsername = cleanStr(p.username || '').toLowerCase().replace(/[^a-z0-9._-]/g, '');
    var nip = cleanStr(p.nip || '');
    var password = cleanPass(p.password || '');

    var ss = getDb();
    if (!ss) return { success: false, message: 'Koneksi spreadsheet gagal.' };

    var userSheet = findSheet(ss, 'Users');
    if (!userSheet) return { success: false, message: 'Sheet Users tidak ditemukan.' };

    var resultEmp = null;
    var lockCtx = acquireScriptLockSafe(15000);
    if (!lockCtx.acquired) return { success: false, message: 'Server sedang sibuk. Silakan coba kembali.' };
    try {
      var rawValues = userSheet.getDataRange().getValues();
      if (!rawValues || rawValues.length === 0) {
        return { success: false, message: 'Sheet Users kosong.' };
      }
      var cols = _detectUsersSheetColumns(rawValues);
      var totalCols = Math.max(rawValues[cols.headerRowIdx].length, cols.user + 1, cols.nama + 1, cols.sheet + 1, cols.pass + 1, cols.role + 1, cols.unit + 1, cols.nip + 1);

      if (isEdit) {
        var targetRowIdx = -1;
        var origLower = originalUsername.toLowerCase();
        for (var r = cols.headerRowIdx + 1; r < rawValues.length; r++) {
          if (cleanStr(rawValues[r][cols.user]).toLowerCase() === origLower) {
            targetRowIdx = r;
            break;
          }
        }
        if (targetRowIdx === -1) {
          return { success: false, message: 'Data pegawai "' + originalUsername + '" tidak ditemukan.' };
        }

        // Lindungi akun manajemen agar tidak diubah melalui daftar petugas
        var existingRole = cols.role !== -1 ? cleanStr(rawValues[targetRowIdx][cols.role]) : '';
        var existingUser = cleanStr(rawValues[targetRowIdx][cols.user]);
        if (isManagementUser({ role: existingRole, username: existingUser, namaSheet: cleanStr(rawValues[targetRowIdx][cols.sheet]) })) {
          return { success: false, message: 'Akun manajemen tidak dapat diubah melalui menu ini.' };
        }

        var finalUser = requestedUsername || existingUser;
        if (finalUser.toLowerCase() !== origLower) {
          for (var d = cols.headerRowIdx + 1; d < rawValues.length; d++) {
            if (d !== targetRowIdx && cleanStr(rawValues[d][cols.user]).toLowerCase() === finalUser.toLowerCase()) {
              return { success: false, message: 'Username "' + finalUser + '" sudah digunakan pegawai lain.' };
            }
          }
        }

        var rowToWrite = rawValues[targetRowIdx].slice();
        while (rowToWrite.length < totalCols) rowToWrite.push('');
        rowToWrite[cols.user] = finalUser;
        rowToWrite[cols.nama] = namaPegawai;
        // Pertahankan Nama Sheet existing agar tautan sheet lama tetap utuh!
        if (cols.pass !== -1 && password) rowToWrite[cols.pass] = password;
        if (cols.role !== -1) rowToWrite[cols.role] = mapped.role;
        if (cols.unit !== -1) rowToWrite[cols.unit] = mapped.unit;
        if (cols.nip !== -1) rowToWrite[cols.nip] = nip;

        userSheet.getRange(targetRowIdx + 1, 1, 1, rowToWrite.length).setValues([rowToWrite]);
        resultEmp = {
          username: finalUser,
          namaPegawai: namaPegawai,
          unit: mapped.unit,
          role: mapped.role,
          nip: nip,
          baseSheetName: getBaseSheetName(cleanStr(rowToWrite[cols.sheet]) || finalUser)
        };
      } else {
        // Tambah pegawai baru
        var baseUser = requestedUsername || _buildSafeUsernameFromName(namaPegawai);
        var existingUsers = {};
        for (var e = cols.headerRowIdx + 1; e < rawValues.length; e++) {
          var eu = cleanStr(rawValues[e][cols.user]).toLowerCase();
          if (eu) existingUsers[eu] = true;
        }
        var newUser = baseUser;
        var suffix = 2;
        if (requestedUsername && existingUsers[newUser]) {
          return { success: false, message: 'Username "' + newUser + '" sudah digunakan. Silakan pilih username lain.' };
        }
        while (existingUsers[newUser]) {
          newUser = baseUser + suffix;
          suffix++;
        }

        var newSheetName = _buildSafeSheetNameFromName(namaPegawai);
        var newPassword = password || (newUser + '123');

        var newRow = new Array(totalCols).fill('');
        newRow[cols.user] = newUser;
        newRow[cols.nama] = namaPegawai;
        newRow[cols.sheet] = newSheetName;
        if (cols.pass !== -1) newRow[cols.pass] = newPassword;
        if (cols.role !== -1) newRow[cols.role] = mapped.role;
        if (cols.unit !== -1) newRow[cols.unit] = mapped.unit;
        if (cols.nip !== -1) newRow[cols.nip] = nip;

        var insertRowNum = userSheet.getLastRow() + 1;
        userSheet.getRange(insertRowNum, 1, 1, newRow.length).setValues([newRow]);
        userSheet.getRange(insertRowNum, cols.user + 1).setNumberFormat('@');
        if (cols.pass !== -1) userSheet.getRange(insertRowNum, cols.pass + 1).setNumberFormat('@');

        resultEmp = {
          username: newUser,
          namaPegawai: namaPegawai,
          unit: mapped.unit,
          role: mapped.role,
          nip: nip,
          baseSheetName: newSheetName,
          defaultPassword: newPassword
        };
      }

      SpreadsheetApp.flush();
    } finally {
      releaseScriptLockSafe(lockCtx);
    }

    _invalidateUsersCache();
    return {
      success: true,
      message: isEdit
        ? ('Data pegawai "' + namaPegawai + '" berhasil diperbarui.')
        : ('Pegawai baru "' + namaPegawai + '" berhasil ditambahkan (username: ' + resultEmp.username + ').'),
      data: resultEmp
    };
  } catch (err) {
    return { success: false, message: 'Gagal menyimpan data pegawai: ' + err.message };
  }
}

/**
 * Menghapus nama pegawai non-manajemen dari daftar sheet Users (Khusus Admin)
 * TIDAK menghapus tab sheet historis maupun data monitoring tahun sebelumnya!
 */
function deleteStaffEmployee(token, payload) {
  try {
    var session = getSessionUser(token);
    if (!session) return { success: false, message: 'Sesi telah berakhir. Silakan login kembali.' };
    if (!isAdminSession(session)) {
      return { success: false, message: 'Akses ditolak. Hanya Admin yang dapat menghapus data pegawai.' };
    }

    var username = cleanStr((payload && payload.username) || '');
    if (!username) return { success: false, message: 'Username pegawai wajib diisi.' };

    var ss = getDb();
    if (!ss) return { success: false, message: 'Koneksi spreadsheet gagal.' };

    var userSheet = findSheet(ss, 'Users');
    if (!userSheet) return { success: false, message: 'Sheet Users tidak ditemukan.' };

    var deletedName = '';
    var lockCtx = acquireScriptLockSafe(15000);
    if (!lockCtx.acquired) return { success: false, message: 'Server sedang sibuk. Silakan coba kembali.' };
    try {
      var rawValues = userSheet.getDataRange().getValues();
      var cols = _detectUsersSheetColumns(rawValues);
      var targetIdx = -1;
      for (var r = cols.headerRowIdx + 1; r < rawValues.length; r++) {
        if (cleanStr(rawValues[r][cols.user]).toLowerCase() === username.toLowerCase()) {
          targetIdx = r;
          break;
        }
      }
      if (targetIdx === -1) {
        return { success: false, message: 'Pegawai "' + username + '" tidak ditemukan.' };
      }

      var existingRole = cols.role !== -1 ? cleanStr(rawValues[targetIdx][cols.role]) : '';
      var existingUser = cleanStr(rawValues[targetIdx][cols.user]);
      if (isManagementUser({ role: existingRole, username: existingUser, namaSheet: cleanStr(rawValues[targetIdx][cols.sheet]) })) {
        return { success: false, message: 'Akun manajemen (Admin/Supervisor/Humas/Korlap) tidak dapat dihapus dari menu ini.' };
      }

      deletedName = cleanStr(rawValues[targetIdx][cols.nama]) || existingUser;
      userSheet.deleteRow(targetIdx + 1);
      SpreadsheetApp.flush();
    } finally {
      releaseScriptLockSafe(lockCtx);
    }

    _invalidateUsersCache();
    return {
      success: true,
      message: 'Pegawai "' + deletedName + '" berhasil dihapus dari daftar aktif. Data & sheet tahun sebelumnya tetap tersimpan.'
    };
  } catch (err) {
    return { success: false, message: 'Gagal menghapus pegawai: ' + err.message };
  }
}


/* ========================================================================
 * PENGHAPUSAN / PEMBATALAN TAHUN KEGIATAN DINAMIS (KHUSUS ADMIN)
 * Mengecualikan tahun dasar 2026 dan seluruh sheet master / bersama.
 * ======================================================================== */

function isSheetDedicatedToYear(sheetName, targetYear) {
  var yr = Number(targetYear);
  if (!yr || isNaN(yr) || yr === getBaseLegacyYear()) return false;
  var suffixYr = extractSheetYearSuffix(sheetName);
  if (suffixYr !== yr) return false;

  // Tolak secara eksplisit seluruh sheet master / lintas tahun
  var baseAlpha = getAlphaOnly(getBaseSheetName(sheetName));
  var protectedShared = [
    'users', 'user', 'pengguna', 'datausers',
    'tahunkegiatan', 'konfigurasitahun',
    'harilibur', 'hariliburnasional', 'liburnasional',
    'validasidanbuktidukung', 'buktidukung',
    'inspeksimutu', 'loginspeksimutu',
    'dokumengenerated'
  ];
  if (!baseAlpha || protectedShared.indexOf(baseAlpha) >= 0) return false;
  return true;
}

function listDedicatedSheetsForYear(ss, targetYear) {
  if (!ss) return [];
  var allSheets = ss.getSheets();
  var matched = [];
  for (var i = 0; i < allSheets.length; i++) {
    if (isSheetDedicatedToYear(allSheets[i].getName(), targetYear)) {
      matched.push(allSheets[i]);
    }
  }
  return matched;
}

/**
 * Menghapus tahun kegiatan dinamis beserta seluruh sheet khusus tahun tersebut (Khusus Admin)
 * Tahun dasar 2026 dan seluruh sheet master/bersama dilindungi ketat!
 */
function deleteTahunKegiatan(token, payload) {
  try {
    var session = getSessionUser(token);
    if (!session) return { success: false, message: 'Sesi telah berakhir. Silakan login kembali.' };
    if (!isAdminSession(session)) {
      return { success: false, message: 'Akses ditolak. Hanya Admin yang dapat menghapus tahun kegiatan.' };
    }

    var p = payload || {};
    var targetYear = Number(p.tahun || p.targetYear || 0);
    var confirmYear = Number(p.confirmYear || 0);
    var baseYear = getBaseLegacyYear();

    if (!targetYear || isNaN(targetYear) || targetYear < 2020 || targetYear > 2100) {
      return { success: false, message: 'Tahun kegiatan tidak valid.' };
    }
    if (targetYear === baseYear) {
      return { success: false, message: 'Tahun data awal ' + baseYear + ' tidak boleh dihapus atau dibatalkan.' };
    }
    if (confirmYear !== targetYear) {
      return { success: false, message: 'Konfirmasi tahun tidak sesuai. Ketik tahun ' + targetYear + ' untuk melanjutkan penghapusan.' };
    }

    var ss = getDb();
    if (!ss) return { success: false, message: 'Koneksi spreadsheet gagal.' };

    var deletedSheets = [];
    var removedConfigRow = false;

    var lockCtx = acquireScriptLockSafe(25000);
    if (!lockCtx.acquired) {
      return { success: false, message: 'Server sedang sibuk memproses permintaan lain. Silakan coba kembali.' };
    }

    try {
      // 1. Identifikasi & hapus seluruh sheet yang khusus dibuat untuk tahun target
      var sheetsToDelete = listDedicatedSheetsForYear(ss, targetYear);
      for (var i = 0; i < sheetsToDelete.length; i++) {
        var sh = sheetsToDelete[i];
        var sName = sh.getName();
        // Lapisan pengaman ganda sebelum deleteSheet
        if (!isSheetDedicatedToYear(sName, targetYear)) continue;
        if (ss.getSheets().length <= 1) {
          throw new Error('Tidak dapat menghapus sheet terakhir pada spreadsheet.');
        }
        ss.deleteSheet(sh);
        deletedSheets.push(sName);
      }

      // 2. Hapus entri tahun target dari sheet konfigurasi TahunKegiatan (sheet master tetap utuh!)
      var sheetNameCfg = (typeof SHEET_NAMES !== 'undefined' && SHEET_NAMES.TAHUN_KEGIATAN) ? SHEET_NAMES.TAHUN_KEGIATAN : 'TahunKegiatan';
      var shTahun = findSheet(ss, sheetNameCfg);
      if (shTahun && shTahun.getLastRow() >= 2) {
        var values = shTahun.getDataRange().getValues();
        for (var r = values.length - 1; r >= 1; r--) {
          if (Number(values[r][0] || 0) === targetYear) {
            shTahun.deleteRow(r + 1);
            removedConfigRow = true;
          }
        }
      }

      SpreadsheetApp.flush();
    } finally {
      releaseScriptLockSafe(lockCtx);
    }

    invalidateTahunCaches(targetYear, deletedSheets);

    return {
      success: true,
      message: 'Tahun kegiatan ' + targetYear + ' berhasil dihapus (' + deletedSheets.length + ' sheet terkait dihapus' + (removedConfigRow ? ', konfigurasi dibersihkan' : '') + ').',
      data: {
        targetYear: targetYear,
        deletedSheets: deletedSheets,
        removedConfigRow: removedConfigRow
      }
    };
  } catch (err) {
    return { success: false, message: 'Gagal menghapus tahun kegiatan: ' + err.message };
  }
}

// <<<<<<<<<< END MODUL: backend/TahunKegiatan.gs <<<<<<<<<<


// >>>>>>>>>> MODUL: backend/Auth.gs >>>>>>>>>>

/**
 * ========================================================================
 * SIMPEL-KU - AUTHENTICATION & USER MANAGEMENT MODULE
 * ========================================================================
 */

function getSheetJenis(sheet, matchedUser, ss) {
  if (matchedUser) {
    const rawUser = String(matchedUser.username || '').toLowerCase();
    const rawNama = String(matchedUser.namaPegawai || '').toLowerCase();
    const userAlpha = getAlphaOnly(rawUser || rawNama);

    // 1. Definitif Kebersihan
    const kebersihanNames = [
      'yuni juniarti', 'yuni', 'yunijuniarti',
      'slamet riyadi', 'slamet', 'slametriyadi',
      'nurramadhanial', 'dede',
      'muhammad syukri', 'm syukri', 'syukri', 'msyukri',
      'ramadhan', 'rama'
    ];
    for (let k = 0; k < kebersihanNames.length; k++) {
      if (userAlpha === getAlphaOnly(kebersihanNames[k])) {
        return 'PIKET KEBERSIHAN KANTOR';
      }
    }

    // 2. Definitif Pelayanan / Resepsionis
    const pelayananNames = [
      'mawardi', 'ardi',
      'rania naila husna', 'rania', 'ranianailahusna',
      'alfiana ayuni', 'alfiana', 'alfianaayuni'
    ];
    for (let k = 0; k < pelayananNames.length; k++) {
      if (userAlpha === getAlphaOnly(pelayananNames[k])) {
        return 'RESEPSIONIS';
      }
    }

    // 3. Definitif Keamanan
    const securityNames = [
      'eddy suryadi', 'eddy', 'syarif reza nopriadrian al kadri', 'syarif reza', 'sy reza', 'syreza', 'reza',
      'feri yustami', 'feri', 'rizki fadil', 'rizki', 'eko prasetyo', 'eko', 'agus tetriansyah', 'agus'
    ];
    for (let k = 0; k < securityNames.length; k++) {
      if (userAlpha === getAlphaOnly(securityNames[k])) {
        return 'KEAMANAN KANTOR';
      }
    }
  }

  if (sheet) {
    try {
      const sName = sheet.getName();
      const sNameUpper = String(sName || '').toUpperCase();
      const isJadwalOrUsers = sNameUpper.includes('USERS') || sNameUpper.includes('JADWAL') || sNameUpper.includes('INSPEKSI');

      if (!isJadwalOrUsers) {
        const maxCols = Math.min(sheet.getMaxColumns(), 15);
        const maxRows = Math.min(sheet.getMaxRows(), 4);
        const vals = sheet.getRange(1, 1, maxRows, maxCols).getValues();

        for (let r = 0; r < vals.length; r++) {
          for (let c = 0; c < vals[r].length; c++) {
            const v = String(vals[r][c] || '').toUpperCase().trim();
            if (v.includes('RESEPSIONIS') || v.includes('PELAYANAN') || v.includes('PST') || v.includes('STANDAR PELAYANAN')) {
              return 'RESEPSIONIS';
            }
            if (v.includes('KEBERSIHAN') || v.includes('KEBERSIHAN KANTOR')) {
              return 'PIKET KEBERSIHAN KANTOR';
            }
            if (v.includes('KEAMANAN') || v.includes('SECURITY')) {
              return 'KEAMANAN KANTOR';
            }
          }
        }

        if (sNameUpper.includes('RESEPSIONIS') || sNameUpper.includes('PELAYANAN') || sNameUpper.includes('PST')) return 'RESEPSIONIS';
        if (sNameUpper.includes('KEBERSIHAN')) return 'PIKET KEBERSIHAN KANTOR';
        if (sNameUpper.includes('KEAMANAN') || sNameUpper.includes('SECURITY')) return 'KEAMANAN KANTOR';

        return 'PIKET KEBERSIHAN KANTOR';
      }
    } catch (e) { /* ignore */ }
  }

  if (matchedUser && ss && !sheet) {
    try {
      const jadwalSheet = findJadwalSheet(ss);
      if (jadwalSheet) {
        const jVals = jadwalSheet.getDataRange().getValues();
        const rowInJadwal = findEmployeeRowInJadwal(jVals, matchedUser, 0);
        if (rowInJadwal !== -1) {
          return 'KEAMANAN KANTOR';
        }
      }
    } catch (e) { /* ignore */ }
  }

  return 'PIKET KEBERSIHAN KANTOR';
}

function determineUnit(jenis, role, customUnit) {
  if (customUnit) {
    const cu = String(customUnit).trim().toLowerCase();
    if (cu.includes('kebersihan')) return 'Kebersihan';
    if (cu.includes('pelayanan') || cu.includes('resepsionis')) return 'Pelayanan';
    if (cu.includes('keamanan') || cu.includes('security') || cu.includes('satpam')) return 'Keamanan';
    if (cu.includes('manajemen') || cu.includes('pimpinan') || cu.includes('tu') || cu.includes('umum')) return 'Manajemen';
  }

  const rUpper = String(role || '').toUpperCase();
  if (rUpper.includes('ADMIN') || rUpper.includes('SUPERVISOR') || rUpper.includes('KABAG') || rUpper.includes('MANAJEMEN')) return 'Manajemen';
  if (rUpper.includes('HUMAS') || rUpper.includes('KORLAP')) return 'Umum';
  if (rUpper.includes('RESEPSIONIS') || rUpper.includes('PELAYANAN')) return 'Pelayanan';
  if (rUpper.includes('KEAMANAN') || rUpper.includes('SECURITY') || rUpper.includes('SATPAM')) return 'Keamanan';
  if (rUpper.includes('KEBERSIHAN')) return 'Kebersihan';

  const jUpper = String(jenis || '').toUpperCase();
  if (jUpper.includes('RESEPSIONIS') || jUpper.includes('PELAYANAN')) return 'Pelayanan';
  if (jUpper.includes('KEAMANAN') || jUpper.includes('SECURITY')) return 'Keamanan';
  if (jUpper.includes('KEBERSIHAN')) return 'Kebersihan';

  return 'Kebersihan';
}

/**
 * Autentikasi Pengguna & Sesi Berbasis Spreadsheet
 */
function login(username, password) {
  try {
    if (!username || !password) {
      return { success: false, message: "Username dan Password wajib diisi." };
    }

    const ss = getDb();
    if (!ss) {
      return { success: false, message: "Koneksi database spreadsheet gagal. Pastikan SPREADSHEET_ID valid." };
    }

    const userSheet = findSheet(ss, "Users");
    if (!userSheet) {
      return { success: false, message: "Sheet 'Users' tidak ditemukan pada spreadsheet." };
    }

    const dataRange = userSheet.getDataRange();
    const rawValues = dataRange.getValues();
    const displayValues = dataRange.getDisplayValues();
    if (rawValues.length < 2) {
      return { success: false, message: "Sheet 'Users' belum memiliki data akun." };
    }

    const inputUserAlpha = getAlphaOnly(username);
    const inputPassClean = cleanPass(password);

    let colUser = -1, colNama = -1, colSheet = -1, colPass = -1, colRole = -1, colUnit = -1, colNip = -1;
    let headerRowIdx = 0;

    for (let r = 0; r < Math.min(5, rawValues.length); r++) {
      const row = rawValues[r];
      let cU = -1, cN = -1, cS = -1, cP = -1, cR = -1, cUn = -1, cNi = -1, kw = 0;
      for (let c = 0; c < row.length; c++) {
        const h = cleanStr(row[c]).toLowerCase();
        if (h.includes('sheet')) { cS = c; kw++; }
        else if (h.includes('user')) { cU = c; kw++; }
        else if (h.includes('nama') || h.includes('pegawai')) { cN = c; kw++; }
        else if (h.includes('pass') || h === 'password' || h.includes('sandi')) { cP = c; kw++; }
        else if (h.includes('role') || h.includes('jabatan')) { cR = c; kw++; }
        else if (h.includes('unit') || h.includes('kategori')) { cUn = c; kw++; }
        else if (h.includes('nip') || h === 'id' || h === 'id pegawai' || h === 'id_pegawai') { cNi = c; kw++; }
      }
      if ((cU !== -1 && cP !== -1) || kw >= 2) {
        colUser = cU !== -1 ? cU : 0;
        colNama = cN !== -1 ? cN : 1;
        colSheet = cS !== -1 ? cS : 2;
        colPass = cP !== -1 ? cP : 3;
        colRole = cR;
        colUnit = cUn;
        colNip = cNi;
        headerRowIdx = r;
        break;
      }
    }
    if (colUser === -1) colUser = 0;
    if (colNama === -1) colNama = 1;
    if (colSheet === -1) colSheet = 2;
    if (colPass === -1) colPass = 3;

    let matchedUser = null;
    for (let i = headerRowIdx + 1; i < rawValues.length; i++) {
      const row = rawValues[i];
      const dispRow = displayValues[i] || row;
      const rowUser = cleanStr(row[colUser]);
      const rowNama = cleanStr(row[colNama]);
      const rowSheet = cleanStr(row[colSheet]);
      const rawPass = cleanPass(row[colPass]);
      const dispPass = cleanPass(dispRow[colPass]);
      const rowRole = colRole !== -1 ? cleanStr(row[colRole]) : '';
      const rowUnit = colUnit !== -1 ? cleanStr(row[colUnit]) : '';
      const rowNip = colNip !== -1 ? cleanStr(row[colNip]) : '';

      if (!rowUser && !rowNama) continue;

      const rowUserAlpha = getAlphaOnly(rowUser);
      const rowNamaAlpha = getAlphaOnly(rowNama);

      const isMatchUser = (
        inputUserAlpha === rowUserAlpha ||
        inputUserAlpha === rowNamaAlpha ||
        isUserAliasMatch(inputUserAlpha, rowUserAlpha) ||
        isUserAliasMatch(inputUserAlpha, rowNamaAlpha)
      );

      const isPassMatch = (rawPass !== '' && inputPassClean === rawPass) || (dispPass !== '' && inputPassClean === dispPass);

      if (isMatchUser && isPassMatch) {
        matchedUser = {
          username: rowUser || rowNama,
          namaPegawai: rowNama || rowUser,
          namaSheet: rowSheet || rowUser,
          role: rowRole,
          unit: rowUnit,
          nip: rowNip
        };
        break;
      }
    }

    if (!matchedUser) {
      return { success: false, message: "Username atau Password salah. Pastikan kredensial sesuai dengan sheet 'Users'." };
    }

    let targetSheet = findEmployeeSheet(ss, matchedUser.namaSheet, matchedUser.namaPegawai, matchedUser.username);
    let actualSheetName = targetSheet ? targetSheet.getName() : (matchedUser.namaSheet || matchedUser.namaPegawai);
    let jenisSheet = getSheetJenis(targetSheet, matchedUser, ss);

    let detectedRole = matchedUser.role;
    const uLower = matchedUser.username.toLowerCase();
    const rLower = (matchedUser.role || '').toLowerCase();

    if (rLower.includes('admin') || (!rLower && uLower === 'admin')) {
      detectedRole = 'Admin';
    } else if (rLower.includes('supervisor') || rLower.includes('kabag') || rLower.includes('kasubbag') || (!rLower && (uLower === 'supervisor' || uLower.includes('kabag') || uLower.includes('kasubbag')))) {
      detectedRole = 'Supervisor';
    } else if (rLower.includes('humas') || (!rLower && uLower.includes('humas'))) {
      detectedRole = 'Tim Umum dan Humas';
    } else if (rLower.includes('korlap') || rLower.includes('koordinator') || (!rLower && (uLower.includes('korlap') || uLower.includes('koordinator')))) {
      detectedRole = 'Koordinator Lapangan';
    } else if (rLower.includes('keamanan') || rLower.includes('satpam') || rLower.includes('security') || jenisSheet === 'KEAMANAN KANTOR') {
      detectedRole = 'Petugas Keamanan';
    } else if (rLower.includes('resepsionis') || rLower.includes('pelayanan') || jenisSheet === 'RESEPSIONIS') {
      detectedRole = 'Petugas Pelayanan';
    } else {
      detectedRole = 'Petugas Kebersihan';
    }

    const detectedUnit = determineUnit(jenisSheet, detectedRole, matchedUser.unit);

    const token = Utilities.getUuid();
    const cache = CacheService.getScriptCache();

    const sessionPayload = {
      username: matchedUser.username,
      namaPegawai: matchedUser.namaPegawai,
      namaSheet: actualSheetName,
      jenis: jenisSheet,
      role: detectedRole,
      unit: detectedUnit,
      nip: matchedUser.nip || '',
      loginTime: new Date().toISOString()
    };

    const sessDuration = (typeof SESSION_DURATION_SEC !== 'undefined' && SESSION_DURATION_SEC) ? SESSION_DURATION_SEC : 21600;
    cache.put(token, JSON.stringify(sessionPayload), sessDuration);

    // Sertakan daftar tahun tersedia langsung pada respons login agar frontend menghemat 1 round-trip
    let availableYearsData = null;
    try {
      if (typeof getAvailableYears === 'function') {
        const yrRes = getAvailableYears(token);
        if (yrRes && yrRes.success && yrRes.data) {
          availableYearsData = yrRes.data;
        }
      }
    } catch (eYrLogin) { /* abaikan fallback client */ }

    return {
      success: true,
      token: token,
      user: {
        username: matchedUser.username,
        namaPegawai: matchedUser.namaPegawai,
        jenis: jenisSheet,
        role: detectedRole,
        unit: detectedUnit,
        nip: matchedUser.nip || ''
      },
      availableYearsData: availableYearsData
    };

  } catch (err) {
    return { success: false, message: "Terjadi kesalahan server: " + err.message };
  }
}

function getSessionUser(token) {
  if (!token) return null;
  const cache = CacheService.getScriptCache();
  const raw = cache.get(token);
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch (e) {
    return null;
  }
}

function changeCredentials(token, oldPassword, newUsername, newPassword) {
  try {
    const session = getSessionUser(token);
    if (!session) {
      return { success: false, message: "Sesi telah berakhir atau tidak valid. Silakan login kembali." };
    }

    if (!oldPassword) {
      return { success: false, message: "Password saat ini wajib diisi untuk verifikasi keamanan." };
    }

    const cleanOldPass = cleanPass(oldPassword);
    const cleanNewUser = newUsername ? cleanStr(newUsername) : '';
    const cleanNewPass = newPassword ? cleanPass(newPassword) : '';

    if (!cleanNewUser && !cleanNewPass) {
      return { success: false, message: "Harap masukkan username baru atau password baru yang ingin diubah." };
    }

    if (cleanNewUser && cleanNewUser.length < 3) {
      return { success: false, message: "Username baru minimal harus terdiri dari 3 karakter." };
    }

    if (cleanNewPass && cleanNewPass.length < 4) {
      return { success: false, message: "Password baru minimal harus terdiri dari 4 karakter." };
    }

    const ss = getDb();
    if (!ss) {
      return { success: false, message: "Koneksi database spreadsheet gagal." };
    }

    const userSheet = findSheet(ss, "Users");
    if (!userSheet) {
      return { success: false, message: "Sheet 'Users' tidak ditemukan pada spreadsheet." };
    }

    const rawValues = userSheet.getDataRange().getValues();
    const displayValues = userSheet.getDataRange().getDisplayValues();
    if (rawValues.length < 2) {
      return { success: false, message: "Data pengguna kosong." };
    }

    // Temukan baris header dan indeks kolom secara dinamis
    let colUser = 0, colNama = 1, colSheet = 2, colPass = 3, colRole = -1, colUnit = -1, colNip = -1, colLastChange = -1;
    let headerRowIdx = 0;

    for (let r = 0; r < Math.min(5, rawValues.length); r++) {
      const row = rawValues[r];
      let cU = -1, cN = -1, cS = -1, cP = -1, cR = -1, cUn = -1, cNi = -1, cLc = -1, kw = 0;
      for (let c = 0; c < row.length; c++) {
        const h = cleanStr(row[c]).toLowerCase();
        if (h.includes('sheet')) { cS = c; kw++; }
        else if (h.includes('user')) { cU = c; kw++; }
        else if (h.includes('nama') || h.includes('pegawai')) { cN = c; kw++; }
        else if (h.includes('password') || h.includes('pass') || h.includes('sandi')) { cP = c; kw++; }
        else if (h.includes('role') || h.includes('jabatan')) { cR = c; kw++; }
        else if (h.includes('unit') || h.includes('kategori')) { cUn = c; kw++; }
        else if (h.includes('nip') || h === 'id' || h === 'id pegawai' || h === 'id_pegawai') { cNi = c; kw++; }
        else if (h.includes('terakhir') || h.includes('kredensial') || h.includes('ganti')) { cLc = c; kw++; }
      }
      if (kw >= 2 && (cU !== -1 || cP !== -1)) {
        if (cU !== -1) colUser = cU;
        if (cN !== -1) colNama = cN;
        if (cS !== -1) colSheet = cS;
        if (cP !== -1) colPass = cP;
        colRole = cR;
        colUnit = cUn;
        colNip = cNi;
        colLastChange = cLc;
        headerRowIdx = r;
        break;
      }
    }

    if (colLastChange === -1) {
      if (colRole === -1 && colUnit === -1 && colNip === -1 && rawValues[headerRowIdx].length <= 5) {
        colLastChange = 4;
      } else {
        colLastChange = Math.max(7, rawValues[headerRowIdx].length);
      }
    }

    // Cari baris pengguna saat ini di sheet Users (prioritas exact username, lalu exact nama pegawai; JANGAN mencocokkan 'Users' sebagai namaSheet)
    let userRowIndex = -1;
    let currentStoredUser = null;
    const sessionUserLower = cleanStr(session.username).toLowerCase();
    const sessionUserAlpha = getAlphaOnly(session.username);
    const sessionNamaAlpha = getAlphaOnly(session.namaPegawai);

    for (let i = headerRowIdx + 1; i < rawValues.length; i++) {
      const uName = cleanStr(rawValues[i][colUser]).toLowerCase();
      const uAlpha = getAlphaOnly(rawValues[i][colUser]);
      if (uName === sessionUserLower || (sessionUserAlpha && uAlpha === sessionUserAlpha)) {
        userRowIndex = i + 1;
        const rawPass = cleanPass(rawValues[i][colPass]);
        const dispPass = displayValues[i] ? cleanPass(displayValues[i][colPass]) : '';
        currentStoredUser = {
          username: cleanStr(rawValues[i][colUser]),
          namaPegawai: cleanStr(rawValues[i][colNama]),
          namaSheet: cleanStr(rawValues[i][colSheet]),
          password: dispPass || rawPass,
          rawPass: rawPass,
          dispPass: dispPass
        };
        break;
      }
    }

    if (userRowIndex === -1 && sessionNamaAlpha) {
      for (let i = headerRowIdx + 1; i < rawValues.length; i++) {
        const nPegAlpha = getAlphaOnly(rawValues[i][colNama]);
        if (nPegAlpha === sessionNamaAlpha) {
          userRowIndex = i + 1;
          const rawPass = cleanPass(rawValues[i][colPass]);
          const dispPass = displayValues[i] ? cleanPass(displayValues[i][colPass]) : '';
          currentStoredUser = {
            username: cleanStr(rawValues[i][colUser]),
            namaPegawai: cleanStr(rawValues[i][colNama]),
            namaSheet: cleanStr(rawValues[i][colSheet]),
            password: dispPass || rawPass,
            rawPass: rawPass,
            dispPass: dispPass
          };
          break;
        }
      }
    }

    if (!currentStoredUser || userRowIndex === -1) {
      return { success: false, message: "Data akun tidak ditemukan pada sheet Users." };
    }

    // Verifikasi kesesuaian password saat ini secara eksak
    const storedRaw = cleanPass(currentStoredUser.rawPass);
    const storedDisp = cleanPass(currentStoredUser.dispPass);
    if (cleanOldPass !== storedRaw && cleanOldPass !== storedDisp) {
      return { success: false, message: "Password saat ini salah. Perubahan kredensial ditolak." };
    }

    // Validasi duplikasi username baru dengan pengguna lain
    const targetUsername = cleanNewUser ? cleanNewUser : currentStoredUser.username;
    if (cleanNewUser && cleanNewUser.toLowerCase() !== currentStoredUser.username.toLowerCase()) {
      for (let i = headerRowIdx + 1; i < rawValues.length; i++) {
        if (i + 1 !== userRowIndex) {
          const otherUser = cleanStr(rawValues[i][colUser]).toLowerCase();
          if (otherUser === cleanNewUser.toLowerCase()) {
            return {
              success: false,
              message: "Username '" + cleanNewUser + "' sudah digunakan oleh pegawai lain. Silakan pilih username lain."
            };
          }
        }
      }
    }

    const targetPassword = cleanNewPass ? cleanNewPass : currentStoredUser.password;
    const nowTimestamp = Utilities.formatDate(new Date(), "Asia/Jakarta", "yyyy-MM-dd HH:mm:ss");

    // TULIS PERUBAHAN LANGSUNG KE SHEET USERS
    const lockCtx = acquireScriptLockSafe(10000);
    if (!lockCtx.acquired) {
      return { success: false, message: "Server sedang sibuk memproses permintaan lain. Silakan coba kembali." };
    }
    try {
      if (rawValues[headerRowIdx].length <= colLastChange || !rawValues[headerRowIdx][colLastChange]) {
        userSheet.getRange(headerRowIdx + 1, colLastChange + 1).setValue("Terakhir Ganti Kredensial");
        userSheet.getRange(headerRowIdx + 1, colLastChange + 1)
          .setBackground("#1e40af")
          .setFontColor("#ffffff")
          .setFontWeight("bold");
      }

      userSheet.getRange(userRowIndex, colUser + 1).setNumberFormat("@").setValue(String(targetUsername));
      userSheet.getRange(userRowIndex, colPass + 1).setNumberFormat("@").setValue(String(targetPassword));
      userSheet.getRange(userRowIndex, colLastChange + 1).setValue(nowTimestamp);

      // FLUSH LANGSUNG KE SPREADSHEET AGAR TERSIMPAN PERMANEN
      SpreadsheetApp.flush();
    } finally {
      releaseScriptLockSafe(lockCtx);
    }

    _cachedUserList = null;
    resetMemoryCache();
    clearScriptCacheKeys(["cache_all_users_list"]);

    // Perbarui sesi aktif di Cache dengan mempertahankan role, unit, dan nip
    const cache = CacheService.getScriptCache();
    const updatedPayload = {
      username: targetUsername,
      namaPegawai: session.namaPegawai,
      namaSheet: session.namaSheet,
      jenis: session.jenis,
      role: session.role,
      unit: session.unit,
      nip: session.nip || '',
      loginTime: session.loginTime || new Date().toISOString()
    };
    const sessDuration = (typeof SESSION_DURATION_SEC !== 'undefined' && SESSION_DURATION_SEC) ? SESSION_DURATION_SEC : 21600;
    cache.put(token, JSON.stringify(updatedPayload), sessDuration);

    return {
      success: true,
      message: "Username dan password berhasil disimpan di spreadsheet pada sheet Users!",
      user: {
        username: targetUsername,
        namaPegawai: session.namaPegawai,
        jenis: session.jenis,
        role: session.role,
        unit: session.unit,
        nip: session.nip || ''
      }
    };

  } catch (err) {
    return { success: false, message: "Terjadi kesalahan: " + err.message };
  }
}

/**
 * Logout & Menghapus Sesi Pengguna
 */

function logout(token) {
  try {
    if (token) {
      const cache = CacheService.getScriptCache();
      cache.remove(token);
    }
    return { success: true };
  } catch (err) {
    return { success: true };
  }
}

/**
 * FUNGSI SETUP DATABASE USERS OTOMATIS
 */

function getAllUsersList(ss) {
  if (_cachedUserList && _cachedUserList.length > 0) {
    return _cachedUserList;
  }

  const cachedUsers = getScriptCacheData("cache_all_users_list");
  if (cachedUsers && Array.isArray(cachedUsers) && cachedUsers.length > 0) {
    _cachedUserList = cachedUsers;
    return cachedUsers;
  }

  if (!ss) ss = getDb();
  if (!ss) return [];

  const userSheet = findSheet(ss, "Users");
  if (!userSheet) return [];

  const rawValues = userSheet.getDataRange().getValues();
  if (rawValues.length < 2) return [];

  let colUser = 0, colNama = 1, colSheet = 2, colPass = 3, colRole = -1, colUnit = -1, colNip = -1;
  let headerRowIdx = 0;

  for (let r = 0; r < Math.min(5, rawValues.length); r++) {
    const row = rawValues[r];
    let headerKeywords = 0;
    for (let c = 0; c < row.length; c++) {
      const h = cleanStr(row[c]).toLowerCase();
      if (h.includes('sheet')) { colSheet = c; headerKeywords++; }
      else if (h.includes('user')) { colUser = c; headerKeywords++; }
      else if (h.includes('nama') || h.includes('pegawai')) { colNama = c; headerKeywords++; }
      else if (h.includes('role') || h.includes('jabatan')) { colRole = c; headerKeywords++; }
      else if (h.includes('unit') || h.includes('kategori')) { colUnit = c; headerKeywords++; }
      else if (h.includes('nip') || h === 'id' || h === 'id pegawai' || h === 'id_pegawai') { colNip = c; headerKeywords++; }
    }
    if (headerKeywords >= 2) {
      headerRowIdx = r;
      break;
    }
  }

  const list = [];
  for (let i = headerRowIdx + 1; i < rawValues.length; i++) {
    const row = rawValues[i];
    const uName = cleanStr(row[colUser]);
    const nNama = cleanStr(row[colNama]);
    if (!uName && !nNama) continue;

    const uObj = {
      username: uName || nNama,
      namaPegawai: nNama || uName,
      namaSheet: cleanStr(row[colSheet]) || (uName || nNama),
      role: colRole !== -1 ? cleanStr(row[colRole]) : '',
      unit: colUnit !== -1 ? cleanStr(row[colUnit]) : '',
      nip: colNip !== -1 ? cleanStr(row[colNip]) : ''
    };

    const rLower = (uObj.role || '').toLowerCase();
    const uLower = (uObj.username || '').toLowerCase();
    const isMgmt = rLower.includes('admin') || rLower.includes('supervisor') || rLower.includes('kabag') ||
                   rLower.includes('humas') || rLower.includes('korlap') || rLower.includes('koordinator') ||
                   uLower === 'admin' || uLower === 'supervisor';

    if (isMgmt) {
      uObj.jenis = 'MANAJEMEN';
      uObj.unit = determineUnit(uObj.jenis, uObj.role, uObj.unit);
    } else {
      const targetSheet = (uObj.namaSheet && uObj.namaSheet.toLowerCase() !== 'users')
        ? findEmployeeSheet(ss, uObj.namaSheet, uObj.namaPegawai, uObj.username)
        : null;
      uObj.jenis = getSheetJenis(targetSheet, uObj, ss);
      uObj.unit = determineUnit(uObj.jenis, uObj.role, uObj.unit);
    }

    if (!uObj.role) {
      if (uLower.includes('admin')) uObj.role = 'Admin';
      else if (uLower.includes('supervisor') || uLower.includes('kabag')) uObj.role = 'Supervisor';
      else if (uLower.includes('humas')) uObj.role = 'Tim Umum dan Humas';
      else if (uLower.includes('korlap')) uObj.role = 'Koordinator Lapangan';
      else if (uObj.jenis === 'KEAMANAN KANTOR') uObj.role = 'Petugas Keamanan';
      else if (uObj.jenis === 'RESEPSIONIS') uObj.role = 'Petugas Pelayanan';
      else uObj.role = 'Petugas Kebersihan';
    }

    list.push(uObj);
  }

  _cachedUserList = list;
  putScriptCacheData("cache_all_users_list", list, 120);
  return list;
}

/**
 * FUNGSI SETUP DATABASE USERS OTOMATIS
 * Menginisialisasi sheet Users jika belum ada atau melengkapi akun default (18 Pegawai SIMPEL-KU).
 */
function setupAllUsers() {
  const ss = getDb();
  if (!ss) return "Database Spreadsheet tidak terhubung. Pastikan SPREADSHEET_ID valid.";

  let userSheet = ss.getSheetByName("Users");
  if (!userSheet) {
    userSheet = ss.insertSheet("Users");
  }

  const headers = ["Username", "Nama Pegawai", "Nama Sheet", "Password", "Role", "Unit", "NIP", "Terakhir Ganti Kredensial"];

  const allUsers = [
    ["admin",      "Administrator SIMPEL-KU",  "Users",          "admin123",  "Admin",               "Manajemen", "198501012010011001", ""],
    ["supervisor", "Supervisor / Kabag Umum",  "Users",          "spv123",    "Supervisor",          "Manajemen", "198002022005011002", ""],
    ["humas",      "Tim Umum dan Humas",       "Users",          "humas123",  "Tim Umum dan Humas",  "Umum",      "199003032015012003", ""],
    ["korlap",     "Koordinator Lapangan",     "Users",          "korlap123", "Koordinator Lapangan", "Umum",      "199204042017011004", ""],
    ["yuni",       "Yuni Juniarti",            "YuniJuniarti",   "yuni123",   "Petugas Kebersihan",  "Kebersihan","PJLP-KB-001",        ""],
    ["slamet",     "Slamet Riyadi",            "SlametRiyadi",   "slamet123", "Petugas Kebersihan",  "Kebersihan","PJLP-KB-002",        ""],
    ["dede",       "Nurramadhanial (Dede)",    "Nurramadhanial", "dede123",   "Petugas Kebersihan",  "Kebersihan","PJLP-KB-003",        ""],
    ["syukri",     "Muhammad Syukri",          "MSyukri",        "syukri123", "Petugas Kebersihan",  "Kebersihan","PJLP-KB-004",        ""],
    ["ramadhan",   "Ramadhan",                 "Ramadhan",       "rama123",   "Petugas Kebersihan",  "Kebersihan","PJLP-KB-005",        ""],
    ["mawardi",    "Mawardi",                  "Mawardi",        "mawardi123","Petugas Pelayanan",   "Pelayanan", "PJLP-PL-001",        ""],
    ["rania",      "Rania Naila Husna",        "RaniaNailaHusna","rania123",  "Petugas Pelayanan",   "Pelayanan", "PJLP-PL-002",        ""],
    ["alfiana",    "Alfiana Ayuni",            "AlfianaAyuni",   "alfiana123","Petugas Pelayanan",   "Pelayanan", "PJLP-PL-003",        ""],
    ["eddy",       "Eddy Suryadi",             "EddySuryadi",    "eddy123",   "Petugas Keamanan",    "Keamanan",  "PJLP-KM-001",        ""],
    ["reza",       "Syarif Reza Nopriadrian",  "SyReza",         "reza123",   "Petugas Keamanan",    "Keamanan",  "PJLP-KM-002",        ""],
    ["feri",       "Feri Yustami",             "FeriYustami",    "feri123",   "Petugas Keamanan",    "Keamanan",  "PJLP-KM-003",        ""],
    ["eko",        "Eko Prasetyo",             "EkoPrasetyo",    "eko123",    "Petugas Keamanan",    "Keamanan",  "PJLP-KM-004",        ""],
    ["agus",       "Agus Tetriansyah",         "AgusTetriansyah","agus123",   "Petugas Keamanan",    "Keamanan",  "PJLP-KM-005",        ""],
    ["rizki",      "Rizki Fadil",              "RizkiFadil",     "rizki123",  "Petugas Keamanan",    "Keamanan",  "PJLP-KM-006",        ""]
  ];

  if (userSheet.getLastRow() === 0) {
    userSheet.getRange(1, 1, 1, headers.length).setValues([headers]);
    userSheet.getRange(1, 1, 1, headers.length)
      .setBackground("#1e40af")
      .setFontColor("#ffffff")
      .setFontWeight("bold");
    userSheet.getRange(2, 1, allUsers.length, headers.length).setValues(allUsers);
    userSheet.autoResizeColumns(1, headers.length);
    _cachedUserList = null;
    resetMemoryCache();
    clearScriptCacheKeys(["cache_all_users_list"]);
    return "Setup Users Berhasil! " + allUsers.length + " akun default telah dibuat.";
  }

  const existingValues = userSheet.getDataRange().getValues();
  const existingUsernames = new Set();
  for (let i = 1; i < existingValues.length; i++) {
    const u = cleanStr(existingValues[i][0]).toLowerCase();
    if (u) existingUsernames.add(u);
  }

  const usersToAdd = [];
  for (let i = 0; i < allUsers.length; i++) {
    const targetU = allUsers[i][0].toLowerCase();
    if (!existingUsernames.has(targetU)) {
      usersToAdd.push(allUsers[i]);
    }
  }

  if (usersToAdd.length > 0) {
    userSheet.getRange(existingValues.length + 1, 1, usersToAdd.length, headers.length).setValues(usersToAdd);
  }

  _cachedUserList = null;
  resetMemoryCache();
  clearScriptCacheKeys(["cache_all_users_list"]);
  return "Sinkronisasi Users Berhasil! " + usersToAdd.length + " akun baru ditambahkan, total " + (existingValues.length - 1 + usersToAdd.length) + " akun aktif.";
}

function setupSampleDatabase() {
  return setupAllUsers();
}

// <<<<<<<<<< END MODUL: backend/Auth.gs <<<<<<<<<<


// >>>>>>>>>> MODUL: backend/BuktiDukung.gs >>>>>>>>>>

/**
 * ========================================================================
 * SIMPEL-KU - BUKTI DUKUNG & SUPERVISOR CHECKLIST VALIDATION MODULE
 * BPS Provinsi Kalimantan Barat
 * ========================================================================
 */

/**
 * Inisialisasi Sheet ValidasiDanBuktiDukung jika belum ada di Spreadsheet
 */
function setupBuktiDukungSheet(ss) {
  if (!ss) ss = getDb();
  if (!ss) return null;

  var sheetName = (typeof SHEET_NAMES !== 'undefined' && SHEET_NAMES.BUKTI_DUKUNG) ? SHEET_NAMES.BUKTI_DUKUNG : 'ValidasiDanBuktiDukung';
  var sh = findSheet(ss, sheetName);
  if (!sh) {
    sh = ss.insertSheet(sheetName);
    var headers = [
      "TaskKey", "Timestamp", "Tahun", "Bulan", "BulanNama", "Tanggal", "Waktu",
      "UnitKerja", "NamaPegawai", "Username", "Ruangan", "NamaTugas",
      "StatusPetugas", "StatusPengawas", "NamaPengawas", "WaktuValidasiPengawas",
      "AdaBuktiDukung", "FileIdDrive", "FileUrlDrive", "FileName",
      "Koordinat", "Lokasi", "Catatan"
    ];
    sh.appendRow(headers);
    sh.getRange(1, 1, 1, headers.length)
      .setBackground("#1e40af")
      .setFontColor("#ffffff")
      .setFontWeight("bold");
    sh.setFrozenRows(1);
  }
  return sh;
}

/**
 * Menghasilkan kunci unik task untuk integrasi data checklist & bukti dukung
 */
function generateTaskKey(tahun, bulan, tanggal, namaPegawaiOrUsername, ruangan, namaTugas) {
  var tThn = Number(tahun || 0);
  var tBln = Number(bulan || 0);
  var tTgl = Number(tanggal || 0);
  var pAlpha = getAlphaOnly(namaPegawaiOrUsername || '');
  var rAlpha = getAlphaOnly(ruangan || 'umum');
  var kAlpha = getAlphaOnly(namaTugas || '');
  return [tThn, tBln, tTgl, pAlpha, rAlpha, kAlpha].join('_');
}

/**
 * Resolves the precise Unit Kerja ('Kebersihan', 'Pelayanan', 'Keamanan') for an officer
 * based on officer name, username, payload unit, and session.
 */
function resolveUnitKerja(payloadUnit, empName, username, session) {
  var nameCheck = getAlphaOnly(empName || username || (session ? (session.namaPegawai || session.username) : ''));

  // 1. Cek daftar definitif Petugas Pelayanan / Resepsionis
  var pelayananNames = ['mawardi', 'ardi', 'ranianailahusna', 'rania', 'alfianaayuni', 'alfiana'];
  for (var i = 0; i < pelayananNames.length; i++) {
    var pAlpha = getAlphaOnly(pelayananNames[i]);
    if (nameCheck === pAlpha || (nameCheck.length >= 4 && (nameCheck.indexOf(pAlpha) >= 0 || pAlpha.indexOf(nameCheck) >= 0))) {
      return 'Pelayanan';
    }
  }

  // 2. Cek daftar definitif Petugas Keamanan / Satpam
  var securityNames = ['eddysuryadi', 'eddy', 'syarifrezanopriadrianalkadri', 'syarifreza', 'syreza', 'reza', 'feriyustami', 'feri', 'rizkifadil', 'rizki', 'ekoprasetyo', 'eko', 'agustetriansyah', 'agus'];
  for (var j = 0; j < securityNames.length; j++) {
    var sAlpha = getAlphaOnly(securityNames[j]);
    if (nameCheck === sAlpha || (nameCheck.length >= 4 && (nameCheck.indexOf(sAlpha) >= 0 || sAlpha.indexOf(nameCheck) >= 0))) {
      return 'Keamanan';
    }
  }

  // 3. Cek daftar definitif Petugas Kebersihan
  var kebersihanNames = ['yunijuniarti', 'yuni', 'slametriyadi', 'slamet', 'nurramadhanial', 'dede', 'muhammadsyukri', 'msyukri', 'syukri', 'ramadhan', 'rama'];
  for (var k = 0; k < kebersihanNames.length; k++) {
    var kAlpha = getAlphaOnly(kebersihanNames[k]);
    if (nameCheck === kAlpha || (nameCheck.length >= 4 && (nameCheck.indexOf(kAlpha) >= 0 || kAlpha.indexOf(nameCheck) >= 0))) {
      return 'Kebersihan';
    }
  }

  // 4. Jika payloadUnit diberikan secara eksplisit dan valid
  if (payloadUnit) {
    var pLower = String(payloadUnit).toLowerCase().trim();
    if (pLower === 'pelayanan' || pLower.includes('resepsionis') || pLower.includes('pst')) return 'Pelayanan';
    if (pLower === 'keamanan' || pLower.includes('security') || pLower.includes('satpam')) return 'Keamanan';
    if (pLower === 'kebersihan') return 'Kebersihan';
  }

  // 5. Cek session.unit
  if (session && session.unit) {
    var sLower = String(session.unit).toLowerCase().trim();
    if (sLower === 'pelayanan' || sLower.includes('resepsionis') || sLower.includes('pst')) return 'Pelayanan';
    if (sLower === 'keamanan' || sLower.includes('security') || sLower.includes('satpam')) return 'Keamanan';
    if (sLower === 'kebersihan') return 'Kebersihan';
  }

  return 'Kebersihan';
}

/**
 * Mendapatkan atau membuat folder anak di Google Drive (Mencegah duplikasi folder)
 */
function getOrCreateChildFolder(parentFolder, folderName, shareAnyoneWithLink) {
  var nameClean = String(folderName || '').trim();
  if (!nameClean) nameClean = 'Lainnya';

  try {
    var folders = parentFolder.getFoldersByName(nameClean);
    if (folders.hasNext()) {
      return folders.next();
    }

    var lockCtx = acquireScriptLockSafe(10000);
    if (!lockCtx.acquired) {
      throw new Error("Server sedang sibuk mengakses folder '" + nameClean + "'. Silakan coba kembali.");
    }
    try {
      var recheck = parentFolder.getFoldersByName(nameClean);
      if (recheck.hasNext()) {
        return recheck.next();
      }
      var created = parentFolder.createFolder(nameClean);
      if (shareAnyoneWithLink) {
        try {
          created.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
        } catch (eShare) { /* abaikan batasan domain */ }
      }
      return created;
    } finally {
      releaseScriptLockSafe(lockCtx);
    }
  } catch (err) {
    try {
      var checkFolders = parentFolder.getFoldersByName(nameClean);
      if (checkFolders.hasNext()) {
        return checkFolders.next();
      }
    } catch (eCheck) { /* ignore */ }
    throw new Error("Gagal membuat folder '" + nameClean + "': " + err.message);
  }
}

/**
 * Resolver Cerdas & Adaptif Folder Induk Google Drive:
 * 1. Mencoba mengakses Folder ID yang dikonfigurasi (GOOGLE_DRIVE_ROOT_FOLDER_ID)
 * 2. Menguji akses tulis ke folder target
 * 3. Jika folder target tidak dapat diakses (karena link belum ditambahkan ke Drive deployer,
 *    atau restriksi domain Workspace):
 *    - Otomatis fallback ke folder cadangan di My Drive deployer: "[SIMPEL-KU] Bukti Dukung Foto"
 *    - Menjamin proses upload bukti foto petugas TIDAK PERNAH MACET / GAGAL
 */
function resolveRootFolder(targetFolderId) {
  var configuredId = targetFolderId || (typeof GOOGLE_DRIVE_ROOT_FOLDER_ID !== 'undefined' ? GOOGLE_DRIVE_ROOT_FOLDER_ID : '');
  var fallbackFolderName = (typeof GOOGLE_DRIVE_FALLBACK_FOLDER_NAME !== 'undefined' ? GOOGLE_DRIVE_FALLBACK_FOLDER_NAME : '[SIMPEL-KU] Bukti Dukung Foto');
  
  var effectiveEmail = '';
  try {
    effectiveEmail = Session.getEffectiveUser().getEmail() || Session.getActiveUser().getEmail() || '';
  } catch (eEmail) { /* ignore */ }

  var issues = [];

  // Strategi 1: Coba akses folder ID yang dikonfigurasi
  if (configuredId) {
    try {
      var folder = DriveApp.getFolderById(configuredId);
      var folderName = folder.getName();
      return {
        folder: folder,
        folderId: configuredId,
        folderName: folderName,
        isFallback: false,
        note: "Menggunakan Folder Induk Utama (" + folderName + ")"
      };
    } catch (eTarget) {
      issues.push("Folder ID '" + configuredId + "' gagal diakses: " + eTarget.message);
    }
  }

  // Strategi 2: Cari apakah ada folder cadangan yang sudah dibuat sebelumnya di My Drive
  try {
    var existingFolders = DriveApp.getFoldersByName(fallbackFolderName);
    if (existingFolders.hasNext()) {
      var f = existingFolders.next();
      return {
        folder: f,
        folderId: f.getId(),
        folderName: f.getName(),
        isFallback: true,
        note: "Menggunakan folder cadangan: " + fallbackFolderName + " (Folder target ID " + configuredId + " belum dapat diakses)"
      };
    }
  } catch (eSearch) {
    issues.push("Pencarian folder cadangan gagal: " + eSearch.message);
  }

  // Strategi 3: Buat folder cadangan baru di Drive deployer
  try {
    var newFolder = DriveApp.createFolder(fallbackFolderName);
    try {
      newFolder.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
    } catch (eShare) { /* batasan domain */ }

    return {
      folder: newFolder,
      folderId: newFolder.getId(),
      folderName: fallbackFolderName,
      isFallback: true,
      note: "Dibuat otomatis folder cadangan: " + fallbackFolderName + " karena folder induk belum dihubungkan ke email script (" + (effectiveEmail || "deployer") + ")"
    };
  } catch (eCreate) {
    issues.push("Gagal membuat folder cadangan di Drive: " + eCreate.message);
  }

  // Jika semua gagal, kemungkinan besar OAuth scope DriveApp belum diotorisasi
  throw new Error(
    "Layanan Google Drive tidak dapat diakses (" + (issues.join(' | ') || 'Izin belum diotorisasi') + "). " +
    "Pastikan akun Google Apps Script (" + (effectiveEmail || "deployer") + ") telah mengotorisasi izin Google Drive."
  );
}

/**
 * Membaca seluruh data bukti dukung & status validasi pengawas pada bulan & tahun tertentu
 */
function getBuktiDukungMap(ss, bulan, tahun) {
  if (!ss) ss = getDb();
  if (!ss) return { map: {}, fallbackMap: {} };

  var selMonth = bulan ? Number(bulan) : null;
  var selYear = tahun ? Number(tahun) : null;
  var memKey = (selMonth || 'ALL') + '_' + (selYear || 'ALL');

  if (typeof _cachedBuktiDukungMap !== 'undefined' && _cachedBuktiDukungMap && _cachedBuktiDukungMap[memKey]) {
    return _cachedBuktiDukungMap[memKey];
  }

  var sheetName = (typeof SHEET_NAMES !== 'undefined' && SHEET_NAMES.BUKTI_DUKUNG) ? SHEET_NAMES.BUKTI_DUKUNG : 'ValidasiDanBuktiDukung';
  var sh = findSheet(ss, sheetName);
  if (!sh) return { map: {}, fallbackMap: {} };

  var values = sh.getDataRange().getValues();
  if (values.length < 2) return { map: {}, fallbackMap: {} };

  var map = {};
  var fallbackMap = {};

  for (var r = 1; r < values.length; r++) {
    var row = values[r];
    var taskKey = String(row[0] || '').trim();
    var rYear = Number(row[2] || 0);
    var rawRMonth = row[3];
    var rMonth = Number(rawRMonth || 0);
    if (!rMonth && typeof rawRMonth === 'string' && typeof MONTH_MAP_ID !== 'undefined') {
      rMonth = MONTH_MAP_ID[rawRMonth.toUpperCase().trim()] || 0;
    }
    var rDay = Number(row[5] || 0);

    if (selYear && rYear !== selYear) continue;
    if (selMonth && rMonth !== selMonth) continue;

    var record = {
      rowIndex: r + 1,
      taskKey: taskKey,
      timestamp: row[1] ? new Date(row[1]).toISOString() : '',
      tahun: rYear,
      bulan: rMonth,
      bulanNama: String(row[4] || ''),
      tanggal: rDay,
      waktu: String(row[6] || ''),
      unitKerja: String(row[7] || ''),
      namaPegawai: String(row[8] || ''),
      username: String(row[9] || ''),
      ruangan: String(row[10] || ''),
      namaTugas: String(row[11] || ''),
      statusPetugas: (row[12] === true || row[12] === 1 || String(row[12]).toUpperCase() === 'TRUE'),
      statusPengawas: (row[13] === true || row[13] === 1 || String(row[13]).toUpperCase() === 'TRUE'),
      namaPengawas: String(row[14] || ''),
      waktuValidasiPengawas: String(row[15] || ''),
      adaBuktiDukung: (row[16] === true || row[16] === 1 || String(row[16]).toUpperCase() === 'TRUE'),
      fileIdDrive: String(row[17] || ''),
      fileUrlDrive: String(row[18] || ''),
      fileName: String(row[19] || ''),
      koordinat: String(row[20] || ''),
      lokasi: String(row[21] || ''),
      catatan: String(row[22] || '')
    };

    function pickPreferredRecord(curRec, newRec) {
      if (!curRec) return newRec;
      if (!curRec.statusPengawas && newRec.statusPengawas) return newRec;
      if (curRec.statusPengawas && !newRec.statusPengawas) return curRec;
      if (!curRec.adaBuktiDukung && newRec.adaBuktiDukung) return newRec;
      if (newRec.timestamp && curRec.timestamp && newRec.timestamp > curRec.timestamp) return newRec;
      return (newRec.rowIndex > curRec.rowIndex && newRec.timestamp >= curRec.timestamp) ? newRec : curRec;
    }

    if (taskKey) {
      map[taskKey] = pickPreferredRecord(map[taskKey], record);
    }

    // Fallback key: tanggal_namaPegawaiAlpha_ruanganAlpha_tugasAlpha
    if (record.namaPegawai) {
      var fKey1 = [rDay, getAlphaOnly(record.namaPegawai), getAlphaOnly(record.ruangan), getAlphaOnly(record.namaTugas)].join('_');
      fallbackMap[fKey1] = pickPreferredRecord(fallbackMap[fKey1], record);
    }
    if (record.username) {
      var fKey2 = [rDay, getAlphaOnly(record.username), getAlphaOnly(record.ruangan), getAlphaOnly(record.namaTugas)].join('_');
      fallbackMap[fKey2] = pickPreferredRecord(fallbackMap[fKey2], record);
    }
  }

  var result = { map: map, fallbackMap: fallbackMap };
  if (typeof _cachedBuktiDukungMap !== 'undefined' && _cachedBuktiDukungMap) {
    _cachedBuktiDukungMap[memKey] = result;
  }
  return result;
}

/**
 * Mengunggah Foto Bukti Dukung ke Google Drive dengan struktur folder otomatis & bebas duplikat
 */
function uploadBuktiDukungFoto(token, payload) {
  try {
    var session = getSessionUser(token);
    if (!session) {
      return { success: false, message: "Sesi telah berakhir atau tidak valid. Silakan login kembali." };
    }

    if (!payload || !payload.imageBase64) {
      return { success: false, message: "Data foto bukti dukung tidak ditemukan." };
    }

    var ss = getDb();
    if (!ss) {
      return { success: false, message: "Koneksi spreadsheet gagal." };
    }

    var now = new Date();
    var currentYear = now.getFullYear();
    var currentMonth = now.getMonth() + 1;
    var currentDay = now.getDate();

    var targetTahun = payload.tahun ? Number(payload.tahun) : currentYear;
    var targetBulan = payload.bulan ? Number(payload.bulan) : currentMonth;
    var targetTanggal = payload.tanggal ? Number(payload.tanggal) : (payload.dayNum ? Number(payload.dayNum) : currentDay);

    if (isNaN(targetTahun) || targetTahun < 2020 || isNaN(targetBulan) || targetBulan < 1 || targetBulan > 12 || isNaN(targetTanggal) || targetTanggal < 1 || targetTanggal > 31) {
      return { success: false, message: "Tanggal, bulan, atau tahun bukti dukung tidak valid." };
    }

    var yearWriteAccess = checkYearAccess(ss, targetTahun, session, true);
    if (!yearWriteAccess.allowed) {
      return { success: false, message: yearWriteAccess.message };
    }

    var isManager = isManagerSession(session);
    var empName = isManager
      ? cleanStr(payload.targetNamaPegawai || payload.namaPegawai || session.namaPegawai || session.username)
      : cleanStr(session.namaPegawai || session.username);
    var username = isManager
      ? cleanStr(payload.targetUsername || payload.username || session.username)
      : cleanStr(session.username);
    var unitKerja = resolveUnitKerja(isManager ? payload.unit : session.unit, empName, username, session);
    var namaTugas = cleanStr(payload.namaTugas || payload.kegiatan || payload.item || 'Pelaksanaan Tugas');
    var ruangan = cleanStr(payload.ruangan || 'Area Umum');

    var monthNames = (typeof MONTH_NAMES_ID !== 'undefined' && MONTH_NAMES_ID) ? MONTH_NAMES_ID : [
      '', 'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
      'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
    ];
    var namaBulanStr = monthNames[targetBulan] || ('Bulan_' + targetBulan);

    // 1. Ekstrak dan Konversi Base64 ke Blob Foto (validasi format & ukuran)
    var base64Content = String(payload.imageBase64 || '').trim();
    if (base64Content.indexOf('base64,') >= 0) {
      base64Content = base64Content.split('base64,')[1];
    }
    if (!base64Content || base64Content.length > 7000000) {
      return { success: false, message: "Format atau ukuran foto bukti dukung tidak valid (maksimal 5 MB)." };
    }
    var imageBytes;
    try {
      imageBytes = Utilities.base64Decode(base64Content);
    } catch (eB64) {
      return { success: false, message: "Data foto base64 tidak valid: " + eB64.message };
    }
    if (!imageBytes || imageBytes.length === 0) {
      return { success: false, message: "Data foto kosong atau rusak." };
    }

    // Format Nama File: [NamaTugas]_[YYYY-MM-DD]_[HH-mm].jpg
    var cleanTaskSlug = namaTugas.replace(/[^a-zA-Z0-9]/g, '_').replace(/_+/g, '_').replace(/^_|_$/g, '').substring(0, 30);
    if (!cleanTaskSlug) cleanTaskSlug = 'Bukti_Tugas';

    var datePart = targetTahun + '-' +
      (targetBulan < 10 ? '0' + targetBulan : targetBulan) + '-' +
      (targetTanggal < 10 ? '0' + targetTanggal : targetTanggal);

    var timePart = '';
    if (payload.waktuWib) {
      var numsOnly = String(payload.waktuWib).replace(/[^0-9]/g, '-').replace(/-+/g, '-').replace(/^-|-$/g, '').substring(0, 5);
      if (numsOnly) timePart = numsOnly;
    }
    if (!timePart) {
      timePart = Utilities.formatDate(now, "GMT+7", "HH-mm");
    }

    var fileName = cleanTaskSlug + '_' + datePart + '_' + timePart + '.jpg';
    var imageBlob = Utilities.newBlob(imageBytes, 'image/jpeg', fileName);

    // 2. Akses Folder Induk Google Drive (Menggunakan Resolver Cerdas & Fallback)
    var rootFolderInfo;
    try {
      rootFolderInfo = resolveRootFolder(GOOGLE_DRIVE_ROOT_FOLDER_ID);
    } catch (eDrive) {
      return {
        success: false,
        message: "Gagal mengakses Google Drive: " + eDrive.message
      };
    }
    var rootFolder = rootFolderInfo.folder;

    // 3. Bangun Struktur Folder Secara Berjenjang Tanpa Duplikasi:
    // Folder Induk -> [Tahun] -> [Unit Kerja] -> [Bulan] -> [Nama Pegawai]
    var yearFolder = getOrCreateChildFolder(rootFolder, String(targetTahun));
    var unitFolder = getOrCreateChildFolder(yearFolder, unitKerja);
    var monthFolder = getOrCreateChildFolder(unitFolder, namaBulanStr);
    var employeeFolder = getOrCreateChildFolder(monthFolder, empName);

    // 4. Simpan File Foto ke Folder Pegawai
    var driveFile = employeeFolder.createFile(imageBlob);
    try {
      driveFile.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
    } catch (eShare) { /* abaikan jika pembatasan domain */ }

    var fileId = driveFile.getId();
    var fileUrl = driveFile.getUrl();

    // 5. Simpan / Perbarui Record di Sheet ValidasiDanBuktiDukung (dengan proteksi LockService)
    var sh = setupBuktiDukungSheet(ss);
    var taskKey = generateTaskKey(targetTahun, targetBulan, targetTanggal, username || empName, ruangan, namaTugas);

    var waktuStr = payload.waktuWib || (Utilities.formatDate(now, "GMT+7", "HH:mm:ss") + " WIB");
    var koordinatStr = cleanStr(payload.koordinat || '-');
    var lokasiStr = cleanStr(payload.lokasi || '-');
    var catatanStr = cleanStr(payload.catatan || '-');

    var lockCtx = acquireScriptLockSafe(15000);
    if (!lockCtx.acquired) {
      return { success: false, message: "Server sedang sibuk memproses permintaan lain. Silakan coba kembali." };
    }
    try {
      var values = sh.getDataRange().getValues();
      var existingRowIdx = -1;

      for (var r = 1; r < values.length; r++) {
        if (String(values[r][0] || '').trim() === taskKey) {
          existingRowIdx = r + 1;
          break;
        }
      }

      if (existingRowIdx === -1 && (empName || username) && namaTugas) {
        var targetUserAlpha = getAlphaOnly(username);
        var targetNamaAlpha = getAlphaOnly(empName);
        var targetTugasAlpha = getAlphaOnly(namaTugas);
        var targetRuangAlpha = getAlphaOnly(ruangan);

        for (var r2 = 1; r2 < values.length; r2++) {
          var row = values[r2];
          var rYear = Number(row[2] || 0);
          var rMonth = Number(row[3] || 0);
          var rDay = Number(row[5] || 0);
          var rUserAlpha = getAlphaOnly(String(row[9] || ''));
          var rNamaAlpha = getAlphaOnly(String(row[8] || ''));
          var rRuangAlpha = getAlphaOnly(String(row[10] || ''));
          var rTugasAlpha = getAlphaOnly(String(row[11] || ''));

          var isUserMatch = (
            (targetUserAlpha && (rUserAlpha === targetUserAlpha || rNamaAlpha === targetUserAlpha || isUserAliasMatch(rUserAlpha, targetUserAlpha))) ||
            (targetNamaAlpha && (rUserAlpha === targetNamaAlpha || rNamaAlpha === targetNamaAlpha || isUserAliasMatch(rNamaAlpha, targetNamaAlpha)))
          );
          var isRuangMatch = (!targetRuangAlpha || !rRuangAlpha || rRuangAlpha === targetRuangAlpha);

          if (rDay === targetTanggal && (!rMonth || rMonth === targetBulan) && (!rYear || rYear === targetTahun) && isUserMatch && isRuangMatch && rTugasAlpha === targetTugasAlpha) {
            existingRowIdx = r2 + 1;
            break;
          }
        }
      }

      var recordRow = [
        taskKey,
        now,
        targetTahun,
        targetBulan,
        namaBulanStr,
        targetTanggal,
        waktuStr,
        unitKerja,
        empName,
        username,
        ruangan,
        namaTugas,
        true, // StatusPetugas = TRUE karena ada bukti pelaksanaan
        existingRowIdx > 0 ? values[existingRowIdx - 1][13] : false, // StatusPengawas tetap
        existingRowIdx > 0 ? values[existingRowIdx - 1][14] : '',    // NamaPengawas tetap
        existingRowIdx > 0 ? values[existingRowIdx - 1][15] : '',    // WaktuValidasiPengawas tetap
        true, // AdaBuktiDukung = TRUE
        fileId,
        fileUrl,
        fileName,
        koordinatStr,
        lokasiStr,
        catatanStr
      ];

      if (existingRowIdx > 0) {
        sh.getRange(existingRowIdx, 1, 1, recordRow.length).setValues([recordRow]);
      } else {
        sh.appendRow(recordRow);
      }

      SpreadsheetApp.flush();
    } finally {
      releaseScriptLockSafe(lockCtx);
    }

    var empSheetForCache = findEmployeeSheet(ss, isManager ? payload.targetSheetName : session.namaSheet, empName, username, targetTahun);

    // Invalidate script caches
    clearScriptCacheKeys([
      "cache_spv_dash_" + targetBulan + "_" + targetTahun,
      "cache_rekap_terpadu_" + targetBulan + "_" + targetTahun,
      empSheetForCache ? ("cache_m_" + empSheetForCache.getName() + "_" + targetBulan + "_" + targetTahun) : null,
      "cache_gen_prep_" + getAlphaOnly(username || empName) + "_" + targetBulan + "_" + targetTahun,
      "cache_gen_prep_" + getAlphaOnly(empName) + "_" + targetBulan + "_" + targetTahun
    ]);
    resetMemoryCache();

    var successMsg = rootFolderInfo.isFallback
      ? "Bukti foto berhasil disimpan ke Google Drive (" + rootFolderInfo.folderName + ")! Catatan: " + rootFolderInfo.note
      : "Bukti dukung foto berhasil diunggah ke Google Drive!";

    return {
      success: true,
      message: successMsg,
      isFallbackFolder: rootFolderInfo.isFallback,
      data: {
        taskKey: taskKey,
        fileId: fileId,
        fileUrl: fileUrl,
        fileName: fileName,
        folderUsed: rootFolderInfo.folderName,
        isFallbackFolder: rootFolderInfo.isFallback,
        folderNote: rootFolderInfo.note,
        koordinat: koordinatStr,
        lokasi: lokasiStr,
        waktu: waktuStr,
        tanggal: targetTanggal,
        bulan: targetBulan,
        tahun: targetTahun,
        namaPegawai: empName,
        namaTugas: namaTugas,
        ruangan: ruangan,
        unitKerja: unitKerja
      }
    };

  } catch (err) {
    return {
      success: false,
      message: "Gagal mengunggah bukti foto: " + err.message
    };
  }
}

/**
 * Memperbarui Status Checklist / Validasi Pengawas (Bisa Centang & Uncheck)
 */
function updateSupervisorChecklist(token, payload) {
  try {
    var session = getSessionUser(token);
    if (!session) {
      return { success: false, message: "Sesi telah berakhir. Silakan login kembali." };
    }

    // Validasi Hak Akses Pengawas
    if (!isManagerSession(session)) {
      return { success: false, message: "Akses ditolak. Hanya Pengawas atau Admin yang dapat memvalidasi checklist tugas." };
    }

    if (!payload) {
      return { success: false, message: "Data validasi tidak lengkap." };
    }

    var ss = getDb();
    if (!ss) {
      return { success: false, message: "Koneksi spreadsheet gagal." };
    }

    var now = new Date();
    var targetTahun = payload.tahun ? Number(payload.tahun) : now.getFullYear();
    var targetBulan = payload.bulan ? Number(payload.bulan) : (now.getMonth() + 1);
    var targetTanggal = payload.tanggal ? Number(payload.tanggal) : (payload.dayNum ? Number(payload.dayNum) : now.getDate());

    if (isNaN(targetTahun) || targetTahun < 2020 || isNaN(targetBulan) || targetBulan < 1 || targetBulan > 12 || isNaN(targetTanggal) || targetTanggal < 1 || targetTanggal > 31) {
      return { success: false, message: "Tanggal, bulan, atau tahun validasi tidak valid." };
    }

    var yearWriteAccessSup = checkYearAccess(ss, targetTahun, session, true);
    if (!yearWriteAccessSup.allowed) {
      return { success: false, message: yearWriteAccessSup.message };
    }

    var empName = cleanStr(payload.namaPegawai || payload.pegawai || '');
    var username = cleanStr(payload.username || '');
    var ruangan = cleanStr(payload.ruangan || 'Area Umum');
    var namaTugas = cleanStr(payload.namaTugas || payload.item || payload.kegiatan || '');
    var unitKerja = resolveUnitKerja(payload.unit || payload.unitKerja, empName, username, session);

    var newStatus = (payload.newStatus === true || payload.newStatus === '1' || payload.newStatus === 1 || String(payload.newStatus).toUpperCase() === 'TRUE');

    var taskKey = payload.taskKey || generateTaskKey(targetTahun, targetBulan, targetTanggal, username || empName, ruangan, namaTugas);

    var sh = setupBuktiDukungSheet(ss);
    var supervisorName = session.namaPegawai || session.username || 'Pengawas';
    var waktuValidasiStr = Utilities.formatDate(now, "GMT+7", "dd/MM/yyyy HH:mm:ss") + " WIB";

    var monthNames = (typeof MONTH_NAMES_ID !== 'undefined' && MONTH_NAMES_ID) ? MONTH_NAMES_ID : [
      '', 'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
      'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
    ];
    var namaBulanStr = monthNames[targetBulan] || ('Bulan_' + targetBulan);

    var willCheckStaff = (newStatus && (payload.alsoCheckStaff === true || payload.statusPetugas === true));
    var empSheet = findEmployeeSheet(ss, payload.targetSheetName, empName, username, targetTahun);

    var lockCtx = acquireScriptLockSafe(15000);
    if (!lockCtx.acquired) {
      return { success: false, message: "Server sedang sibuk memproses permintaan lain. Silakan coba kembali." };
    }
    try {
      var values = sh.getDataRange().getValues();
      var existingRowIdx = -1;

      for (var r = 1; r < values.length; r++) {
        if (String(values[r][0] || '').trim() === taskKey) {
          existingRowIdx = r + 1;
          break;
        }
      }

      // Jika belum ada row taskKey exact, cari fallback (tanggal + nama + ruangan + tugas)
      if (existingRowIdx === -1 && (empName || username) && namaTugas) {
        var targetUserAlpha = getAlphaOnly(username);
        var targetNamaAlpha = getAlphaOnly(empName);
        var targetTugasAlpha = getAlphaOnly(namaTugas);
        var targetRuangAlpha = getAlphaOnly(ruangan);

        for (var r = 1; r < values.length; r++) {
          var row = values[r];
          var rYear = Number(row[2] || 0);
          var rMonth = Number(row[3] || 0);
          var rDay = Number(row[5] || 0);
          var rUserVal = String(row[9] || '').trim();
          var rNamaVal = String(row[8] || '').trim();
          var rUserAlpha = getAlphaOnly(rUserVal);
          var rNamaAlpha = getAlphaOnly(rNamaVal);
          var rRuangAlpha = getAlphaOnly(String(row[10] || ''));
          var rTugas = getAlphaOnly(String(row[11] || ''));

          var isUserMatch = (
            (targetUserAlpha && (rUserAlpha === targetUserAlpha || rNamaAlpha === targetUserAlpha || isUserAliasMatch(rUserAlpha, targetUserAlpha))) ||
            (targetNamaAlpha && (rUserAlpha === targetNamaAlpha || rNamaAlpha === targetNamaAlpha || isUserAliasMatch(rNamaAlpha, targetNamaAlpha)))
          );
          var isRuangMatch = (!targetRuangAlpha || !rRuangAlpha || rRuangAlpha === targetRuangAlpha);

          if (rDay === targetTanggal && (!rMonth || rMonth === targetBulan) && (!rYear || rYear === targetTahun) && isUserMatch && isRuangMatch && rTugas === targetTugasAlpha) {
            existingRowIdx = r + 1;
            break;
          }
        }
      }

      if (existingRowIdx > 0) {
        var rowToUpdate = values[existingRowIdx - 1].slice();
        while (rowToUpdate.length < 23) rowToUpdate.push('');
        rowToUpdate[1] = now; // Timestamp
        if (willCheckStaff) {
          rowToUpdate[12] = true; // StatusPetugas = TRUE
        }
        rowToUpdate[13] = newStatus; // StatusPengawas
        rowToUpdate[14] = newStatus ? supervisorName : ''; // NamaPengawas
        rowToUpdate[15] = newStatus ? waktuValidasiStr : ''; // WaktuValidasiPengawas
        if (payload.catatan) {
          rowToUpdate[22] = payload.catatan;
        }
        sh.getRange(existingRowIdx, 1, 1, 23).setValues([rowToUpdate.slice(0, 23)]);
      } else {
        var newRow = [
          taskKey,
          now,
          targetTahun,
          targetBulan,
          namaBulanStr,
          targetTanggal,
          Utilities.formatDate(now, "GMT+7", "HH:mm:ss") + " WIB",
          unitKerja,
          empName,
          username,
          ruangan,
          namaTugas,
          (willCheckStaff ? true : (payload.statusPetugas !== undefined ? Boolean(payload.statusPetugas) : false)), // StatusPetugas
          newStatus, // StatusPengawas
          newStatus ? supervisorName : '',
          newStatus ? waktuValidasiStr : '',
          false, // AdaBuktiDukung
          '',    // FileIdDrive
          '',    // FileUrlDrive
          '',    // FileName
          '',    // Koordinat
          '',    // Lokasi
          payload.catatan || '-'
        ];
        sh.appendRow(newRow);
      }

      // Jika willCheckStaff, perbarui juga sheet personal pegawai jika ada (validasi baris/kolom)
      if (willCheckStaff && empSheet) {
        try {
          var rIdx = Number(payload.sheetRowIndex || 0);
          var cIdx = Number(payload.colIndex || 0);
          var parsedCheck = readSheetMonitoring(empSheet, targetBulan, targetTahun);
          var validItem = parsedCheck && parsedCheck.items
            ? parsedCheck.items.find(function(it) { return it.sheetRowIndex === rIdx; })
            : null;
          if (!validItem && namaTugas && parsedCheck && parsedCheck.items) {
            validItem = parsedCheck.items.find(function(it) {
              return it.kegiatan === namaTugas || getAlphaOnly(it.kegiatan) === getAlphaOnly(namaTugas);
            });
          }
          if (validItem && validItem.colMapping && validItem.colMapping[targetTanggal]) {
            empSheet.getRange(validItem.sheetRowIndex, validItem.colMapping[targetTanggal]).setValue(true);
          } else if (rIdx >= 3 && cIdx >= 2 && rIdx <= empSheet.getLastRow() && cIdx <= empSheet.getLastColumn()) {
            empSheet.getRange(rIdx, cIdx).setValue(true);
          }
        } catch (eEmpSh) {}
      }

      SpreadsheetApp.flush();
    } finally {
      releaseScriptLockSafe(lockCtx);
    }

    // Invalidate script caches
    clearScriptCacheKeys([
      "cache_spv_dash_" + targetBulan + "_" + targetTahun,
      "cache_rekap_terpadu_" + targetBulan + "_" + targetTahun,
      empSheet ? ("cache_m_" + empSheet.getName() + "_" + targetBulan + "_" + targetTahun) : null,
      "cache_gen_prep_" + getAlphaOnly(username || empName) + "_" + targetBulan + "_" + targetTahun,
      "cache_gen_prep_" + getAlphaOnly(empName) + "_" + targetBulan + "_" + targetTahun
    ]);
    resetMemoryCache();

    return {
      success: true,
      message: newStatus ? "Tugas berhasil divalidasi oleh Pengawas!" : "Checklist validasi Pengawas berhasil dibatalkan.",
      data: {
        taskKey: taskKey,
        statusPengawas: newStatus,
        namaPengawas: newStatus ? supervisorName : '',
        waktuValidasiPengawas: newStatus ? waktuValidasiStr : '',
        namaPegawai: empName,
        namaTugas: namaTugas,
        tanggal: targetTanggal,
        bulan: targetBulan,
        tahun: targetTahun
      }
    };

  } catch (err) {
    return {
      success: false,
      message: "Gagal memperbarui checklist pengawas: " + err.message
    };
  }
}

/**
 * Mengambil data bukti dukung untuk tabel atau laporan
 */
function getBuktiDukungData(token, bulan, tahun, unit, namaPegawai) {
  try {
    var session = getSessionUser(token);
    if (!session) {
      return { success: false, message: "Sesi telah berakhir." };
    }

    var ss = getDb();
    if (!ss) return { success: false, message: "Koneksi spreadsheet gagal." };

    var bMap = getBuktiDukungMap(ss, bulan, tahun);
    var list = Object.values(bMap.map);

    if (!isManagerSession(session)) {
      var selfUserAlpha = getAlphaOnly(session.username || '');
      var selfNamaAlpha = getAlphaOnly(session.namaPegawai || '');
      list = list.filter(function(item) {
        var iUserAlpha = getAlphaOnly(item.username || '');
        var iNamaAlpha = getAlphaOnly(item.namaPegawai || '');
        return (selfUserAlpha && (iUserAlpha === selfUserAlpha || iNamaAlpha === selfUserAlpha)) ||
               (selfNamaAlpha && (iUserAlpha === selfNamaAlpha || iNamaAlpha === selfNamaAlpha));
      });
    } else {
      if (unit && unit !== 'SEMUA') {
        list = list.filter(function(item) {
          return (item.unitKerja || '').toUpperCase() === unit.toUpperCase();
        });
      }

      if (namaPegawai && namaPegawai !== 'SEMUA') {
        var nAlpha = getAlphaOnly(namaPegawai);
        list = list.filter(function(item) {
          return getAlphaOnly(item.namaPegawai) === nAlpha || getAlphaOnly(item.username) === nAlpha;
        });
      }
    }

    list.sort(function(a, b) {
      return (b.tanggal || 0) - (a.tanggal || 0);
    });

    return {
      success: true,
      data: list
    };

  } catch (err) {
    return {
      success: false,
      message: "Gagal memuat data bukti dukung: " + err.message
    };
  }
}

/**
 * ========================================================================
 * FUNGSI DIAGNOSTIK & OTORISASI GOOGLE DRIVE
 * ========================================================================
 * Jalankan fungsi ini langsung dari Editor Google Apps Script (Run / Jalankan)
 * untuk:
 * 1. Memicu dialog otorisasi izin Drive (Review Permissions -> Allow) jika belum.
 * 2. Menguji apakah akun deployer dapat mengakses folder target 1WvFEHzdredv8wQEBRivNY9iDk5C6iktR.
 * 3. Menguji hak akses baca, tulis (create folder/file), dan hapus.
 * 4. Menghasilkan rekomendasi tindakan jika ada kendala hak akses.
 */
function testGoogleDriveAccess() {
  var report = {
    timestamp: new Date().toISOString(),
    configuredFolderId: (typeof GOOGLE_DRIVE_ROOT_FOLDER_ID !== 'undefined') ? GOOGLE_DRIVE_ROOT_FOLDER_ID : '',
    activeUser: '',
    effectiveUser: '',
    driveServiceReady: false,
    targetFolderAccessible: false,
    targetFolderName: '',
    canCreateFile: false,
    fallbackFolderAccessible: false,
    recommendations: []
  };

  try {
    report.effectiveUser = Session.getEffectiveUser().getEmail() || '(Akun Deployer)';
    report.activeUser = Session.getActiveUser().getEmail() || '(Akun Aktif)';
  } catch (e) {
    report.effectiveUser = 'Tidak terdeteksi';
  }

  // 1. Uji Layanan Drive Dasar
  try {
    var rootDrive = DriveApp.getRootFolder();
    report.driveServiceReady = !!rootDrive;
    Logger.log("[OK] Layanan DriveApp berhasil diakses oleh akun: " + report.effectiveUser);
  } catch (eDrive) {
    report.driveServiceReady = false;
    report.recommendations.push(
      "KRUSIAL: Izin akses Google Drive belum diotorisasi di Apps Script. " +
      "Klik tombol 'Run / Jalankan' pada fungsi testGoogleDriveAccess di editor Apps Script, " +
      "lalu klik 'Review Permissions' dan 'Allow' untuk memberikan izin akses Google Drive."
    );
    Logger.log("[FAIL] Layanan DriveApp gagal: " + eDrive.message);
    return report;
  }

  // 2. Uji Akses Folder Target yang Dikonfigurasi
  var folderId = report.configuredFolderId;
  if (!folderId) {
    report.recommendations.push("Konfigurasi GOOGLE_DRIVE_ROOT_FOLDER_ID masih kosong.");
  } else {
    try {
      var targetFolder = DriveApp.getFolderById(folderId);
      report.targetFolderAccessible = true;
      report.targetFolderName = targetFolder.getName();
      Logger.log("[OK] Folder target terdeteksi: " + report.targetFolderName + " (ID: " + folderId + ")");

      // Uji izin tulis (membuat file dummy sementara)
      try {
        var testBlob = Utilities.newBlob("SIMPEL-KU Test Access: " + new Date().toISOString(), "text/plain", "simpelku_test_write.tmp");
        var testFile = targetFolder.createFile(testBlob);
        report.canCreateFile = true;
        testFile.setTrashed(true); // Langsung hapus file uji
        Logger.log("[OK] Berhasil membuat dan menghapus file uji di folder target. Hak akses Editor LENGKAP & VALID!");
      } catch (eWrite) {
        report.canCreateFile = false;
        report.recommendations.push(
          "Folder target dapat dilihat tapi TIDAK DAPAT DITULIS (Read-Only): " + eWrite.message + ". " +
          "Pastikan folder induk dibagikan sebagai 'Editor' ke email: " + report.effectiveUser
        );
        Logger.log("[FAIL] Gagal menulis ke folder target: " + eWrite.message);
      }

    } catch (eTarget) {
      report.targetFolderAccessible = false;
      Logger.log("[FAIL] Folder target ID '" + folderId + "' tidak dapat diakses: " + eTarget.message);
      report.recommendations.push(
        "PENYEBAB: Folder Google Drive (" + folderId + ") dibagikan dengan link 'Siapa saja yang memiliki link', " +
        "tetapi akun Google script (" + report.effectiveUser + ") belum memiliki folder tersebut di inventaris Drive-nya.\n" +
        "SOLUSI:\n" +
        "1. Buka folder di browser: https://drive.google.com/drive/folders/" + folderId + "\n" +
        "2. Klik 'Bagikan' (Share) dan masukkan email akun deployer script (" + report.effectiveUser + ") sebagai 'Editor'.\n" +
        "3. ATAU buka link tersebut saat login dengan akun script (" + report.effectiveUser + "), lalu klik 'Tambahkan pintasan ke Drive' (Add shortcut to Drive)."
      );
    }
  }

  // 3. Uji Kesiapan Folder Cadangan Fallback
  try {
    var fallbackName = (typeof GOOGLE_DRIVE_FALLBACK_FOLDER_NAME !== 'undefined') ? GOOGLE_DRIVE_FALLBACK_FOLDER_NAME : '[SIMPEL-KU] Bukti Dukung Foto';
    var fallbackFolders = DriveApp.getFoldersByName(fallbackName);
    report.fallbackFolderAccessible = true;
    if (fallbackFolders.hasNext()) {
      Logger.log("[OK] Folder cadangan fallback siap di Drive: " + fallbackName);
    } else {
      Logger.log("[INFO] Folder cadangan fallback akan dibuat otomatis saat pertama kali upload diperlukan.");
    }
  } catch (eFb) {
    report.fallbackFolderAccessible = false;
    Logger.log("[FAIL] Folder fallback bermasalah: " + eFb.message);
  }

  Logger.log("=== LAPORAN DIAGNOSTIK GOOGLE DRIVE SELESAI ===");
  Logger.log(JSON.stringify(report, null, 2));
  return report;
}

/**
 * ========================================================================
 * FITUR GENERATE REKAPITULASI LAPORAN PER KEGIATAN, GOOGLE DOCS & KIPAPP
 * ========================================================================
 */

/**
 * Mengubah kata kerja awalan menjadi kata benda untuk narasi Rincian Kegiatan
 */
function convertVerbsToNouns(text) {
  if (!text) return '';
  var s = String(text).trim();

  var replacements = [
    { from: /^mengatur dan mengarahkan/i, to: 'pengaturan dan pengarahan' },
    { from: /^menyapu dan mengepel/i, to: 'penyapuan dan pengepelan' },
    { from: /^mengecek dan memastikan/i, to: 'pengecekan dan pemastian' },
    { from: /^membuka dan menutup/i, to: 'pembukaan dan penutupan' },
    { from: /^membersihkan/i, to: 'pembersihan' },
    { from: /^mengatur/i, to: 'pengaturan' },
    { from: /^mengarahkan/i, to: 'pengarahan' },
    { from: /^menyapu/i, to: 'penyapuan' },
    { from: /^mengepel/i, to: 'pengepelan' },
    { from: /^melayani/i, to: 'pelayanan' },
    { from: /^mengecek/i, to: 'pengecekan' },
    { from: /^memeriksa/i, to: 'pemeriksaan' },
    { from: /^menjaga/i, to: 'penjagaan' },
    { from: /^mencatat/i, to: 'pencatatan' },
    { from: /^menyiram/i, to: 'penyiraman' },
    { from: /^merapikan/i, to: 'perapian' },
    { from: /^membuka/i, to: 'pembukaan' },
    { from: /^menutup/i, to: 'penutupan' },
    { from: /^mengawasi/i, to: 'pengawasan' },
    { from: /^memantau/i, to: 'pemantauan' },
    { from: /^mengontrol/i, to: 'pengontrolan' },
    { from: /^memastikan/i, to: 'pemastian' },
    { from: /^membuang/i, to: 'pembuangan' },
    { from: /^menguras/i, to: 'pengurasan' },
    { from: /^mengisi/i, to: 'pengisian' },
    { from: /^mengganti/i, to: 'penggantian' },
    { from: /^memperbaiki/i, to: 'perbaikan' },
    { from: /^menyiapkan/i, to: 'penyiapan' },
    { from: /^mengoperasikan/i, to: 'pengoperasian' },
    { from: /^mengunci/i, to: 'penguncian' },
    { from: /^mengamankan/i, to: 'pengamanan' },
    { from: /^menerima/i, to: 'penerimaan' },
    { from: /^mengantar/i, to: 'pengantaran' },
    { from: /^membantu/i, to: 'bantuan' },
    { from: /^mengikuti/i, to: 'keikutsertaan' }
  ];

  for (var i = 0; i < replacements.length; i++) {
    if (replacements[i].from.test(s)) {
      return s.replace(replacements[i].from, replacements[i].to);
    }
  }

  return s.charAt(0).toLowerCase() + s.slice(1);
}

/**
 * Format narasi rincian kegiatan sesuai spesifikasi:
 * Contoh: "Terlaksananya pengaturan dan pengarahan parkiran kendaraan roda-2 dan roda-4 sebanyak 25 kali selama periode 1–31 Oktober 2026."
 */
function formatRincianKegiatanNarrative(namaTugas, jumlah, periodeStr) {
  var cleanTugas = String(namaTugas || '').trim();
  var converted = convertVerbsToNouns(cleanTugas);
  var countStr = String(jumlah !== undefined && jumlah !== null ? jumlah : 0);
  return "Terlaksananya " + converted + " sebanyak " + countStr + " kali selama periode " + periodeStr + ".";
}

/**
 * Sanitasi nama berkas agar aman dari karakter terlarang Google Drive / OS
 */
function sanitizeFileName(str) {
  if (!str) return 'Dokumen';
  return String(str)
    .replace(/[\\\/\:\*\?\"\<\>\|]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Memformat nama ruangan menjadi Capitalize Each Word
 * Contoh: "RUANG SEKRETARIS PIMPINAN" -> "Ruang Sekretaris Pimpinan"
 */
function formatRuanganCapitalizeEachWord(ruangan) {
  if (ruangan === null || ruangan === undefined) return '';
  var s = String(ruangan).trim();
  if (!s) return '';
  return s.toLowerCase().replace(/(^|[^a-zA-Z\u00C0-\u024F'])([a-zA-Z\u00C0-\u024F])/g, function(match, sep, ch) {
    return sep + ch.toUpperCase();
  });
}

/**
 * Mengembalikan nama ruangan spesifik dalam format Capitalize Each Word,
 * atau string kosong jika ruangan kosong / generik ('-', 'Area Umum', 'Umum')
 */
function getFormattedSpecificRuangan(ruangan) {
  var raw = String(ruangan || '').trim();
  if (!raw || raw === '-' || raw === 'Area Umum' || raw === 'Umum') return '';
  return formatRuanganCapitalizeEachWord(raw);
}

/**
 * Mencocokkan foto bukti dukung dengan suatu kegiatan / tugas
 * Mendukung filter spesifik ruangan (jika tersedia) dan anti-duplikasi per tanggal pelaksanaan.
 */
function findPhotosForTask(allPhotos, taskKegiatan, ruangan) {
  if (!allPhotos || !Array.isArray(allPhotos) || allPhotos.length === 0) return [];
  var taskAlpha = getAlphaOnly(taskKegiatan || '');
  if (!taskAlpha) return [];

  var hasRuang = Boolean(ruangan && String(ruangan).trim() && String(ruangan).trim() !== '-' && String(ruangan).trim() !== 'Area Umum' && String(ruangan).trim() !== 'Umum');
  var targetRuangAlpha = hasRuang ? getAlphaOnly(ruangan) : '';

  // 1. Filter seluruh foto yang sesuai dengan uraian kegiatan / tugas dan ruangan
  var matched = allPhotos.filter(function(p) {
    if (!p || !p.fileId) return false;
    var pAlpha = getAlphaOnly(p.namaTugas || '');
    if (!pAlpha) return false;

    // Validasi kesesuaian ruangan terlebih dahulu jika kegiatan memiliki ruangan spesifik
    if (hasRuang) {
      var pRuangRaw = String(p.ruangan || '').trim();
      var pIsGenericRuang = (!pRuangRaw || pRuangRaw === '-' || pRuangRaw === 'Area Umum' || pRuangRaw === 'Umum');
      if (!pIsGenericRuang) {
        var pRuangAlpha = getAlphaOnly(pRuangRaw);
        var isRuangMatch = (pRuangAlpha === targetRuangAlpha) ||
          (targetRuangAlpha.length >= 4 && pRuangAlpha.length >= 4 && (targetRuangAlpha.indexOf(pRuangAlpha) !== -1 || pRuangAlpha.indexOf(targetRuangAlpha) !== -1));
        if (!isRuangMatch) return false;
      }
    }

    // a. Cocok persis alpha
    if (pAlpha === taskAlpha) return true;

    // b. Substring utuh jika panjang karakter min 10 char
    if (taskAlpha.length >= 10 && pAlpha.length >= 10) {
      if (taskAlpha.indexOf(pAlpha) !== -1 || pAlpha.indexOf(taskAlpha) !== -1) return true;
    }

    // c. Kata kunci signifikan (> 4 char) harus cocok minimal 75% dari jumlah kata signifikan
    var taskWords = (taskKegiatan || '').toLowerCase().split(/[\s\-_,\.\/]+/).filter(function(w) { return w.length > 4; });
    var pWords = (p.namaTugas || '').toLowerCase().split(/[\s\-_,\.\/]+/).filter(function(w) { return w.length > 4; });
    if (taskWords.length < 2 || pWords.length < 2) return false;

    var matches = 0;
    for (var i = 0; i < taskWords.length; i++) {
      var tw = taskWords[i];
      for (var j = 0; j < pWords.length; j++) {
        var pw = pWords[j];
        if (tw === pw || (tw.length >= 6 && pw.length >= 6 && (tw.indexOf(pw) !== -1 || pw.indexOf(tw) !== -1))) {
          matches++;
          break;
        }
      }
    }
    var minRequired = Math.max(2, Math.ceil(Math.min(taskWords.length, pWords.length) * 0.75));
    return (matches >= minRequired);
  });

  if (matched.length === 0) return [];

  // 1.b Jika ada foto yang cocok spesifik dengan ruangan ini, utamakan foto spesifik ruangan dibandingkan foto ruangan umum
  if (hasRuang) {
    var exactRoomMatched = matched.filter(function(p) {
      var pRuangAlpha = getAlphaOnly(p.ruangan || '');
      if (!pRuangAlpha) return false;
      return (pRuangAlpha === targetRuangAlpha) ||
        (targetRuangAlpha.length >= 4 && pRuangAlpha.length >= 4 && (targetRuangAlpha.indexOf(pRuangAlpha) !== -1 || pRuangAlpha.indexOf(targetRuangAlpha) !== -1));
    });
    if (exactRoomMatched.length > 0) {
      matched = exactRoomMatched;
    }
  }

  // 2. Pemeriksaan Duplikasi: Pastikan setiap tanggal pelaksanaan hanya memiliki SATU foto dokumentasi
  var photosByDate = {};
  var seenFileIds = {};

  for (var i = 0; i < matched.length; i++) {
    var p = matched[i];
    if (seenFileIds[p.fileId]) continue; // Cegah duplikasi fileId yang sama persis
    seenFileIds[p.fileId] = true;

    var tglKey = Number(p.tanggal) || 0;
    var groupKey = (tglKey > 0) ? String(tglKey) : ('file_' + p.fileId);

    if (!photosByDate[groupKey]) {
      photosByDate[groupKey] = p;
    } else {
      // Jika terdapat beberapa foto pada tanggal yang sama, pilih satu foto yang sesuai sebagai dokumentasi utama:
      // Prioritas 1: Foto yang telah divalidasi pengawas (statusPengawas === true)
      // Prioritas 2: Foto unggahan terbaru (berdasarkan timestamp / waktu)
      var currentBest = photosByDate[groupKey];
      var isCurrentValidated = !!currentBest.statusPengawas;
      var isNewValidated = !!p.statusPengawas;

      if (!isCurrentValidated && isNewValidated) {
        photosByDate[groupKey] = p;
      } else if (isCurrentValidated === isNewValidated) {
        var curTs = String(currentBest.timestamp || '');
        var newTs = String(p.timestamp || '');
        if (newTs && curTs && newTs !== curTs) {
          if (newTs > curTs) photosByDate[groupKey] = p;
        } else {
          var curWaktu = String(currentBest.waktu || '');
          var newWaktu = String(p.waktu || '');
          if (newWaktu && newWaktu > curWaktu) {
            photosByDate[groupKey] = p;
          } else if (!curWaktu && newWaktu) {
            photosByDate[groupKey] = p;
          }
        }
      }
    }
  }

  // 3. Konversi ke array dan urutkan secara kronologis berdasarkan tanggal pelaksanaan
  var result = [];
  for (var k in photosByDate) {
    result.push(photosByDate[k]);
  }

  result.sort(function(a, b) {
    var tA = Number(a.tanggal) || 0;
    var tB = Number(b.tanggal) || 0;
    if (tA !== tB) return tA - tB;
    return String(a.waktu || '').localeCompare(String(b.waktu || ''));
  });

  return result;
}

/**
 * Mengecek apakah suatu kegiatan adalah baris 'HITUNG SKOR' yang harus dikecualikan
 */
function isHitungSkorTask(taskName) {
  if (!taskName) return false;
  var s = String(taskName).trim().toUpperCase();
  var sAlpha = (typeof getAlphaOnly === 'function') ? getAlphaOnly(s) : s.replace(/[^a-zA-Z0-9]/g, '').toLowerCase();
  return (
    s.indexOf('HITUNG SKOR') !== -1 ||
    s.indexOf('HITUNG_SKOR') !== -1 ||
    sAlpha.indexOf('hitungskor') !== -1 ||
    s.indexOf('TOTAL SKOR') !== -1
  );
}

/**
 * Memfilter daftar kegiatan agar hanya memproses kegiatan yang:
 * 1. Bukan kegiatan 'HITUNG SKOR'
 * 2. Memiliki dokumentasi / foto bukti dukung yang valid
 */
function filterEligibleBuktiDukungTasks(items, allPhotos) {
  if (!items || !Array.isArray(items)) return [];
  return items.filter(function(item) {
    var namaTugas = (item && item.kegiatan) ? String(item.kegiatan).trim() : '';
    if (!namaTugas) return false;

    // 1. Pengecualian Dokumen HITUNG SKOR
    if (isHitungSkorTask(namaTugas)) return false;

    // 2. Ketersediaan Dokumentasi / Foto Bukti Dukung
    var photos = findPhotosForTask(allPhotos, namaTugas, item.ruangan);
    if (!photos || !Array.isArray(photos) || photos.length === 0) {
      return false; // Lewati kegiatan yang belum memiliki dokumentasi foto
    }

    return true;
  });
}

/**
 * Format string tanggal pelaksanaan foto dokumentasi.
 * Menghasilkan format tunggal dan konsisten: "Hari, DD Bulan YYYY - HH:mm:ss WIB"
 * Mencegah pengulangan tanggal seperti "4 November 2026 (Rabu, 4 November 2026 - 07:44:59 WIB)".
 */
function formatPhotoDateStr(photo, periodeStr) {
  if (!photo) return '';
  var w = photo.waktu ? String(photo.waktu).trim() : '';

  // 1. Jika w sudah lengkap memuat nama hari dan tanggal (misal: "Rabu, 4 November 2026 - 07:44:59 WIB")
  if (w && /^(senin|selasa|rabu|kamis|jumat|sabtu|minggu)/i.test(w)) {
    return w.replace(/\s*WIB\s*WIB/gi, ' WIB');
  }

  // 2. Jika w sudah memuat tanggal lengkap "DD Bulan YYYY - HH:mm:ss WIB"
  if (w && /^\d{1,2}\s+[a-zA-Z]+\s+\d{4}/.test(w)) {
    var matchDate = w.match(/^(\d{1,2})\s+([a-zA-Z]+)\s+(\d{4})/);
    if (matchDate) {
      var dDay = parseInt(matchDate[1], 10);
      var dMonStr = matchDate[2].toLowerCase();
      var dYear = parseInt(matchDate[3], 10);
      var monthsID = ['januari', 'februari', 'maret', 'april', 'mei', 'juni', 'juli', 'agustus', 'september', 'oktober', 'november', 'desember'];
      var dMonIdx = monthsID.indexOf(dMonStr);
      if (dMonIdx !== -1) {
        var dObj = new Date(dYear, dMonIdx, dDay);
        var daysID = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
        var dayName = daysID[dObj.getDay()];
        return (dayName + ", " + w).replace(/\s*WIB\s*WIB/gi, ' WIB');
      }
    }
    return w.replace(/\s*WIB\s*WIB/gi, ' WIB');
  }

  // 3. Ekstraksi tanggal, bulan, tahun untuk menyusun format standar
  var tgl = photo.tanggal ? parseInt(photo.tanggal, 10) : null;
  var thn = photo.tahun ? parseInt(photo.tahun, 10) : null;
  var bln = photo.bulan ? parseInt(photo.bulan, 10) : null;
  var blnNama = photo.bulanNama ? String(photo.bulanNama).trim() : '';

  var monthsList = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];

  if (periodeStr && (!thn || !bln || !blnNama)) {
    for (var m = 0; m < monthsList.length; m++) {
      if (new RegExp(monthsList[m], 'i').test(periodeStr)) {
        if (!bln) bln = m + 1;
        if (!blnNama) blnNama = monthsList[m];
        break;
      }
    }
    var yrMatch = String(periodeStr).match(/\b(20\d{2})\b/);
    if (yrMatch && !thn) {
      thn = parseInt(yrMatch[1], 10);
    }
  }

  var hariStr = '';
  if (tgl && bln && thn) {
    try {
      var dateObj = new Date(thn, bln - 1, tgl);
      var daysArr = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
      hariStr = daysArr[dateObj.getDay()];
    } catch (eDate) {}
  }

  var datePart = '';
  if (hariStr && tgl && blnNama && thn) {
    datePart = hariStr + ", " + tgl + " " + blnNama + " " + thn;
  } else if (tgl && blnNama && thn) {
    datePart = tgl + " " + blnNama + " " + thn;
  } else if (tgl) {
    var blnThn = '';
    if (periodeStr) {
      var parts = String(periodeStr).trim().split(/\s+/);
      blnThn = parts.length >= 3 ? parts.slice(1).join(' ') : periodeStr;
    }
    datePart = tgl + " " + blnThn;
  } else {
    datePart = periodeStr || '';
  }

  if (w) {
    var cleanTime = w.replace(/\s*WIB\s*WIB/gi, ' WIB');
    if (!/WIB$/i.test(cleanTime) && /^\d{1,2}:\d{2}/.test(cleanTime)) {
      cleanTime += " WIB";
    }
    return datePart ? (datePart + " - " + cleanTime).trim() : cleanTime.trim();
  }

  return datePart.trim();
}

/**
 * Membaca seluruh file Google Docs di folder Bukti Dukung sekaligus ke dalam memori
 * untuk mempercepat proses pencarian (mengeliminasi ratusan roundtrip Drive API).
 */
function getFolderDocCache(folder) {
  var cache = { byExactName: {}, byId: {}, list: [] };
  if (!folder) return cache;
  try {
    var files = folder.getFiles();
    var docMime = (typeof MimeType !== 'undefined' && MimeType.GOOGLE_DOCS) ? MimeType.GOOGLE_DOCS : 'application/vnd.google-apps.document';
    while (files.hasNext()) {
      var f = files.next();
      var mime = f.getMimeType();
      if (mime !== docMime && mime !== 'application/vnd.google-apps.document') continue;
      var fName = f.getName();
      var fId = f.getId();
      cache.byExactName[fName] = f;
      if (fId) cache.byId[fId] = f;
      cache.list.push({
        file: f,
        id: fId,
        name: fName,
        nameAlpha: getAlphaOnly(fName)
      });
    }
  } catch (err) {
    Logger.log("getFolderDocCache error: " + err.message);
  }
  return cache;
}

/**
 * Membaca seluruh file PDF di folder Bukti Dukung PDF sekaligus ke dalam memori
 */
function getFolderPdfCache(pdfFolder) {
  var cache = { byName: {}, byAlpha: {}, byId: {}, list: [] };
  if (!pdfFolder) return cache;
  try {
    var files = pdfFolder.getFiles();
    while (files.hasNext()) {
      var f = files.next();
      var fName = f.getName();
      var fId = f.getId();
      var fAlpha = getAlphaOnly(fName);
      cache.byName[fName] = f;
      if (fAlpha) {
        if (!cache.byAlpha[fAlpha]) cache.byAlpha[fAlpha] = [];
        cache.byAlpha[fAlpha].push(f);
      }
      if (fId) cache.byId[fId] = f;
      cache.list.push(f);
    }
  } catch (err) {
    Logger.log("getFolderPdfCache error: " + err.message);
  }
  return cache;
}

/**
 * Menghasilkan signature unik dari isi dokumen kegiatan (kuantitas + periode + daftar foto)
 * untuk mendeteksi secara instan apakah Google Doc perlu ditulis ulang atau sudah mutakhir.
 */
function buildDocSignature(item, periodeStr, matchingPhotos) {
  var kuantitas = (item && item.selesai !== undefined) ? item.selesai : ((item && item.target) || 0);
  var ruang = (item && item.ruangan) ? getAlphaOnly(item.ruangan) : '';
  var tugas = (item && item.kegiatan) ? getAlphaOnly(item.kegiatan) : '';
  var photoIds = (matchingPhotos || []).map(function(p) {
    return (p.fileId || '') + ':' + (p.tanggal || '');
  }).join(',');
  return 'SIMPELKU_SIG_v3|' + ruang + '|' + tugas + '|' + kuantitas + '|' + periodeStr + '|' + photoIds;
}

/**
 * Mencari Google Docs yang sudah ada di folder Bukti Dukung (mencegah duplikasi & mencegah tabrakan nama)
 * Menggunakan pencocokan nama eksak dan full-alpha tanpa pemotongan 20 karakter.
 */
function findExistingDocFile(folder, taskKegiatan, empName, bulanNama, tahun, folderCache, ruangan) {
  if (isHitungSkorTask(taskKegiatan)) return null;
  try {
    var ruangClean = getFormattedSpecificRuangan(ruangan);
    var hasRuang = Boolean(ruangClean);
    var docTitlePrefix = hasRuang ? (sanitizeFileName(ruangClean) + " - ") : "";
    var expectedDocName = "Bukti Dukung - " + docTitlePrefix + sanitizeFileName(taskKegiatan) + " - " + cleanStr(empName) + " - " + bulanNama + " " + tahun;
    var expectedAlpha = getAlphaOnly(expectedDocName);

    var legacyDocNameNoRuang = "Bukti Dukung - " + sanitizeFileName(taskKegiatan) + " - " + cleanStr(empName) + " - " + bulanNama + " " + tahun;
    var legacyAlphaNoRuang = getAlphaOnly(legacyDocNameNoRuang);

    if (folderCache) {
      if (folderCache.byExactName && folderCache.byExactName[expectedDocName]) {
        return folderCache.byExactName[expectedDocName];
      }
      for (var k = 0; k < folderCache.list.length; k++) {
        var it = folderCache.list[k];
        if (it.nameAlpha === expectedAlpha) {
          return it.file;
        }
        if (!hasRuang && it.nameAlpha === legacyAlphaNoRuang) {
          return it.file;
        }
      }
      return null;
    }

    // Direct scan fallback jika folderCache tidak diberikan
    var files = folder.getFilesByName(expectedDocName);
    var docMime = (typeof MimeType !== 'undefined' && MimeType.GOOGLE_DOCS) ? MimeType.GOOGLE_DOCS : 'application/vnd.google-apps.document';
    while (files.hasNext()) {
      var f = files.next();
      var mime = f.getMimeType();
      if (mime === docMime || mime === 'application/vnd.google-apps.document') {
        return f;
      }
    }

    var allFiles = folder.getFiles();
    while (allFiles.hasNext()) {
      var f2 = allFiles.next();
      var mime2 = f2.getMimeType();
      if (mime2 !== docMime && mime2 !== 'application/vnd.google-apps.document') continue;
      var fAlpha = getAlphaOnly(f2.getName());
      if (fAlpha === expectedAlpha || (!hasRuang && fAlpha === legacyAlphaNoRuang)) {
        return f2;
      }
    }
  } catch (err) {
    Logger.log("Pencarian file doc gagal: " + err.message);
  }
  return null;
}

/**
 * Menyusun tata letak & isi Google Docs sesuai referensi gambar BUKTI DUKUNG DOKUMENTASI
 */
function buildGoogleDocContent(doc, task, empName, periodeStr, photos) {
  if (!photos || !Array.isArray(photos) || photos.length === 0) {
    throw new Error("Kegiatan '" + ((task && task.kegiatan) || '') + "' tidak memiliki dokumentasi atau bukti dukung foto.");
  }
  if (task && isHitungSkorTask(task.kegiatan)) {
    throw new Error("Kegiatan HITUNG SKOR dikecualikan dari pembuatan dokumen bukti dukung.");
  }

  var body = doc.getBody();
  body.clear();
  try { body.editAsText().setForegroundColor("#000000"); } catch (eBodyColor) {}

  // Konfigurasi Margin Halaman A4
  body.setMarginTop(54);
  body.setMarginBottom(54);
  body.setMarginLeft(72);
  body.setMarginRight(72);

  // 1. JUDUL HALAMAN UTAMA: BUKTI DUKUNG DOKUMENTASI
  var titlePara = body.appendParagraph("BUKTI DUKUNG DOKUMENTASI");
  titlePara.setAlignment(DocumentApp.HorizontalAlignment.CENTER);
  titlePara.setFontFamily("Arial");
  titlePara.setFontSize(13);
  titlePara.setBold(true);
  try { titlePara.editAsText().setForegroundColor("#000000"); } catch (eColor) {}
  titlePara.setSpacingBefore(10);
  titlePara.setSpacingAfter(26);

  // 2. IDENTITAS PEGAWAI (Tanpa NIP, Jabatan Staf Bagian Umum, Titik Dua Rapi)
  var idTable = body.appendTable([
    ["NAMA PEGAWAI", ": " + empName],
    ["JABATAN", ": Staf Bagian Umum"],
    ["TANGGAL PELAKSANAAN", ": " + periodeStr]
  ]);
  idTable.setBorderWidth(0);
  idTable.setColumnWidth(0, 160);
  idTable.setColumnWidth(1, 310);

  for (var r = 0; r < 3; r++) {
    var idRow = idTable.getRow(r);
    for (var c = 0; c < 2; c++) {
      var cell = idRow.getCell(c);
      cell.setFontFamily("Arial");
      cell.setFontSize(10.5);
      cell.setPaddingTop(3);
      cell.setPaddingBottom(3);
      cell.setPaddingLeft(0);
      cell.setPaddingRight(0);
      try { cell.editAsText().setForegroundColor("#000000"); } catch (eColor) {}
      var pChild = cell.getChild(0);
      if (pChild && pChild.asParagraph) {
        pChild.asParagraph().setSpacingAfter(0);
        if (c === 0) pChild.asParagraph().setBold(true);
      }
    }
  }

  // Jeda ruang sebelum tabel penugasan
  var spacer1 = body.appendParagraph("");
  spacer1.setSpacingBefore(12);
  spacer1.setSpacingAfter(12);

  // 3. TABEL PENUGASAN (URAIAN KEGIATAN & RINCIAN KEGIATAN)
  var taskRuangan = getFormattedSpecificRuangan(task && task.ruangan);
  var displayKegiatan = taskRuangan ? (taskRuangan + " - " + (task.kegiatan || '-')) : (task.kegiatan || '-');
  var narrativeText = taskRuangan
    ? ("Terlaksananya " + convertVerbsToNouns(task.kegiatan || '') + " pada " + taskRuangan + " sebanyak " + (task.selesai || 0) + " kali selama periode " + periodeStr + ".")
    : formatRincianKegiatanNarrative(task.kegiatan, task.selesai || 0, periodeStr);

  var taskTable = body.appendTable([
    ["URAIAN KEGIATAN", "RINCIAN KEGIATAN"],
    [displayKegiatan, narrativeText]
  ]);
  taskTable.setBorderWidth(1);
  taskTable.setBorderColor("#000000");
  taskTable.setColumnWidth(0, 205);
  taskTable.setColumnWidth(1, 265);

  // Baris Header Tabel
  var thRow = taskTable.getRow(0);
  for (var thC = 0; thC < 2; thC++) {
    var thCell = thRow.getCell(thC);
    thCell.setFontFamily("Arial");
    thCell.setFontSize(10.5);
    thCell.setPaddingTop(8);
    thCell.setPaddingBottom(8);
    thCell.setPaddingLeft(10);
    thCell.setPaddingRight(10);
    try { thCell.editAsText().setForegroundColor("#000000"); } catch (eColor) {}
    var thP = thCell.getChild(0);
    if (thP && thP.asParagraph) {
      thP.asParagraph().setAlignment(DocumentApp.HorizontalAlignment.CENTER);
      thP.asParagraph().setBold(true);
      thP.asParagraph().setSpacingAfter(0);
    }
  }

  // Baris Isi Data Tabel
  var tbRow = taskTable.getRow(1);
  for (var tbC = 0; tbC < 2; tbC++) {
    var tbCell = tbRow.getCell(tbC);
    tbCell.setFontFamily("Arial");
    tbCell.setFontSize(10);
    tbCell.setPaddingTop(8);
    tbCell.setPaddingBottom(8);
    tbCell.setPaddingLeft(10);
    tbCell.setPaddingRight(10);
    try { tbCell.editAsText().setForegroundColor("#000000"); } catch (eColor) {}
    var tbP = tbCell.getChild(0);
    if (tbP && tbP.asParagraph) {
      tbP.asParagraph().setAlignment(DocumentApp.HorizontalAlignment.LEFT);
      tbP.asParagraph().setLineSpacing(1.15);
      tbP.asParagraph().setSpacingAfter(0);
    }
  }

  // 4. PEMISAH HALAMAN (Page Break) MENUJU LAMPIRAN DOKUMENTASI
  body.appendPageBreak();

  // 5. JUDUL LAMPIRAN DOKUMENTASI
  var lampiranTitle = body.appendParagraph("LAMPIRAN DOKUMENTASI");
  lampiranTitle.setAlignment(DocumentApp.HorizontalAlignment.CENTER);
  lampiranTitle.setFontFamily("Arial");
  lampiranTitle.setFontSize(13);
  lampiranTitle.setBold(true);
  try { lampiranTitle.editAsText().setForegroundColor("#000000"); } catch (eColor) {}
  lampiranTitle.setSpacingBefore(10);
  lampiranTitle.setSpacingAfter(24);

  // 6. PENYISIPAN FOTO BUKTI DUKUNG DENGAN CAPTION RAPI
  if (photos && photos.length > 0) {
    // Maksimal 10 foto yang disematkan langsung sebagai gambar ke dalam dokumen
    // Sisa foto dilampirkan secara rapi di bawahnya dalam bentuk tabel tautan berkas Google Drive beserta tanggal pelaksanaannya
    var maxPhotos = 10;
    var photosToInsert = photos.slice(0, maxPhotos);
    var remainingPhotos = (photos.length > maxPhotos) ? photos.slice(maxPhotos) : [];

    for (var i = 0; i < photosToInsert.length; i++) {
      var p = photosToInsert[i];
      try {
        var imgFile = DriveApp.getFileById(p.fileId);
        var imgBlob = imgFile.getBlob();

        var imgPara = body.appendParagraph("");
        imgPara.setAlignment(DocumentApp.HorizontalAlignment.CENTER);
        imgPara.setSpacingBefore(6);
        imgPara.setSpacingAfter(6);

        var docImg = imgPara.appendInlineImage(imgBlob);

        var origW = docImg.getWidth();
        var origH = docImg.getHeight();
        var maxW = 460;
        var maxH = 340;
        var finalW = origW;
        var finalH = origH;

        if (finalW > maxW) {
          var ratio = maxW / finalW;
          finalW = maxW;
          finalH = Math.round(finalH * ratio);
        }
        if (finalH > maxH) {
          var ratioH = maxH / finalH;
          finalH = maxH;
          finalW = Math.round(finalW * ratioH);
        }
        if (finalW > 0 && finalH > 0) {
          docImg.setWidth(finalW);
          docImg.setHeight(finalH);
        }

        var capPara = body.appendParagraph("Bukti Dokumentasi #" + (i + 1));
        capPara.setAlignment(DocumentApp.HorizontalAlignment.CENTER);
        capPara.setFontFamily("Arial");
        capPara.setFontSize(10);
        capPara.setBold(true);
        capPara.setItalic(true);
        try { capPara.editAsText().setForegroundColor("#000000"); } catch (eColor) {}
        capPara.setSpacingBefore(4);
        capPara.setSpacingAfter(18);

        if (i < photosToInsert.length - 1) {
          var betweenSpacer = body.appendParagraph("");
          betweenSpacer.setSpacingBefore(0);
          betweenSpacer.setSpacingAfter(12);
        }
      } catch (eImg) {
        var errPara = body.appendParagraph("[Foto Bukti Dokumentasi #" + (i + 1) + " tidak dapat dimuat: " + eImg.message + "]");
        errPara.setAlignment(DocumentApp.HorizontalAlignment.CENTER);
        errPara.setFontSize(9);
        errPara.setItalic(true);
        try { errPara.editAsText().setForegroundColor("#000000"); } catch (eColor) {}
        errPara.setSpacingAfter(12);
      }
    }

    // Jika ada sisa foto di atas 10, lampirkan pada halaman baru dalam bentuk tabel tautan berkas foto secara rapi dengan tanggal pelaksanaan
    if (remainingPhotos.length > 0) {
      var remPageBreak = body.appendPageBreak();
      try {
        var pbParent = remPageBreak.getParent();
        if (pbParent && pbParent.asParagraph) {
          pbParent.asParagraph().setSpacingBefore(0);
          pbParent.asParagraph().setSpacingAfter(0);
          pbParent.asParagraph().setFontSize(1);
        }
      } catch (ePb) {}

      var notePara = body.appendParagraph("Daftar Tautan Bukti Foto Dokumentasi Tambahan:");
      notePara.setAlignment(DocumentApp.HorizontalAlignment.LEFT);
      notePara.setFontFamily("Arial");
      notePara.setFontSize(10.5);
      notePara.setBold(true);
      try { notePara.editAsText().setForegroundColor("#000000"); } catch (eColor) {}
      notePara.setSpacingBefore(10);
      notePara.setSpacingAfter(4);

      var subNote = body.appendParagraph("(Menampilkan 10 foto dokumentasi utama di atas. Foto ke-11 s.d. " + photos.length + " dapat diakses langsung melalui tautan berkas Google Drive berikut):");
      subNote.setAlignment(DocumentApp.HorizontalAlignment.LEFT);
      subNote.setFontFamily("Arial");
      subNote.setFontSize(9);
      subNote.setItalic(true);
      try { subNote.editAsText().setForegroundColor("#000000"); } catch (eColor) {}
      subNote.setSpacingBefore(0);
      subNote.setSpacingAfter(8);

      var remTableData = [
        ["No", "Tanggal Pelaksanaan", "Tautan Berkas Foto (Google Drive)"]
      ];

      for (var r = 0; r < remainingPhotos.length; r++) {
        var remP = remainingPhotos[r];
        var remIdx = maxPhotos + r + 1;
        var remDateStr = formatPhotoDateStr(remP, periodeStr) || periodeStr;
        remTableData.push([String(remIdx), remDateStr, "Buka File Foto #" + remIdx]);
      }

      var remTable = body.appendTable(remTableData);
      remTable.setBorderWidth(1);
      remTable.setBorderColor("#cbd5e1");
      remTable.setColumnWidth(0, 35);
      remTable.setColumnWidth(1, 180);
      remTable.setColumnWidth(2, 255);

      // Format Header Tabel Tautan
      var rHeaderRow = remTable.getRow(0);
      for (var hc = 0; hc < 3; hc++) {
        var hCell = rHeaderRow.getCell(hc);
        hCell.setBackgroundColor("#f1f5f9");
        hCell.setPaddingTop(5);
        hCell.setPaddingBottom(5);
        hCell.setPaddingLeft(6);
        hCell.setPaddingRight(6);
        var hp = hCell.getChild(0);
        if (hp && hp.asParagraph) {
          hp.asParagraph().setFontFamily("Arial");
          hp.asParagraph().setFontSize(9.5);
          hp.asParagraph().setBold(true);
          hp.asParagraph().setAlignment(hc === 0 ? DocumentApp.HorizontalAlignment.CENTER : DocumentApp.HorizontalAlignment.LEFT);
          try { hp.asParagraph().editAsText().setForegroundColor("#000000"); } catch (eColor) {}
        }
      }

      // Format Baris Data & Hyperlink Berkas Foto
      for (var r = 0; r < remainingPhotos.length; r++) {
        var remP = remainingPhotos[r];
        var remIdx = maxPhotos + r + 1;
        var remUrl = remP.fileUrl || (remP.fileId ? ("https://drive.google.com/file/d/" + remP.fileId + "/view") : '');
        var dataRow = remTable.getRow(r + 1);

        for (var c = 0; c < 3; c++) {
          var cell = dataRow.getCell(c);
          if (r % 2 === 1) cell.setBackgroundColor("#f8fafc");
          cell.setPaddingTop(4);
          cell.setPaddingBottom(4);
          cell.setPaddingLeft(6);
          cell.setPaddingRight(6);
          var cp = cell.getChild(0);
          if (cp && cp.asParagraph) {
            cp.asParagraph().setFontFamily("Arial");
            cp.asParagraph().setFontSize(9);
            if (c === 0) {
              cp.asParagraph().setAlignment(DocumentApp.HorizontalAlignment.CENTER);
              cp.asParagraph().setBold(true);
              try { cp.asParagraph().editAsText().setForegroundColor("#000000"); } catch (eColor) {}
            } else if (c === 2 && remUrl) {
              cp.asParagraph().editAsText().setLinkUrl(remUrl);
              try { cp.asParagraph().editAsText().setForegroundColor("#2563eb"); } catch (eF) {}
              cp.asParagraph().editAsText().setUnderline(true);
            } else {
              try { cp.asParagraph().editAsText().setForegroundColor("#000000"); } catch (eColor) {}
            }
          }
        }
      }
    }
  } else {
    // Sesuai aturan: dokumen bukti dukung tidak dibuat jika tidak memiliki foto dokumentasi
    throw new Error("Kegiatan '" + ((task && task.kegiatan) || '') + "' tidak memiliki dokumentasi atau bukti dukung foto.");
  }
}

/**
 * ========================================================================
 * PERSISTENSI ARSIP DOKUMEN TER-GENERATE & DETEKSI PERUBAHAN DATA
 * ========================================================================
 */
var KIPAPP_FORMAT_VERSION = "CAPAIAN_KEGIATAN_v2";

/**
 * Inisialisasi Sheet DokumenGenerated jika belum ada di Spreadsheet
 */
function setupDokumenGeneratedSheet(ss) {
  if (!ss) ss = getDb();
  if (!ss) return null;

  var sheetName = (typeof SHEET_NAMES !== 'undefined' && SHEET_NAMES.DOKUMEN_GENERATED) ? SHEET_NAMES.DOKUMEN_GENERATED : 'DokumenGenerated';
  var sh = findSheet(ss, sheetName);
  if (!sh) {
    sh = ss.insertSheet(sheetName);
    var headers = [
      "RecordKey", "Tahun", "Bulan", "Username", "NamaPegawai", "UnitKerja", "PeriodeStr",
      "DocsSignature", "KipappSignature", "KipappFormatVersion",
      "FolderPegawaiUrl", "FolderBuktiDukungId", "FolderBuktiDukungUrl",
      "FolderPdfId", "FolderPdfUrl",
      "KipappFileId", "KipappName", "KipappUrl",
      "DocItemsJson", "KipappItemsJson", "UpdatedAt", "UpdatedBy"
    ];
    sh.appendRow(headers);
    sh.getRange(1, 1, 1, headers.length)
      .setBackground("#1e40af")
      .setFontColor("#ffffff")
      .setFontWeight("bold");
    sh.setFrozenRows(1);
    resetMemoryCache();
  }
  return sh;
}

function getGeneratedRecordKey(usernameOrName, bulan, tahun) {
  return getAlphaOnly(usernameOrName || '') + '_' + Number(bulan || 0) + '_' + Number(tahun || 0);
}

function getTaskItemKey(ruangan, kegiatan) {
  var rawRuang = String(ruangan || '').trim();
  var hasRuang = Boolean(rawRuang && rawRuang !== '-' && rawRuang !== 'Area Umum' && rawRuang !== 'Umum');
  return (hasRuang ? getAlphaOnly(rawRuang) : 'umum') + '|' + getAlphaOnly(kegiatan || '');
}

/**
 * Menyaring item laporan individu yang memiliki dokumentasi foto (eligible untuk Dokumen & KIPAPP)
 */
function buildEligibleItemsFromReport(report) {
  if (!report) return [];
  var rawItems = report.items || [];
  var allPhotos = report.buktiDukung || [];
  var eligibleItems = [];

  for (var i = 0; i < rawItems.length; i++) {
    var itm = rawItems[i];
    var namaTugas = (itm && itm.kegiatan) ? String(itm.kegiatan).trim() : '';
    if (!namaTugas || isHitungSkorTask(namaTugas)) continue;
    var photos = findPhotosForTask(allPhotos, namaTugas, itm.ruangan);
    if (!photos || photos.length === 0) continue;
    eligibleItems.push({
      ruangan: itm.ruangan || '',
      kegiatan: namaTugas,
      target: itm.target || 0,
      selesai: itm.selesai !== undefined ? itm.selesai : (itm.target || 0),
      matchingPhotos: photos
    });
  }
  return eligibleItems;
}

function computeEligibleDocsSignature(empName, periodeStr, eligibleItems) {
  var itemSigs = (eligibleItems || []).map(function(it) {
    return buildDocSignature(it, periodeStr, it.matchingPhotos || []);
  });
  return 'SIMPELKU_PREP_v3|' + getAlphaOnly(empName || '') + '|' + periodeStr + '|' + itemSigs.length + '||' + itemSigs.join(';;');
}

function computeKipappSignature(docsSignature) {
  if (!docsSignature) return '';
  return docsSignature + '|FMT:' + KIPAPP_FORMAT_VERSION;
}

function safeJsonStringifyForSheet(arr) {
  try {
    var str = JSON.stringify(arr || []);
    if (str.length <= 48000) return str;
    var slim = (arr || []).map(function(it) {
      return {
        no: it.no,
        ruangan: it.ruangan || '',
        kegiatan: it.kegiatan || it.uraianKegiatan || '',
        kuantitas: it.kuantitas || 0,
        docId: it.docId || '',
        docUrl: it.docUrl || it.linkBuktiDukung || '',
        docName: it.docName || '',
        totalFoto: it.totalFoto || 0,
        docSignature: it.docSignature || '',
        rencanaKinerja: it.rencanaKinerja || '',
        tanggalMulai: it.tanggalMulai || '',
        tanggalSelesai: it.tanggalSelesai || '',
        progres: it.progres !== undefined ? it.progres : 100,
        capaian: it.capaian || '',
        dataDukung: it.dataDukung || it.linkPdf || '',
        linkBuktiDukung: it.linkBuktiDukung || '',
        linkPdf: it.linkPdf || ''
      };
    });
    var slimStr = JSON.stringify(slim);
    return slimStr.length <= 49500 ? slimStr : '[]';
  } catch (e) {
    return '[]';
  }
}

function parseSheetJsonArray(rawStr) {
  if (!rawStr) return [];
  try {
    var parsed = JSON.parse(String(rawStr));
    return Array.isArray(parsed) ? parsed : [];
  } catch (e) {
    return [];
  }
}

function findRecordRowInValues(values, selMonth, selYear, username, namaPegawai) {
  var keyUser = username ? getGeneratedRecordKey(username, selMonth, selYear) : '';
  var keyName = namaPegawai ? getGeneratedRecordKey(namaPegawai, selMonth, selYear) : '';
  var uAlpha = getAlphaOnly(username || '');
  var nAlpha = getAlphaOnly(namaPegawai || '');

  for (var r = 1; r < values.length; r++) {
    var rKey = String(values[r][0] || '').trim();
    if ((keyUser && rKey === keyUser) || (keyName && rKey === keyName)) {
      return r;
    }
  }

  for (var r2 = 1; r2 < values.length; r2++) {
    var row = values[r2];
    var rYear = Number(row[1] || 0);
    var rMonth = Number(row[2] || 0);
    if (rYear !== Number(selYear) || rMonth !== Number(selMonth)) continue;
    var rUserAlpha = getAlphaOnly(String(row[3] || ''));
    var rNamaAlpha = getAlphaOnly(String(row[4] || ''));
    var isMatch =
      (uAlpha && (rUserAlpha === uAlpha || rNamaAlpha === uAlpha || isUserAliasMatch(rUserAlpha, uAlpha))) ||
      (nAlpha && (rUserAlpha === nAlpha || rNamaAlpha === nAlpha || isUserAliasMatch(rNamaAlpha, nAlpha)));
    if (isMatch) return r2;
  }

  return -1;
}

function getSavedGeneratedRecord(ss, selMonth, selYear, username, namaPegawai) {
  if (!ss) ss = getDb();
  if (!ss) return null;

  var sheetName = (typeof SHEET_NAMES !== 'undefined' && SHEET_NAMES.DOKUMEN_GENERATED) ? SHEET_NAMES.DOKUMEN_GENERATED : 'DokumenGenerated';
  var sh = findSheet(ss, sheetName);
  if (!sh) return null;

  var values = sh.getDataRange().getValues();
  if (!values || values.length < 2) return null;

  var rIdx = findRecordRowInValues(values, selMonth, selYear, username, namaPegawai);
  if (rIdx < 1) return null;

  var row = values[rIdx];
  return {
    rowIndex: rIdx + 1,
    recordKey: String(row[0] || ''),
    tahun: Number(row[1] || 0),
    bulan: Number(row[2] || 0),
    username: String(row[3] || ''),
    namaPegawai: String(row[4] || ''),
    unitKerja: String(row[5] || ''),
    periodeStr: String(row[6] || ''),
    docsSignature: String(row[7] || ''),
    kipappSignature: String(row[8] || ''),
    kipappFormatVersion: String(row[9] || ''),
    folderPegawaiUrl: String(row[10] || ''),
    folderBuktiDukungId: String(row[11] || ''),
    folderBuktiDukungUrl: String(row[12] || ''),
    folderPdfId: String(row[13] || ''),
    folderPdfUrl: String(row[14] || ''),
    kipappFileId: String(row[15] || ''),
    kipappName: String(row[16] || ''),
    kipappUrl: String(row[17] || ''),
    docItems: parseSheetJsonArray(row[18]),
    kipappItems: parseSheetJsonArray(row[19]),
    updatedAt: row[20] ? String(row[20]) : '',
    updatedBy: String(row[21] || '')
  };
}

function upsertSavedGeneratedRecord(ss, rec) {
  if (!ss) ss = getDb();
  if (!ss || !rec) return null;

  var sh = setupDokumenGeneratedSheet(ss);
  if (!sh) return null;

  var selMonth = Number(rec.bulan || 0);
  var selYear = Number(rec.tahun || 0);
  var recKey = getGeneratedRecordKey(rec.username || rec.namaPegawai, selMonth, selYear);
  var nowIso = new Date().toISOString();

  var lockCtx = acquireScriptLockSafe(15000);
  if (!lockCtx.acquired) {
    throw new Error("Server sedang sibuk menyimpan arsip dokumen. Silakan coba beberapa saat lagi.");
  }
  try {
    var values = sh.getDataRange().getValues();
    var rIdx = findRecordRowInValues(values, selMonth, selYear, rec.username, rec.namaPegawai);
    var prev = (rIdx >= 1) ? values[rIdx] : null;

    var rowArr = [
      recKey,
      selYear,
      selMonth,
      rec.username || (prev ? prev[3] : ''),
      rec.namaPegawai || (prev ? prev[4] : ''),
      rec.unitKerja || (prev ? prev[5] : ''),
      rec.periodeStr || (prev ? prev[6] : ''),
      rec.docsSignature !== undefined ? rec.docsSignature : (prev ? prev[7] : ''),
      rec.kipappSignature !== undefined ? rec.kipappSignature : (prev ? prev[8] : ''),
      rec.kipappFormatVersion !== undefined ? rec.kipappFormatVersion : (prev ? prev[9] : ''),
      rec.folderPegawaiUrl || (prev ? prev[10] : ''),
      rec.folderBuktiDukungId || (prev ? prev[11] : ''),
      rec.folderBuktiDukungUrl || (prev ? prev[12] : ''),
      rec.folderPdfId !== undefined ? rec.folderPdfId : (prev ? prev[13] : ''),
      rec.folderPdfUrl !== undefined ? rec.folderPdfUrl : (prev ? prev[14] : ''),
      rec.kipappFileId !== undefined ? rec.kipappFileId : (prev ? prev[15] : ''),
      rec.kipappName !== undefined ? rec.kipappName : (prev ? prev[16] : ''),
      rec.kipappUrl !== undefined ? rec.kipappUrl : (prev ? prev[17] : ''),
      rec.docItems !== undefined ? safeJsonStringifyForSheet(rec.docItems) : (prev ? prev[18] : '[]'),
      rec.kipappItems !== undefined ? safeJsonStringifyForSheet(rec.kipappItems) : (prev ? prev[19] : '[]'),
      nowIso,
      rec.updatedBy || (prev ? prev[21] : '')
    ];

    if (rIdx >= 1) {
      sh.getRange(rIdx + 1, 1, 1, rowArr.length).setValues([rowArr]);
    } else {
      sh.appendRow(rowArr);
    }
    SpreadsheetApp.flush();

    return {
      recordKey: recKey,
      tahun: selYear,
      bulan: selMonth,
      username: String(rowArr[3] || ''),
      namaPegawai: String(rowArr[4] || ''),
      unitKerja: String(rowArr[5] || ''),
      periodeStr: String(rowArr[6] || ''),
      docsSignature: String(rowArr[7] || ''),
      kipappSignature: String(rowArr[8] || ''),
      kipappFormatVersion: String(rowArr[9] || ''),
      folderPegawaiUrl: String(rowArr[10] || ''),
      folderBuktiDukungId: String(rowArr[11] || ''),
      folderBuktiDukungUrl: String(rowArr[12] || ''),
      folderPdfId: String(rowArr[13] || ''),
      folderPdfUrl: String(rowArr[14] || ''),
      kipappFileId: String(rowArr[15] || ''),
      kipappName: String(rowArr[16] || ''),
      kipappUrl: String(rowArr[17] || ''),
      docItems: parseSheetJsonArray(rowArr[18]),
      kipappItems: parseSheetJsonArray(rowArr[19]),
      updatedAt: nowIso,
      updatedBy: String(rowArr[21] || '')
    };
  } finally {
    releaseScriptLockSafe(lockCtx);
  }
}

/**
 * Pencarian folder Drive read-only (tidak membuat folder baru)
 */
function findChildFolderReadOnly(parentFolder, folderName) {
  if (!parentFolder || !folderName) return null;
  var nameClean = String(folderName || '').trim();
  if (!nameClean) return null;
  try {
    var folders = parentFolder.getFoldersByName(nameClean);
    if (folders.hasNext()) return folders.next();
  } catch (e) {}
  return null;
}

function findExistingRootFolderReadOnly(targetFolderId) {
  var configuredId = targetFolderId || (typeof GOOGLE_DRIVE_ROOT_FOLDER_ID !== 'undefined' ? GOOGLE_DRIVE_ROOT_FOLDER_ID : '');
  var fallbackFolderName = (typeof GOOGLE_DRIVE_FALLBACK_FOLDER_NAME !== 'undefined' ? GOOGLE_DRIVE_FALLBACK_FOLDER_NAME : '[SIMPEL-KU] Bukti Dukung Foto');

  if (configuredId) {
    try {
      var f = DriveApp.getFolderById(configuredId);
      if (f && !f.isTrashed()) return f;
    } catch (e1) {}
  }
  try {
    var existing = DriveApp.getFoldersByName(fallbackFolderName);
    if (existing.hasNext()) return existing.next();
  } catch (e2) {}
  return null;
}

/**
 * Penemuan dokumen lama di Google Drive secara read-only jika belum tercatat di sheet DokumenGenerated
 */
function discoverLegacyGeneratedOnDrive(ss, report, eligibleItems, selMonth, selYear) {
  try {
    var rootFolder = findExistingRootFolderReadOnly(GOOGLE_DRIVE_ROOT_FOLDER_ID);
    if (!rootFolder) return null;

    var empName = (report.pegawai && report.pegawai.namaPegawai) || '';
    var username = (report.pegawai && report.pegawai.username) || empName;
    var unitKerja = (report.pegawai && report.pegawai.unit) || resolveUnitKerja(null, empName, username, null);
    var namaBulanStr = (report.periode && report.periode.namaBulan) || ('Bulan_' + selMonth);
    var daysInMonth = (report.periode && report.periode.daysInMonth) || new Date(selYear, selMonth, 0).getDate();
    var periodeStr = "1–" + daysInMonth + " " + namaBulanStr + " " + selYear;

    var yearFolder = findChildFolderReadOnly(rootFolder, String(selYear));
    if (!yearFolder) return null;
    var unitFolder = findChildFolderReadOnly(yearFolder, unitKerja);
    if (!unitFolder) return null;
    var monthFolder = findChildFolderReadOnly(unitFolder, namaBulanStr);
    if (!monthFolder) return null;
    var employeeFolder = findChildFolderReadOnly(monthFolder, empName);
    if (!employeeFolder) return null;

    var buktiDukungFolder = findChildFolderReadOnly(employeeFolder, "Bukti Dukung");
    var pdfFolder = buktiDukungFolder ? findChildFolderReadOnly(buktiDukungFolder, "Bukti Dukung PDF") : null;
    var kipappFileName = "Kipapp - " + sanitizeFileName(empName) + " - " + namaBulanStr + " " + selYear;
    var kipappFiles = employeeFolder.getFilesByName(kipappFileName);
    var kipappFile = kipappFiles.hasNext() ? kipappFiles.next() : null;

    var folderDocCache = buktiDukungFolder ? getFolderDocCache(buktiDukungFolder) : { byExactName: {}, byId: {}, list: [] };
    var pdfCache = pdfFolder ? getFolderPdfCache(pdfFolder) : { byName: {}, byId: {}, list: [] };

    if ((!folderDocCache.list || folderDocCache.list.length === 0) && !kipappFile) {
      return null;
    }

    var tanggalMulaiStr = formatIsoDateYmd(selYear, selMonth, 1);
    var tanggalSelesaiStr = formatIsoDateYmd(selYear, selMonth, daysInMonth);

    var docItems = [];
    var kipappItems = [];
    var allDocsMatch = (eligibleItems.length > 0);
    var allPdfsMatch = (eligibleItems.length > 0);

    for (var i = 0; i < eligibleItems.length; i++) {
      var itm = eligibleItems[i];
      var expectedSig = buildDocSignature(itm, periodeStr, itm.matchingPhotos || []);
      var dFile = buktiDukungFolder ? findExistingDocFile(buktiDukungFolder, itm.kegiatan, empName, namaBulanStr, selYear, folderDocCache, itm.ruangan) : null;
      if (!dFile) {
        allDocsMatch = false;
        allPdfsMatch = false;
        continue;
      }

      var expectedRuangClean = getFormattedSpecificRuangan(itm.ruangan);
      var expectedDocPrefix = expectedRuangClean ? (sanitizeFileName(expectedRuangClean) + " - ") : "";
      var expectedDocName = "Bukti Dukung - " + expectedDocPrefix + sanitizeFileName(itm.kegiatan) + " - " + cleanStr(empName) + " - " + namaBulanStr + " " + selYear;
      var curDesc = '';
      try { curDesc = dFile.getDescription() || ''; } catch (eDesc) {}
      if (curDesc !== expectedSig || dFile.getName() !== expectedDocName) {
        allDocsMatch = false;
      }

      var dUrl = getDriveFileDirectUrl(dFile);
      var kVal = itm.selesai !== undefined ? itm.selesai : (itm.target || 0);
      docItems.push({
        no: i + 1,
        ruangan: formatRuanganCapitalizeEachWord(itm.ruangan || ''),
        kegiatan: itm.kegiatan,
        kuantitas: kVal,
        target: itm.target || 0,
        selesai: itm.selesai || 0,
        docId: dFile.getId(),
        docUrl: dUrl,
        docName: dFile.getName(),
        action: 'unchanged',
        totalFoto: (itm.matchingPhotos || []).length,
        docSignature: curDesc || expectedSig
      });

      var pName = sanitizeFileName(dFile.getName()) + ".pdf";
      var pFile = pdfCache.byName ? pdfCache.byName[pName] : null;
      var pUrl = pFile ? getDriveFileDirectUrl(pFile) : '';
      if (!pFile) {
        allPdfsMatch = false;
      } else {
        try {
          if (pFile.getLastUpdated().getTime() < dFile.getLastUpdated().getTime()) {
            allPdfsMatch = false;
          }
        } catch (eTs) {}
      }

      if (kipappFile) {
        var rowObj = buildKipappItemPayload(itm, kipappItems.length + 1, periodeStr, tanggalMulaiStr, tanggalSelesaiStr, dUrl, pUrl);
        rowObj.docSignature = curDesc || expectedSig;
        kipappItems.push(rowObj);
      }
    }

    var kipappFormatVer = '';
    var kipappUrl = '';
    var kipappId = '';
    if (kipappFile) {
      kipappId = kipappFile.getId();
      kipappUrl = getDriveFileDirectUrl(kipappFile);
      try {
        var kSs = SpreadsheetApp.openById(kipappId);
        var kSheet = kSs.getSheetByName("Capaian Kegiatan");
        if (kSheet) {
          var hdr = kSheet.getRange(1, 1, 1, 7).getValues()[0];
          if (
            String(hdr[0]) === "Rencana Kinerja" &&
            String(hdr[1]) === "Tanggal Mulai" &&
            String(hdr[2]) === "Tanggal Selesai" &&
            String(hdr[3]) === "Kegiatan" &&
            String(hdr[4]) === "Progres" &&
            String(hdr[5]) === "Capaian" &&
            String(hdr[6]) === "Data Dukung"
          ) {
            kipappFormatVer = KIPAPP_FORMAT_VERSION;
          } else {
            kipappFormatVer = "LEGACY";
          }
        } else {
          kipappFormatVer = "LEGACY";
        }
      } catch (eKip) {
        kipappFormatVer = "LEGACY";
      }
    }

    var currentDocsSig = computeEligibleDocsSignature(empName, periodeStr, eligibleItems);
    var savedDocsSig = allDocsMatch ? currentDocsSig : ('LEGACY_PARTIAL_' + docItems.length);
    var savedKipappSig = (kipappFile && allDocsMatch && allPdfsMatch && kipappFormatVer === KIPAPP_FORMAT_VERSION)
      ? computeKipappSignature(currentDocsSig)
      : (kipappFile ? 'LEGACY_KIPAPP' : '');

    return upsertSavedGeneratedRecord(ss, {
      tahun: selYear,
      bulan: selMonth,
      username: username,
      namaPegawai: empName,
      unitKerja: unitKerja,
      periodeStr: periodeStr,
      docsSignature: docItems.length > 0 ? savedDocsSig : '',
      kipappSignature: savedKipappSig,
      kipappFormatVersion: kipappFormatVer,
      folderPegawaiUrl: getDriveFileDirectUrl(employeeFolder),
      folderBuktiDukungId: buktiDukungFolder ? buktiDukungFolder.getId() : '',
      folderBuktiDukungUrl: buktiDukungFolder ? getDriveFileDirectUrl(buktiDukungFolder) : '',
      folderPdfId: pdfFolder ? pdfFolder.getId() : '',
      folderPdfUrl: pdfFolder ? getDriveFileDirectUrl(pdfFolder) : '',
      kipappFileId: kipappId,
      kipappName: kipappFile ? kipappFileName : '',
      kipappUrl: kipappUrl,
      docItems: docItems,
      kipappItems: kipappItems,
      updatedBy: 'Auto-Discovery Drive'
    });
  } catch (err) {
    Logger.log("discoverLegacyGeneratedOnDrive error: " + err.message);
    return null;
  }
}

/**
 * Menyusun status dokumen tersimpan & deteksi perubahan berdasarkan data laporan individu saat ini
 */
function buildGeneratedStatusForReport(ss, report) {
  if (!report || !report.pegawai || !report.periode) return null;

  var selMonth = Number(report.periode.bulan || 0);
  var selYear = Number(report.periode.tahun || 0);
  var empName = report.pegawai.namaPegawai || report.pegawai.username || '';
  var username = report.pegawai.username || empName;
  var unitKerja = report.pegawai.unit || 'Kebersihan';
  var namaBulanStr = report.periode.namaBulan || ('Bulan_' + selMonth);
  var daysInMonth = report.periode.daysInMonth || new Date(selYear, selMonth, 0).getDate();
  var periodeStr = "1–" + daysInMonth + " " + namaBulanStr + " " + selYear;

  var eligibleItems = buildEligibleItemsFromReport(report);
  var currentDocsSig = eligibleItems.length > 0 ? computeEligibleDocsSignature(empName, periodeStr, eligibleItems) : '';
  var currentKipappSig = computeKipappSignature(currentDocsSig);

  var rec = getSavedGeneratedRecord(ss, selMonth, selYear, username, empName);
  if (!rec && eligibleItems.length > 0) {
    rec = discoverLegacyGeneratedOnDrive(ss, report, eligibleItems, selMonth, selYear);
  }

  if (!rec || ((!rec.docItems || rec.docItems.length === 0) && !rec.kipappUrl)) {
    return {
      username: username,
      namaPegawai: empName,
      bulan: selMonth,
      tahun: selYear,
      periodeStr: periodeStr,
      hasEligibleItems: eligibleItems.length > 0,
      eligibleCount: eligibleItems.length,
      hasSavedDocs: false,
      hasSavedKipapp: false,
      docsHasChanges: eligibleItems.length > 0,
      kipappHasChanges: eligibleItems.length > 0,
      hasChanges: eligibleItems.length > 0,
      changeReason: '',
      unchangedCount: 0,
      changedCount: eligibleItems.length,
      newCount: eligibleItems.length,
      removedCount: 0,
      docsResult: null,
      kipappResult: null
    };
  }

  // Verifikasi ringan apakah folder Bukti Dukung & file Kipapp masih ada (tidak dihapus dari Drive)
  var docsFolderMissing = false;
  if (rec.folderBuktiDukungId) {
    try {
      var bdCheck = DriveApp.getFolderById(rec.folderBuktiDukungId);
      if (!bdCheck || bdCheck.isTrashed()) docsFolderMissing = true;
    } catch (eBd) {
      docsFolderMissing = true;
    }
  } else {
    docsFolderMissing = true;
  }

  var kipappFileMissing = false;
  if (rec.kipappFileId) {
    try {
      var kfCheck = DriveApp.getFileById(rec.kipappFileId);
      if (!kfCheck || kfCheck.isTrashed()) kipappFileMissing = true;
    } catch (eKf) {
      kipappFileMissing = true;
    }
  }

  var savedDocItems = rec.docItems || [];
  var savedKipappItems = rec.kipappItems || [];
  var hasSavedDocs = savedDocItems.length > 0 && !docsFolderMissing;
  var hasSavedKipapp = Boolean(rec.kipappUrl) && !kipappFileMissing;

  // Hitung perbedaan item secara rinci
  var savedSigByKey = {};
  var refList = savedDocItems.length > 0 ? savedDocItems : savedKipappItems;
  for (var s = 0; s < refList.length; s++) {
    var sIt = refList[s];
    var rawTaskName = sIt.rawKegiatan || sIt.kegiatan || sIt.uraianKegiatan || '';
    if (!sIt.rawKegiatan && sIt.ruangan && rawTaskName.indexOf(sIt.ruangan + ' - ') === 0) {
      rawTaskName = rawTaskName.slice((sIt.ruangan + ' - ').length);
    }
    var sKey = getTaskItemKey(sIt.ruangan, rawTaskName);
    savedSigByKey[sKey] = sIt.docSignature || '';
  }

  var unchangedCount = 0;
  var changedCount = 0;
  var newCount = 0;
  var seenKeys = {};

  for (var e = 0; e < eligibleItems.length; e++) {
    var eIt = eligibleItems[e];
    var eKey = getTaskItemKey(eIt.ruangan, eIt.kegiatan);
    seenKeys[eKey] = true;
    var expectedSig = buildDocSignature(eIt, periodeStr, eIt.matchingPhotos || []);
    if (savedSigByKey[eKey] === undefined) {
      newCount++;
    } else if (savedSigByKey[eKey] === expectedSig) {
      unchangedCount++;
    } else {
      changedCount++;
    }
  }

  var removedCount = 0;
  for (var k in savedSigByKey) {
    if (!seenKeys[k]) removedCount++;
  }

  var docsHasChanges = !hasSavedDocs || docsFolderMissing || !currentDocsSig || (rec.docsSignature !== currentDocsSig);
  var kipappHasChanges = !hasSavedKipapp || kipappFileMissing || !currentKipappSig || (rec.kipappFormatVersion !== KIPAPP_FORMAT_VERSION) || (rec.kipappSignature !== currentKipappSig);
  var hasChanges = docsHasChanges || kipappHasChanges;

  var reasons = [];
  if (docsFolderMissing) {
    reasons.push("folder Bukti Dukung tidak ditemukan di Drive");
  } else if (docsHasChanges) {
    var totalDiff = changedCount + newCount + removedCount;
    if (totalDiff > 0) {
      reasons.push(totalDiff + " kegiatan/foto bukti dukung mengalami perubahan");
    } else {
      reasons.push("data kegiatan/dokumen berubah");
    }
  } else if (kipappHasChanges) {
    if (!hasSavedKipapp) {
      reasons.push("file KIPAPP & PDF belum dibuat");
    } else if (rec.kipappFormatVersion !== KIPAPP_FORMAT_VERSION) {
      reasons.push("format KIPAPP diperbarui ke sheet Capaian Kegiatan");
    } else {
      reasons.push("data KIPAPP/PDF perlu disinkronkan");
    }
  }

  var docsResult = hasSavedDocs ? {
    namaPegawai: rec.namaPegawai || empName,
    username: rec.username || username,
    unitKerja: rec.unitKerja || unitKerja,
    periodeStr: rec.periodeStr || periodeStr,
    bulan: selMonth,
    tahun: selYear,
    folderBuktiDukungId: rec.folderBuktiDukungId,
    folderBuktiDukungUrl: rec.folderBuktiDukungUrl,
    folderPegawaiUrl: rec.folderPegawaiUrl,
    totalItems: savedDocItems.length,
    isComplete: true,
    fromSaved: true,
    items: savedDocItems
  } : null;

  var kipappResult = hasSavedKipapp ? {
    namaPegawai: rec.namaPegawai || empName,
    periodeStr: rec.periodeStr || periodeStr,
    kipappName: rec.kipappName,
    kipappUrl: rec.kipappUrl,
    folderPdfUrl: rec.folderPdfUrl,
    folderBuktiDukungUrl: rec.folderBuktiDukungUrl,
    folderPegawaiUrl: rec.folderPegawaiUrl,
    totalItems: savedKipappItems.length,
    totalKegiatan: savedKipappItems.length,
    isComplete: true,
    fromSaved: true,
    items: savedKipappItems
  } : null;

  return {
    username: username,
    namaPegawai: empName,
    bulan: selMonth,
    tahun: selYear,
    periodeStr: periodeStr,
    hasEligibleItems: eligibleItems.length > 0,
    eligibleCount: eligibleItems.length,
    hasSavedDocs: hasSavedDocs,
    hasSavedKipapp: hasSavedKipapp,
    docsHasChanges: docsHasChanges,
    kipappHasChanges: kipappHasChanges,
    hasChanges: hasChanges,
    changeReason: reasons.join('; '),
    unchangedCount: unchangedCount,
    changedCount: changedCount,
    newCount: newCount,
    removedCount: removedCount,
    updatedAt: rec.updatedAt || '',
    updatedBy: rec.updatedBy || '',
    docsResult: docsResult,
    kipappResult: kipappResult
  };
}

/**
 * Endpoint langsung untuk memeriksa status & mengambil dokumen yang sudah tersimpan
 */
function getSavedGeneratedDocuments(token, targetUsername, bulan, tahun) {
  try {
    var session = getSessionUser(token);
    if (!session) {
      return { success: false, message: "Sesi telah berakhir atau tidak valid. Silakan login kembali." };
    }
    var ss = getDb();
    if (!ss) return { success: false, message: "Koneksi spreadsheet gagal." };

    var now = new Date();
    var selMonth = bulan ? Number(bulan) : (now.getMonth() + 1);
    var selYear = tahun ? Number(tahun) : now.getFullYear();

    var effectiveTarget = isManagerSession(session) ? targetUsername : session.username;
    var repData = getExportLaporanData(token, 'individu', selMonth, selYear, effectiveTarget, false);
    if (!repData || !repData.success || !repData.data) {
      return { success: false, message: (repData && repData.message) ? repData.message : "Gagal memeriksa data pegawai." };
    }

    var status = buildGeneratedStatusForReport(ss, repData.data);
    return { success: true, data: status };
  } catch (err) {
    return { success: false, message: "Gagal mengambil dokumen tersimpan: " + err.message };
  }
}

/**
 * Helper bersama untuk memastikan Google Docs suatu kegiatan mutakhir tanpa duplikasi
 */
function ensureTaskGoogleDoc(buktiDukungFolder, folderDocCache, item, empName, namaBulanStr, selYear, periodeStr, savedDocByKey) {
  var namaTugas = item.kegiatan || 'Pelaksanaan Tugas';
  var itemRuangan = item.ruangan || '';
  var matchingPhotos = item.matchingPhotos || [];
  var expectedSig = buildDocSignature(item, periodeStr, matchingPhotos);

  var ruangFormatted = getFormattedSpecificRuangan(itemRuangan);
  var docTitlePrefix = ruangFormatted ? (sanitizeFileName(ruangFormatted) + " - ") : "";
  var docName = "Bukti Dukung - " + docTitlePrefix + sanitizeFileName(namaTugas) + " - " + cleanStr(empName) + " - " + namaBulanStr + " " + selYear;

  // Fast path: jika catatan tersimpan sudah cocok signature-nya & file masih ada di folder Drive
  if (savedDocByKey && folderDocCache && folderDocCache.byId) {
    var tKey = getTaskItemKey(itemRuangan, namaTugas);
    var savedDoc = savedDocByKey[tKey];
    if (savedDoc && savedDoc.docId && savedDoc.docSignature === expectedSig && folderDocCache.byId[savedDoc.docId]) {
      var cachedDocFile = folderDocCache.byId[savedDoc.docId];
      if (cachedDocFile.getName() === docName) {
        return {
          docFile: cachedDocFile,
          actionStatus: 'unchanged',
          expectedSig: expectedSig
        };
      }
    }
  }

  var existingDocFile = findExistingDocFile(buktiDukungFolder, namaTugas, empName, namaBulanStr, selYear, folderDocCache, itemRuangan);
  if (existingDocFile) {
    var currentSig = '';
    try { currentSig = existingDocFile.getDescription() || ''; } catch (eDesc) {}
    if (currentSig === expectedSig && existingDocFile.getName() === docName) {
      return {
        docFile: existingDocFile,
        actionStatus: 'unchanged',
        expectedSig: expectedSig
      };
    }
    var docObj = DocumentApp.openById(existingDocFile.getId());
    buildGoogleDocContent(docObj, item, empName, periodeStr, matchingPhotos);
    docObj.saveAndClose();

    var oldDocName = existingDocFile.getName();
    if (oldDocName !== docName) {
      try {
        existingDocFile.setName(docName);
        if (folderDocCache) {
          if (folderDocCache.byExactName) {
            delete folderDocCache.byExactName[oldDocName];
            folderDocCache.byExactName[docName] = existingDocFile;
          }
          if (folderDocCache.list) {
            for (var fl = 0; fl < folderDocCache.list.length; fl++) {
              if (folderDocCache.list[fl].id === existingDocFile.getId()) {
                folderDocCache.list[fl].name = docName;
                folderDocCache.list[fl].nameAlpha = getAlphaOnly(docName);
                break;
              }
            }
          }
        }
      } catch (eRename) {}
    }

    try { existingDocFile.setDescription(expectedSig); } catch (eSetDesc) {}
    return {
      docFile: existingDocFile,
      actionStatus: 'updated',
      expectedSig: expectedSig
    };
  }

  var newDocObj = DocumentApp.create(docName);
  buildGoogleDocContent(newDocObj, item, empName, periodeStr, matchingPhotos);
  newDocObj.saveAndClose();

  var newDocFile = DriveApp.getFileById(newDocObj.getId());
  try {
    newDocFile.moveTo(buktiDukungFolder);
  } catch (eMove) {
    buktiDukungFolder.addFile(newDocFile);
    try { DriveApp.getRootFolder().removeFile(newDocFile); } catch (eRem) {}
  }
  try { newDocFile.setDescription(expectedSig); } catch (eSetDesc2) {}

  if (folderDocCache) {
    if (folderDocCache.byExactName) folderDocCache.byExactName[docName] = newDocFile;
    if (folderDocCache.byId) folderDocCache.byId[newDocFile.getId()] = newDocFile;
    if (folderDocCache.list) {
      folderDocCache.list.push({ file: newDocFile, id: newDocFile.getId(), name: docName, nameAlpha: getAlphaOnly(docName) });
    }
  }

  return {
    docFile: newDocFile,
    actionStatus: 'created',
    expectedSig: expectedSig
  };
}

/**
 * ========================================================================
 * HELPER PERSIAPAN & CACHE BATCH GENERATE DOKUMEN / KIPAPP
 * Mengeliminasi pembacaan ulang spreadsheet & penelusuran 6 folder Drive di tiap batch
 * ========================================================================
 */
function getOrBuildGeneratePrepData(token, targetUsername, selMonth, selYear, session, isBatchContinuation, needPdfFolder) {
  var effectiveTarget = isManagerSession(session) ? (targetUsername || session.username) : session.username;
  var userKey = getAlphaOnly(effectiveTarget || session.username || session.namaPegawai);
  var prepCacheKey = "cache_gen_prep_" + userKey + "_" + selMonth + "_" + selYear;

  if (isBatchContinuation) {
    var cachedPrep = getScriptCacheData(prepCacheKey);
    if (cachedPrep && cachedPrep.buktiDukungFolderId && Array.isArray(cachedPrep.eligibleItems)) {
      try {
        var bdFolder = DriveApp.getFolderById(cachedPrep.buktiDukungFolderId);
        var empFolder = DriveApp.getFolderById(cachedPrep.employeeFolderId);
        var pFolder = null;
        if (needPdfFolder) {
          if (cachedPrep.pdfFolderId) {
            pFolder = DriveApp.getFolderById(cachedPrep.pdfFolderId);
          } else {
            pFolder = getOrCreateChildFolder(bdFolder, "Bukti Dukung PDF", true);
            try { pFolder.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW); } catch (eShareP) {}
            cachedPrep.pdfFolderId = pFolder.getId();
            cachedPrep.folderPdfUrl = String(pFolder.getUrl() || '').replace(/\\/g, '').trim();
            putScriptCacheData(prepCacheKey, cachedPrep, 300);
          }
        }
        return {
          success: true,
          prep: cachedPrep,
          employeeFolder: empFolder,
          buktiDukungFolder: bdFolder,
          pdfFolder: pFolder
        };
      } catch (eFolderCache) {
        // Jika folder ID di cache tidak valid, lanjut bangun ulang di bawah
      }
    }
  }

  var repData = getExportLaporanData(token, 'individu', selMonth, selYear, effectiveTarget, false);
  if (!repData || !repData.success || !repData.data) {
    return {
      success: false,
      message: (repData && repData.message) ? repData.message : "Gagal mengambil data checklist pegawai untuk periode yang dipilih."
    };
  }

  var report = repData.data;
  var empName = (report.pegawai && report.pegawai.namaPegawai) || session.namaPegawai || session.username;
  var resolvedUsername = (report.pegawai && report.pegawai.username) || effectiveTarget || session.username;
  var unitKerja = (report.pegawai && report.pegawai.unit) || resolveUnitKerja(null, empName, effectiveTarget, session);
  var namaBulanStr = (report.periode && report.periode.namaBulan) || ('Bulan_' + selMonth);
  var daysInMonth = (report.periode && report.periode.daysInMonth) || new Date(selYear, selMonth, 0).getDate();
  var periodeStr = "1–" + daysInMonth + " " + namaBulanStr + " " + selYear;

  var eligibleItems = buildEligibleItemsFromReport(report);

  if (eligibleItems.length === 0) {
    return {
      success: false,
      message: "Tidak ditemukan kegiatan yang memiliki dokumentasi/bukti dukung foto untuk pegawai " + empName + " pada periode " + periodeStr + ". Dokumen bukti dukung hanya dibuat untuk kegiatan yang telah memiliki dokumentasi foto."
    };
  }

  var rootInfo = resolveRootFolder(GOOGLE_DRIVE_ROOT_FOLDER_ID);
  var rootFolder = rootInfo.folder;

  var yearFolder = getOrCreateChildFolder(rootFolder, String(selYear), false);
  var unitFolder = getOrCreateChildFolder(yearFolder, unitKerja, false);
  var monthFolder = getOrCreateChildFolder(unitFolder, namaBulanStr, false);
  var employeeFolder = getOrCreateChildFolder(monthFolder, empName, false);
  var buktiDukungFolder = getOrCreateChildFolder(employeeFolder, "Bukti Dukung", true);
  var pdfFolder = needPdfFolder ? getOrCreateChildFolder(buktiDukungFolder, "Bukti Dukung PDF", true) : null;

  if (! isBatchContinuation) {
    try {
      buktiDukungFolder.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
      if (pdfFolder) pdfFolder.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
    } catch (eShare) {}
  }

  var cleanDocFolderUrl = String(buktiDukungFolder.getUrl() || '').replace(/\\/g, '').trim();
  var cleanEmpFolderUrl = String(employeeFolder.getUrl() || '').replace(/\\/g, '').trim();
  var cleanPdfFolderUrl = pdfFolder ? String(pdfFolder.getUrl() || '').replace(/\\/g, '').trim() : '';

  var prepObj = {
    empName: empName,
    username: resolvedUsername,
    unitKerja: unitKerja,
    namaBulanStr: namaBulanStr,
    daysInMonth: daysInMonth,
    periodeStr: periodeStr,
    employeeFolderId: employeeFolder.getId(),
    buktiDukungFolderId: buktiDukungFolder.getId(),
    pdfFolderId: pdfFolder ? pdfFolder.getId() : '',
    folderBuktiDukungUrl: cleanDocFolderUrl,
    folderPegawaiUrl: cleanEmpFolderUrl,
    folderPdfUrl: cleanPdfFolderUrl,
    eligibleItems: eligibleItems
  };

  putScriptCacheData(prepCacheKey, prepObj, 300);

  return {
    success: true,
    prep: prepObj,
    employeeFolder: employeeFolder,
    buktiDukungFolder: buktiDukungFolder,
    pdfFolder: pdfFolder
  };
}

function buildGeneratedStatusFromSavedRec(rec, currentDocsSig, currentKipappSig, eligibleCount) {
  if (!rec) return null;
  var savedDocItems = rec.docItems || [];
  var savedKipappItems = rec.kipappItems || [];
  var hasSavedDocs = savedDocItems.length > 0 && Boolean(rec.folderBuktiDukungUrl);
  var hasSavedKipapp = Boolean(rec.kipappUrl);

  var docsHasChanges = !hasSavedDocs || !currentDocsSig || (rec.docsSignature !== currentDocsSig);
  var kipappHasChanges = !hasSavedKipapp || !currentKipappSig || (rec.kipappFormatVersion !== KIPAPP_FORMAT_VERSION) || (rec.kipappSignature !== currentKipappSig);
  var hasChanges = docsHasChanges || kipappHasChanges;

  var docsResult = hasSavedDocs ? {
    namaPegawai: rec.namaPegawai,
    username: rec.username,
    unitKerja: rec.unitKerja,
    periodeStr: rec.periodeStr,
    bulan: rec.bulan,
    tahun: rec.tahun,
    folderBuktiDukungId: rec.folderBuktiDukungId,
    folderBuktiDukungUrl: rec.folderBuktiDukungUrl,
    folderPegawaiUrl: rec.folderPegawaiUrl,
    totalItems: savedDocItems.length,
    isComplete: true,
    fromSaved: true,
    items: savedDocItems
  } : null;

  var kipappResult = hasSavedKipapp ? {
    namaPegawai: rec.namaPegawai,
    periodeStr: rec.periodeStr,
    kipappName: rec.kipappName,
    kipappUrl: rec.kipappUrl,
    folderPdfUrl: rec.folderPdfUrl,
    folderBuktiDukungUrl: rec.folderBuktiDukungUrl,
    folderPegawaiUrl: rec.folderPegawaiUrl,
    totalItems: savedKipappItems.length,
    totalKegiatan: savedKipappItems.length,
    isComplete: true,
    fromSaved: true,
    items: savedKipappItems
  } : null;

  return {
    username: rec.username,
    namaPegawai: rec.namaPegawai,
    bulan: rec.bulan,
    tahun: rec.tahun,
    periodeStr: rec.periodeStr,
    hasEligibleItems: eligibleCount > 0,
    eligibleCount: eligibleCount,
    hasSavedDocs: hasSavedDocs,
    hasSavedKipapp: hasSavedKipapp,
    docsHasChanges: docsHasChanges,
    kipappHasChanges: kipappHasChanges,
    hasChanges: hasChanges,
    changeReason: kipappHasChanges ? (!hasSavedKipapp ? 'file KIPAPP & PDF belum dibuat' : 'data KIPAPP/PDF perlu disinkronkan') : '',
    unchangedCount: eligibleCount,
    changedCount: 0,
    newCount: 0,
    removedCount: 0,
    updatedAt: rec.updatedAt || '',
    updatedBy: rec.updatedBy || '',
    docsResult: docsResult,
    kipappResult: kipappResult
  };
}

/**
 * ========================================================================
 * BACKEND ACTION: GENERATE REKAPITULASI DOKUMEN PER KEGIATAN (GOOGLE DOCS)
 * Mendukung batch chunking, penyimpanan persisten, dan skip otomatis jika tidak ada perubahan
 * ========================================================================
 */
function generateDokumenPerKegiatan(token, targetUsername, bulan, tahun, startIndex, batchSize, forceRegen) {
  try {
    var session = getSessionUser(token);
    if (!session) {
      return { success: false, message: "Sesi telah berakhir atau tidak valid. Silakan login kembali." };
    }

    var ss = getDb();
    if (!ss) return { success: false, message: "Koneksi spreadsheet gagal." };

    var now = new Date();
    var selMonth = bulan ? Number(bulan) : (now.getMonth() + 1);
    var selYear = tahun ? Number(tahun) : now.getFullYear();

    var isBatchMode = (startIndex !== undefined && startIndex !== null);
    var sIdx = isBatchMode ? Math.max(0, Number(startIndex) || 0) : 0;
    var shouldForce = Boolean(forceRegen === true || forceRegen === 'true');

    var effectiveTarget = isManagerSession(session) ? targetUsername : session.username;
    var prepRes = getOrBuildGeneratePrepData(token, effectiveTarget, selMonth, selYear, session, (isBatchMode && sIdx > 0), false);
    if (!prepRes || !prepRes.success) {
      return {
        success: false,
        message: (prepRes && prepRes.message) ? prepRes.message : "Gagal menyiapkan data dokumen kegiatan."
      };
    }

    var prep = prepRes.prep;
    var empName = prep.empName;
    var unitKerja = prep.unitKerja;
    var namaBulanStr = prep.namaBulanStr;
    var periodeStr = prep.periodeStr;
    var items = prep.eligibleItems;
    var buktiDukungFolder = prepRes.buktiDukungFolder;

    var currentDocsSig = computeEligibleDocsSignature(empName, periodeStr, items);
    var currentKipappSig = computeKipappSignature(currentDocsSig);
    var savedRec = getSavedGeneratedRecord(ss, selMonth, selYear, prep.username, empName);

    var lockCtx = acquireScriptLockSafe(25000);
    if (!lockCtx.acquired) {
      return { success: false, message: "Proses generate dokumen lain sedang berjalan. Silakan coba kembali sebentar lagi." };
    }
    try {
      // Inisialisasi cache folder Google Docs sekali saja untuk efisiensi tinggi
      var folderDocCache = getFolderDocCache(buktiDukungFolder);

      // Fast path: jika tidak ada perubahan data dan seluruh file Docs masih ada di Drive, gunakan hasil tersimpan
      if (sIdx === 0 && !shouldForce && savedRec && savedRec.docsSignature === currentDocsSig && savedRec.docItems && savedRec.docItems.length === items.length) {
        var allSavedPresent = true;
        for (var cIdx = 0; cIdx < savedRec.docItems.length; cIdx++) {
          var sItem = savedRec.docItems[cIdx];
          if (!sItem || !sItem.docId || !folderDocCache.byId || !folderDocCache.byId[sItem.docId]) {
            allSavedPresent = false;
            break;
          }
        }
        if (allSavedPresent) {
          var reusedItems = savedRec.docItems.map(function(sIt, idx) {
            var copyIt = {};
            for (var prop in sIt) { copyIt[prop] = sIt[prop]; }
            copyIt.no = idx + 1;
            copyIt.action = 'unchanged';
            return copyIt;
          });
          return {
            success: true,
            message: "Dokumen sudah tersimpan & mutakhir (tidak ada perubahan data).",
            data: {
              namaPegawai: empName,
              username: prep.username,
              unitKerja: unitKerja,
              periodeStr: periodeStr,
              bulan: selMonth,
              tahun: selYear,
              folderBuktiDukungId: prep.buktiDukungFolderId,
              folderBuktiDukungUrl: prep.folderBuktiDukungUrl,
              folderPegawaiUrl: prep.folderPegawaiUrl,
              totalItems: items.length,
              startIndex: 0,
              processedCount: items.length,
              isComplete: true,
              nextIndex: null,
              fromSaved: true,
              items: reusedItems,
              errors: [],
              generatedStatus: buildGeneratedStatusFromSavedRec(savedRec, currentDocsSig, currentKipappSig, items.length)
            }
          };
        }
      }

      // Bersihkan file sisa HITUNG SKOR pada batch pertama jika ada
      if (sIdx === 0 && folderDocCache && folderDocCache.list) {
        for (var f = 0; f < folderDocCache.list.length; f++) {
          var docItem = folderDocCache.list[f];
          if (docItem && docItem.name && isHitungSkorTask(docItem.name)) {
            try {
              docItem.file.setTrashed(true);
              delete folderDocCache.byExactName[docItem.name];
              if (docItem.id && folderDocCache.byId) delete folderDocCache.byId[docItem.id];
            } catch (eTr) {}
          }
        }
      }

      var savedDocByKey = {};
      if (savedRec && savedRec.docItems) {
        for (var sd = 0; sd < savedRec.docItems.length; sd++) {
          var sdItem = savedRec.docItems[sd];
          if (sdItem) {
            savedDocByKey[getTaskItemKey(sdItem.ruangan, sdItem.kegiatan)] = sdItem;
          }
        }
      }

      // 4. Pengelolaan Slice Batch untuk Mencegah Timeout (Chunking Support)
      var bSize = isBatchMode ? Math.max(1, Number(batchSize) || 4) : items.length;
      var eIdx = Math.min(items.length, sIdx + bSize);
      var itemsToProcess = isBatchMode ? items.slice(sIdx, eIdx) : items;

      var processedItems = [];
      var errors = [];

      for (var i = 0; i < itemsToProcess.length; i++) {
        var item = itemsToProcess[i];
        var globalIdx = sIdx + i;
        var namaTugas = item.kegiatan || 'Pelaksanaan Tugas';
        var itemRuangan = item.ruangan || '';

        if (isHitungSkorTask(namaTugas)) continue;

        var matchingPhotos = item.matchingPhotos || [];
        if (!matchingPhotos || matchingPhotos.length === 0) continue;

        try {
          var docRes = ensureTaskGoogleDoc(
            buktiDukungFolder,
            folderDocCache,
            item,
            empName,
            namaBulanStr,
            selYear,
            periodeStr,
            shouldForce ? null : savedDocByKey
          );
          var docFile = docRes.docFile;
          var cleanDocUrl = getDriveFileDirectUrl(docFile);

          processedItems.push({
            no: globalIdx + 1,
            ruangan: formatRuanganCapitalizeEachWord(itemRuangan),
            kegiatan: namaTugas,
            kuantitas: item.selesai !== undefined ? item.selesai : (item.target || 0),
            target: item.target || 0,
            selesai: item.selesai || 0,
            docId: docFile.getId(),
            docUrl: cleanDocUrl,
            docName: docFile.getName(),
            action: docRes.actionStatus,
            totalFoto: matchingPhotos.length,
            docSignature: docRes.expectedSig
          });
        } catch (eDoc) {
          errors.push("Gagal memproses kegiatan '" + namaTugas + "': " + eDoc.message);
        }
      }

      if (processedItems.length === 0 && itemsToProcess.length > 0) {
        return {
          success: false,
          message: "Gagal membuat dokumen kegiatan: " + (errors.join(' | ') || "Terjadi kesalahan internal.")
        };
      }

      var isComplete = (eIdx >= items.length);
      var generatedStatusSnapshot = null;

      // Pada batch terakhir, simpan catatan lengkap seluruh dokumen ke sheet DokumenGenerated
      if (isComplete) {
        var completeDocItems = [];
        for (var a = 0; a < items.length; a++) {
          var itAll = items[a];
          var dFileAll = findExistingDocFile(buktiDukungFolder, itAll.kegiatan, empName, namaBulanStr, selYear, folderDocCache, itAll.ruangan);
          if (!dFileAll) continue;
          var expSigAll = buildDocSignature(itAll, periodeStr, itAll.matchingPhotos || []);
          completeDocItems.push({
            no: a + 1,
            ruangan: formatRuanganCapitalizeEachWord(itAll.ruangan || ''),
            kegiatan: itAll.kegiatan || 'Pelaksanaan Tugas',
            kuantitas: itAll.selesai !== undefined ? itAll.selesai : (itAll.target || 0),
            target: itAll.target || 0,
            selesai: itAll.selesai || 0,
            docId: dFileAll.getId(),
            docUrl: getDriveFileDirectUrl(dFileAll),
            docName: dFileAll.getName(),
            action: 'unchanged',
            totalFoto: (itAll.matchingPhotos || []).length,
            docSignature: expSigAll
          });
        }

        if (completeDocItems.length > 0) {
          var savedNow = upsertSavedGeneratedRecord(ss, {
            tahun: selYear,
            bulan: selMonth,
            username: prep.username,
            namaPegawai: empName,
            unitKerja: unitKerja,
            periodeStr: periodeStr,
            docsSignature: (completeDocItems.length === items.length) ? currentDocsSig : ('PARTIAL_' + completeDocItems.length),
            folderPegawaiUrl: prep.folderPegawaiUrl,
            folderBuktiDukungId: prep.buktiDukungFolderId,
            folderBuktiDukungUrl: prep.folderBuktiDukungUrl,
            docItems: completeDocItems,
            updatedBy: session.namaPegawai || session.username || 'Sistem'
          });
          generatedStatusSnapshot = buildGeneratedStatusFromSavedRec(savedNow, currentDocsSig, currentKipappSig, items.length);
        }
      }

      return {
        success: true,
        message: isBatchMode
          ? ("Berhasil memproses dokumen " + (sIdx + 1) + "–" + eIdx + " dari " + items.length + " kegiatan.")
          : ("Berhasil menghasilkan " + processedItems.length + " dokumen rekapitulasi Google Docs di folder Bukti Dukung!"),
        data: {
          namaPegawai: empName,
          username: prep.username,
          unitKerja: unitKerja,
          periodeStr: periodeStr,
          bulan: selMonth,
          tahun: selYear,
          folderBuktiDukungId: prep.buktiDukungFolderId,
          folderBuktiDukungUrl: prep.folderBuktiDukungUrl,
          folderPegawaiUrl: prep.folderPegawaiUrl,
          totalItems: items.length,
          startIndex: sIdx,
          processedCount: eIdx,
          isComplete: isComplete,
          nextIndex: isComplete ? null : eIdx,
          items: processedItems,
          errors: errors,
          generatedStatus: generatedStatusSnapshot
        }
      };
    } finally {
      releaseScriptLockSafe(lockCtx);
    }

  } catch (err) {
    return {
      success: false,
      message: "Terjadi kesalahan pada proses generate dokumen: " + err.message
    };
  }
}

var KIPAPP_RENCANA_KINERJA = "Terlaksananya pelaksanaan kegiatan keamanan & kebersihan serta layanan umum perkantoran";

/**
 * Format tanggal ISO YYYY-MM-DD dari komponen tahun, bulan (1-12), dan tanggal
 */
function formatIsoDateYmd(year, month, day) {
  var mStr = month < 10 ? ('0' + month) : String(month);
  var dStr = day < 10 ? ('0' + day) : String(day);
  return year + '-' + mStr + '-' + dStr;
}

/**
 * Mengambil URL langsung file Google Drive secara aman
 */
function getDriveFileDirectUrl(fileObj) {
  if (!fileObj) return '';
  var url = '';
  try { url = fileObj.getUrl(); } catch (eUrl) {}
  if (!url) {
    try {
      var fId = fileObj.getId();
      if (fId) url = "https://drive.google.com/file/d/" + fId + "/view";
    } catch (eId) {}
  }
  return String(url || '').replace(/\\/g, '').trim();
}

/**
 * Menyusun objek data baris KIPAPP sesuai format sheet "Capaian Kegiatan"
 */
function buildKipappItemPayload(item, indexNo, periodeStr, tanggalMulaiStr, tanggalSelesaiStr, docUrl, pdfUrl) {
  var namaTugas = (item && item.kegiatan) ? String(item.kegiatan) : 'Pelaksanaan Tugas';
  var ruangClean = getFormattedSpecificRuangan(item && item.ruangan);
  var kegiatanText = ruangClean ? (ruangClean + " - " + namaTugas) : namaTugas;
  var kuantitas = (item && item.selesai !== undefined) ? item.selesai : ((item && item.target) || 0);
  var capaianText = ruangClean
    ? ("Terlaksananya " + convertVerbsToNouns(namaTugas) + " pada " + ruangClean + " sebanyak " + kuantitas + " kali selama periode " + periodeStr + ".")
    : formatRincianKegiatanNarrative(namaTugas, kuantitas, periodeStr);
  var cleanDocUrl = String(docUrl || '').replace(/\\/g, '').trim();
  var cleanPdfUrl = String(pdfUrl || '').replace(/\\/g, '').trim();
  var docSignature = buildDocSignature(item, periodeStr, (item && item.matchingPhotos) || []);

  return {
    no: indexNo,
    rencanaKinerja: KIPAPP_RENCANA_KINERJA,
    tanggalMulai: tanggalMulaiStr,
    tanggalSelesai: tanggalSelesaiStr,
    kegiatan: kegiatanText,
    rawKegiatan: namaTugas,
    progres: 100,
    capaian: capaianText,
    dataDukung: cleanPdfUrl,
    docSignature: docSignature,
    rincianKegiatan: capaianText,
    uraianKegiatan: kegiatanText,
    ruangan: ruangClean,
    satuan: "Kegiatan",
    kuantitas: kuantitas,
    linkBuktiDukung: cleanDocUrl,
    linkPdf: cleanPdfUrl,
    tanggalPelaksanaan: periodeStr
  };
}

/**
 * ========================================================================
 * BACKEND ACTION: BUAT KIPAPP (GOOGLE SHEETS) & EKSPOR PDF OTOMATIS
 * Mendukung batch chunking, penyimpanan persisten, dan skip otomatis jika tidak ada perubahan
 * ========================================================================
 */
function generateKipappDanPdf(token, targetUsername, bulan, tahun, startIndex, batchSize, forceRegen) {
  try {
    var session = getSessionUser(token);
    if (!session) {
      return { success: false, message: "Sesi telah berakhir atau tidak valid. Silakan login kembali." };
    }

    var ss = getDb();
    if (!ss) return { success: false, message: "Koneksi spreadsheet gagal." };

    var now = new Date();
    var selMonth = bulan ? Number(bulan) : (now.getMonth() + 1);
    var selYear = tahun ? Number(tahun) : now.getFullYear();

    var isBatchMode = (startIndex !== undefined && startIndex !== null);
    var sIdx = isBatchMode ? Math.max(0, Number(startIndex) || 0) : 0;
    var shouldForce = Boolean(forceRegen === true || forceRegen === 'true');

    var effectiveTarget = isManagerSession(session) ? targetUsername : session.username;
    var prepRes = getOrBuildGeneratePrepData(token, effectiveTarget, selMonth, selYear, session, (isBatchMode && sIdx > 0), true);
    if (!prepRes || !prepRes.success) {
      return {
        success: false,
        message: (prepRes && prepRes.message) ? prepRes.message : "Gagal mengambil data checklist pegawai untuk Kipapp."
      };
    }

    var prep = prepRes.prep;
    var empName = prep.empName;
    var unitKerja = prep.unitKerja;
    var namaBulanStr = prep.namaBulanStr;
    var daysInMonth = prep.daysInMonth || new Date(selYear, selMonth, 0).getDate();
    var periodeStr = prep.periodeStr;
    var tanggalMulaiStr = formatIsoDateYmd(selYear, selMonth, 1);
    var tanggalSelesaiStr = formatIsoDateYmd(selYear, selMonth, daysInMonth);
    var items = prep.eligibleItems;
    var employeeFolder = prepRes.employeeFolder;
    var buktiDukungFolder = prepRes.buktiDukungFolder;
    var pdfFolder = prepRes.pdfFolder;

    var currentDocsSig = computeEligibleDocsSignature(empName, periodeStr, items);
    var currentKipappSig = computeKipappSignature(currentDocsSig);
    var savedRec = getSavedGeneratedRecord(ss, selMonth, selYear, prep.username, empName);

    var lockCtx = acquireScriptLockSafe(25000);
    if (!lockCtx.acquired) {
      return { success: false, message: "Proses pembuatan Kipapp & PDF lain sedang berjalan. Silakan coba kembali sebentar lagi." };
    }
    try {
      // Inisialisasi cache folder Google Docs & PDF sekali saja untuk efisiensi tinggi
      var folderDocCache = getFolderDocCache(buktiDukungFolder);
      var pdfCache = getFolderPdfCache(pdfFolder);

      // Fast path: jika KIPAPP & PDF tersimpan cocok dengan data serta format terbaru dan file ada di Drive
      if (
        sIdx === 0 &&
        !shouldForce &&
        savedRec &&
        savedRec.kipappSignature === currentKipappSig &&
        savedRec.kipappFormatVersion === KIPAPP_FORMAT_VERSION &&
        savedRec.kipappFileId &&
        savedRec.kipappItems &&
        savedRec.kipappItems.length === items.length
      ) {
        var kipappOk = false;
        try {
          var kf = DriveApp.getFileById(savedRec.kipappFileId);
          kipappOk = Boolean(kf && !kf.isTrashed());
        } catch (eKf) {
          kipappOk = false;
        }

        if (kipappOk) {
          var allPdfOk = true;
          for (var pCheck = 0; pCheck < items.length; pCheck++) {
            var itChk = items[pCheck];
            var dChk = findExistingDocFile(buktiDukungFolder, itChk.kegiatan, empName, namaBulanStr, selYear, folderDocCache, itChk.ruangan);
            if (!dChk) { allPdfOk = false; break; }
            var pChkName = sanitizeFileName(dChk.getName()) + ".pdf";
            if (!pdfCache.byName || !pdfCache.byName[pChkName]) {
              allPdfOk = false;
              break;
            }
          }

          if (allPdfOk) {
            return {
              success: true,
              message: "Kipapp & PDF sudah tersimpan dan mutakhir (tidak ada perubahan data).",
              data: {
                namaPegawai: empName,
                periodeStr: periodeStr,
                kipappName: savedRec.kipappName || ("Kipapp - " + sanitizeFileName(empName) + " - " + namaBulanStr + " " + selYear),
                kipappUrl: savedRec.kipappUrl,
                folderPdfUrl: prep.folderPdfUrl || getDriveFileDirectUrl(pdfFolder),
                folderBuktiDukungUrl: prep.folderBuktiDukungUrl,
                folderPegawaiUrl: prep.folderPegawaiUrl,
                totalItems: items.length,
                startIndex: 0,
                processedCount: items.length,
                isComplete: true,
                nextIndex: null,
                fromSaved: true,
                totalKegiatan: savedRec.kipappItems.length,
                items: savedRec.kipappItems,
                errors: [],
                generatedStatus: buildGeneratedStatusFromSavedRec(savedRec, currentDocsSig, currentKipappSig, items.length)
              }
            };
          }
        }
      }

      // Bersihkan file sisa HITUNG SKOR pada batch pertama jika ada
      if (sIdx === 0) {
        if (folderDocCache && folderDocCache.list) {
          for (var f = 0; f < folderDocCache.list.length; f++) {
            var docItem = folderDocCache.list[f];
            if (docItem && docItem.name && isHitungSkorTask(docItem.name)) {
              try {
                docItem.file.setTrashed(true);
                delete folderDocCache.byExactName[docItem.name];
                if (docItem.id && folderDocCache.byId) delete folderDocCache.byId[docItem.id];
              } catch (eTr) {}
            }
          }
        }
        if (pdfCache && pdfCache.list) {
          for (var p = 0; p < pdfCache.list.length; p++) {
            var pdfFile = pdfCache.list[p];
            if (pdfFile && pdfFile.getName && isHitungSkorTask(pdfFile.getName())) {
              try {
                pdfFile.setTrashed(true);
                delete pdfCache.byName[pdfFile.getName()];
              } catch (eTrPdf) {}
            }
          }
        }
      }

      var savedDocByKey = {};
      if (savedRec && savedRec.docItems) {
        for (var sd = 0; sd < savedRec.docItems.length; sd++) {
          var sdItem = savedRec.docItems[sd];
          if (sdItem) {
            savedDocByKey[getTaskItemKey(sdItem.ruangan, sdItem.kegiatan)] = sdItem;
          }
        }
      }

      // 4. Pengelolaan Slice Batch
      var bSize = isBatchMode ? Math.max(1, Number(batchSize) || 4) : items.length;
      var eIdx = Math.min(items.length, sIdx + bSize);
      var itemsToProcess = isBatchMode ? items.slice(sIdx, eIdx) : items;
      var isLastBatch = (eIdx >= items.length);

      var processedResults = [];
      var pdfErrors = [];

      // Proses konversi PDF untuk batch saat ini (otomatis memperbarui Doc jika konten berubah)
      for (var i = 0; i < itemsToProcess.length; i++) {
        var item = itemsToProcess[i];
        var globalIdx = sIdx + i;
        var namaTugas = item.kegiatan || 'Pelaksanaan Tugas';

        if (isHitungSkorTask(namaTugas)) continue;

        var matchingPhotos = item.matchingPhotos || [];
        if (!matchingPhotos || matchingPhotos.length === 0) continue;

        var docFile = null;
        var docActionStatus = 'unchanged';
        try {
          var docRes = ensureTaskGoogleDoc(
            buktiDukungFolder,
            folderDocCache,
            item,
            empName,
            namaBulanStr,
            selYear,
            periodeStr,
            shouldForce ? null : savedDocByKey
          );
          docFile = docRes.docFile;
          docActionStatus = docRes.actionStatus || 'unchanged';
        } catch (eCreateDoc) {
          pdfErrors.push("Gagal menyiapkan Google Doc untuk " + namaTugas + ": " + eCreateDoc.message);
          continue;
        }

        var cleanDocUrl = getDriveFileDirectUrl(docFile);
        var pdfName = sanitizeFileName(docFile.getName()) + ".pdf";
        var pdfAlpha = getAlphaOnly(pdfName);
        var pdfUrl = '';

        // Ekspor Google Docs ke PDF dengan Smart Caching (hanya ekspor jika belum ada atau doc lebih baru)
        var existingPdf = pdfCache.byName ? pdfCache.byName[pdfName] : null;
        var needsExport = true;

        if (existingPdf && docActionStatus === 'unchanged' && !shouldForce) {
          try {
            var pdfUpdated = existingPdf.getLastUpdated().getTime();
            var docUpdated = docFile.getLastUpdated().getTime();
            if (pdfUpdated >= docUpdated) {
              pdfUrl = getDriveFileDirectUrl(existingPdf);
              needsExport = false;
            }
          } catch (eCheck) {
            needsExport = true;
          }
        }

        if (needsExport) {
          try {
            var pdfBlob = docFile.getAs('application/pdf');
            pdfBlob.setName(pdfName);

            if (existingPdf) {
              try { existingPdf.setTrashed(true); } catch (eTrash) {}
              if (pdfCache.byName) delete pdfCache.byName[pdfName];
            }
            if (pdfCache.byAlpha && pdfAlpha && pdfCache.byAlpha[pdfAlpha]) {
              var oldAlphaPdfs = pdfCache.byAlpha[pdfAlpha];
              for (var oa = 0; oa < oldAlphaPdfs.length; oa++) {
                var oldPf = oldAlphaPdfs[oa];
                if (!oldPf || (existingPdf && oldPf.getId() === existingPdf.getId())) continue;
                try {
                  var oldPfName = oldPf.getName();
                  oldPf.setTrashed(true);
                  if (pdfCache.byName && oldPfName) delete pdfCache.byName[oldPfName];
                } catch (eTrashOld) {}
              }
              pdfCache.byAlpha[pdfAlpha] = [];
            }

            var exportedPdfFile = pdfFolder.createFile(pdfBlob);
            pdfUrl = getDriveFileDirectUrl(exportedPdfFile);
            if (pdfCache.byName) {
              pdfCache.byName[pdfName] = exportedPdfFile;
            }
            if (pdfCache.byAlpha && pdfAlpha) {
              pdfCache.byAlpha[pdfAlpha] = [exportedPdfFile];
            }
          } catch (ePdf) {
            pdfErrors.push("Ekspor PDF untuk '" + namaTugas + "' gagal: " + ePdf.message);
            pdfUrl = '';
          }
        }

        processedResults.push(
          buildKipappItemPayload(item, globalIdx + 1, periodeStr, tanggalMulaiStr, tanggalSelesaiStr, cleanDocUrl, pdfUrl)
        );
      }

      var kipappFileName = "Kipapp - " + sanitizeFileName(empName) + " - " + namaBulanStr + " " + selYear;
      var kipappSs = null;
      var generatedStatusSnapshot = null;

      // 5. Buat / Perbarui Spreadsheet Kipapp (Hanya saat batch terakhir atau non-batch mode)
      if (isLastBatch) {
        var tableRows = [];
        var fullResults = [];
        var completeDocItems = [];

        for (var k = 0; k < items.length; k++) {
          var itm = items[k];
          var tTask = itm.kegiatan || 'Pelaksanaan Tugas';
          if (isHitungSkorTask(tTask)) continue;
          var itmRuang = getFormattedSpecificRuangan(itm.ruangan);
          var tUraian = itmRuang ? (itmRuang + " - " + tTask) : tTask;

          var dFile = findExistingDocFile(buktiDukungFolder, tTask, empName, namaBulanStr, selYear, folderDocCache, itm.ruangan);
          var dUrl = getDriveFileDirectUrl(dFile);
          var expSig = buildDocSignature(itm, periodeStr, itm.matchingPhotos || []);

          if (dFile) {
            completeDocItems.push({
              no: completeDocItems.length + 1,
              ruangan: formatRuanganCapitalizeEachWord(itm.ruangan || ''),
              kegiatan: tTask,
              kuantitas: itm.selesai !== undefined ? itm.selesai : (itm.target || 0),
              target: itm.target || 0,
              selesai: itm.selesai || 0,
              docId: dFile.getId(),
              docUrl: dUrl,
              docName: dFile.getName(),
              action: 'unchanged',
              totalFoto: (itm.matchingPhotos || []).length,
              docSignature: expSig
            });
          }

          var pName = (dFile ? sanitizeFileName(dFile.getName()) : sanitizeFileName(tUraian)) + ".pdf";
          var pFile = pdfCache.byName ? pdfCache.byName[pName] : null;
          var pUrl = getDriveFileDirectUrl(pFile);

          var rowObj = buildKipappItemPayload(
            itm,
            fullResults.length + 1,
            periodeStr,
            tanggalMulaiStr,
            tanggalSelesaiStr,
            dUrl,
            pUrl
          );

          fullResults.push(rowObj);
          tableRows.push([
            rowObj.rencanaKinerja,
            rowObj.tanggalMulai,
            rowObj.tanggalSelesai,
            rowObj.kegiatan,
            rowObj.progres,
            rowObj.capaian,
            rowObj.dataDukung
          ]);
        }

        processedResults = fullResults;

        var existingSheets = employeeFolder.getFilesByName(kipappFileName);
        if (existingSheets.hasNext()) {
          var ssFile = existingSheets.next();
          kipappSs = SpreadsheetApp.openById(ssFile.getId());
        } else {
          kipappSs = SpreadsheetApp.create(kipappFileName);
          var newSsFile = DriveApp.getFileById(kipappSs.getId());
          try {
            newSsFile.moveTo(employeeFolder);
          } catch (eMoveSs) {
            employeeFolder.addFile(newSsFile);
            try { DriveApp.getRootFolder().removeFile(newSsFile); } catch (eRemSs) {}
          }
          try {
            newSsFile.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
          } catch (eSsShare) {}
        }

        try {
          kipappSs.setSpreadsheetLocale('id_ID');
          kipappSs.setSpreadsheetTimeZone(Session.getScriptTimeZone() || 'Asia/Jakarta');
        } catch (eLoc) {}

        var kipappSheet = kipappSs.getSheetByName("Capaian Kegiatan") || kipappSs.getSheets()[0];
        if (kipappSheet.getName() !== "Capaian Kegiatan") {
          kipappSheet.setName("Capaian Kegiatan");
        }
        kipappSheet.clear();

        // Header Kolom (Baris 1) sesuai format Template_Input_KIP_App.xlsx
        var headers = [
          "Rencana Kinerja",
          "Tanggal Mulai",
          "Tanggal Selesai",
          "Kegiatan",
          "Progres",
          "Capaian",
          "Data Dukung"
        ];

        kipappSheet.getRange(1, 1, 1, headers.length)
          .setValues([headers])
          .setFontFamily("Calibri")
          .setFontSize(11)
          .setFontColor("#000000")
          .setFontWeight("bold")
          .setHorizontalAlignment("center")
          .setVerticalAlignment("middle");

        kipappSheet.setRowHeight(1, 24);
        kipappSheet.setFrozenRows(1);

        // Format Lebar Kolom
        kipappSheet.setColumnWidth(1, 320);  // Rencana Kinerja
        kipappSheet.setColumnWidth(2, 115);  // Tanggal Mulai
        kipappSheet.setColumnWidth(3, 120);  // Tanggal Selesai
        kipappSheet.setColumnWidth(4, 340);  // Kegiatan
        kipappSheet.setColumnWidth(5, 85);   // Progres
        kipappSheet.setColumnWidth(6, 380);  // Capaian
        kipappSheet.setColumnWidth(7, 340);  // Data Dukung

        // Isi Baris Data mulai Baris 2 dengan operasi batch
        if (tableRows.length > 0) {
          var dataRange = kipappSheet.getRange(2, 1, tableRows.length, headers.length);
          dataRange.setValues(tableRows);
          dataRange.setFontFamily("Calibri");
          dataRange.setFontSize(11);
          dataRange.setFontColor("#000000");
          dataRange.setVerticalAlignment("middle");

          // Format Tanggal & Progres
          kipappSheet.getRange(2, 2, tableRows.length, 2).setNumberFormat("yyyy-mm-dd").setHorizontalAlignment("center");
          kipappSheet.getRange(2, 5, tableRows.length, 1).setNumberFormat("0").setHorizontalAlignment("center");

          // Perataan & Wrap Kolom Teks
          kipappSheet.getRange(2, 1, tableRows.length, 1).setWrap(true).setHorizontalAlignment("left");
          kipappSheet.getRange(2, 4, tableRows.length, 1).setWrap(true).setHorizontalAlignment("left");
          kipappSheet.getRange(2, 6, tableRows.length, 1).setWrap(true).setHorizontalAlignment("left");
          kipappSheet.getRange(2, 7, tableRows.length, 1).setWrap(false).setHorizontalAlignment("left");

          SpreadsheetApp.flush();
          try {
            kipappSheet.autoResizeRows(2, tableRows.length);
          } catch (eRh) {
            try {
              kipappSheet.setRowHeights(2, tableRows.length, 46);
            } catch (eRh2) {}
          }
        }

        SpreadsheetApp.flush();

        var finalKipappUrl = kipappSs ? String(kipappSs.getUrl() || '').replace(/\\/g, '').trim() : '';
        var finalPdfFolderUrl = prep.folderPdfUrl || getDriveFileDirectUrl(pdfFolder);
        var hasCompletePdfs = (pdfErrors.length === 0) && (fullResults.length === items.length) && fullResults.every(function(rIt) { return Boolean(rIt.dataDukung); });

        var savedKipappRec = upsertSavedGeneratedRecord(ss, {
          tahun: selYear,
          bulan: selMonth,
          username: prep.username,
          namaPegawai: empName,
          unitKerja: unitKerja,
          periodeStr: periodeStr,
          docsSignature: (completeDocItems.length === items.length) ? currentDocsSig : ('PARTIAL_' + completeDocItems.length),
          kipappSignature: hasCompletePdfs ? currentKipappSig : ('PARTIAL_KIPAPP_' + fullResults.length),
          kipappFormatVersion: KIPAPP_FORMAT_VERSION,
          folderPegawaiUrl: prep.folderPegawaiUrl,
          folderBuktiDukungId: prep.buktiDukungFolderId,
          folderBuktiDukungUrl: prep.folderBuktiDukungUrl,
          folderPdfId: prep.pdfFolderId || (pdfFolder ? pdfFolder.getId() : ''),
          folderPdfUrl: finalPdfFolderUrl,
          kipappFileId: kipappSs ? kipappSs.getId() : '',
          kipappName: kipappFileName,
          kipappUrl: finalKipappUrl,
          docItems: completeDocItems,
          kipappItems: fullResults,
          updatedBy: session.namaPegawai || session.username || 'Sistem'
        });
        generatedStatusSnapshot = buildGeneratedStatusFromSavedRec(savedKipappRec, currentDocsSig, currentKipappSig, items.length);
      }

      var cleanKipappUrl = kipappSs ? String(kipappSs.getUrl() || '').replace(/\\/g, '').trim() : '';

      return {
        success: true,
        message: isBatchMode
          ? (isLastBatch ? "Seluruh berkas PDF dan Google Sheets Kipapp selesai dibuat!" : ("Berhasil mengekspor PDF " + (sIdx + 1) + "–" + eIdx + " dari " + items.length + " kegiatan."))
          : "Berkas Google Sheets Kipapp dan seluruh file PDF berhasil dibuat/diperbarui di Google Drive!",
        data: {
          namaPegawai: empName,
          periodeStr: periodeStr,
          kipappName: kipappFileName,
          kipappUrl: cleanKipappUrl,
          folderPdfUrl: prep.folderPdfUrl || getDriveFileDirectUrl(pdfFolder),
          folderBuktiDukungUrl: prep.folderBuktiDukungUrl,
          folderPegawaiUrl: prep.folderPegawaiUrl,
          totalItems: items.length,
          startIndex: sIdx,
          processedCount: eIdx,
          isComplete: isLastBatch,
          nextIndex: isLastBatch ? null : eIdx,
          totalKegiatan: processedResults.length,
          items: processedResults,
          errors: pdfErrors,
          generatedStatus: generatedStatusSnapshot
        }
      };
    } finally {
      releaseScriptLockSafe(lockCtx);
    }

  } catch (err) {
    return {
      success: false,
      message: "Gagal membuat Kipapp & PDF: " + err.message
    };
  }
}

// <<<<<<<<<< END MODUL: backend/BuktiDukung.gs <<<<<<<<<<


// >>>>>>>>>> MODUL: backend/InspeksiMutu.gs >>>>>>>>>>

/**
 * ========================================================================
 * SIMPEL-KU - INSPEKSI MUTU / QUALITY INSPECTION MODULE
 * ========================================================================
 */

/**
 * ========================================================================
 * 7. AUDIT & INSPEKSI STANDAR MUTU LAYANAN
 * ========================================================================
 */
function setupInspeksiMutuSheet(ss) {
  if (!ss) ss = getDb();
  let sh = findSheet(ss, "InspeksiMutu");
  if (!sh) {
    sh = ss.insertSheet("InspeksiMutu");
    sh.appendRow([
      "Timestamp", "Tanggal Inspeksi", "Bulan", "Tahun", "Unit", "Pegawai / Area",
      "Kerapihan & Kebersihan (1-5)", "Ketepatan Waktu (1-5)", "Kepatuhan SOP (1-5)",
      "Kelengkapan Atribut/Alat (1-5)", "Skor Rata-Rata", "Catatan Temuan",
      "Status Rekomendasi", "Inspektor"
    ]);
    sh.getRange(1, 1, 1, 14).setBackground("#4f46e5").setFontColor("#ffffff").setFontWeight("bold");
    sh.setFrozenRows(1);
  }
  return sh;
}

function getInspeksiMutuData(token, bulan, tahun, unit) {
  try {
    const session = getSessionUser(token);
    if (!session) return { success: false, message: "Sesi telah berakhir. Silakan login kembali." };
    if (!isManagerSession(session)) {
      return { success: false, message: "Akses ditolak. Hanya Pengawas atau Admin yang dapat mengakses data inspeksi mutu." };
    }

    const ss = getDb();
    if (!ss) return { success: false, message: "Spreadsheet tidak ditemukan." };

    const sh = findSheet(ss, "InspeksiMutu");
    if (!sh) return { success: true, data: [] };

    const values = sh.getDataRange().getValues();
    if (values.length < 2) return { success: true, data: [] };

    const list = [];
    const selectedMonth = bulan ? Number(bulan) : null;
    const selectedYear = tahun ? Number(tahun) : null;

    for (let r = 1; r < values.length; r++) {
      const row = values[r];
      let rowBulan = Number(row[2]);
      if (isNaN(rowBulan) && typeof row[2] === 'string' && typeof MONTH_MAP_ID !== 'undefined') {
        rowBulan = MONTH_MAP_ID[row[2].toUpperCase().trim()] || 0;
      }
      const rowTahun = Number(row[3]) || 0;
      const rowUnit = cleanStr(row[4]);

      if (selectedMonth && rowBulan !== selectedMonth) continue;
      if (selectedYear && rowTahun !== selectedYear) continue;
      if (unit && unit !== 'SEMUA' && rowUnit.toUpperCase() !== unit.toUpperCase()) continue;

      list.push({
        rowIndex: r + 1,
        timestamp: row[0] ? new Date(row[0]).toISOString() : '',
        tanggal: row[1],
        bulan: rowBulan,
        tahun: rowTahun,
        unit: rowUnit,
        pegawaiArea: row[5],
        skorKerapihan: Number(row[6] || 0),
        skorKetepatan: Number(row[7] || 0),
        skorKepatuhan: Number(row[8] || 0),
        skorKelengkapan: Number(row[9] || 0),
        skorRataRata: Number(row[10] || 0),
        catatan: row[11] || '',
        statusRekomendasi: row[12] || 'Sesuai Standar',
        inspektor: row[13] || 'Supervisor'
      });
    }

    list.reverse();
    return { success: true, data: list };
  } catch (err) {
    return { success: false, message: "Gagal memuat data inspeksi: " + err.message };
  }
}

function saveInspeksiMutu(token, payload) {
  try {
    const session = getSessionUser(token);
    if (!session) return { success: false, message: "Sesi telah berakhir." };
    if (!isManagerSession(session)) {
      return { success: false, message: "Akses ditolak. Hanya Pengawas atau Admin yang dapat menyimpan inspeksi mutu." };
    }

    const ss = getDb();
    if (!ss) return { success: false, message: "Spreadsheet tidak ditemukan." };

    const sh = setupInspeksiMutuSheet(ss);
    const data = (payload && payload.payload) ? payload.payload : (payload || {});

    const now = new Date();
    const bulan = Number(data.bulan) || (now.getMonth() + 1);
    const tahun = Number(data.tahun) || now.getFullYear();
    const yearWriteAccess = checkYearAccess(ss, tahun, session, true);
    if (!yearWriteAccess.allowed) {
      return { success: false, message: yearWriteAccess.message };
    }
    const tanggal = cleanStr(data.tanggal) || `${now.getDate()}/${bulan}/${tahun}`;

    function clampScore(v) {
      const n = Number(v);
      if (isNaN(n)) return 5;
      return Math.min(5, Math.max(1, Math.round(n)));
    }

    const skor1 = clampScore(data.skorKerapihan !== undefined ? data.skorKerapihan : (data.param1 !== undefined ? data.param1 : 5));
    const skor2 = clampScore(data.skorKetepatan !== undefined ? data.skorKetepatan : (data.param2 !== undefined ? data.param2 : 5));
    const skor3 = clampScore(data.skorKepatuhan !== undefined ? data.skorKepatuhan : (data.param3 !== undefined ? data.param3 : 5));
    const skor4 = clampScore(data.skorKelengkapan !== undefined ? data.skorKelengkapan : (data.param4 !== undefined ? data.param4 : 5));
    const avg = Number(((skor1 + skor2 + skor3 + skor4) / 4).toFixed(2));

    const unit = cleanStr(data.unit) || 'Kebersihan';
    const pegawaiArea = cleanStr(data.pegawaiArea || data.ruangan || data.area) || 'Semua Area';
    const catatan = cleanStr(data.catatan) || '-';
    const autoStatus = (avg >= 4.0 ? 'Sesuai Standar' : (avg >= 3.0 ? 'Perlu Perbaikan Ringan' : 'Perlu Tindakan Korektif'));
    const statusRekomendasi = cleanStr(data.tindakLanjut) || cleanStr(data.statusRekomendasi) || autoStatus;
    const inspektor = session.namaPegawai || session.username || 'Supervisor';

    const lockCtx = acquireScriptLockSafe(10000);
    if (!lockCtx.acquired) {
      return { success: false, message: "Server sedang sibuk memproses permintaan lain. Silakan coba kembali." };
    }
    try {
      sh.appendRow([
        now,
        tanggal,
        bulan,
        tahun,
        unit,
        pegawaiArea,
        skor1,
        skor2,
        skor3,
        skor4,
        avg,
        catatan,
        statusRekomendasi,
        inspektor
      ]);
      SpreadsheetApp.flush();
    } finally {
      releaseScriptLockSafe(lockCtx);
    }

    clearScriptCacheKeys([
      "cache_spv_dash_" + bulan + "_" + tahun,
      "cache_rekap_terpadu_" + bulan + "_" + tahun
    ]);
    resetMemoryCache();

    return { success: true, message: "Data inspeksi mutu berhasil disimpan!", skorRataRata: avg };
  } catch (err) {
    return { success: false, message: "Gagal menyimpan inspeksi: " + err.message };
  }
}

// <<<<<<<<<< END MODUL: backend/InspeksiMutu.gs <<<<<<<<<<


// >>>>>>>>>> MODUL: backend/StaffMonitoring.gs >>>>>>>>>>

/**
 * ========================================================================
 * SIMPEL-KU - STAFF MONITORING MODULE (CLEANING, RECEPTIONIST, ETC.)
 * ========================================================================
 */

/**
 * Mengambil Data Dashboard Ringkasan Pegawai
 */

function getDashboardData(token, bulan, tahun) {
  try {
    const session = getSessionUser(token);
    if (!session) {
      return { success: false, message: "Sesi telah berakhir atau tidak valid. Silakan login kembali." };
    }

    const ss = getDb();
    const targetYear = tahun ? Number(tahun) : new Date().getFullYear();
    const yearReadAccess = checkYearAccess(ss, targetYear, session, false);
    if (!yearReadAccess.allowed) {
      return { success: false, message: yearReadAccess.message };
    }
    const sheet = findEmployeeSheet(ss, session.namaSheet, session.namaPegawai, session.username, targetYear);
    if (!sheet) {
      // Jika petugas keamanan dan belum memiliki sheet kebersihan terpisah
      if (session.jenis === 'KEAMANAN KANTOR') {
        const resKeamanan = getJadwalKeamanan(token, bulan, tahun);
        if (resKeamanan && resKeamanan.success && resKeamanan.data) {
          const kData = resKeamanan.data;
          const totalHari = kData.totalHariKerja || 0;
          return {
            success: true,
            data: {
              namaPegawai: session.namaPegawai,
              username: session.username,
              jenis: session.jenis,
              totalKegiatan: totalHari,
              kegiatanSelesai: totalHari,
              kegiatanBelum: 0,
              persenPenyelesaian: 100,
              progressRuangan: [
                { ruangan: 'Jadwal Shift Keamanan', total: totalHari, selesai: totalHari, persen: 100 }
              ],
              totalItemMonitoring: kData.jadwal ? kData.jadwal.length : 0
            }
          };
        }
      }

      return {
        success: true,
        data: {
          namaPegawai: session.namaPegawai,
          username: session.username,
          jenis: session.jenis || 'Kebersihan',
          totalKegiatan: 0,
          kegiatanSelesai: 0,
          kegiatanBelum: 0,
          persenPenyelesaian: 0,
          progressRuangan: [],
          totalItemMonitoring: 0
        }
      };
    }

    const parsedData = readSheetMonitoring(sheet, bulan, tahun);

    let totalKegiatan = 0;
    let kegiatanSelesai = 0;
    let kegiatanBelum = 0;
    const progressPerRuangan = {};

    parsedData.items.forEach(item => {
      totalKegiatan += item.totalHariAktif;
      kegiatanSelesai += item.selesaiCount;
      kegiatanBelum += (item.totalHariAktif - item.selesaiCount);

      if (!progressPerRuangan[item.ruangan]) {
        progressPerRuangan[item.ruangan] = {
          ruangan: item.ruangan,
          total: 0,
          selesai: 0
        };
      }
      progressPerRuangan[item.ruangan].total += item.totalHariAktif;
      progressPerRuangan[item.ruangan].selesai += item.selesaiCount;
    });

    const persenTotal = totalKegiatan > 0 ? Math.round((kegiatanSelesai / totalKegiatan) * 100) : 0;

    const listRuangan = Object.values(progressPerRuangan).map(r => ({
      ruangan: r.ruangan,
      total: r.total,
      selesai: r.selesai,
      persen: r.total > 0 ? Math.round((r.selesai / r.total) * 100) : 0
    }));

    return {
      success: true,
      data: {
        namaPegawai: session.namaPegawai,
        username: session.username,
        jenis: parsedData.jenis,
        totalKegiatan: totalKegiatan,
        kegiatanSelesai: kegiatanSelesai,
        kegiatanBelum: kegiatanBelum,
        persenPenyelesaian: persenTotal,
        progressRuangan: listRuangan,
        totalItemMonitoring: parsedData.items.length
      }
    };
  } catch (err) {
    return { success: false, message: err.message };
  }
}

/**
 * Mengambil Data Matriks Monitoring Lengkap
 */

function getMonitoringData(token, jenis, bulan, tahun, filterRuangan, filterStatus) {
  try {
    const session = getSessionUser(token);
    if (!session) {
      return { success: false, message: "Sesi telah berakhir. Silakan login kembali." };
    }

    const ss = getDb();
    const targetYear = tahun ? Number(tahun) : new Date().getFullYear();
    const yearReadAccess = checkYearAccess(ss, targetYear, session, false);
    if (!yearReadAccess.allowed) {
      return { success: false, message: yearReadAccess.message };
    }
    const sheet = findEmployeeSheet(ss, session.namaSheet, session.namaPegawai, session.username, targetYear);
    if (!sheet) {
      return { success: false, message: "Sheet monitoring '" + getTargetSheetNameForYear(session.namaSheet, targetYear) + "' belum tersedia untuk tahun " + targetYear + "." };
    }

    const parsedData = readSheetMonitoring(sheet, bulan, tahun);

    let filteredItems = parsedData.items;
    if (filterRuangan && filterRuangan !== "SEMUA") {
      filteredItems = filteredItems.filter(item => item.ruangan === filterRuangan);
    }

    if (filterStatus && filterStatus !== "SEMUA") {
      filteredItems = filteredItems.filter(item => {
        const isCompleted = item.selesaiCount === item.totalHariAktif && item.totalHariAktif > 0;
        if (filterStatus === "SELESAI") return isCompleted;
        if (filterStatus === "BELUM") return !isCompleted;
        return true;
      });
    }

    const bMap = getBuktiDukungMap(ss, bulan, tahun);
    filteredItems.forEach(item => {
      item.dailyEvidence = {};
      parsedData.activeDays.forEach(d => {
        const tKey = generateTaskKey(tahun, bulan, d, session.username || session.namaPegawai, item.ruangan, item.kegiatan);
        const fKey = [d, getAlphaOnly(session.namaPegawai || session.username), getAlphaOnly(item.ruangan), getAlphaOnly(item.kegiatan)].join('_');
        const rec = bMap.map[tKey] || bMap.fallbackMap[fKey];
        if (rec) {
          item.dailyEvidence[d] = {
            adaBukti: rec.adaBuktiDukung,
            fileId: rec.fileIdDrive,
            fileUrl: rec.fileUrlDrive,
            fileName: rec.fileName,
            koordinat: rec.koordinat,
            lokasi: rec.lokasi,
            waktu: rec.waktu,
            statusPengawas: rec.statusPengawas,
            namaPengawas: rec.namaPengawas,
            waktuValidasiPengawas: rec.waktuValidasiPengawas,
            taskKey: rec.taskKey || tKey
          };
        } else {
          item.dailyEvidence[d] = {
            adaBukti: false,
            fileId: '',
            fileUrl: '',
            fileName: '',
            koordinat: '',
            lokasi: '',
            waktu: '',
            statusPengawas: false,
            namaPengawas: '',
            waktuValidasiPengawas: '',
            taskKey: tKey
          };
        }
      });
    });

    return {
      success: true,
      data: {
        namaPegawai: session.namaPegawai,
        jenis: parsedData.jenis,
        daysInMonth: parsedData.daysInMonth,
        activeDays: parsedData.activeDays,
        headers: parsedData.headers,
        items: filteredItems,
        daftarRuangan: parsedData.daftarRuangan,
        holidays: parsedData.holidays || {}
      }
    };

  } catch (err) {
    return { success: false, message: err.message };
  }
}

/**
 * Toggle Status Checklist
 */

/**
 * Memperbarui status monitoring (Centang checkbox) secara aman & atomik
 * Mendukung pembatalan untuk hari ini, dan mengunci tanggal lampau
 * Mendukung targetSheetName jika dipanggil oleh Admin / Supervisor
 */
function updateMonitoringStatus(token, rowIndex, colIndex, newStatus, dayNum, monthNum, yearNum, targetSheetName) {
  try {
    const session = getSessionUser(token);
    if (!session) {
      return { success: false, message: "Sesi telah berakhir. Silakan login kembali." };
    }

    const ss = getDb();
    if (!ss) {
      return { success: false, message: "Koneksi spreadsheet gagal." };
    }

    const now = new Date();
    const currentYear = now.getFullYear();
    const currentMonth = now.getMonth() + 1;
    const currentDay = now.getDate();

    const targetDay = Number(dayNum);
    const targetMonth = monthNum ? Number(monthNum) : currentMonth;
    const targetYear = yearNum ? Number(yearNum) : currentYear;

    if (isNaN(targetDay) || targetDay < 1 || targetDay > 31 || isNaN(targetMonth) || targetMonth < 1 || targetMonth > 12 || isNaN(targetYear) || targetYear < 2020) {
      return { success: false, message: "Tanggal target tidak valid." };
    }

    const isManager = isManagerSession(session);
    const yearWriteAccess = checkYearAccess(ss, targetYear, session, true);
    if (!yearWriteAccess.allowed) {
      return { success: false, message: yearWriteAccess.message };
    }

    let sheet = null;
    if (targetSheetName && isManager && !isSystemSheetName(targetSheetName)) {
      sheet = findEmployeeSheet(ss, targetSheetName, '', '', targetYear);
    }
    if (!sheet) {
      sheet = findEmployeeSheet(ss, session.namaSheet, session.namaPegawai, session.username, targetYear);
    }

    const rIdx = Number(rowIndex);
    const cIdx = Number(colIndex);

    if (!rIdx || !cIdx || rIdx < 1 || cIdx < 1) {
      return { success: false, message: "Koordinat cell tidak valid (Baris: " + rIdx + ", Kolom: " + cIdx + ")." };
    }

    const isToday = (targetYear === currentYear && targetMonth === currentMonth && targetDay === currentDay);
    const isPastDate = (
      targetYear < currentYear ||
      (targetYear === currentYear && targetMonth < currentMonth) ||
      (targetYear === currentYear && targetMonth === currentMonth && targetDay < currentDay)
    );
    const isFutureDate = (
      targetYear > currentYear ||
      (targetYear === currentYear && targetMonth > currentMonth) ||
      (targetYear === currentYear && targetMonth === currentMonth && targetDay > currentDay)
    );

    if (isFutureDate && !isManager) {
      return {
        success: false,
        message: "Checklist untuk tanggal mendatang (" + targetDay + "/" + targetMonth + "/" + targetYear + ") belum dapat diisi."
      };
    }

    const valToSet = (newStatus === true || newStatus === '1' || newStatus === 1 || String(newStatus).toUpperCase() === 'TRUE') ? true : false;

    // Jika petugas keamanan menggunakan defaultTasks (baris 101..110) tanpa sheet personal terpisah
    if (!sheet && (session.jenis === 'KEAMANAN KANTOR' || session.unit === 'Keamanan')) {
      const defaultSecTasks = {
        101: { ruangan: 'PAGI (06.00-07.30)', kegiatan: 'Mengatur lalu lintas dan membantu menyeberangkan karyawan ke kantor' },
        102: { ruangan: 'PAGI (06.00-07.30)', kegiatan: 'Mengatur dan mengarahkan parkiran kendaraan roda-4' },
        103: { ruangan: 'PAGI (06.00-07.30)', kegiatan: 'Menyambut dan membukakan pintu kendaraan pimpinan' },
        104: { ruangan: 'PAGI (06.00-07.30)', kegiatan: 'Merapikan susunan kendaraan roda 2 di parkiran samping dan belakang' },
        105: { ruangan: 'SELAMA JAM KERJA (07.30-16.00)', kegiatan: 'Patroli keamanan gedung, aset dan karyawan kantor secara berkala setiap 2 jam dan memeriksa area kantor melalui CCTV' },
        106: { ruangan: 'SELAMA JAM KERJA (07.30-16.00)', kegiatan: 'Mengawasi keluar masuk orang, barang dan kendaraan, mendokumentasikan dan melaporkan hal mencurigakan' },
        107: { ruangan: 'SELAMA JAM KERJA (07.30-16.00)', kegiatan: 'Menyambut tamu, memeriksa identitas dan mengarahkan tamu ke front office/ruang tunggu' },
        108: { ruangan: 'MALAM', kegiatan: 'Patroli keamanan gedung secara berkala dan memeriksa area kantor melalui CCTV' },
        109: { ruangan: 'MALAM', kegiatan: 'Memastikan pintu, jendela, dan ruangan penting terkunci dengan baik' },
        110: { ruangan: 'MALAM', kegiatan: 'Mencegah potensi bahaya seperti kebakaran atau pencurian' }
      };
      const defTask = defaultSecTasks[rIdx];
      if (!defTask) {
        return { success: false, message: "Sheet data pegawai tidak ditemukan." };
      }

      const shBukti = setupBuktiDukungSheet(ss);
      const taskKey = generateTaskKey(targetYear, targetMonth, targetDay, session.username || session.namaPegawai, defTask.ruangan, defTask.kegiatan);
      const lockCtx = acquireScriptLockSafe(10000);
      if (!lockCtx.acquired) {
        return { success: false, message: "Server sedang sibuk memproses permintaan lain. Silakan coba kembali." };
      }
      try {
        const bVals = shBukti.getDataRange().getValues();
        let exIdx = -1;
        for (let r = 1; r < bVals.length; r++) {
          if (String(bVals[r][0] || '').trim() === taskKey) {
            exIdx = r + 1;
            break;
          }
        }
        if (exIdx > 0) {
          const curChecked = (bVals[exIdx - 1][12] === true || bVals[exIdx - 1][12] === 1 || String(bVals[exIdx - 1][12]).toUpperCase() === 'TRUE');
          if (isPastDate && curChecked && !isManager) {
            return {
              success: false,
              message: "Data tanggal lampau (" + targetDay + "/" + targetMonth + "/" + targetYear + ") yang telah selesai tidak dapat diubah kembali."
            };
          }
          shBukti.getRange(exIdx, 2).setValue(now);
          shBukti.getRange(exIdx, 13).setValue(valToSet);
        } else {
          const NAMA_BULAN = ['', 'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
          shBukti.appendRow([
            taskKey, now, targetYear, targetMonth, NAMA_BULAN[targetMonth] || ('Bulan_' + targetMonth),
            targetDay, Utilities.formatDate(now, "GMT+7", "HH:mm:ss") + " WIB", 'Keamanan',
            session.namaPegawai, session.username, defTask.ruangan, defTask.kegiatan,
            valToSet, false, '', '', false, '', '', '', '', '', ''
          ]);
        }
        SpreadsheetApp.flush();
      } finally {
        releaseScriptLockSafe(lockCtx);
      }

      clearScriptCacheKeys([
        "cache_spv_dash_" + targetMonth + "_" + targetYear,
        "cache_rekap_terpadu_" + targetMonth + "_" + targetYear,
        "cache_gen_prep_" + getAlphaOnly(session.username || session.namaPegawai) + "_" + targetMonth + "_" + targetYear,
        "cache_gen_prep_" + getAlphaOnly(session.namaPegawai) + "_" + targetMonth + "_" + targetYear
      ]);
      resetMemoryCache();

      return {
        success: true,
        message: valToSet ? "Checklist berhasil ditandai selesai." : "Checklist berhasil dibatalkan.",
        newStatus: valToSet,
        rowIndex: rIdx,
        colIndex: cIdx,
        isToday: isToday
      };
    }

    if (!sheet) {
      return { success: false, message: "Sheet data pegawai tidak ditemukan." };
    }

    // Validasi bahwa koordinat (rIdx, cIdx) benar-benar merupakan cell tugas untuk tanggal target
    const parsedForValidation = readSheetMonitoring(sheet, targetMonth, targetYear);
    const validTaskRow = parsedForValidation && parsedForValidation.items
      ? parsedForValidation.items.find(function(it) { return it.sheetRowIndex === rIdx; })
      : null;
    if (!validTaskRow || !validTaskRow.colMapping || validTaskRow.colMapping[targetDay] !== cIdx) {
      return {
        success: false,
        message: "Koordinat tugas/tanggal tidak valid untuk periode " + targetDay + "/" + targetMonth + "/" + targetYear + "."
      };
    }

    const sheetLockCtx = acquireScriptLockSafe(10000);
    if (!sheetLockCtx.acquired) {
      return { success: false, message: "Server sedang sibuk memproses permintaan lain. Silakan coba kembali." };
    }
    try {
      const cellRange = sheet.getRange(rIdx, cIdx);
      const rawVal = cellRange.getValue();
      const currentValUpper = String(rawVal || '').toUpperCase().trim();
      const isCurrentlyChecked = (rawVal === true || rawVal === 1 || rawVal === '1' || currentValUpper === 'TRUE' || currentValUpper === 'V');

      // Validasi aturan bisnis: Tanggal lampau yang sudah TRUE tidak boleh diubah kecuali oleh Admin / Pengawas
      if (isPastDate && isCurrentlyChecked && !isManager) {
        return {
          success: false,
          message: "Data tanggal lampau (" + targetDay + "/" + targetMonth + "/" + targetYear + ") yang telah selesai tidak dapat diubah kembali."
        };
      }

      cellRange.setValue(valToSet);
      SpreadsheetApp.flush();
    } finally {
      releaseScriptLockSafe(sheetLockCtx);
    }

    // Hapus cache agar perubahan langsung terlihat di Dashboard, Monitoring, dan Rekap
    clearScriptCacheKeys([
      "cache_m_" + sheet.getName() + "_" + targetMonth + "_" + targetYear,
      "cache_spv_dash_" + targetMonth + "_" + targetYear,
      "cache_rekap_terpadu_" + targetMonth + "_" + targetYear,
      "cache_gen_prep_" + getAlphaOnly(session.username || session.namaPegawai) + "_" + targetMonth + "_" + targetYear,
      "cache_gen_prep_" + getAlphaOnly(session.namaPegawai) + "_" + targetMonth + "_" + targetYear,
      "cache_gen_prep_" + getAlphaOnly(sheet.getName()) + "_" + targetMonth + "_" + targetYear
    ]);
    resetMemoryCache();

    return {
      success: true,
      message: valToSet ? "Checklist berhasil ditandai selesai." : "Checklist berhasil dibatalkan.",
      newStatus: valToSet,
      rowIndex: rIdx,
      colIndex: cIdx,
      isToday: isToday
    };

  } catch (err) {
    return { success: false, message: "Gagal memperbarui status checklist: " + err.message };
  }
}

function getRekapMonitoring(token, bulan, tahun) {
  try {
    const session = getSessionUser(token);
    if (!session) {
      return { success: false, message: "Sesi tidak valid." };
    }

    const ss = getDb();
    const rekapYear = tahun ? Number(tahun) : new Date().getFullYear();
    const yearReadAccess = checkYearAccess(ss, rekapYear, session, false);
    if (!yearReadAccess.allowed) {
      return { success: false, message: yearReadAccess.message };
    }
    const sheet = findEmployeeSheet(ss, session.namaSheet, session.namaPegawai, session.username, rekapYear);
    if (!sheet) {
      if (session.jenis === 'KEAMANAN KANTOR' || session.unit === 'Keamanan') {
        const now = new Date();
        const selectedMonth = bulan ? Number(bulan) : (now.getMonth() + 1);
        const selectedYear = tahun ? Number(tahun) : now.getFullYear();
        const resK = getJadwalKeamananInternal(ss, session, selectedMonth, selectedYear);
        if (resK && resK.jadwal && resK.jadwal.length > 0) {
          const tasksToUse = resK.taskItems || [];
          const rekapJenis = { Keamanan: { total: 0, selesai: 0 } };
          const rekapRuangan = {};
          const rekapHarianMap = {};
          const rekapHarian = resK.jadwal.map((j, i) => {
            rekapHarianMap[j.tanggal] = i;
            return { hari: j.tanggal, tanggal: j.tanggal, total: 0, selesai: 0, done: 0 };
          });

          resK.jadwal.forEach(j => {
            if (j.kodeShift === 'O') return;
            const d = j.tanggal;
            const shiftTasks = tasksToUse.filter(t => isKeamananTaskForShift(t, j.kodeShift));
            shiftTasks.forEach(t => {
              const rName = t.ruangan || ('Shift ' + (j.namaShift || j.kodeShift));
              if (!rekapRuangan[rName]) {
                rekapRuangan[rName] = { ruangan: rName, total: 0, selesai: 0, itemCount: 0 };
              }
              rekapRuangan[rName].itemCount++;
              let isDone = false;
              if (t.dailyStatus && t.dailyStatus[d] !== undefined && t.dailyStatus[d] !== null) {
                isDone = (t.dailyStatus[d] === '1' || t.dailyStatus[d] === 1 || t.dailyStatus[d] === true);
              } else {
                isDone = (selectedYear < now.getFullYear()) ||
                  (selectedYear === now.getFullYear() && selectedMonth < (now.getMonth() + 1)) ||
                  (selectedYear === now.getFullYear() && selectedMonth === (now.getMonth() + 1) && d <= now.getDate());
              }
              rekapJenis.Keamanan.total++;
              rekapRuangan[rName].total++;
              const hIdx = rekapHarianMap[d];
              if (hIdx !== undefined) rekapHarian[hIdx].total++;
              if (isDone) {
                rekapJenis.Keamanan.selesai++;
                rekapRuangan[rName].selesai++;
                if (hIdx !== undefined) {
                  rekapHarian[hIdx].selesai++;
                  rekapHarian[hIdx].done++;
                }
              }
            });
          });

          return {
            success: true,
            data: {
              namaPegawai: session.namaPegawai,
              jenis: 'Keamanan',
              rekapJenis: rekapJenis,
              rekapRuangan: Object.values(rekapRuangan),
              rekapHarian: rekapHarian,
              totalItems: tasksToUse.length
            }
          };
        }
      }
      return { success: false, message: "Sheet tidak ditemukan." };
    }

    const parsedData = readSheetMonitoring(sheet, bulan, tahun);

    const rekapJenis = {};
    const rekapRuangan = {};

    const rekapHarianMap = {};
    const rekapHarian = parsedData.activeDays.map((d, i) => {
      rekapHarianMap[d] = i;
      return { hari: d, tanggal: d, total: 0, selesai: 0, done: 0 };
    });

    parsedData.items.forEach(item => {
      const jns = item.jenis || "Kebersihan";
      if (!rekapJenis[jns]) rekapJenis[jns] = { total: 0, selesai: 0 };
      rekapJenis[jns].total += item.totalHariAktif;
      rekapJenis[jns].selesai += item.selesaiCount;

      if (!rekapRuangan[item.ruangan]) {
        rekapRuangan[item.ruangan] = { ruangan: item.ruangan, total: 0, selesai: 0, itemCount: 0 };
      }
      rekapRuangan[item.ruangan].total += item.totalHariAktif;
      rekapRuangan[item.ruangan].selesai += item.selesaiCount;
      rekapRuangan[item.ruangan].itemCount += 1;

      parsedData.activeDays.forEach(d => {
        const st = item.dailyStatus[d];
        if (st === "1" || st === "0" || st === 1 || st === 0) {
          const idx = rekapHarianMap[d];
          if (idx !== undefined) {
            rekapHarian[idx].total += 1;
            if (st === "1" || st === 1) {
              rekapHarian[idx].selesai += 1;
              rekapHarian[idx].done += 1;
            }
          }
        }
      });
    });

    return {
      success: true,
      data: {
        namaPegawai: session.namaPegawai,
        jenis: parsedData.jenis,
        rekapJenis: rekapJenis,
        rekapRuangan: Object.values(rekapRuangan),
        rekapHarian: rekapHarian,
        totalItems: parsedData.items.length
      }
    };
  } catch (err) {
    return { success: false, message: err.message };
  }
}

/**
 * ENGINE PARSER DATA SPREADSHEET (Dengan Caching Pintar untuk Akselerasi Cepat)
 */

function readSheetMonitoring(sheet, bulan, tahun) {
  const now = new Date();
  const selectedMonth = bulan ? Number(bulan) : (now.getMonth() + 1);
  const selectedYear = tahun ? Number(tahun) : now.getFullYear();

  // Safety guard: Pastikan sheet dengan akhiran tahun tidak dibaca untuk tahun berbeda
  if (sheet && !isSheetMatchingYear(sheet.getName(), selectedYear)) {
    return { items: [], daysInMonth: new Date(selectedYear, selectedMonth, 0).getDate(), activeDays: [], daftarRuangan: [], headers: [], jenis: 'Kebersihan' };
  }

  // Hormati batas bulan aktif jika tahun dikonfigurasi di TahunKegiatan
  try {
    const yrCfg = (typeof getTahunConfig === 'function') ? getTahunConfig(getDb(), selectedYear) : null;
    if (yrCfg && (selectedMonth < yrCfg.bulanMulai || selectedMonth > yrCfg.bulanSelesai)) {
      return { items: [], daysInMonth: new Date(selectedYear, selectedMonth, 0).getDate(), activeDays: [], daftarRuangan: [], headers: [], jenis: 'Kebersihan' };
    }
  } catch (eYr) { /* abaikan */ }

  // Cek in-memory cache dan Script Cache untuk menghindari re-parsing berulang
  const memKey = sheet.getName() + "_" + selectedMonth + "_" + selectedYear;
  if (typeof _cachedParsedMonitoring !== 'undefined' && _cachedParsedMonitoring && _cachedParsedMonitoring[memKey]) {
    return _cachedParsedMonitoring[memKey];
  }

  const cacheKey = "cache_m_" + sheet.getName() + "_" + selectedMonth + "_" + selectedYear;
  try {
    const cached = CacheService.getScriptCache().get(cacheKey);
    if (cached) {
      const parsed = JSON.parse(cached);
      if (typeof _cachedParsedMonitoring !== 'undefined' && _cachedParsedMonitoring) {
        _cachedParsedMonitoring[memKey] = parsed;
      }
      return parsed;
    }
  } catch (ce) { /* ignore cache read error */ }

  const values = sheet.getDataRange().getValues();
  if (!values || values.length < 3) {
    return { items: [], daysInMonth: 30, activeDays: [], daftarRuangan: [], headers: [], jenis: 'Kebersihan' };
  }

  function isDayValue(v) {
    if (typeof v === 'number' && v >= 1 && v <= 31) return true;
    if (typeof v === 'string') {
      const s = v.trim();
      if (/^\d{1,2}$/.test(s)) {
        const n = Number(s);
        return n >= 1 && n <= 31;
      }
    }
    return false;
  }

  function parseDayNum(v) {
    if (typeof v === 'number') return v;
    if (typeof v === 'string') {
      const s = v.trim();
      if (/^\d{1,2}$/.test(s)) return Number(s);
    }
    return null;
  }

  // 1. Temukan baris tanggal
  let dateRowIdx = -1;
  for (let r = 0; r < Math.min(8, values.length); r++) {
    const numCount = values[r].filter(v => isDayValue(v)).length;
    if (numCount >= 15) {
      dateRowIdx = r;
      break;
    }
  }

  if (dateRowIdx === -1) {
    let maxCount = 0;
    for (let r = 0; r < Math.min(8, values.length); r++) {
      const numCount = values[r].filter(v => isDayValue(v)).length;
      if (numCount > maxCount) { maxCount = numCount; dateRowIdx = r; }
    }
    if (maxCount < 5) {
      return { items: [], daysInMonth: 30, activeDays: [], daftarRuangan: [], headers: [], jenis: 'Kebersihan' };
    }
  }

  const monthHeaderRowIdx = dateRowIdx - 1;

  // 2. Ekstrak jenis monitoring
  let jenis = 'Kebersihan';
  for (let r = 0; r <= Math.max(0, monthHeaderRowIdx); r++) {
    for (let c = 0; c < Math.min(values[r].length, 6); c++) {
      const cellVal = String(values[r][c] || '').toUpperCase().trim();
      if (cellVal.includes('RESEPSIONIS') || cellVal.includes('PELAYANAN') || cellVal.includes('PST') || cellVal.includes('STANDAR PELAYANAN')) {
        jenis = 'Pelayanan';
        break;
      } else if (cellVal.includes('KEAMANAN') || cellVal.includes('SECURITY')) {
        jenis = 'Keamanan';
        break;
      } else if (cellVal.includes('KEBERSIHAN')) {
        jenis = 'Kebersihan';
      }
    }
  }

  if (jenis === 'Kebersihan' && sheet) {
    const sNameUpper = String(sheet.getName() || '').toUpperCase();
    const sNameAlpha = getAlphaOnly(sNameUpper);
    if (sNameUpper.includes('PELAYANAN') || sNameUpper.includes('RESEPSIONIS') || sNameUpper.includes('PST')) {
      jenis = 'Pelayanan';
    } else if (sNameUpper.includes('KEAMANAN') || sNameUpper.includes('SECURITY')) {
      jenis = 'Keamanan';
    } else {
      const pelayananNames = ['mawardi', 'ardi', 'ranianailahusna', 'rania', 'alfianaayuni', 'alfiana'];
      for (let p = 0; p < pelayananNames.length; p++) {
        const pAlpha = getAlphaOnly(pelayananNames[p]);
        if (sNameAlpha === pAlpha || (sNameAlpha.length >= 4 && (sNameAlpha.indexOf(pAlpha) >= 0 || pAlpha.indexOf(sNameAlpha) >= 0))) {
          jenis = 'Pelayanan';
          break;
        }
      }
      if (jenis === 'Kebersihan') {
        const securityNames = ['eddysuryadi', 'eddy', 'syarifrezanopriadrianalkadri', 'syarifreza', 'syreza', 'reza', 'feriyustami', 'feri', 'rizkifadil', 'rizki', 'ekoprasetyo', 'eko', 'agustetriansyah', 'agus'];
        for (let s = 0; s < securityNames.length; s++) {
          const sAlpha = getAlphaOnly(securityNames[s]);
          if (sNameAlpha === sAlpha || (sNameAlpha.length >= 4 && (sNameAlpha.indexOf(sAlpha) >= 0 || sAlpha.indexOf(sNameAlpha) >= 0))) {
            jenis = 'Keamanan';
            break;
          }
        }
      }
    }
  }

  // 3. Bangun peta bulan
  const monthStartColMap = {};
  const monthExactYearColMap = {};
  if (monthHeaderRowIdx >= 0) {
    values[monthHeaderRowIdx].forEach((cell, colIdx) => {
      if (!cell) return;
      if (cell instanceof Date && !isNaN(cell.getTime())) {
        const dm = cell.getMonth() + 1;
        const dy = cell.getFullYear();
        if (dy === selectedYear && monthExactYearColMap[dm] === undefined) {
          monthExactYearColMap[dm] = colIdx;
        }
        if (monthStartColMap[dm] === undefined) {
          monthStartColMap[dm] = colIdx;
        }
        return;
      }
      if (typeof cell === 'string') {
        const cellUpper = cell.trim().toUpperCase();
        const yrMatch = cellUpper.match(/\b(20\d{2})\b/);
        const cellYear = yrMatch ? Number(yrMatch[1]) : null;
        for (const mName in MONTH_MAP_ID) {
          const mRegex = new RegExp('(?:^|[^A-Z])' + mName + '(?:[^A-Z]|$)');
          if (cellUpper === mName || mRegex.test(cellUpper)) {
            const mNum = MONTH_MAP_ID[mName];
            if (cellYear === selectedYear && monthExactYearColMap[mNum] === undefined) {
              monthExactYearColMap[mNum] = colIdx;
            }
            if (monthStartColMap[mNum] === undefined) {
              monthStartColMap[mNum] = colIdx;
            }
          }
        }
      }
    });
  }
  for (const mKey in monthExactYearColMap) {
    monthStartColMap[mKey] = monthExactYearColMap[mKey];
  }

  // 4. Kolom kegiatan
  const dateRow = values[dateRowIdx];
  let firstDateColIdx = -1;
  for (let c = 0; c < dateRow.length; c++) {
    if (isDayValue(dateRow[c])) {
      firstDateColIdx = c;
      break;
    }
  }

  if (firstDateColIdx < 0) {
    return { items: [], daysInMonth: 30, activeDays: [], daftarRuangan: [], headers: [], jenis };
  }

  const kegiatanColIdx = firstDateColIdx > 0 ? firstDateColIdx - 1 : 0;

  // 5. Rentang kolom bulan terpilih
  let monthStartCol = monthStartColMap[selectedMonth];

  if (monthStartCol === undefined) {
    if (Object.keys(monthStartColMap).length === 0) {
      monthStartCol = firstDateColIdx;
    } else {
      return { items: [], daysInMonth: 30, activeDays: [], daftarRuangan: [], headers: [], jenis };
    }
  }

  let monthEndCol = dateRow.length - 1;
  Object.values(monthStartColMap).forEach(startCol => {
    if (startCol > monthStartCol && startCol <= monthEndCol) {
      monthEndCol = startCol - 1;
    }
  });

  // 6. Peta hari -> kolom aktual
  const dayColMap = {};
  const activeDays = [];

  for (let c = monthStartCol; c <= monthEndCol; c++) {
    const dayNum = parseDayNum(dateRow[c]);
    if (dayNum !== null && dayNum >= 1 && dayNum <= 31) {
      if (activeDays.length >= 28 && dayNum === 1) break;
      if (!dayColMap[dayNum]) {
        dayColMap[dayNum] = c + 1;
        activeDays.push(dayNum);
      }
    }
  }

  activeDays.sort((a, b) => a - b);
  const daysInMonth = activeDays.length > 0 ? Math.max.apply(null, activeDays) : 30;

  // 7. Parse baris kegiatan
  let dataStartRow = dateRowIdx + 1;
  if (dataStartRow < values.length) {
    const nextRow = values[dataStartRow];
    const HARI_REGEX = /^(sen|sel|rab|kam|jum|sab|min|senin|selasa|rabu|kamis|jumat|sabtu|minggu|s|r|k|j|m|ju|sa|mi|ra|ka)$/i;
    let hariCount = 0;
    for (let c = 0; c < nextRow.length; c++) {
      const cell = String(nextRow[c] || '').trim();
      if (cell && HARI_REGEX.test(cell)) hariCount++;
    }
    if (hariCount >= 4) {
      dataStartRow = dateRowIdx + 2;
    }
  }
  let currentRuangan = 'Umum';
  const items = [];
  const ruanganSet = new Set();
  const holidayMonthMap = (typeof getHariLiburByMonthMap === 'function')
    ? getHariLiburByMonthMap(getDb(), selectedYear, selectedMonth)
    : {};

  for (let r = dataStartRow; r < values.length; r++) {
    const row = values[r];
    const kegiatanRaw = row[kegiatanColIdx];
    const kegiatanText = String(kegiatanRaw !== null && kegiatanRaw !== undefined ? kegiatanRaw : '').trim();

    if (!kegiatanText) continue;

    const upperText = kegiatanText.toUpperCase();
    let shouldSkip = false;
    for (let k = 0; k < SKIP_ROW_KEYWORDS.length; k++) {
      if (upperText === SKIP_ROW_KEYWORDS[k] || upperText.indexOf(SKIP_ROW_KEYWORDS[k]) === 0) {
        shouldSkip = true;
        break;
      }
    }
    if (shouldSkip) continue;

    let hasCheckboxData = false;
    for (let di = 0; di < activeDays.length; di++) {
      const d = activeDays[di];
      const val = row[dayColMap[d] - 1];
      const valStr = String(val || '').trim().toUpperCase();
      if (val === true || val === false || val === 1 || val === 0 || val === '1' || val === '0' || val === '✓' || valStr === 'TRUE' || valStr === 'FALSE' || valStr === 'V') {
        hasCheckboxData = true;
        break;
      }
    }

    if (!hasCheckboxData) {
      currentRuangan = kegiatanText;
      ruanganSet.add(currentRuangan);
      continue;
    }

    ruanganSet.add(currentRuangan);

    const dailyStatus = {};
    let selesaiCount = 0;
    let scheduledDaysCount = 0;

    activeDays.forEach(d => {
      const colIdx0 = dayColMap[d] - 1;
      const val = row[colIdx0];
      const valStr = String(val !== null && val !== undefined ? val : '').trim().toUpperCase();
      const dateObj = new Date(selectedYear, selectedMonth - 1, d);
      const isWeekend = (dateObj.getDay() === 0 || dateObj.getDay() === 6);
      const isHoliday = Boolean(holidayMonthMap[d]);

      if (val === true || val === 1 || val === '1' || val === '✓' || valStr === 'TRUE' || valStr === 'V') {
        dailyStatus[d] = '1';
        selesaiCount++;
        scheduledDaysCount++;
      } else if (val === false || val === 0 || val === '0' || valStr === 'FALSE') {
        // Jika akhir pekan (Sabtu/Minggu) atau Hari Libur Nasional / Cuti Bersama pada unit Kebersihan/Pelayanan, tandai non-aktif
        if ((isWeekend || isHoliday) && jenis !== 'Keamanan') {
          dailyStatus[d] = '-';
        } else {
          dailyStatus[d] = '0';
          scheduledDaysCount++;
        }
      } else {
        dailyStatus[d] = '-';
      }
    });

    items.push({
      sheetRowIndex: r + 1,
      ruangan: currentRuangan,
      jenis: jenis,
      kegiatan: kegiatanText,
      dailyStatus: dailyStatus,
      colMapping: dayColMap,
      totalHariAktif: scheduledDaysCount,
      selesaiCount: selesaiCount
    });
  }

  const result = {
    items: items,
    daysInMonth: daysInMonth,
    activeDays: activeDays,
    headers: dateRow,
    daftarRuangan: Array.from(ruanganSet),
    jenis: jenis,
    holidays: holidayMonthMap
  };

  // Simpan ke in-memory cache dan CacheService untuk akselerasi
  if (typeof _cachedParsedMonitoring !== 'undefined' && _cachedParsedMonitoring) {
    _cachedParsedMonitoring[memKey] = result;
  }

  const ttl = (typeof CACHE_TTL_SEC !== 'undefined' && CACHE_TTL_SEC) ? CACHE_TTL_SEC : 60;
  putScriptCacheData(cacheKey, result, ttl);

  return result;
}

// <<<<<<<<<< END MODUL: backend/StaffMonitoring.gs <<<<<<<<<<


// >>>>>>>>>> MODUL: backend/Security.gs >>>>>>>>>>

/**
 * ========================================================================
 * SIMPEL-KU - SECURITY SCHEDULE & SHIFT MANAGEMENT MODULE
 * ========================================================================
 */

function findEmployeeRowInJadwal(values, session, dataStartRow) {
  let bestMatch = { rowIdx: -1, score: 0, cellText: '' };
  const startRow = (typeof dataStartRow === 'number' && dataStartRow >= 0) ? dataStartRow : 0;

  for (let r = startRow; r < values.length; r++) {
    const row = values[r];
    if (!row || row.length === 0) continue;

    for (let c = 0; c < Math.min(row.length, 6); c++) {
      const cellVal = row[c];
      const score = calculateMatchScore(cellVal, session);
      if (score > bestMatch.score) {
        bestMatch = { rowIdx: r, score: score, cellText: String(cellVal) };
        if (score === 100) break;
      }
    }
    if (bestMatch.score === 100) break;
  }

  return (bestMatch.score >= 85) ? bestMatch.rowIdx : -1;
}

/**
 * Dynamic Grid Parser untuk Sheet Jadwal Piket
 * Mampu mendeteksi posisi baris tanggal, baris hari, serta mempartisi kolom per bulan
 * sehingga hanya menampilkan hari aktif untuk bulan terpilih (tidak berulang 105 hari).
 */

function parseJadwalGrid(values, selectedMonth, selectedYear) {
  if (!values || values.length < 3) return null;

  // 1. Temukan baris tanggal (mencari baris dengan jumlah angka 1..31 terbanyak pada 8 baris pertama)
  let dateRowIdx = -1;
  let maxDateCount = 0;

  for (let r = 0; r < Math.min(8, values.length); r++) {
    let count = 0;
    const row = values[r] || [];
    for (let c = 0; c < row.length; c++) {
      const v = row[c];
      const num = typeof v === 'number' ? v : (typeof v === 'string' && /^\d{1,2}$/.test(v.trim()) ? Number(v.trim()) : null);
      if (num !== null && num >= 1 && num <= 31) {
        count++;
      }
    }
    if (count > maxDateCount) {
      maxDateCount = count;
      dateRowIdx = r;
    }
  }

  if (dateRowIdx === -1 || maxDateCount < 5) {
    return { error: "Baris tanggal tidak ditemukan pada sheet jadwal." };
  }

  const dateRow = values[dateRowIdx];

  // 2. Temukan baris nama hari (Sen, Sel, Rab, Kam, Jum, Sab, Min / Ju, Sa, Mi, dll)
  let dayRowIdx = -1;
  const HARI_REGEX = /^(sen|sel|rab|kam|jum|sab|min|senin|selasa|rabu|kamis|jumat|sabtu|minggu|s|r|k|j|m|ju|sa|mi|ra|ka)$/i;

  const candidateRows = [dateRowIdx + 1, dateRowIdx - 1];
  for (let ci = 0; ci < candidateRows.length; ci++) {
    const cr = candidateRows[ci];
    if (cr >= 0 && cr < values.length) {
      let hariCount = 0;
      for (let c = 0; c < values[cr].length; c++) {
        const cell = String(values[cr][c] || '').trim();
        if (cell && HARI_REGEX.test(cell)) hariCount++;
      }
      if (hariCount >= 4) {
        dayRowIdx = cr;
        break;
      }
    }
  }

  const dayRow = dayRowIdx !== -1 ? values[dayRowIdx] : [];

  // 3. Peta kolom awal per bulan dari baris-baris di atas baris tanggal (mendukung deteksi tahun eksplisit)
  const monthStartColMap = {};
  const monthExactYearColMap = {};
  const targetYr = selectedYear ? Number(selectedYear) : null;
  for (let r = 0; r < dateRowIdx; r++) {
    const row = values[r] || [];
    for (let c = 0; c < row.length; c++) {
      const cellVal = row[c];
      if (cellVal instanceof Date && !isNaN(cellVal.getTime())) {
        const dm = cellVal.getMonth() + 1;
        const dy = cellVal.getFullYear();
        if (targetYr && dy === targetYr && (monthExactYearColMap[dm] === undefined || c < monthExactYearColMap[dm])) {
          monthExactYearColMap[dm] = c;
        }
        if (monthStartColMap[dm] === undefined || c < monthStartColMap[dm]) {
          monthStartColMap[dm] = c;
        }
      } else if (cellVal && typeof cellVal === 'string') {
        const cellUpper = cellVal.trim().toUpperCase();
        const yrMatch = cellUpper.match(/\b(20\d{2})\b/);
        const cellYr = yrMatch ? Number(yrMatch[1]) : null;
        for (const mName in MONTH_MAP_ID) {
          if (cellUpper === mName || cellUpper.indexOf(mName) >= 0) {
            const mNum = MONTH_MAP_ID[mName];
            if (targetYr && cellYr === targetYr && (monthExactYearColMap[mNum] === undefined || c < monthExactYearColMap[mNum])) {
              monthExactYearColMap[mNum] = c;
            }
            if (monthStartColMap[mNum] === undefined || c < monthStartColMap[mNum]) {
              monthStartColMap[mNum] = c;
            }
          }
        }
      }
    }
  }
  for (const mExact in monthExactYearColMap) {
    monthStartColMap[mExact] = monthExactYearColMap[mExact];
  }

  // 4. Deteksi semua kolom tanggal yang valid
  const allDateCols = [];
  for (let c = 0; c < dateRow.length; c++) {
    const v = dateRow[c];
    const dayNum = typeof v === 'number' ? v : (typeof v === 'string' && /^\d{1,2}$/.test(v.trim()) ? Number(v.trim()) : null);
    if (dayNum !== null && dayNum >= 1 && dayNum <= 31) {
      allDateCols.push({
        colIdx: c,
        tanggal: dayNum,
        hari: dayRow[c] ? String(dayRow[c]).trim() : ''
      });
    }
  }

  if (allDateCols.length === 0) {
    return { error: "Tidak ada kolom tanggal yang ditemukan." };
  }

  let targetCols = [];

  // 5. Filter kolom sesuai selectedMonth jika ada monthStartColMap
  const monthKeys = Object.keys(monthStartColMap).map(Number).sort(function(a, b) { return a - b; });

  if (monthKeys.length > 0 && monthStartColMap[selectedMonth] !== undefined) {
    const startCol = monthStartColMap[selectedMonth];
    let nextStartCol = Infinity;
    for (let k = 0; k < monthKeys.length; k++) {
      const m = monthKeys[k];
      if (monthStartColMap[m] > startCol && monthStartColMap[m] < nextStartCol) {
        nextStartCol = monthStartColMap[m];
      }
    }

    targetCols = allDateCols.filter(function(col) {
      return col.colIdx >= startCol && col.colIdx < nextStartCol;
    });
  }

  // 6. Jika tidak ditemukan lewat monthStartColMap, partisi berdasarkan blok siklus tanggal
  if (targetCols.length === 0) {
    const blocks = [];
    let currentBlock = [];

    for (let i = 0; i < allDateCols.length; i++) {
      const curr = allDateCols[i];
      const prev = allDateCols[i - 1];

      if (prev) {
        if ((prev.tanggal >= 28 && curr.tanggal === 1) || (curr.colIdx - prev.colIdx > 3)) {
          blocks.push(currentBlock);
          currentBlock = [];
        }
      }
      currentBlock.push(curr);
    }
    if (currentBlock.length > 0) {
      blocks.push(currentBlock);
    }

    if (blocks.length > 1) {
      const blockIdx = (selectedMonth - 1) % blocks.length;
      targetCols = blocks[blockIdx];
    } else {
      targetCols = blocks[0] || allDateCols;
    }
  }

  // 7. Bersihkan duplikasi tanggal agar pas 1 bulan penuh (28..31 hari)
  const schedCols = [];
  for (let i = 0; i < targetCols.length; i++) {
    const col = targetCols[i];
    if (schedCols.length >= 28 && col.tanggal === 1) {
      break;
    }
    schedCols.push(col);
  }

  const dataStartRow = Math.max(dateRowIdx, dayRowIdx) + 1;

  return {
    schedCols: schedCols,
    dataStartRow: dataStartRow
  };
}

/**
 * Mengambil Jadwal Piket Keamanan dari sheet JadwalPiketSecurity / JadwalPiket
 */

function getJadwalKeamanan(token, bulan, tahun) {
  try {
    const session = getSessionUser(token);
    if (!session) {
      return { success: false, message: "Sesi tidak valid. Silakan login kembali." };
    }

    const ss = getDb();
    const selectedMonth = bulan ? Number(bulan) : (new Date().getMonth() + 1);
    const curYearNum = tahun ? Number(tahun) : new Date().getFullYear();

    const yearReadAccess = checkYearAccess(ss, curYearNum, session, false);
    if (!yearReadAccess.allowed) {
      return { success: false, message: yearReadAccess.message };
    }

    const jadwalSheet = findJadwalSheet(ss, curYearNum);
    if (!jadwalSheet) {
      return { success: false, message: "Sheet jadwal piket keamanan untuk tahun " + curYearNum + " belum tersedia." };
    }

    const yrCacheKey = String(curYearNum);
    let rawValues = (typeof _cachedJadwalRawValues === 'object' && _cachedJadwalRawValues && _cachedJadwalRawValues[yrCacheKey]) ? _cachedJadwalRawValues[yrCacheKey] : null;
    if (!rawValues) {
      rawValues = jadwalSheet.getDataRange().getValues();
      if (typeof _cachedJadwalRawValues === 'object' && _cachedJadwalRawValues) _cachedJadwalRawValues[yrCacheKey] = rawValues;
    }
    const displayValues = null;

    const gridKey = curYearNum + '_' + selectedMonth;
    let gridResult = (typeof _cachedJadwalGrid !== 'undefined' && _cachedJadwalGrid[gridKey]) ? _cachedJadwalGrid[gridKey] : null;
    if (!gridResult) {
      gridResult = parseJadwalGrid(rawValues, selectedMonth, curYearNum);
      if (typeof _cachedJadwalGrid !== 'undefined' && gridResult && !gridResult.error) {
        _cachedJadwalGrid[gridKey] = gridResult;
      }
    }
    if (!gridResult || gridResult.error) {
      return { success: false, message: gridResult ? gridResult.error : "Format tabel jadwal tidak dapat dibaca." };
    }

    const schedCols = gridResult.schedCols;
    if (!schedCols || schedCols.length === 0) {
      return { success: false, message: "Data tanggal jadwal untuk bulan terpilih belum tersedia." };
    }

    // Pencarian baris pegawai dengan smart matching di seluruh baris sheet
    let employeeRowIdx = findEmployeeRowInJadwal(rawValues, session, 0);
    if (employeeRowIdx === -1 && displayValues) {
      employeeRowIdx = findEmployeeRowInJadwal(displayValues, session, 0);
    }

    if (employeeRowIdx === -1) {
      return {
        success: false,
        message: "Jadwal piket untuk '" + session.namaPegawai + "' (" + session.username + ") tidak ditemukan pada sheet " + jadwalSheet.getName() + "."
      };
    }

    const SHIFT_LABEL = { 'P': 'Pagi', 'S': 'Sore', 'M': 'Malam', 'O': 'Libur' };
    const empRow = rawValues[employeeRowIdx];
    const empDispRow = displayValues && displayValues[employeeRowIdx] ? displayValues[employeeRowIdx] : empRow;

    const jadwal = schedCols.map(function(col) {
      var rawKode = String((empRow[col.colIdx] !== undefined && empRow[col.colIdx] !== null && empRow[col.colIdx] !== '') ? empRow[col.colIdx] : (empDispRow[col.colIdx] || '')).trim().toUpperCase();
      var kode = 'O';

      if (rawKode === 'P' || rawKode.indexOf('PAGI') >= 0 || rawKode === '1') {
        kode = 'P';
      } else if (rawKode === 'S' || rawKode.indexOf('SORE') >= 0 || rawKode.indexOf('SIANG') >= 0 || rawKode === '2') {
        kode = 'S';
      } else if (rawKode === 'M' || rawKode.indexOf('MALAM') >= 0 || rawKode === '3') {
        kode = 'M';
      } else {
        kode = 'O';
      }

      return {
        tanggal: col.tanggal,
        hari: col.hari,
        kodeShift: kode,
        namaShift: SHIFT_LABEL[kode] || 'Libur',
        isLibur: kode === 'O'
      };
    });

    var summary = { P: 0, S: 0, M: 0, O: 0 };
    jadwal.forEach(function(j) {
      if (j.kodeShift in summary) summary[j.kodeShift]++;
    });

    let taskItems = [];
    const empSheet = findEmployeeSheet(ss, session.namaSheet, session.namaPegawai, session.username, curYearNum);
    if (empSheet) {
      const parsedTasks = readSheetMonitoring(empSheet, bulan, curYearNum);
      taskItems = parsedTasks.items || [];
    } else {
      // Standar checklist tugas keamanan jika belum memiliki sheet personal terpisah
      const defaultTasks = [
        { row: 101, ruangan: 'PAGI (06.00-07.30)', kegiatan: 'Mengatur lalu lintas dan membantu menyeberangkan karyawan ke kantor' },
        { row: 102, ruangan: 'PAGI (06.00-07.30)', kegiatan: 'Mengatur dan mengarahkan parkiran kendaraan roda-4' },
        { row: 103, ruangan: 'PAGI (06.00-07.30)', kegiatan: 'Menyambut dan membukakan pintu kendaraan pimpinan' },
        { row: 104, ruangan: 'PAGI (06.00-07.30)', kegiatan: 'Merapikan susunan kendaraan roda 2 di parkiran samping dan belakang' },
        { row: 105, ruangan: 'SELAMA JAM KERJA (07.30-16.00)', kegiatan: 'Patroli keamanan gedung, aset dan karyawan kantor secara berkala setiap 2 jam dan memeriksa area kantor melalui CCTV' },
        { row: 106, ruangan: 'SELAMA JAM KERJA (07.30-16.00)', kegiatan: 'Mengawasi keluar masuk orang, barang dan kendaraan, mendokumentasikan dan melaporkan hal mencurigakan' },
        { row: 107, ruangan: 'SELAMA JAM KERJA (07.30-16.00)', kegiatan: 'Menyambut tamu, memeriksa identitas dan mengarahkan tamu ke front office/ruang tunggu' },
        { row: 108, ruangan: 'MALAM', kegiatan: 'Patroli keamanan gedung secara berkala dan memeriksa area kantor melalui CCTV' },
        { row: 109, ruangan: 'MALAM', kegiatan: 'Memastikan pintu, jendela, dan ruangan penting terkunci dengan baik' },
        { row: 110, ruangan: 'MALAM', kegiatan: 'Mencegah potensi bahaya seperti kebakaran atau pencurian' }
      ];

      const colMapping = {};
      schedCols.forEach(function(sc) { colMapping[sc.tanggal] = sc.colIdx + 1; });

      taskItems = defaultTasks.map(function(t) {
        const dailyStatus = {};
        schedCols.forEach(function(sc) { dailyStatus[sc.tanggal] = '0'; });
        return {
          sheetRowIndex: t.row,
          ruangan: t.ruangan,
          jenis: 'Keamanan',
          kegiatan: t.kegiatan,
          dailyStatus: dailyStatus,
          colMapping: colMapping
        };
      });
    }

    const bMap = getBuktiDukungMap(ss, selectedMonth, curYearNum);
    const hasPersonalSheet = Boolean(empSheet);
    taskItems.forEach(function(t) {
      t.dailyEvidence = {};
      if (!t.dailyStatus) t.dailyStatus = {};
      schedCols.forEach(function(sc) {
        const d = sc.tanggal;
        const tKey = generateTaskKey(curYearNum, selectedMonth, d, session.username || session.namaPegawai, t.ruangan, t.kegiatan);
        const fKey1 = [d, getAlphaOnly(session.namaPegawai || session.username), getAlphaOnly(t.ruangan), getAlphaOnly(t.kegiatan)].join('_');
        const fKey2 = [d, getAlphaOnly(session.username || session.namaPegawai), getAlphaOnly(t.ruangan), getAlphaOnly(t.kegiatan)].join('_');
        const rec = bMap.map[tKey] || bMap.fallbackMap[fKey1] || bMap.fallbackMap[fKey2];
        if (rec) {
          if (!hasPersonalSheet) {
            t.dailyStatus[d] = rec.statusPetugas ? '1' : '0';
          }
          t.dailyEvidence[d] = {
            adaBukti: rec.adaBuktiDukung,
            fileId: rec.fileIdDrive,
            fileUrl: rec.fileUrlDrive,
            fileName: rec.fileName,
            koordinat: rec.koordinat,
            lokasi: rec.lokasi,
            waktu: rec.waktu,
            statusPengawas: rec.statusPengawas,
            namaPengawas: rec.namaPengawas,
            waktuValidasiPengawas: rec.waktuValidasiPengawas,
            taskKey: rec.taskKey || tKey
          };
        } else {
          t.dailyEvidence[d] = {
            adaBukti: false,
            fileId: '',
            fileUrl: '',
            fileName: '',
            koordinat: '',
            lokasi: '',
            waktu: '',
            statusPengawas: false,
            namaPengawas: '',
            waktuValidasiPengawas: '',
            taskKey: tKey
          };
        }
      });
    });

    return {
      success: true,
      data: {
        namaPegawai: session.namaPegawai,
        jadwal: jadwal,
        summary: summary,
        totalHariKerja: (summary.P || 0) + (summary.S || 0) + (summary.M || 0),
        taskItems: taskItems
      }
    };

  } catch (err) {
    return { success: false, message: "Gagal memuat jadwal: " + err.message };
  }
}

function getJadwalKeamananInternal(ss, userObj, bulan, tahun) {
  try {
    const selectedMonth = bulan ? Number(bulan) : (new Date().getMonth() + 1);
    const selectedYear = tahun ? Number(tahun) : new Date().getFullYear();

    const jadwalSheet = findJadwalSheet(ss, selectedYear);
    if (!jadwalSheet) return null;

    const yrCacheKey = String(selectedYear);
    let rawValues = (typeof _cachedJadwalRawValues === 'object' && _cachedJadwalRawValues && _cachedJadwalRawValues[yrCacheKey]) ? _cachedJadwalRawValues[yrCacheKey] : null;
    if (!rawValues) {
      rawValues = jadwalSheet.getDataRange().getValues();
      if (typeof _cachedJadwalRawValues === 'object' && _cachedJadwalRawValues) _cachedJadwalRawValues[yrCacheKey] = rawValues;
    }
    const displayValues = null;

    const gridKey = selectedYear + '_' + selectedMonth;
    let grid = (typeof _cachedJadwalGrid !== 'undefined' && _cachedJadwalGrid[gridKey]) ? _cachedJadwalGrid[gridKey] : null;
    if (!grid) {
      grid = parseJadwalGrid(rawValues, selectedMonth, selectedYear);
      if (typeof _cachedJadwalGrid !== 'undefined' && grid && !grid.error) {
        _cachedJadwalGrid[gridKey] = grid;
      }
    }
    if (!grid || !grid.schedCols) return null;

    let employeeRowIdx = findEmployeeRowInJadwal(rawValues, userObj, 0);
    if (employeeRowIdx === -1 && displayValues) {
      employeeRowIdx = findEmployeeRowInJadwal(displayValues, userObj, 0);
    }
    if (employeeRowIdx === -1) return null;

    const SHIFT_LABEL = { 'P': 'Pagi', 'S': 'Sore', 'M': 'Malam', 'O': 'Libur' };
    const empRow = rawValues[employeeRowIdx];
    const empDispRow = (displayValues && displayValues[employeeRowIdx]) ? displayValues[employeeRowIdx] : empRow;

    const jadwal = grid.schedCols.map(col => {
      const rawKode = String((empRow[col.colIdx] !== undefined && empRow[col.colIdx] !== null && empRow[col.colIdx] !== '') ? empRow[col.colIdx] : (empDispRow[col.colIdx] || '')).trim().toUpperCase();
      let kode = 'O';
      if (rawKode === 'P' || rawKode.includes('PAGI') || rawKode === '1') kode = 'P';
      else if (rawKode === 'S' || rawKode.includes('SORE') || rawKode.includes('SIANG') || rawKode === '2') kode = 'S';
      else if (rawKode === 'M' || rawKode.includes('MALAM') || rawKode === '3') kode = 'M';
      else kode = 'O';

      return {
        tanggal: col.tanggal,
        hari: col.hari,
        kodeShift: kode,
        namaShift: SHIFT_LABEL[kode] || 'Libur',
        isLibur: kode === 'O'
      };
    });

    const colMapping = {};
    grid.schedCols.forEach(sc => { colMapping[sc.tanggal] = sc.colIdx + 1; });

    let finalTasks = null;
    const empSheet = findEmployeeSheet(ss, userObj.namaSheet, userObj.namaPegawai, userObj.username, selectedYear);
    if (empSheet) {
      const parsedTasks = readSheetMonitoring(empSheet, selectedMonth, selectedYear);
      if (parsedTasks && parsedTasks.items && parsedTasks.items.length > 0) {
        finalTasks = parsedTasks.items;
      }
    }

    if (!finalTasks) {
      const defaultTasks = [
        { row: 101, ruangan: 'PAGI (06.00-07.30)', kegiatan: 'Mengatur lalu lintas dan membantu menyeberangkan karyawan ke kantor' },
        { row: 102, ruangan: 'PAGI (06.00-07.30)', kegiatan: 'Mengatur dan mengarahkan parkiran kendaraan roda-4' },
        { row: 103, ruangan: 'PAGI (06.00-07.30)', kegiatan: 'Menyambut dan membukakan pintu kendaraan pimpinan' },
        { row: 104, ruangan: 'PAGI (06.00-07.30)', kegiatan: 'Merapikan susunan kendaraan roda 2 di parkiran samping dan belakang' },
        { row: 105, ruangan: 'SELAMA JAM KERJA (07.30-16.00)', kegiatan: 'Patroli keamanan gedung, aset dan karyawan kantor secara berkala setiap 2 jam dan memeriksa area kantor melalui CCTV' },
        { row: 106, ruangan: 'SELAMA JAM KERJA (07.30-16.00)', kegiatan: 'Mengawasi keluar masuk orang, barang dan kendaraan, mendokumentasikan dan melaporkan hal mencurigakan' },
        { row: 107, ruangan: 'SELAMA JAM KERJA (07.30-16.00)', kegiatan: 'Menyambut tamu, memeriksa identitas dan mengarahkan tamu ke front office/ruang tunggu' },
        { row: 108, ruangan: 'MALAM (23.00-07.30)', kegiatan: 'Patroli keamanan gedung secara berkala dan memeriksa area kantor melalui CCTV' },
        { row: 109, ruangan: 'MALAM (23.00-07.30)', kegiatan: 'Memastikan pintu, jendela, dan ruangan penting terkunci dengan baik' },
        { row: 110, ruangan: 'MALAM (23.00-07.30)', kegiatan: 'Mencegah potensi bahaya seperti kebakaran atau pencurian' }
      ];

      const bMap = getBuktiDukungMap(ss, selectedMonth, selectedYear);
      finalTasks = defaultTasks.map(t => {
        const dailyStatus = {};
        grid.schedCols.forEach(sc => {
          const d = sc.tanggal;
          const tKey = generateTaskKey(selectedYear, selectedMonth, d, userObj.username || userObj.namaPegawai, t.ruangan, t.kegiatan);
          const fKey1 = [d, getAlphaOnly(userObj.namaPegawai || userObj.username), getAlphaOnly(t.ruangan), getAlphaOnly(t.kegiatan)].join('_');
          const fKey2 = [d, getAlphaOnly(userObj.username || userObj.namaPegawai), getAlphaOnly(t.ruangan), getAlphaOnly(t.kegiatan)].join('_');
          const rec = bMap.map[tKey] || bMap.fallbackMap[fKey1] || bMap.fallbackMap[fKey2];
          if (rec) {
            dailyStatus[d] = rec.statusPetugas ? '1' : '0';
          }
        });
        return {
          sheetRowIndex: t.row,
          ruangan: t.ruangan,
          jenis: 'Keamanan',
          kegiatan: t.kegiatan,
          dailyStatus: dailyStatus,
          colMapping: colMapping
        };
      });
    }

    return {
      success: true,
      jadwal: jadwal,
      taskItems: finalTasks,
      colMapping: colMapping,
      sheetRowIndex: employeeRowIdx + 1
    };
  } catch (err) {
    return null;
  }
}

function getJadwalPiketSecurityMatrix(token, bulan, tahun) {
  try {
    const session = getSessionUser(token);
    if (!session) return { success: false, message: "Sesi tidak valid." };
    if (!isManagerSession(session)) {
      return { success: false, message: "Akses ditolak. Hanya Pengawas atau Admin yang dapat mengakses matriks jadwal security." };
    }

    const selectedMonth = bulan ? Number(bulan) : (new Date().getMonth() + 1);
    const selectedYear = tahun ? Number(tahun) : new Date().getFullYear();

    const ss = getDb();
    if (!ss) return { success: false, message: "Koneksi spreadsheet gagal." };

    const yearReadAccess = checkYearAccess(ss, selectedYear, session, false);
    if (!yearReadAccess.allowed) {
      return { success: false, message: yearReadAccess.message };
    }

    const cacheKey = "cache_sec_matrix_" + selectedMonth + "_" + selectedYear;
    const cached = getScriptCacheData(cacheKey);
    if (cached) return { success: true, data: cached };

    const jadwalSheet = findJadwalSheet(ss, selectedYear);
    if (!jadwalSheet) {
      return { success: false, message: "Sheet jadwal piket security untuk tahun " + selectedYear + " belum tersedia." };
    }

    const yrCacheKey = String(selectedYear);
    let rawValues = (typeof _cachedJadwalRawValues === 'object' && _cachedJadwalRawValues && _cachedJadwalRawValues[yrCacheKey]) ? _cachedJadwalRawValues[yrCacheKey] : null;
    if (!rawValues) {
      rawValues = jadwalSheet.getDataRange().getValues();
      if (typeof _cachedJadwalRawValues === 'object' && _cachedJadwalRawValues) _cachedJadwalRawValues[yrCacheKey] = rawValues;
    }
    const dispValues = null;
    const grid = parseJadwalGrid(rawValues, selectedMonth, selectedYear);

    if (!grid || !grid.schedCols || !grid.schedCols.length) {
      return { success: false, message: "Format kolom tanggal pada jadwal security bulan " + selectedMonth + " tidak terdeteksi." };
    }

    const allUsers = getAllUsersList(ss);
    const secOfficers = allUsers.filter(u => {
      const r = (u.role || '').toLowerCase();
      const unit = (u.unit || '').toLowerCase();
      return r.includes('keamanan') || unit.includes('keamanan') || r.includes('satpam') || r.includes('security');
    });

    const officersMatrix = [];

    secOfficers.forEach(officer => {
      const empRowIdx = findEmployeeRowInJadwal(rawValues, officer, 0);
      const rowData = empRowIdx !== -1 ? rawValues[empRowIdx] : null;
      const rowDisp = (empRowIdx !== -1 && dispValues && dispValues[empRowIdx]) ? dispValues[empRowIdx] : rowData;

      const schedule = grid.schedCols.map(col => {
        let kode = 'O';
        if (rowData) {
          const rawKode = String((rowData[col.colIdx] !== undefined && rowData[col.colIdx] !== null && rowData[col.colIdx] !== '') ? rowData[col.colIdx] : (rowDisp[col.colIdx] || '')).trim().toUpperCase();
          if (rawKode === 'P' || rawKode.includes('PAGI') || rawKode === '1') kode = 'P';
          else if (rawKode === 'S' || rawKode.includes('SORE') || rawKode.includes('SIANG') || rawKode === '2') kode = 'S';
          else if (rawKode === 'M' || rawKode.includes('MALAM') || rawKode === '3') kode = 'M';
          else kode = 'O';
        }
        return {
          tanggal: col.tanggal,
          hari: col.hari,
          colIdx: col.colIdx,
          kodeShift: kode
        };
      });

      const summary = { P: 0, S: 0, M: 0, O: 0, totalHariKerja: 0 };
      schedule.forEach(s => {
        summary[s.kodeShift] = (summary[s.kodeShift] || 0) + 1;
        if (s.kodeShift !== 'O') summary.totalHariKerja++;
      });

      officersMatrix.push({
        namaPegawai: officer.namaPegawai,
        username: officer.username,
        nip: officer.nip,
        rowIdx: empRowIdx + 1,
        schedule: schedule,
        summary: summary
      });
    });

    const holidays = (typeof getHariLiburByMonthMap === 'function') ? getHariLiburByMonthMap(ss, selectedYear, selectedMonth) : {};
    const resultPayload = {
      bulan: selectedMonth,
      tahun: selectedYear,
      schedCols: grid.schedCols,
      officers: officersMatrix,
      holidays: holidays
    };

    putScriptCacheData(cacheKey, resultPayload, 120);

    return {
      success: true,
      data: resultPayload
    };

  } catch (err) {
    return { success: false, message: "Gagal memuat matriks jadwal security: " + err.message };
  }
}

function updateSecurityShift(token, namaPegawai, tanggal, shiftBaru, bulan, tahun) {
  try {
    const session = getSessionUser(token);
    if (!session) return { success: false, message: "Sesi telah berakhir." };

    if (!isManagerSession(session)) {
      return { success: false, message: "Akses ditolak. Anda tidak memiliki wewenang mengubah jadwal." };
    }

    const ss = getDb();
    if (!ss) return { success: false, message: "Koneksi spreadsheet gagal." };

    const empName = (typeof namaPegawai === 'object' && namaPegawai !== null)
      ? (namaPegawai.namaPegawai || namaPegawai.nama || namaPegawai.username)
      : namaPegawai;
    const targetDay = (typeof tanggal === 'object' && tanggal !== null)
      ? (tanggal.tanggal || tanggal.dayNum)
      : Number(tanggal);
    const newShiftCode = String(shiftBaru || 'O').trim().toUpperCase();

    if (['P', 'S', 'M', 'O'].indexOf(newShiftCode) === -1) {
      return { success: false, message: "Kode shift tidak valid. Pilihan yang diperbolehkan: P, S, M, atau O." };
    }

    const selectedMonth = bulan ? Number(bulan) : (new Date().getMonth() + 1);
    const selectedYear = tahun ? Number(tahun) : new Date().getFullYear();

    const yearWriteAccess = checkYearAccess(ss, selectedYear, session, true);
    if (!yearWriteAccess.allowed) {
      return { success: false, message: yearWriteAccess.message };
    }

    const jadwalSheet = findJadwalSheet(ss, selectedYear);
    if (!jadwalSheet) return { success: false, message: "Sheet jadwal piket security untuk tahun " + selectedYear + " belum tersedia." };

    const lockCtx = acquireScriptLockSafe(10000);
    if (!lockCtx.acquired) {
      return { success: false, message: "Server sedang sibuk memproses perubahan jadwal lain. Silakan coba kembali." };
    }
    try {
      const rawValues = jadwalSheet.getDataRange().getValues();
      const grid = parseJadwalGrid(rawValues, selectedMonth, selectedYear);

      if (!grid || !grid.schedCols) return { success: false, message: "Kolom jadwal tidak valid." };

      const targetCol = grid.schedCols.find(c => c.tanggal === Number(targetDay));
      if (!targetCol) return { success: false, message: "Kolom tanggal " + targetDay + " tidak ditemukan." };

      const fakeUser = { username: empName, namaPegawai: empName };
      let employeeRowIdx = findEmployeeRowInJadwal(rawValues, fakeUser, 0);

      if (employeeRowIdx === -1) {
        // Otomatis tambahkan baris petugas jika belum ada di sheet jadwal tahun ini
        employeeRowIdx = ensureOfficerRowInJadwal(jadwalSheet, rawValues, empName, grid.schedCols);
      }

      const rowNum = employeeRowIdx + 1;
      const colNum = targetCol.colIdx + 1;

      jadwalSheet.getRange(rowNum, colNum).setValue(newShiftCode);
      SpreadsheetApp.flush();
    } finally {
      releaseScriptLockSafe(lockCtx);
    }

    clearScriptCacheKeys([
      "cache_sec_matrix_" + selectedMonth + "_" + selectedYear,
      "cache_spv_dash_" + selectedMonth + "_" + selectedYear,
      "cache_rekap_terpadu_" + selectedMonth + "_" + selectedYear,
      "cache_gen_prep_" + getAlphaOnly(empName) + "_" + selectedMonth + "_" + selectedYear
    ]);
    resetMemoryCache();

    return {
      success: true,
      message: `Jadwal ${empName} tgl ${targetDay} berhasil diubah ke Shift ${newShiftCode}.`,
      updated: { namaPegawai: empName, tanggal: targetDay, shiftBaru: newShiftCode }
    };
  } catch (err) {
    return { success: false, message: "Gagal memperbarui shift: " + err.message };
  }
}

function swapSecurityShift(token, pegawai1, pegawai2, tanggal1, tanggal2, bulan, tahun) {
  try {
    const session = getSessionUser(token);
    if (!session) return { success: false, message: "Sesi telah berakhir." };

    if (!isManagerSession(session)) {
      return { success: false, message: "Akses ditolak." };
    }

    const ss = getDb();
    if (!ss) return { success: false, message: "Koneksi spreadsheet gagal." };

    // Support flexible arguments (objects, single date vs two dates, etc.)
    let name1 = pegawai1;
    let name2 = pegawai2;
    let d1 = tanggal1;
    let d2 = tanggal2;
    let m = bulan;
    let y = tahun;

    if (pegawai1 && typeof pegawai1 === 'object') {
      name1 = pegawai1.namaPegawai || pegawai1.nama || pegawai1.username;
      d1 = pegawai1.tanggal || pegawai1.dayNum;
      if (pegawai2 && typeof pegawai2 === 'object') {
        name2 = pegawai2.namaPegawai || pegawai2.nama || pegawai2.username;
        d2 = pegawai2.tanggal || pegawai2.dayNum;
      }
      m = tanggal1;
      y = tanggal2;
    } else if (y === undefined) {
      if (typeof tanggal2 === 'number' && typeof bulan === 'number' && bulan >= 2020) {
        y = bulan;
        m = tanggal2;
        d2 = d1;
      } else if (d2 === undefined || d2 === null) {
        d2 = d1;
      }
    }
    if (!d2) d2 = d1;

    const selectedMonth = m ? Number(m) : (new Date().getMonth() + 1);
    const selectedYear = y ? Number(y) : new Date().getFullYear();

    const yearWriteAccess = checkYearAccess(ss, selectedYear, session, true);
    if (!yearWriteAccess.allowed) {
      return { success: false, message: yearWriteAccess.message };
    }

    const jadwalSheet = findJadwalSheet(ss, selectedYear);
    if (!jadwalSheet) return { success: false, message: "Sheet jadwal untuk tahun " + selectedYear + " belum tersedia." };

    let val1 = 'O';
    let val2 = 'O';

    const lockCtx = acquireScriptLockSafe(10000);
    if (!lockCtx.acquired) {
      return { success: false, message: "Server sedang sibuk memproses perubahan jadwal lain. Silakan coba kembali." };
    }
    try {
      const rawValues = jadwalSheet.getDataRange().getValues();
      const grid = parseJadwalGrid(rawValues, selectedMonth, selectedYear);

      if (!grid || !grid.schedCols) return { success: false, message: "Kolom jadwal tidak valid." };

      const targetCol1 = grid.schedCols.find(c => c.tanggal === Number(d1));
      const targetCol2 = grid.schedCols.find(c => c.tanggal === Number(d2));
      if (!targetCol1 || !targetCol2) return { success: false, message: "Tanggal tidak ditemukan dalam sheet jadwal." };

      const rIdx1 = findEmployeeRowInJadwal(rawValues, { username: name1, namaPegawai: name1 }, 0);
      const rIdx2 = findEmployeeRowInJadwal(rawValues, { username: name2, namaPegawai: name2 }, 0);

      if (rIdx1 === -1 || rIdx2 === -1) {
        return { success: false, message: "Salah satu pegawai tidak ditemukan dalam jadwal." };
      }

      val1 = rawValues[rIdx1][targetCol1.colIdx] || 'O';
      val2 = rawValues[rIdx2][targetCol2.colIdx] || 'O';

      jadwalSheet.getRange(rIdx1 + 1, targetCol1.colIdx + 1).setValue(val2);
      jadwalSheet.getRange(rIdx2 + 1, targetCol2.colIdx + 1).setValue(val1);
      SpreadsheetApp.flush();
    } finally {
      releaseScriptLockSafe(lockCtx);
    }

    clearScriptCacheKeys([
      "cache_sec_matrix_" + selectedMonth + "_" + selectedYear,
      "cache_spv_dash_" + selectedMonth + "_" + selectedYear,
      "cache_rekap_terpadu_" + selectedMonth + "_" + selectedYear,
      "cache_gen_prep_" + getAlphaOnly(name1) + "_" + selectedMonth + "_" + selectedYear,
      "cache_gen_prep_" + getAlphaOnly(name2) + "_" + selectedMonth + "_" + selectedYear
    ]);
    resetMemoryCache();

    const tglInfo = (d1 === d2) ? `tgl ${d1}` : `tgl ${d1} dan tgl ${d2}`;
    return {
      success: true,
      message: `Shift antara ${name1} (${val1}) dan ${name2} (${val2}) pada ${tglInfo} berhasil ditukar.`
    };
  } catch (err) {
    return { success: false, message: "Gagal menukar shift: " + err.message };
  }
}


/**
 * Memastikan petugas keamanan memiliki baris di sheet jadwal tahun target.
 * Jika belum ada, menambahkan baris baru dengan nilai default 'O'.
 */
function ensureOfficerRowInJadwal(jadwalSheet, rawValues, officerName, schedCols) {
  var totalCols = (rawValues && rawValues[0] && rawValues[0].length) ? rawValues[0].length : 2;
  if (rawValues && rawValues.length > 2) {
    for (var ri = 0; ri < Math.min(rawValues.length, 5); ri++) {
      if (rawValues[ri].length > totalCols) totalCols = rawValues[ri].length;
    }
  }
  var newRow = new Array(totalCols).fill('O');
  var nextNo = Math.max(1, (rawValues ? rawValues.length : 4) - 3);
  newRow[0] = nextNo;
  newRow[1] = cleanStr(officerName);
  jadwalSheet.appendRow(newRow);
  rawValues.push(newRow);
  return rawValues.length - 1;
}

/**
 * Menyinkronkan seluruh petugas keamanan aktif dari sheet Users ke JadwalPiketSecurity_<Tahun>
 */
function syncSecurityOfficersToJadwal(token, bulan, tahun) {
  try {
    var session = getSessionUser(token);
    if (!session) return { success: false, message: 'Sesi telah berakhir.' };
    if (!isManagerSession(session)) {
      return { success: false, message: 'Akses ditolak. Hanya Admin atau Pengawas yang dapat menyinkronkan petugas.' };
    }

    var selectedYear = tahun ? Number(tahun) : new Date().getFullYear();
    var selectedMonth = bulan ? Number(bulan) : (new Date().getMonth() + 1);
    var ss = getDb();
    if (!ss) return { success: false, message: 'Koneksi spreadsheet gagal.' };

    var yearWriteAccess = checkYearAccess(ss, selectedYear, session, true);
    if (!yearWriteAccess.allowed) {
      return { success: false, message: yearWriteAccess.message };
    }

    var jadwalSheet = findJadwalSheet(ss, selectedYear);
    if (!jadwalSheet) {
      return { success: false, message: 'Sheet jadwal piket security untuk tahun ' + selectedYear + ' belum tersedia.' };
    }

    var added = [];
    var lockCtx = acquireScriptLockSafe(15000);
    if (!lockCtx.acquired) return { success: false, message: 'Server sedang sibuk. Silakan coba kembali.' };
    try {
      var rawValues = jadwalSheet.getDataRange().getValues();
      var allUsers = getAllUsersList(ss);
      var secOfficers = allUsers.filter(function(u) {
        var r = (u.role || '').toLowerCase();
        var unit = (u.unit || '').toLowerCase();
        return r.includes('keamanan') || unit.includes('keamanan') || r.includes('satpam') || r.includes('security');
      });
      var grid = parseJadwalGrid(rawValues, selectedMonth, selectedYear);
      for (var i = 0; i < secOfficers.length; i++) {
        var off = secOfficers[i];
        var existingIdx = findEmployeeRowInJadwal(rawValues, off, 0);
        if (existingIdx === -1) {
          ensureOfficerRowInJadwal(jadwalSheet, rawValues, off.namaPegawai, grid ? grid.schedCols : []);
          added.push(off.namaPegawai);
        }
      }
      SpreadsheetApp.flush();
    } finally {
      releaseScriptLockSafe(lockCtx);
    }

    clearScriptCacheKeys([
      'cache_sec_matrix_' + selectedMonth + '_' + selectedYear,
      'cache_spv_dash_' + selectedMonth + '_' + selectedYear,
      'cache_rekap_terpadu_' + selectedMonth + '_' + selectedYear
    ]);
    resetMemoryCache();

    return {
      success: true,
      message: added.length > 0
        ? (added.length + ' petugas baru ditambahkan ke jadwal ' + selectedYear + ': ' + added.join(', '))
        : 'Seluruh petugas keamanan sudah terdaftar pada jadwal ' + selectedYear + '.'
    };
  } catch (err) {
    return { success: false, message: 'Gagal menyinkronkan petugas security: ' + err.message };
  }
}

/**
 * Memperbarui jadwal shift security secara massal (1 petugas atau semua petugas) dalam 1 operasi atomik.
 * Mendukung:
 *   - mode: 'PATTERN' -> ulangi pola (misal ['P','S','M','O']) dari startDay..endDay
 *   - mode: 'COPY_MONTH' -> salin shift dari (sourceMonth, sourceYear) ke (bulan, tahun)
 *   - mode: 'CELLS' -> daftar updates [{ namaPegawai, tanggal, shiftBaru }]
 */
function bulkUpdateSecurityShifts(token, payload) {
  try {
    var session = getSessionUser(token);
    if (!session) return { success: false, message: 'Sesi telah berakhir.' };
    if (!isManagerSession(session)) {
      return { success: false, message: 'Akses ditolak. Hanya Admin atau Pengawas yang dapat mengubah jadwal secara massal.' };
    }

    var p = payload || {};
    var selectedMonth = Number(p.bulan || (new Date().getMonth() + 1));
    var selectedYear = Number(p.tahun || new Date().getFullYear());
    var mode = String(p.mode || 'PATTERN').toUpperCase();

    var ss = getDb();
    if (!ss) return { success: false, message: 'Koneksi spreadsheet gagal.' };

    var yearWriteAccess = checkYearAccess(ss, selectedYear, session, true);
    if (!yearWriteAccess.allowed) {
      return { success: false, message: yearWriteAccess.message };
    }

    var jadwalSheet = findJadwalSheet(ss, selectedYear);
    if (!jadwalSheet) {
      return { success: false, message: 'Sheet jadwal piket security untuk tahun ' + selectedYear + ' belum tersedia.' };
    }

    var validCodes = { P: true, S: true, M: true, O: true };
    var updatedCount = 0;

    var lockCtx = acquireScriptLockSafe(20000);
    if (!lockCtx.acquired) return { success: false, message: 'Server sedang sibuk. Silakan coba kembali.' };
    try {
      var rawValues = jadwalSheet.getDataRange().getValues();
      var grid = parseJadwalGrid(rawValues, selectedMonth, selectedYear);
      if (!grid || !grid.schedCols || !grid.schedCols.length) {
        return { success: false, message: 'Kolom tanggal pada jadwal bulan ' + selectedMonth + ' tidak valid.' };
      }

      var colByDay = {};
      var minCol = Infinity;
      var maxCol = -1;
      for (var ci = 0; ci < grid.schedCols.length; ci++) {
        var sc = grid.schedCols[ci];
        colByDay[sc.tanggal] = sc.colIdx;
        if (sc.colIdx < minCol) minCol = sc.colIdx;
        if (sc.colIdx > maxCol) maxCol = sc.colIdx;
      }
      var width = maxCol - minCol + 1;

      if (mode === 'CELLS' && Array.isArray(p.updates)) {
        for (var ui = 0; ui < p.updates.length; ui++) {
          var u = p.updates[ui];
          var code = String(u.shiftBaru || 'O').trim().toUpperCase();
          if (!validCodes[code]) continue;
          var dCol = colByDay[Number(u.tanggal)];
          if (dCol === undefined) continue;
          var rIdx = findEmployeeRowInJadwal(rawValues, { username: u.namaPegawai, namaPegawai: u.namaPegawai }, 0);
          if (rIdx === -1) rIdx = ensureOfficerRowInJadwal(jadwalSheet, rawValues, u.namaPegawai, grid.schedCols);
          rawValues[rIdx][dCol] = code;
          jadwalSheet.getRange(rIdx + 1, dCol + 1).setValue(code);
          updatedCount++;
        }
      } else if (mode === 'COPY_MONTH') {
        var srcMonth = Number(p.sourceMonth || (selectedMonth === 1 ? 12 : selectedMonth - 1));
        var srcYear = Number(p.sourceYear || (selectedMonth === 1 ? selectedYear - 1 : selectedYear));
        var srcSheet = findJadwalSheet(ss, srcYear);
        if (!srcSheet) {
          return { success: false, message: 'Sheet jadwal sumber tahun ' + srcYear + ' tidak ditemukan.' };
        }
        var srcRaw = srcSheet.getDataRange().getValues();
        var srcGrid = parseJadwalGrid(srcRaw, srcMonth, srcYear);
        if (!srcGrid || !srcGrid.schedCols || !srcGrid.schedCols.length) {
          return { success: false, message: 'Jadwal sumber bulan ' + srcMonth + '/' + srcYear + ' tidak terbaca.' };
        }
        var srcColByDay = {};
        srcGrid.schedCols.forEach(function(sc) { srcColByDay[sc.tanggal] = sc.colIdx; });

        var allUsers = getAllUsersList(ss);
        var secOfficers = allUsers.filter(function(u) {
          var r = (u.role || '').toLowerCase();
          var unit = (u.unit || '').toLowerCase();
          return r.includes('keamanan') || unit.includes('keamanan') || r.includes('satpam') || r.includes('security');
        });
        var targetList = (p.namaPegawai && p.namaPegawai !== 'SEMUA')
          ? [{ namaPegawai: p.namaPegawai, username: p.namaPegawai }]
          : secOfficers;

        for (var oi = 0; oi < targetList.length; oi++) {
          var off = targetList[oi];
          var srcR = findEmployeeRowInJadwal(srcRaw, off, 0);
          if (srcR === -1) continue;
          var dstR = findEmployeeRowInJadwal(rawValues, off, 0);
          if (dstR === -1) dstR = ensureOfficerRowInJadwal(jadwalSheet, rawValues, off.namaPegawai, grid.schedCols);

          var rowSlice = jadwalSheet.getRange(dstR + 1, minCol + 1, 1, width).getValues()[0];
          for (var di = 0; di < grid.schedCols.length; di++) {
            var dayNum = grid.schedCols[di].tanggal;
            if (srcColByDay[dayNum] !== undefined) {
              var rawK = String(srcRaw[srcR][srcColByDay[dayNum]] || 'O').trim().toUpperCase();
              var normK = (rawK === 'P' || rawK.indexOf('PAGI') >= 0 || rawK === '1') ? 'P'
                : (rawK === 'S' || rawK.indexOf('SORE') >= 0 || rawK.indexOf('SIANG') >= 0 || rawK === '2') ? 'S'
                : (rawK === 'M' || rawK.indexOf('MALAM') >= 0 || rawK === '3') ? 'M' : 'O';
              rowSlice[grid.schedCols[di].colIdx - minCol] = normK;
              updatedCount++;
            }
          }
          jadwalSheet.getRange(dstR + 1, minCol + 1, 1, width).setValues([rowSlice]);
        }
      } else {
        // MODE 'PATTERN'
        var rawPattern = Array.isArray(p.pattern) ? p.pattern : String(p.pattern || 'P,S,M,O').split(',');
        var pattern = rawPattern.map(function(x) { return String(x || '').trim().toUpperCase(); }).filter(function(x) { return validCodes[x]; });
        if (pattern.length === 0) {
          return { success: false, message: 'Pola shift tidak valid. Gunakan kombinasi P, S, M, O (contoh: P,S,M,O).' };
        }
        var startDay = Math.max(1, Number(p.startDay || 1));
        var endDay = Math.min(31, Number(p.endDay || grid.schedCols.length));
        if (endDay < startDay) {
          return { success: false, message: 'Tanggal selesai harus lebih besar atau sama dengan tanggal mulai.' };
        }
        var targetName = cleanStr(p.namaPegawai || '');
        if (!targetName) {
          return { success: false, message: 'Pilih petugas keamanan terlebih dahulu.' };
        }

        var empR = findEmployeeRowInJadwal(rawValues, { username: targetName, namaPegawai: targetName }, 0);
        if (empR === -1) empR = ensureOfficerRowInJadwal(jadwalSheet, rawValues, targetName, grid.schedCols);

        var slice = jadwalSheet.getRange(empR + 1, minCol + 1, 1, width).getValues()[0];
        var pIdx = 0;
        for (var si = 0; si < grid.schedCols.length; si++) {
          var tgl = grid.schedCols[si].tanggal;
          if (tgl < startDay || tgl > endDay) continue;
          var shiftCode = pattern[pIdx % pattern.length];
          slice[grid.schedCols[si].colIdx - minCol] = shiftCode;
          pIdx++;
          updatedCount++;
        }
        jadwalSheet.getRange(empR + 1, minCol + 1, 1, width).setValues([slice]);
      }

      SpreadsheetApp.flush();
    } finally {
      releaseScriptLockSafe(lockCtx);
    }

    clearScriptCacheKeys([
      'cache_sec_matrix_' + selectedMonth + '_' + selectedYear,
      'cache_spv_dash_' + selectedMonth + '_' + selectedYear,
      'cache_rekap_terpadu_' + selectedMonth + '_' + selectedYear
    ]);
    resetMemoryCache();

    return {
      success: true,
      message: updatedCount + ' sel jadwal shift berhasil diperbarui pada bulan ' + selectedMonth + '/' + selectedYear + '.'
    };
  } catch (err) {
    return { success: false, message: 'Gagal memperbarui jadwal massal: ' + err.message };
  }
}

// <<<<<<<<<< END MODUL: backend/Security.gs <<<<<<<<<<


// >>>>>>>>>> MODUL: backend/Supervisor.gs >>>>>>>>>>

/**
 * ========================================================================
 * SIMPEL-KU - SUPERVISOR & ADMIN DASHBOARD / REKAPITULASI MODULE
 * ========================================================================
 */

/**
 * ========================================================================
 * 2. DASHBOARD SUPERVISOR / KASUBBAG UMUM DATA AGGREGATOR (OPTIMIZED & ROBUST)
 * ========================================================================
 */
function getSupervisorDashboardData(token, bulan, tahun) {
  try {
    const session = getSessionUser(token);
    if (!session) {
      return { success: false, message: "Sesi telah berakhir. Silakan login kembali." };
    }
    if (!isManagerSession(session)) {
      return { success: false, message: "Akses ditolak. Hanya Pengawas atau Admin yang dapat mengakses Dashboard Supervisor." };
    }

    const now = new Date();
    const selectedMonth = bulan ? Number(bulan) : (now.getMonth() + 1);
    const selectedYear = tahun ? Number(tahun) : now.getFullYear();

    const ss = getDb();
    if (!ss) return { success: false, message: "Koneksi spreadsheet gagal." };

    const yearReadAccessDash = checkYearAccess(ss, selectedYear, session, false);
    if (!yearReadAccessDash.allowed) {
      return { success: false, message: yearReadAccessDash.message };
    }

    const cacheKey = "cache_spv_dash_" + selectedMonth + "_" + selectedYear;
    const cachedData = getScriptCacheData(cacheKey);
    if (cachedData) {
      return { success: true, data: cachedData };
    }

    const allUsers = getAllUsersList(ss);
    const nonManagementStaff = allUsers.filter(u => !isManagementUser(u));

    let totalGlobalTarget = 0;
    let totalGlobalSelesai = 0;
    let totalGlobalBelum = 0;

    const unitSummary = {
      'Kebersihan': { unit: 'Kebersihan', total: 0, selesai: 0, done: 0, belum: 0, persen: 0, totalPegawai: 0 },
      'Pelayanan':  { unit: 'Pelayanan',  total: 0, selesai: 0, done: 0, belum: 0, persen: 0, totalPegawai: 0 },
      'Keamanan':   { unit: 'Keamanan',   total: 0, selesai: 0, done: 0, belum: 0, persen: 0, totalPegawai: 0 }
    };

    const rekapPegawaiList = [];
    const dataTindakLanjut = [];

    const shiftSecuritySummary = {
      P: 0, S: 0, M: 0, O: 0,
      todayP: 0, todayS: 0, todayM: 0, todayO: 0,
      totalHariKerja: 0,
      petugasAktifHariIni: { P: [], S: [], M: [], O: [] },
      satpamTodayList: []
    };

    const daysInSelectedMonth = new Date(selectedYear, selectedMonth, 0).getDate();
    const todayDateNum = (now.getMonth() + 1 === selectedMonth && now.getFullYear() === selectedYear) ? now.getDate() : daysInSelectedMonth;

    // Process all staff
    nonManagementStaff.forEach(emp => {
      const empUnit = emp.unit || 'Kebersihan';
      if (unitSummary[empUnit]) unitSummary[empUnit].totalPegawai++;

      let empTotal = 0;
      let empSelesai = 0;
      let empBelum = 0;

      if (empUnit === 'Keamanan') {
        const resK = getJadwalKeamananInternal(ss, emp, selectedMonth, selectedYear);
        const tasksToUse = (resK && resK.taskItems && resK.taskItems.length > 0) ? resK.taskItems : [];

        if (resK && resK.jadwal && resK.jadwal.length > 0) {
          resK.jadwal.forEach(j => {
            const d = j.tanggal;
            const shiftKode = j.kodeShift || 'O';
            const namaShift = j.namaShift || (shiftKode === 'P' ? 'Pagi' : shiftKode === 'S' ? 'Sore' : shiftKode === 'M' ? 'Malam' : 'Libur');

            shiftSecuritySummary[shiftKode] = (shiftSecuritySummary[shiftKode] || 0) + 1;
            if (d === todayDateNum) {
              if (shiftKode === 'P') shiftSecuritySummary.todayP++;
              else if (shiftKode === 'S') shiftSecuritySummary.todayS++;
              else if (shiftKode === 'M') shiftSecuritySummary.todayM++;
              else if (shiftKode === 'O') shiftSecuritySummary.todayO++;

              shiftSecuritySummary.petugasAktifHariIni[shiftKode].push(emp.namaPegawai);
              if (shiftKode !== 'O') {
                shiftSecuritySummary.satpamTodayList.push({
                  nama: emp.namaPegawai,
                  username: emp.username,
                  shift: shiftKode,
                  posisi: shiftKode === 'P' ? 'Piket Pagi (06.00 - 16.00)' : (shiftKode === 'S' ? 'Piket Sore (15.30 - 23.30)' : 'Piket Malam (23.00 - 07.30)')
                });
              }
            }

            if (shiftKode === 'O') return;
            shiftSecuritySummary.totalHariKerja++;

            const shiftTasks = tasksToUse.filter(t => isKeamananTaskForShift(t, shiftKode));
            shiftTasks.forEach(t => {
              empTotal++;
              let isDone = false;
              if (t.dailyStatus && (t.dailyStatus[d] !== undefined && t.dailyStatus[d] !== null)) {
                const st = t.dailyStatus[d];
                isDone = (st === '1' || st === 1 || st === true);
              } else {
                const isPastOrToday = (selectedYear < now.getFullYear()) ||
                  (selectedYear === now.getFullYear() && selectedMonth < (now.getMonth() + 1)) ||
                  (selectedYear === now.getFullYear() && selectedMonth === (now.getMonth() + 1) && d <= now.getDate());
                isDone = isPastOrToday;
              }

              if (isDone) {
                empSelesai++;
              } else {
                empBelum++;
                if (d === todayDateNum && dataTindakLanjut.length < 15) {
                  dataTindakLanjut.push({
                    unit: 'Keamanan',
                    namaPegawai: emp.namaPegawai,
                    ruangan: t.ruangan || ('Shift ' + namaShift),
                    kegiatan: t.kegiatan,
                    status: 'Belum Selesai',
                    tanggal: `${todayDateNum}/${selectedMonth}/${selectedYear}`
                  });
                }
              }
            });
          });
        }
      } else {
        // Kebersihan & Pelayanan
        const empSheet = findEmployeeSheet(ss, emp.namaSheet, emp.namaPegawai, emp.username, selectedYear);
        let parsedSheet = null;
        if (empSheet) {
          parsedSheet = readSheetMonitoring(empSheet, selectedMonth, selectedYear);
        }

        if (parsedSheet && parsedSheet.items && parsedSheet.items.length > 0) {
          parsedSheet.items.forEach(it => {
            empTotal += (it.totalHariAktif || 0);
            empSelesai += (it.selesaiCount || 0);
            empBelum += Math.max(0, (it.totalHariAktif || 0) - (it.selesaiCount || 0));

            const stToday = it.dailyStatus ? it.dailyStatus[todayDateNum] : '-';
            if ((stToday === '0' || stToday === 0) && dataTindakLanjut.length < 15) {
              dataTindakLanjut.push({
                unit: empUnit,
                namaPegawai: emp.namaPegawai,
                ruangan: it.ruangan,
                kegiatan: it.kegiatan,
                status: 'Belum Selesai',
                tanggal: `${todayDateNum}/${selectedMonth}/${selectedYear}`
              });
            }
          });
        }
      }

      empBelum = Math.max(0, empTotal - empSelesai);
      const empPersen = (empTotal > 0 && !isNaN(empTotal)) ? Math.round((empSelesai / empTotal) * 100) : 0;

      totalGlobalTarget += empTotal;
      totalGlobalSelesai += empSelesai;
      totalGlobalBelum += empBelum;

      if (unitSummary[empUnit]) {
        unitSummary[empUnit].total += empTotal;
        unitSummary[empUnit].selesai += empSelesai;
        unitSummary[empUnit].done = unitSummary[empUnit].selesai;
        unitSummary[empUnit].belum += empBelum;
      }

      rekapPegawaiList.push({
        username: emp.username,
        namaPegawai: emp.namaPegawai,
        unit: empUnit,
        role: emp.role,
        total: empTotal,
        selesai: empSelesai,
        done: empSelesai,
        belum: empBelum,
        persen: empPersen,
        statusBadge: empPersen >= 90 ? 'Optimal' : (empPersen >= 70 ? 'Cukup' : 'Perlu Perhatian')
      });
    });

    Object.keys(unitSummary).forEach(k => {
      const u = unitSummary[k];
      u.done = u.selesai;
      u.belum = Math.max(0, u.total - u.selesai);
      u.persen = (u.total > 0 && !isNaN(u.total)) ? Math.round((u.selesai / u.total) * 100) : 0;
    });

    const persenGlobal = (totalGlobalTarget > 0 && !isNaN(totalGlobalTarget)) ? Math.round((totalGlobalSelesai / totalGlobalTarget) * 100) : 0;

    const resultPayload = {
      bulan: selectedMonth,
      tahun: selectedYear,
      totalTarget: totalGlobalTarget,
      totalSelesai: totalGlobalSelesai,
      totalDone: totalGlobalSelesai,
      totalBelum: totalGlobalBelum,
      persenSelesai: persenGlobal,
      persen: persenGlobal,
      unitSummary: unitSummary,
      shiftSecurity: shiftSecuritySummary,
      rekapPegawai: rekapPegawaiList,
      tindakLanjut: dataTindakLanjut
    };

    putScriptCacheData(cacheKey, resultPayload, 60);

    return {
      success: true,
      data: resultPayload
    };

  } catch (err) {
    return { success: false, message: "Gagal memuat dashboard supervisor: " + err.message };
  }
}

/**
 * ========================================================================
 * 3. MONITORING TERPADU ADMIN & SUPERVISOR (FILTER MULTI-KRITERIA)
 * ========================================================================
 */
function getIntegratedMonitoringData(token, bulan, tahun, filterUnit, filterPegawai, filterRuangan, filterStatus) {
  try {
    const session = getSessionUser(token);
    if (!session) {
      return { success: false, message: "Sesi telah berakhir. Silakan login kembali." };
    }
    if (!isManagerSession(session)) {
      return { success: false, message: "Akses ditolak. Hanya Pengawas atau Admin yang dapat mengakses Monitoring Terpadu." };
    }

    const ss = getDb();
    if (!ss) return { success: false, message: "Koneksi spreadsheet gagal." };

    const now = new Date();
    const selectedMonth = bulan ? Number(bulan) : (now.getMonth() + 1);
    const selectedYear = tahun ? Number(tahun) : now.getFullYear();

    const yearReadAccessMon = checkYearAccess(ss, selectedYear, session, false);
    if (!yearReadAccessMon.allowed) {
      return { success: false, message: yearReadAccessMon.message };
    }

    const allUsers = getAllUsersList(ss);
    let targetUsers = allUsers.filter(u => !isManagementUser(u));

    if (filterUnit && filterUnit !== 'SEMUA') {
      targetUsers = targetUsers.filter(u => u.unit === filterUnit);
    }

    if (filterPegawai && filterPegawai !== 'SEMUA') {
      targetUsers = targetUsers.filter(u => u.username === filterPegawai || u.namaPegawai === filterPegawai);
    }

    let aggregatedItems = [];
    const activeDaysSet = new Set();
    const allRuanganSet = new Set();
    const daftarPegawaiFilter = [];

    allUsers.forEach(u => {
      if (!isManagementUser(u)) {
        daftarPegawaiFilter.push({ username: u.username, namaPegawai: u.namaPegawai, unit: u.unit });
      }
    });

    const holidayMonthMap = (typeof getHariLiburByMonthMap === 'function') ? getHariLiburByMonthMap(ss, selectedYear, selectedMonth) : {};
    targetUsers.forEach(emp => {
      const empUnit = emp.unit || 'Kebersihan';

      if (empUnit === 'Keamanan') {
        const resK = getJadwalKeamananInternal(ss, emp, selectedMonth, selectedYear);
        if (resK && resK.jadwal && resK.jadwal.length > 0) {
          const tasksToUse = (resK.taskItems && resK.taskItems.length > 0) ? resK.taskItems : [];

          resK.jadwal.forEach(j => {
            const d = j.tanggal;
            activeDaysSet.add(d);

            const shiftKode = j.kodeShift || 'O';
            const namaShift = j.namaShift || (shiftKode === 'P' ? 'Pagi' : shiftKode === 'S' ? 'Sore' : shiftKode === 'M' ? 'Malam' : 'Libur');

            // 1. Jika shift Off / Libur ('O'): pegawai bebas tugas, tidak ada checklist tugas yang muncul pada tanggal ini
            if (shiftKode === 'O') {
              return;
            }

            // 2. Filter checklist terpadu per tanggal HANYA memunculkan tugas yang harus dilakukan pada shift pegawai tersebut
            const shiftTasks = tasksToUse.filter(t => isKeamananTaskForShift(t, shiftKode));

            shiftTasks.forEach(t => {
              const rName = t.ruangan || ('Shift ' + namaShift);
              allRuanganSet.add(rName);

              let isDone = false;
              if (t.dailyStatus && (t.dailyStatus[d] !== undefined && t.dailyStatus[d] !== null)) {
                const st = t.dailyStatus[d];
                isDone = (st === '1' || st === 1 || st === true);
              } else {
                // Jika jadwal terisi dan tanggal sudah berjalan/hari ini, tandai telah terlaksana sesuai shift
                const isPastOrToday = (selectedYear < now.getFullYear()) ||
                  (selectedYear === now.getFullYear() && selectedMonth < (now.getMonth() + 1)) ||
                  (selectedYear === now.getFullYear() && selectedMonth === (now.getMonth() + 1) && d <= now.getDate());
                isDone = isPastOrToday;
              }

              aggregatedItems.push({
                unit: 'Keamanan',
                pegawai: emp.namaPegawai,
                namaPegawai: emp.namaPegawai,
                username: emp.username,
                ruangan: rName,
                item: t.kegiatan,
                dayNum: d,
                weekNum: Math.min(5, Math.ceil(d / 7)),
                shift: shiftKode,
                namaShift: namaShift,
                isDone: isDone,
                sheetRowIndex: t.sheetRowIndex || null,
                colIndex: (t.colMapping && t.colMapping[d]) ? t.colMapping[d] : (d + 1),
                targetSheetName: emp.namaSheet || null,
                updatedAt: isDone
                  ? `${selectedYear}-${String(selectedMonth).padStart(2, '0')}-${String(d).padStart(2, '0')} (Shift ${shiftKode})`
                  : `Shift ${shiftKode} (Belum)`
              });
            });
          });
        }
      } else {
        // Unit Kerja lain (Kebersihan, Pelayanan, dll.)
        const empSheet = findEmployeeSheet(ss, emp.namaSheet, emp.namaPegawai, emp.username, selectedYear);
        let parsed = null;
        if (empSheet) {
          parsed = readSheetMonitoring(empSheet, selectedMonth, selectedYear);
        }

        if (parsed && parsed.items && parsed.items.length > 0) {
          parsed.activeDays.forEach(d => activeDaysSet.add(d));

          parsed.items.forEach(it => {
            parsed.activeDays.forEach(d => {
              const st = it.dailyStatus ? it.dailyStatus[d] : null;

              // Cek apakah hari tersebut adalah akhir pekan (Sabtu / Minggu) atau Hari Libur Nasional / Cuti Bersama
              const dateObj = new Date(selectedYear, selectedMonth - 1, d);
              const dow = dateObj.getDay(); // 0 = Minggu, 6 = Sabtu
              const isWeekend = (dow === 0 || dow === 6);
              const isHoliday = Boolean(holidayMonthMap[d]);

              // Aturan kemunculan tugas yang harus dikerjakan pada hari tersebut:
              // - Jika status '-' / null / kosong: tugas tidak dijadwalkan pada hari tersebut, jangan munculkan
              // - Jika akhir pekan atau libur nasional/cuti bersama dan tidak ditandai selesai: hari libur operasional
              const isDone = (st === '1' || st === 1 || st === true);
              const isScheduled = (st === '1' || st === 1 || st === true || st === '0' || st === 0 || st === false);

              if (!isScheduled || st === '-') {
                return; // Tidak ada kewajiban tugas pada hari dan tanggal ini
              }

              if ((isWeekend || isHoliday) && !isDone) {
                return; // Libur akhir pekan / libur nasional operasional kantor
              }

              allRuanganSet.add(it.ruangan);

              aggregatedItems.push({
                unit: empUnit,
                pegawai: emp.namaPegawai,
                namaPegawai: emp.namaPegawai,
                username: emp.username,
                ruangan: it.ruangan,
                item: it.kegiatan,
                dayNum: d,
                weekNum: Math.min(5, Math.ceil(d / 7)),
                isDone: isDone,
                sheetRowIndex: it.sheetRowIndex || null,
                colIndex: (it.colMapping && it.colMapping[d]) ? it.colMapping[d] : (d + 1),
                targetSheetName: emp.namaSheet || null,
                updatedAt: isDone
                  ? `${selectedYear}-${String(selectedMonth).padStart(2, '0')}-${String(d).padStart(2, '0')} 16:00`
                  : '-'
              });
            });
          });
        }
      }
    });

    // Perkaya data dengan status bukti dukung foto & checklist pengawas
    const bMap = getBuktiDukungMap(ss, selectedMonth, selectedYear);
    aggregatedItems.forEach(it => {
      const tKey = generateTaskKey(selectedYear, selectedMonth, it.dayNum, it.username || it.pegawai, it.ruangan, it.item);
      const fKey = [it.dayNum, getAlphaOnly(it.pegawai || it.username), getAlphaOnly(it.ruangan), getAlphaOnly(it.item)].join('_');
      const rec = bMap.map[tKey] || bMap.fallbackMap[fKey];
      if (rec) {
        it.taskKey = rec.taskKey || tKey;
        it.statusPengawas = rec.statusPengawas;
        it.namaPengawas = rec.namaPengawas;
        it.waktuValidasi = rec.waktuValidasiPengawas;
        it.adaBukti = rec.adaBuktiDukung;
        it.fileId = rec.fileIdDrive;
        it.fileUrl = rec.fileUrlDrive;
        it.fileName = rec.fileName;
        it.koordinat = rec.koordinat;
        it.lokasi = rec.lokasi;
        it.waktuPelaksanaan = rec.waktu;
      } else {
        it.taskKey = tKey;
        it.statusPengawas = false;
        it.namaPengawas = '';
        it.waktuValidasi = '';
        it.adaBukti = false;
        it.fileId = '';
        it.fileUrl = '';
        it.fileName = '';
        it.koordinat = '';
        it.lokasi = '';
        it.waktuPelaksanaan = '';
      }
    });

    if (filterRuangan && filterRuangan !== 'SEMUA') {
      aggregatedItems = aggregatedItems.filter(it => it.ruangan === filterRuangan);
    }

    if (filterStatus && filterStatus !== 'SEMUA') {
      aggregatedItems = aggregatedItems.filter(it => {
        if (filterStatus === 'SELESAI') return it.isDone;
        if (filterStatus === 'BELUM') return !it.isDone;
        if (filterStatus === 'VALID' || filterStatus === 'TERVALIDASI') return it.statusPengawas === true;
        if (filterStatus === 'BELUM_VALID' || filterStatus === 'BELUM_TERVALIDASI') return it.statusPengawas !== true;
        if (filterStatus === 'ADA_BUKTI') return it.adaBukti === true;
        if (filterStatus === 'TANPA_BUKTI') return it.adaBukti !== true;
        return true;
      });
    }

    const sortedActiveDays = Array.from(activeDaysSet).sort((a, b) => a - b);
    const distinctPegawai = Array.from(new Set(daftarPegawaiFilter.map(p => p.namaPegawai)));
    const distinctRuangan = Array.from(allRuanganSet);

    return {
      success: true,
      data: {
        bulan: selectedMonth,
        tahun: selectedYear,
        activeDays: sortedActiveDays.length > 0 ? sortedActiveDays : [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
        daysInMonth: sortedActiveDays.length > 0 ? Math.max.apply(null, sortedActiveDays) : 30,
        items: aggregatedItems,
        pegawaiList: distinctPegawai,
        ruanganList: distinctRuangan,
        daftarPegawai: daftarPegawaiFilter,
        daftarRuangan: distinctRuangan,
        totalItems: aggregatedItems.length,
        holidays: holidayMonthMap
      }
    };

  } catch (err) {
    return { success: false, message: "Gagal memuat monitoring terpadu: " + err.message };
  }
}

/**
 * ========================================================================
 * 4. REKAPITULASI MONITORING TERPADU (KEBERSIHAN, PELAYANAN, KEAMANAN)
 * ========================================================================
 */
function getIntegratedRekapMonitoring(token, bulan, tahun) {
  try {
    const session = getSessionUser(token);
    if (!session) {
      return { success: false, message: "Sesi telah berakhir. Silakan login kembali." };
    }
    if (!isManagerSession(session)) {
      return { success: false, message: "Akses ditolak. Hanya Pengawas atau Admin yang dapat mengakses rekapitulasi terpadu." };
    }

    const now = new Date();
    const selectedMonth = bulan ? Number(bulan) : (now.getMonth() + 1);
    const selectedYear = tahun ? Number(tahun) : now.getFullYear();

    const ss = getDb();
    if (!ss) return { success: false, message: "Koneksi spreadsheet gagal." };

    const yearReadAccessRek = checkYearAccess(ss, selectedYear, session, false);
    if (!yearReadAccessRek.allowed) {
      return { success: false, message: yearReadAccessRek.message };
    }

    const cacheKey = "cache_rekap_terpadu_" + selectedMonth + "_" + selectedYear;
    const cachedData = getScriptCacheData(cacheKey);
    if (cachedData) {
      return { success: true, data: cachedData };
    }

    const allUsers = getAllUsersList(ss);
    const nonManagementStaff = allUsers.filter(u => !isManagementUser(u));

    let globalTotal = 0;
    let globalSelesai = 0;

    const unitSummary = {
      'Kebersihan': { unit: 'Kebersihan', total: 0, selesai: 0, done: 0, belum: 0, persen: 0 },
      'Pelayanan':  { unit: 'Pelayanan',  total: 0, selesai: 0, done: 0, belum: 0, persen: 0 },
      'Keamanan':   { unit: 'Keamanan',   total: 0, selesai: 0, done: 0, belum: 0, persen: 0 }
    };

    const rekapRuanganMap = {};
    const daysInMonth = new Date(selectedYear, selectedMonth, 0).getDate();
    const rekapHarian = [];
    for (let d = 1; d <= daysInMonth; d++) {
      rekapHarian.push({ tanggal: d, total: 0, selesai: 0, done: 0 });
    }

    const daysInSelectedMonth = new Date(selectedYear, selectedMonth, 0).getDate();
    const todayDateNum = (now.getMonth() + 1 === selectedMonth && now.getFullYear() === selectedYear) ? now.getDate() : daysInSelectedMonth;

    const rekapHolidayMap = (typeof getHariLiburByMonthMap === 'function') ? getHariLiburByMonthMap(ss, selectedYear, selectedMonth) : {};

    // Process all staff
    nonManagementStaff.forEach(emp => {
      const empUnit = emp.unit || 'Kebersihan';

      if (empUnit === 'Keamanan') {
        const resK = getJadwalKeamananInternal(ss, emp, selectedMonth, selectedYear);
        if (resK && resK.jadwal && resK.jadwal.length > 0) {
          const tasksToUse = (resK.taskItems && resK.taskItems.length > 0) ? resK.taskItems : [];

          resK.jadwal.forEach(j => {
            const d = j.tanggal;
            const shiftKode = j.kodeShift || 'O';
            const namaShift = j.namaShift || (shiftKode === 'P' ? 'Pagi' : shiftKode === 'S' ? 'Sore' : shiftKode === 'M' ? 'Malam' : 'Libur');

            if (shiftKode === 'O') return;

            const shiftTasks = tasksToUse.filter(t => isKeamananTaskForShift(t, shiftKode));
            shiftTasks.forEach(t => {
              const rName = t.ruangan || ('Shift ' + namaShift);
              if (!rekapRuanganMap[rName]) {
                rekapRuanganMap[rName] = { ruangan: rName, unit: 'Keamanan', total: 0, selesai: 0, done: 0, belum: 0, persen: 0, itemCount: 0 };
              }
              rekapRuanganMap[rName].itemCount++;

              let isDone = false;
              if (t.dailyStatus && (t.dailyStatus[d] !== undefined && t.dailyStatus[d] !== null)) {
                const st = t.dailyStatus[d];
                isDone = (st === '1' || st === 1 || st === true);
              } else {
                const isPastOrToday = (selectedYear < now.getFullYear()) ||
                  (selectedYear === now.getFullYear() && selectedMonth < (now.getMonth() + 1)) ||
                  (selectedYear === now.getFullYear() && selectedMonth === (now.getMonth() + 1) && d <= now.getDate());
                isDone = isPastOrToday;
              }

              rekapRuanganMap[rName].total++;
              globalTotal++;
              if (unitSummary['Keamanan']) unitSummary['Keamanan'].total++;
              if (d >= 1 && d <= daysInMonth) {
                rekapHarian[d - 1].total++;
              }

              if (isDone) {
                rekapRuanganMap[rName].selesai++;
                globalSelesai++;
                if (unitSummary['Keamanan']) unitSummary['Keamanan'].selesai++;
                if (d >= 1 && d <= daysInMonth) {
                  rekapHarian[d - 1].selesai++;
                  rekapHarian[d - 1].done++;
                }
              }
            });
          });
        }
      } else {
        // Kebersihan & Pelayanan
        const empSheet = findEmployeeSheet(ss, emp.namaSheet, emp.namaPegawai, emp.username, selectedYear);
        let parsed = null;
        if (empSheet) {
          parsed = readSheetMonitoring(empSheet, selectedMonth, selectedYear);
        }

        if (parsed && parsed.items && parsed.items.length > 0) {
          parsed.items.forEach(it => {
            const rName = it.ruangan || 'Umum';
            if (!rekapRuanganMap[rName]) {
              rekapRuanganMap[rName] = { ruangan: rName, unit: empUnit, total: 0, selesai: 0, done: 0, belum: 0, persen: 0, itemCount: 0 };
            }
            rekapRuanganMap[rName].itemCount++;

            if (parsed.activeDays) {
              parsed.activeDays.forEach(d => {
                const st = it.dailyStatus ? it.dailyStatus[d] : null;

                const dateObj = new Date(selectedYear, selectedMonth - 1, d);
                const dow = dateObj.getDay(); // 0 = Minggu, 6 = Sabtu
                const isWeekend = (dow === 0 || dow === 6);
                const isHoliday = Boolean(rekapHolidayMap[d]);
                const isDone = (st === '1' || st === 1 || st === true);
                const isScheduled = (st === '1' || st === 1 || st === true || st === '0' || st === 0 || st === false);

                if (!isScheduled || st === '-') return;
                if ((isWeekend || isHoliday) && !isDone) return; // Libur akhir pekan / libur nasional operasional

                rekapRuanganMap[rName].total++;
                globalTotal++;
                if (unitSummary[empUnit]) unitSummary[empUnit].total++;
                if (d >= 1 && d <= daysInMonth) {
                  rekapHarian[d - 1].total++;
                }

                if (isDone) {
                  rekapRuanganMap[rName].selesai++;
                  globalSelesai++;
                  if (unitSummary[empUnit]) unitSummary[empUnit].selesai++;
                  if (d >= 1 && d <= daysInMonth) {
                    rekapHarian[d - 1].selesai++;
                    rekapHarian[d - 1].done++;
                  }
                }
              });
            }
          });
        }
      }
    });

    Object.keys(unitSummary).forEach(k => {
      const u = unitSummary[k];
      u.done = u.selesai;
      u.belum = Math.max(0, u.total - u.selesai);
      u.persen = (u.total > 0 && !isNaN(u.total)) ? Math.round((u.selesai / u.total) * 100) : 0;
    });

    const rekapRuanganList = Object.values(rekapRuanganMap).map(r => {
      r.done = r.selesai;
      r.belum = Math.max(0, r.total - r.selesai);
      r.persen = (r.total > 0 && !isNaN(r.total)) ? Math.round((r.selesai / r.total) * 100) : 0;
      return r;
    });

    rekapHarian.forEach(h => {
      h.hari = h.tanggal;
      h.done = h.selesai;
    });

    const resultPayload = {
      bulan: selectedMonth,
      tahun: selectedYear,
      totalMonitoring: globalTotal,
      totalDone: globalSelesai,
      monitoringSelesai: globalSelesai,
      monitoringBelum: Math.max(0, globalTotal - globalSelesai),
      progresPersen: (globalTotal > 0 && !isNaN(globalTotal)) ? Math.round((globalSelesai / globalTotal) * 100) : 0,
      rekapUnit: Object.values(unitSummary),
      rekapRuangan: rekapRuanganList,
      rekapHarian: rekapHarian
    };

    putScriptCacheData(cacheKey, resultPayload, 60);

    return {
      success: true,
      data: resultPayload
    };
  } catch (err) {
    return { success: false, message: "Gagal memuat rekap terpadu: " + err.message };
  }
}

function getEmployeeDetailProgress(token, employeeIdentifier, bulan, tahun) {
  try {
    const session = getSessionUser(token);
    if (!session) return { success: false, message: "Sesi tidak valid." };

    const ss = getDb();
    if (!ss) return { success: false, message: "Koneksi spreadsheet gagal." };

    if (!employeeIdentifier) {
      return { success: false, message: "Nama pegawai tidak boleh kosong." };
    }

    const empAlpha = getAlphaOnly(employeeIdentifier);
    if (!isManagerSession(session)) {
      const selfUserAlpha = getAlphaOnly(session.username || '');
      const selfNamaAlpha = getAlphaOnly(session.namaPegawai || '');
      if (empAlpha !== selfUserAlpha && empAlpha !== selfNamaAlpha) {
        return { success: false, message: "Akses ditolak. Anda hanya dapat melihat detail tugas Anda sendiri." };
      }
    }

    const allUsers = getAllUsersList(ss);

    let targetUser = allUsers.find(u =>
      u.username === employeeIdentifier ||
      u.namaPegawai === employeeIdentifier ||
      getAlphaOnly(u.username) === empAlpha ||
      getAlphaOnly(u.namaPegawai) === empAlpha
    );

    if (!targetUser) {
      targetUser = allUsers.find(u => {
        const uAlpha = getAlphaOnly(u.namaPegawai || u.username);
        return uAlpha && empAlpha && (uAlpha.includes(empAlpha) || empAlpha.includes(uAlpha));
      });
    }

    if (!targetUser) {
      // Fallback: create temporary user target
      targetUser = {
        username: employeeIdentifier,
        namaPegawai: employeeIdentifier,
        namaSheet: employeeIdentifier,
        unit: 'Kebersihan',
        role: 'Petugas Kebersihan'
      };
      const testSh = findEmployeeSheet(ss, employeeIdentifier, employeeIdentifier, employeeIdentifier, tahun ? Number(tahun) : undefined);
      if (testSh) {
        targetUser.jenis = getSheetJenis(testSh, targetUser, ss);
        targetUser.unit = determineUnit(targetUser.jenis, targetUser.role, targetUser.unit);
      }
    }

    const now = new Date();
    const selectedMonth = bulan ? Number(bulan) : (now.getMonth() + 1);
    const selectedYear = tahun ? Number(tahun) : now.getFullYear();
    const isCurrentMonthYear = (now.getMonth() + 1 === selectedMonth && now.getFullYear() === selectedYear);
    const todayDate = isCurrentMonthYear ? now.getDate() : 1;

    if (targetUser.unit === 'Keamanan') {
      const resK = getJadwalKeamananInternal(ss, targetUser, selectedMonth, selectedYear);
      const allSecTasks = (resK && resK.taskItems) ? resK.taskItems : [];

      let todayShift = 'O';
      if (resK && resK.jadwal) {
        let jTarget = resK.jadwal.find(j => j.tanggal === todayDate);
        if ((!jTarget || jTarget.kodeShift === 'O') && !isCurrentMonthYear) {
          jTarget = resK.jadwal.find(j => j.kodeShift !== 'O') || jTarget;
        }
        if (jTarget) todayShift = jTarget.kodeShift;
      }

      const activeTasksForShift = (todayShift !== 'O')
        ? allSecTasks.filter(t => isKeamananTaskForShift(t, todayShift))
        : [];

      const formattedTasks = activeTasksForShift.map(t => {
        let isDone = false;
        if (t.dailyStatus && t.dailyStatus[todayDate] !== undefined && t.dailyStatus[todayDate] !== null) {
          const st = t.dailyStatus[todayDate];
          isDone = (st === '1' || st === 1 || st === true);
        } else {
          const isPastOrToday = (selectedYear < now.getFullYear()) ||
            (selectedYear === now.getFullYear() && selectedMonth < (now.getMonth() + 1)) ||
            (selectedYear === now.getFullYear() && selectedMonth === (now.getMonth() + 1) && todayDate <= now.getDate());
          isDone = isPastOrToday;
        }

        return {
          item: t.kegiatan,
          ruangan: t.ruangan,
          periode: 'Shift ' + todayShift,
          isDone: isDone
        };
      });

      const totalTasks = formattedTasks.length;
      const doneTasks = formattedTasks.filter(t => t.isDone).length;
      const pct = (totalTasks > 0 && !isNaN(totalTasks)) ? Math.round((doneTasks / totalTasks) * 100) : (todayShift === 'O' ? 100 : 0);

      return {
        success: true,
        data: {
          namaPegawai: targetUser.namaPegawai,
          username: targetUser.username,
          unit: targetUser.unit,
          role: targetUser.role || 'Petugas Keamanan',
          totalTasks: totalTasks,
          doneTasks: doneTasks,
          persen: pct,
          isKeamanan: true,
          todayShift: todayShift,
          jadwalShift: resK ? resK.jadwal : [],
          tasks: formattedTasks
        }
      };
    } else {
      const empSheet = findEmployeeSheet(ss, targetUser.namaSheet, targetUser.namaPegawai, targetUser.username, selectedYear);
      if (!empSheet) {
        return {
          success: true,
          data: {
            namaPegawai: targetUser.namaPegawai,
            username: targetUser.username,
            unit: targetUser.unit,
            role: targetUser.role || 'Petugas Teknis',
            totalTasks: 0,
            doneTasks: 0,
            persen: 0,
            isKeamanan: false,
            tasks: []
          }
        };
      }
      const parsed = readSheetMonitoring(empSheet, selectedMonth, selectedYear);

      let evalDate = todayDate;
      const itemsArr = parsed.items || [];
      const hasScheduledOnToday = itemsArr.some(it => it.dailyStatus && it.dailyStatus[evalDate] !== undefined && it.dailyStatus[evalDate] !== '-');
      if (!hasScheduledOnToday && parsed.activeDays && parsed.activeDays.length > 0) {
        const candidates = isCurrentMonthYear
          ? parsed.activeDays.filter(d => d <= todayDate).slice().reverse()
          : parsed.activeDays;
        for (let ci = 0; ci < candidates.length; ci++) {
          const cd = candidates[ci];
          if (itemsArr.some(it => it.dailyStatus && it.dailyStatus[cd] !== undefined && it.dailyStatus[cd] !== '-')) {
            evalDate = cd;
            break;
          }
        }
      }

      const formattedTasks = itemsArr.map(it => {
        const isDoneToday = it.dailyStatus && (it.dailyStatus[evalDate] === '1' || it.dailyStatus[evalDate] === 1);
        return {
          item: it.kegiatan,
          ruangan: it.ruangan,
          periode: it.periode || 'Harian',
          isDone: isDoneToday
        };
      });

      const totalTasks = formattedTasks.length;
      const doneTasks = formattedTasks.filter(t => t.isDone).length;
      const pct = (totalTasks > 0 && !isNaN(totalTasks)) ? Math.round((doneTasks / totalTasks) * 100) : 0;

      return {
        success: true,
        data: {
          namaPegawai: targetUser.namaPegawai,
          username: targetUser.username,
          unit: targetUser.unit,
          role: targetUser.role || 'Petugas Kebersihan',
          totalTasks: totalTasks,
          doneTasks: doneTasks,
          persen: pct,
          isKeamanan: false,
          tasks: formattedTasks
        }
      };
    }

  } catch (err) {
    return { success: false, message: "Gagal memuat detail pegawai: " + err.message };
  }
}

/**
 * ========================================================================
 * 6. FITUR EXPORT LAPORAN (SEMUA PEGAWAI / INDIVIDU SETIAP BULAN)
 * ========================================================================
 */
/**
 * Mengambil seluruh data bukti dukung foto dari sheet ValidasiDanBuktiDukung untuk periode laporan
 */
function getBuktiDukungForExport(ss, selectedMonth, selectedYear, targetUser, tipe) {
  try {
    var sheetName = (typeof SHEET_NAMES !== 'undefined' && SHEET_NAMES.BUKTI_DUKUNG) ? SHEET_NAMES.BUKTI_DUKUNG : 'ValidasiDanBuktiDukung';
    var sheetBukti = findSheet(ss, sheetName);
    if (!sheetBukti) return [];

    var bValues = sheetBukti.getDataRange().getValues();
    if (!bValues || bValues.length < 2) return [];

    var buktiList = [];
    var targetAlpha = targetUser ? getAlphaOnly(targetUser.namaPegawai || targetUser.username || '') : '';
    var targetUserClean = (targetUser && targetUser.username) ? String(targetUser.username).toLowerCase().trim() : '';

    for (var i = 1; i < bValues.length; i++) {
      var bRow = bValues[i];
      var bYear = Number(bRow[2] || 0);
      var rawBMonth = bRow[3];
      var bMonth = Number(rawBMonth || 0);
      if (!bMonth && typeof rawBMonth === 'string' && typeof MONTH_MAP_ID !== 'undefined') {
        bMonth = MONTH_MAP_ID[rawBMonth.toUpperCase().trim()] || 0;
      }
      if (selectedYear && bYear && bYear !== selectedYear) continue;
      if (selectedMonth && bMonth && bMonth !== selectedMonth) continue;

      var fileId = String(bRow[17] || '').trim();
      var fileUrl = String(bRow[18] || '').trim();
      var adaBukti = (bRow[16] === true || bRow[16] === 1 || String(bRow[16]).toUpperCase() === 'TRUE' || Boolean(fileId) || Boolean(fileUrl));
      if (!adaBukti) continue;

      var bUsername = String(bRow[9] || '').trim();
      var bNamaPegawai = String(bRow[8] || '').trim();

      if (tipe === 'individu' && targetUser) {
        var uMatch = targetUserClean && (bUsername.toLowerCase() === targetUserClean);
        var nMatch = targetAlpha && (getAlphaOnly(bNamaPegawai) === targetAlpha || getAlphaOnly(bUsername) === targetAlpha);
        if (!uMatch && !nMatch) continue;
      }

      var thumbUrl = fileId ? ("https://drive.google.com/thumbnail?id=" + fileId + "&sz=w1000") : (fileUrl || '');

      buktiList.push({
        taskKey: String(bRow[0] || ''),
        timestamp: bRow[1] ? new Date(bRow[1]).toISOString() : '',
        tanggal: Number(bRow[5] || 0),
        waktu: String(bRow[6] || ''),
        unitKerja: String(bRow[7] || ''),
        namaPegawai: bNamaPegawai,
        username: bUsername,
        ruangan: String(bRow[10] || '-'),
        namaTugas: String(bRow[11] || '-'),
        statusPetugas: (bRow[12] === true || bRow[12] === 1 || String(bRow[12]).toUpperCase() === 'TRUE'),
        statusPengawas: (bRow[13] === true || bRow[13] === 1 || String(bRow[13]).toUpperCase() === 'TRUE'),
        namaPengawas: String(bRow[14] || ''),
        waktuValidasiPengawas: String(bRow[15] || ''),
        fileId: fileId,
        fileUrl: fileUrl || (fileId ? ("https://drive.google.com/file/d/" + fileId + "/view") : ''),
        fileName: String(bRow[19] || ''),
        koordinat: String(bRow[20] || ''),
        lokasi: String(bRow[21] || ''),
        catatan: String(bRow[22] || ''),
        thumbnailUrl: thumbUrl
      });
    }

    buktiList.sort(function(a, b) {
      return (a.tanggal || 0) - (b.tanggal || 0);
    });

    return buktiList;
  } catch (e) {
    return [];
  }
}

function getExportLaporanData(token, tipe, bulan, tahun, targetUsername, includeGeneratedStatus) {
  try {
    const session = getSessionUser(token);
    if (!session) {
      return { success: false, message: "Sesi telah berakhir atau tidak valid. Silakan login kembali." };
    }

    const ss = getDb();
    if (!ss) return { success: false, message: "Koneksi spreadsheet gagal." };

    const now = new Date();
    const selectedMonth = bulan ? Number(bulan) : (now.getMonth() + 1);
    const selectedYear = tahun ? Number(tahun) : now.getFullYear();
    const NAMA_BULAN = [
      "", "Januari", "Februari", "Maret", "April", "Mei", "Juni",
      "Juli", "Agustus", "September", "Oktober", "November", "Desember"
    ];
    const namaBulanStr = NAMA_BULAN[selectedMonth] || ("Bulan " + selectedMonth);
    const isManager = isManagerSession(session);

    // JIKA TIPE 'semua' (Rekap terpadu seluruh pegawai)
    if (tipe === 'semua') {
      const allUsers = getAllUsersList(ss);
      const nonManagementStaff = allUsers.filter(u => !isManagementUser(u));

      const rekapPegawai = [];
      let totalSemua = 0;
      let selesaiSemua = 0;

      nonManagementStaff.forEach(emp => {
        const empUnit = emp.unit || 'Kebersihan';
        let empTotal = 0;
        let empSelesai = 0;

        if (empUnit === 'Keamanan') {
          const resK = getJadwalKeamananInternal(ss, emp, selectedMonth, selectedYear);
          const tasksToUse = (resK && resK.taskItems && resK.taskItems.length > 0) ? resK.taskItems : [];

          if (resK && resK.jadwal) {
            resK.jadwal.forEach(j => {
              if (j.kodeShift === 'O') return;
              const shiftTasks = tasksToUse.filter(t => isKeamananTaskForShift(t, j.kodeShift));
              shiftTasks.forEach(t => {
                empTotal++;
                let isDone = false;
                if (t.dailyStatus && (t.dailyStatus[j.tanggal] !== undefined && t.dailyStatus[j.tanggal] !== null)) {
                  const st = t.dailyStatus[j.tanggal];
                  isDone = (st === '1' || st === 1 || st === true);
                } else {
                  const isPastOrToday = (selectedYear < now.getFullYear()) ||
                    (selectedYear === now.getFullYear() && selectedMonth < (now.getMonth() + 1)) ||
                    (selectedYear === now.getFullYear() && selectedMonth === (now.getMonth() + 1) && j.tanggal <= now.getDate());
                  isDone = isPastOrToday;
                }
                if (isDone) empSelesai++;
              });
            });
          }
        } else {
          const empSheet = findEmployeeSheet(ss, emp.namaSheet, emp.namaPegawai, emp.username, selectedYear);
          if (empSheet) {
            const parsed = readSheetMonitoring(empSheet, selectedMonth, selectedYear);
            if (parsed && parsed.items) {
              parsed.items.forEach(it => {
                empTotal += (it.totalHariAktif || 0);
                empSelesai += (it.selesaiCount || 0);
              });
            }
          }
        }

        const belum = Math.max(0, empTotal - empSelesai);
        const persen = (empTotal > 0 && !isNaN(empTotal)) ? Math.round((empSelesai / empTotal) * 100) : 0;
        totalSemua += empTotal;
        selesaiSemua += empSelesai;

        rekapPegawai.push({
          namaPegawai: emp.namaPegawai,
          username: emp.username,
          unit: empUnit,
          role: emp.role || empUnit,
          totalTarget: empTotal,
          selesai: empSelesai,
          belum: belum,
          persen: persen,
          status: persen >= 90 ? 'Optimal' : (persen >= 70 ? 'Cukup' : 'Perlu Perhatian')
        });
      });

      const persenSemua = (totalSemua > 0 && !isNaN(totalSemua)) ? Math.round((selesaiSemua / totalSemua) * 100) : 0;

      return {
        success: true,
        data: {
          tipe: 'semua',
          periode: {
            bulan: selectedMonth,
            tahun: selectedYear,
            namaBulan: namaBulanStr,
            labelPeriode: namaBulanStr + " " + selectedYear
          },
          summary: {
            totalPegawai: rekapPegawai.length,
            totalTarget: totalSemua,
            totalSelesai: selesaiSemua,
            totalBelum: Math.max(0, totalSemua - selesaiSemua),
            persen: persenSemua
          },
          rekapPegawai: rekapPegawai,
          buktiDukung: isManager
            ? getBuktiDukungForExport(ss, selectedMonth, selectedYear, null, 'semua')
            : getBuktiDukungForExport(ss, selectedMonth, selectedYear, session, 'individu')
        }
      };
    } else {
      // EXPORT PER PEGAWAI (INDIVIDU)
      let targetUser = null;
      const allUsers = getAllUsersList(ss);
      const queryUsername = (isManager && targetUsername) ? targetUsername : session.username;
      const queryAlpha = getAlphaOnly(queryUsername);

      targetUser = allUsers.find(u =>
        u.username === queryUsername ||
        u.namaPegawai === queryUsername ||
        (queryAlpha && getAlphaOnly(u.username) === queryAlpha) ||
        (queryAlpha && getAlphaOnly(u.namaPegawai) === queryAlpha)
      );
      if (!targetUser) {
        targetUser = session;
      }

      const empUnit = targetUser.unit || 'Kebersihan';
      const itemsList = [];
      let jadwalSatpam = [];
      let totalTarget = 0;
      let totalSelesai = 0;
      const daysInMonth = new Date(selectedYear, selectedMonth, 0).getDate();

      if (empUnit === 'Keamanan') {
        const resK = getJadwalKeamananInternal(ss, targetUser, selectedMonth, selectedYear);
        const tasksToUse = (resK && resK.taskItems && resK.taskItems.length > 0) ? resK.taskItems : [];

        if (resK && resK.jadwal) {
          jadwalSatpam = resK.jadwal;
          tasksToUse.forEach((t, idx) => {
            let taskTarget = 0;
            let taskSelesai = 0;
            const dailyMap = {};

            resK.jadwal.forEach(j => {
              const d = j.tanggal;
              if (j.kodeShift === 'O') {
                dailyMap[d] = '-';
                return;
              }
              const applies = isKeamananTaskForShift(t, j.kodeShift);
              if (applies) {
                taskTarget++;
                let isDone = false;
                if (t.dailyStatus && (t.dailyStatus[d] !== undefined && t.dailyStatus[d] !== null)) {
                  isDone = (t.dailyStatus[d] === '1' || t.dailyStatus[d] === 1 || t.dailyStatus[d] === true);
                } else {
                  const isPastOrToday = (selectedYear < now.getFullYear()) ||
                    (selectedYear === now.getFullYear() && selectedMonth < (now.getMonth() + 1)) ||
                    (selectedYear === now.getFullYear() && selectedMonth === (now.getMonth() + 1) && d <= now.getDate());
                  isDone = isPastOrToday;
                }
                dailyMap[d] = isDone ? '1' : '0';
                if (isDone) taskSelesai++;
              } else {
                dailyMap[d] = '-';
              }
            });

            totalTarget += taskTarget;
            totalSelesai += taskSelesai;

            itemsList.push({
              no: idx + 1,
              ruangan: t.ruangan || 'Area Satpam',
              kegiatan: t.kegiatan,
              target: taskTarget,
              selesai: taskSelesai,
              belum: Math.max(0, taskTarget - taskSelesai),
              persen: taskTarget > 0 ? Math.round((taskSelesai / taskTarget) * 100) : 0,
              dailyStatus: dailyMap
            });
          });
        }
      } else {
        // Kebersihan & Pelayanan
        const empSheet = findEmployeeSheet(ss, targetUser.namaSheet, targetUser.namaPegawai, targetUser.username, selectedYear);
        if (empSheet) {
          const parsed = readSheetMonitoring(empSheet, selectedMonth, selectedYear);
          if (parsed && parsed.items) {
            parsed.items.forEach((it, idx) => {
              totalTarget += (it.totalHariAktif || 0);
              totalSelesai += (it.selesaiCount || 0);
              itemsList.push({
                no: idx + 1,
                ruangan: it.ruangan,
                kegiatan: it.kegiatan,
                target: it.totalHariAktif || 0,
                selesai: it.selesaiCount || 0,
                belum: Math.max(0, (it.totalHariAktif || 0) - (it.selesaiCount || 0)),
                persen: (it.totalHariAktif > 0) ? Math.round(((it.selesaiCount || 0) / it.totalHariAktif) * 100) : 0,
                dailyStatus: it.dailyStatus || {}
              });
            });
          }
        }
      }

      const totalBelum = Math.max(0, totalTarget - totalSelesai);
      const persen = (totalTarget > 0 && !isNaN(totalTarget)) ? Math.round((totalSelesai / totalTarget) * 100) : 0;

      const reportDataObj = {
        tipe: 'individu',
        pegawai: {
          namaPegawai: targetUser.namaPegawai,
          username: targetUser.username,
          unit: empUnit,
          role: targetUser.role || ('Petugas ' + empUnit)
        },
        periode: {
          bulan: selectedMonth,
          tahun: selectedYear,
          namaBulan: namaBulanStr,
          labelPeriode: namaBulanStr + " " + selectedYear,
          daysInMonth: daysInMonth
        },
        summary: {
          totalTarget: totalTarget,
          totalSelesai: totalSelesai,
          totalBelum: totalBelum,
          persen: persen,
          status: persen >= 90 ? 'Optimal' : (persen >= 70 ? 'Cukup' : 'Perlu Perhatian')
        },
        jadwalShift: jadwalSatpam,
        items: itemsList,
        buktiDukung: getBuktiDukungForExport(ss, selectedMonth, selectedYear, targetUser, 'individu')
      };

      if (includeGeneratedStatus === true || includeGeneratedStatus === 'true') {
        try {
          if (typeof buildGeneratedStatusForReport === 'function') {
            reportDataObj.generatedStatus = buildGeneratedStatusForReport(ss, reportDataObj);
          }
        } catch (eGenStatus) {
          Logger.log("buildGeneratedStatusForReport error: " + eGenStatus.message);
        }
      }

      return {
        success: true,
        data: reportDataObj
      };
    }
  } catch (err) {
    return { success: false, message: "Gagal menyiapkan data export: " + err.message };
  }
}

/**
 * ========================================================================
 * 7. FITUR PENGAWAS MENCENTANG TUGAS PEGAWAI (YANG BELUM DICEKLIST PEGAWAI)
 * ========================================================================
 */
function supervisorToggleStaffTaskCheck(token, payload) {
  try {
    const session = getSessionUser(token);
    if (!session) {
      return { success: false, message: "Sesi telah berakhir. Silakan login kembali." };
    }

    if (!isManagerSession(session)) {
      return { success: false, message: "Akses ditolak. Hanya Pengawas atau Admin yang dapat mencentang tugas pegawai." };
    }

    if (!payload) {
      return { success: false, message: "Data checklist tidak lengkap." };
    }

    const ss = getDb();
    if (!ss) return { success: false, message: "Koneksi spreadsheet gagal." };

    const targetUsername = cleanStr(payload.username || '');
    const targetNamaPegawai = cleanStr(payload.namaPegawai || payload.pegawai || '');
    const targetSheetName = cleanStr(payload.targetSheetName || '');
    const dayNum = Number(payload.dayNum || payload.tanggal || new Date().getDate());
    const monthNum = Number(payload.bulan || (new Date().getMonth() + 1));
    const yearNum = Number(payload.tahun || new Date().getFullYear());

    if (isNaN(dayNum) || dayNum < 1 || dayNum > 31 || isNaN(monthNum) || monthNum < 1 || monthNum > 12 || isNaN(yearNum) || yearNum < 2020) {
      return { success: false, message: "Periode tanggal/bulan/tahun tidak valid." };
    }

    const yearWriteAccess = checkYearAccess(ss, yearNum, session, true);
    if (!yearWriteAccess.allowed) {
      return { success: false, message: yearWriteAccess.message };
    }

    const newStatus = (payload.newStatus === true || payload.newStatus === 1 || payload.newStatus === '1' || String(payload.newStatus).toUpperCase() === 'TRUE');
    let rIdx = Number(payload.sheetRowIndex || 0);
    let cIdx = Number(payload.colIndex || 0);
    const namaTugas = cleanStr(payload.namaTugas || payload.item || payload.kegiatan || '');
    const ruangan = cleanStr(payload.ruangan || 'Area Umum');
    const unitKerja = cleanStr(payload.unit || 'Kebersihan');

    // 1. Temukan sheet pegawai & resolusi koordinat sebelum lock
    let sheetUpdated = false;
    let empSheet = null;
    if (targetSheetName && !isSystemSheetName(targetSheetName)) {
      empSheet = findEmployeeSheet(ss, targetSheetName, targetNamaPegawai, targetUsername, yearNum);
      if (empSheet && isSystemSheetName(empSheet.getName())) empSheet = null;
    }
    if (!empSheet) empSheet = findEmployeeSheet(ss, targetSheetName, targetNamaPegawai, targetUsername, yearNum);

    if (empSheet) {
      const parsed = readSheetMonitoring(empSheet, monthNum, yearNum);
      if (parsed && parsed.items) {
        let found = null;
        if (rIdx >= 1) {
          found = parsed.items.find(i => i.sheetRowIndex === rIdx);
        }
        if (!found && namaTugas) {
          found = parsed.items.find(i => i.kegiatan === namaTugas || getAlphaOnly(i.kegiatan) === getAlphaOnly(namaTugas));
        }
        if (found) {
          rIdx = found.sheetRowIndex;
          cIdx = (found.colMapping && found.colMapping[dayNum]) ? found.colMapping[dayNum] : 0;
        } else {
          rIdx = 0;
          cIdx = 0;
        }
      }
    }

    // 2. Simpan / Perbarui statusPetugas di sheet ValidasiDanBuktiDukung & empSheet (dengan proteksi LockService)
    const sh = setupBuktiDukungSheet(ss);
    const taskKey = payload.taskKey || generateTaskKey(yearNum, monthNum, dayNum, targetUsername || targetNamaPegawai, ruangan, namaTugas);
    const now = new Date();
    const supervisorName = session.namaPegawai || session.username || 'Pengawas';

    const lockCtx = acquireScriptLockSafe(15000);
    if (!lockCtx.acquired) {
      return { success: false, message: "Server sedang sibuk memproses permintaan lain. Silakan coba kembali." };
    }
    try {
      if (empSheet && rIdx >= 1 && cIdx >= 1) {
        empSheet.getRange(rIdx, cIdx).setValue(newStatus);
        sheetUpdated = true;
      }

      const values = sh.getDataRange().getValues();
      let existingRowIdx = -1;

      for (let r = 1; r < values.length; r++) {
        if (String(values[r][0] || '').trim() === taskKey) {
          existingRowIdx = r + 1;
          break;
        }
      }

      if (existingRowIdx === -1 && (targetNamaPegawai || targetUsername) && namaTugas) {
        const targetUserAlpha = getAlphaOnly(targetUsername);
        const targetNamaAlpha = getAlphaOnly(targetNamaPegawai);
        const targetTugasAlpha = getAlphaOnly(namaTugas);
        const targetRuangAlpha = getAlphaOnly(ruangan);

        for (let r = 1; r < values.length; r++) {
          const row = values[r];
          const rYear = Number(row[2] || 0);
          const rMonth = Number(row[3] || 0);
          const rDay = Number(row[5] || 0);
          const rUserVal = String(row[9] || '').trim();
          const rNamaVal = String(row[8] || '').trim();
          const rUserAlpha = getAlphaOnly(rUserVal);
          const rNamaAlpha = getAlphaOnly(rNamaVal);
          const rRuangAlpha = getAlphaOnly(String(row[10] || ''));
          const rTugas = getAlphaOnly(String(row[11] || ''));

          const isUserMatch = (
            (targetUserAlpha && (rUserAlpha === targetUserAlpha || rNamaAlpha === targetUserAlpha || isUserAliasMatch(rUserAlpha, targetUserAlpha))) ||
            (targetNamaAlpha && (rUserAlpha === targetNamaAlpha || rNamaAlpha === targetNamaAlpha || isUserAliasMatch(rNamaAlpha, targetNamaAlpha)))
          );
          const isRuangMatch = (!targetRuangAlpha || !rRuangAlpha || rRuangAlpha === targetRuangAlpha);

          if (rDay === dayNum && (!rMonth || rMonth === monthNum) && (!rYear || rYear === yearNum) && isUserMatch && isRuangMatch && rTugas === targetTugasAlpha) {
            existingRowIdx = r + 1;
            break;
          }
        }
      }

      if (existingRowIdx > 0) {
        const rowToUpdate = values[existingRowIdx - 1].slice();
        while (rowToUpdate.length < 23) rowToUpdate.push('');
        rowToUpdate[1] = now; // Timestamp
        rowToUpdate[12] = newStatus; // StatusPetugas
        if (!rowToUpdate[14] && newStatus) {
          rowToUpdate[22] = 'Diceklist oleh Pengawas (' + supervisorName + ')';
        }
        sh.getRange(existingRowIdx, 1, 1, 23).setValues([rowToUpdate.slice(0, 23)]);
      } else {
        const NAMA_BULAN = ['', 'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
        const newRow = [
          taskKey,
          now,
          yearNum,
          monthNum,
          NAMA_BULAN[monthNum] || ('Bulan_' + monthNum),
          dayNum,
          Utilities.formatDate(now, "GMT+7", "HH:mm:ss") + " WIB",
          unitKerja,
          targetNamaPegawai,
          targetUsername,
          ruangan,
          namaTugas,
          newStatus, // StatusPetugas
          false,     // StatusPengawas
          '',        // NamaPengawas
          '',        // WaktuValidasiPengawas
          false,     // AdaBuktiDukung
          '', '', '', '', '',
          'Checklist diisi oleh Pengawas (' + supervisorName + ')'
        ];
        sh.appendRow(newRow);
      }

      SpreadsheetApp.flush();
    } finally {
      releaseScriptLockSafe(lockCtx);
    }

    // Invalidate script caches
    clearScriptCacheKeys([
      "cache_spv_dash_" + monthNum + "_" + yearNum,
      "cache_rekap_terpadu_" + monthNum + "_" + yearNum,
      empSheet ? ("cache_m_" + empSheet.getName() + "_" + monthNum + "_" + yearNum) : null,
      "cache_gen_prep_" + getAlphaOnly(targetUsername || targetNamaPegawai) + "_" + monthNum + "_" + yearNum,
      "cache_gen_prep_" + getAlphaOnly(targetNamaPegawai) + "_" + monthNum + "_" + yearNum
    ]);
    resetMemoryCache();

    return {
      success: true,
      message: newStatus ? "Tugas pegawai berhasil dicentang selesai oleh Pengawas!" : "Centang tugas pegawai berhasil dibatalkan.",
      data: {
        taskKey: taskKey,
        isDone: newStatus,
        sheetUpdated: sheetUpdated,
        namaPegawai: targetNamaPegawai,
        namaTugas: namaTugas,
        dayNum: dayNum
      }
    };
  } catch (err) {
    return { success: false, message: "Gagal memperbarui status tugas pegawai: " + err.message };
  }
}

// <<<<<<<<<< END MODUL: backend/Supervisor.gs <<<<<<<<<<


// >>>>>>>>>> MODUL: backend/ApiRouter.gs >>>>>>>>>>

/**
 * ========================================================================
 * SIMPEL-KU - API ROUTER & DISPATCHER MODULE
 */

function doGet(e) {
  if (e && e.parameter && e.parameter.action) {
    return handleApiRequest(e.parameter);
  }
  return HtmlService.createHtmlOutputFromFile('Index')
    .setTitle('Sistem Monitoring Pelayanan, Keamanan & Kebersihan (SIMPEL-KU)')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

/**
 * Entry point untuk request POST API dari deployment eksternal
 */
function doPost(e) {
  var params = {};
  try {
    if (e && e.postData && e.postData.contents) {
      params = JSON.parse(e.postData.contents);
    } else if (e && e.parameter) {
      params = e.parameter;
    }
  } catch (err) {
    params = (e && e.parameter) || {};
  }
  return handleApiRequest(params);
}

/**
 * Handler pemrosesan API untuk integrasi deployment standalone / eksternal
 */
function handleApiRequest(params) {
  var result = { success: false, message: 'Invalid action' };
  var action = params.action;
  try {
    if (action === 'login') {
      result = login(params.username, params.password);
    } else if (action === 'logout') {
      result = logout(params.token);
    } else if (action === 'getDashboardData') {
      result = getDashboardData(params.token, params.bulan, params.tahun);
    } else if (action === 'getSupervisorDashboardData') {
      result = getSupervisorDashboardData(params.token, params.bulan, params.tahun);
    } else if (action === 'getMonitoringData') {
      result = getMonitoringData(
        params.token,
        params.jenis,
        params.bulan,
        params.tahun,
        params.filterRuangan || 'SEMUA',
        params.filterStatus || 'SEMUA'
      );
    } else if (action === 'getIntegratedMonitoringData') {
      result = getIntegratedMonitoringData(
        params.token,
        params.bulan,
        params.tahun,
        params.filterUnit || 'SEMUA',
        params.filterPegawai || 'SEMUA',
        params.filterRuangan || 'SEMUA',
        params.filterStatus || 'SEMUA'
      );
    } else if (action === 'updateMonitoringStatus') {
      result = updateMonitoringStatus(
        params.token,
        params.rowIndex || params.sheetRowIndex,
        params.colIndex,
        params.newStatus,
        params.dayNum,
        params.monthNum || params.bulan,
        params.yearNum || params.tahun,
        params.targetSheetName
      );
    } else if (action === 'getRekapMonitoring') {
      result = getRekapMonitoring(params.token, params.bulan, params.tahun);
    } else if (action === 'getIntegratedRekapMonitoring') {
      result = getIntegratedRekapMonitoring(params.token, params.bulan, params.tahun);
    } else if (action === 'getEmployeeDetailProgress') {
      result = getEmployeeDetailProgress(
        params.token,
        params.employeeIdentifier || params.namaPegawai || params.username || params.employeeName,
        params.bulan,
        params.tahun
      );
    } else if (action === 'getJadwalKeamanan') {
      result = getJadwalKeamanan(params.token, params.bulan, params.tahun);
    } else if (action === 'getJadwalPiketSecurityMatrix') {
      result = getJadwalPiketSecurityMatrix(params.token, params.bulan, params.tahun);
    } else if (action === 'updateSecurityShift') {
      result = updateSecurityShift(
        params.token,
        params.namaPegawai || params.nama || params.employeeNameOrId || params.employeeIdentifier,
        params.tanggal || params.dayNum,
        params.shiftBaru || params.newShift,
        params.bulan,
        params.tahun
      );
    } else if (action === 'swapSecurityShift') {
      const p1 = params.petugas1 ? (params.petugas1.namaPegawai || params.petugas1.nama) : (params.pegawai1 || params.nama1 || params.emp1Name);
      const t1 = params.petugas1 ? params.petugas1.tanggal : (params.tanggal1 || params.tanggal || params.dayNum);
      const p2 = params.petugas2 ? (params.petugas2.namaPegawai || params.petugas2.nama) : (params.pegawai2 || params.nama2 || params.emp2Name);
      const t2 = params.petugas2 ? params.petugas2.tanggal : (params.tanggal2 || params.tanggal || params.dayNum);
      result = swapSecurityShift(
        params.token,
        p1,
        p2,
        t1,
        t2,
        params.bulan,
        params.tahun
      );
    } else if (action === 'getExportLaporanData') {
      result = getExportLaporanData(params.token, params.tipe, params.bulan, params.tahun, params.username || params.targetUsername, params.includeGeneratedStatus);
    } else if (action === 'getSavedGeneratedDocuments') {
      result = getSavedGeneratedDocuments(params.token, params.targetUsername || params.username, params.bulan, params.tahun);
    } else if (action === 'generateDokumenPerKegiatan') {
      result = generateDokumenPerKegiatan(params.token, params.targetUsername || params.username, params.bulan, params.tahun, params.startIndex, params.batchSize, params.forceRegen);
    } else if (action === 'generateKipappDanPdf') {
      result = generateKipappDanPdf(params.token, params.targetUsername || params.username, params.bulan, params.tahun, params.startIndex, params.batchSize, params.forceRegen);
    } else if (action === 'uploadBuktiDukung') {
      result = uploadBuktiDukungFoto(params.token, params);
    } else if (action === 'updateSupervisorChecklist') {
      result = updateSupervisorChecklist(params.token, params);
    } else if (action === 'supervisorToggleStaffTaskCheck') {
      result = supervisorToggleStaffTaskCheck(params.token, params);
    } else if (action === 'getBuktiDukungData') {
      result = getBuktiDukungData(params.token, params.bulan, params.tahun, params.unit, params.namaPegawai);
    } else if (action === 'getInspeksiMutuData') {
      result = getInspeksiMutuData(params.token, params.bulan, params.tahun, params.unit);
    } else if (action === 'saveInspeksiMutu') {
      result = saveInspeksiMutu(params.token, params);
    } else if (action === 'changeCredentials') {
      result = changeCredentials(params.token, params.oldPassword, params.newUsername, params.newPassword);
    } else if (action === 'setupAllUsers') {
      var setupSess = getSessionUser(params.token);
      if (!setupSess || String(setupSess.role || '').toLowerCase() !== 'admin') {
        result = { success: false, message: 'Akses ditolak. Hanya Admin yang dapat melakukan sinkronisasi akun.' };
      } else {
        result = { success: true, message: setupAllUsers() };
      }
    } else if (action === 'getAvailableYears') {
      result = getAvailableYears(params.token);
    } else if (action === 'getTahunKegiatanOverview') {
      result = getTahunKegiatanOverview(params.token);
    } else if (action === 'createAndCloneTahunKegiatan') {
      result = createAndCloneTahunKegiatan(params.token, params);
    } else if (action === 'updateTahunKegiatanConfig') {
      result = updateTahunKegiatanConfig(params.token, params);
    } else if (action === 'deleteTahunKegiatan') {
      result = deleteTahunKegiatan(params.token, params);
    } else if (action === 'getYearTemplateConfig') {
      result = getYearTemplateConfig(params.token, params.tahun || params.year, params.username || params.employeeUsername);
    } else if (action === 'saveYearTemplateConfig') {
      result = saveYearTemplateConfig(params.token, params);
    } else if (action === 'cloneSingleEmployeeSheet') {
      result = cloneSingleEmployeeSheet(params.token, params);
    } else if (action === 'getHariLiburList') {
      result = getHariLiburList(params.token, params.tahun || params.year);
    } else if (action === 'saveHariLiburItem') {
      result = saveHariLiburItem(params.token, params);
    } else if (action === 'deleteHariLiburItem') {
      result = deleteHariLiburItem(params.token, params);
    } else if (action === 'seedHariLibur2027') {
      result = seedHariLibur2027(params.token);
    } else if (action === 'formatAndSyncYearSheets') {
      result = formatAndSyncYearSheets(params.token, params);
    } else if (action === 'getEmployeeScheduleGridAdmin') {
      result = getEmployeeScheduleGridAdmin(params.token, params.tahun || params.year, params.bulan || params.month, params.username);
    } else if (action === 'saveEmployeeScheduleGridAdmin') {
      result = saveEmployeeScheduleGridAdmin(params.token, params);
    } else if (action === 'bulkUpdateSecurityShifts') {
      result = bulkUpdateSecurityShifts(params.token, params);
    } else if (action === 'syncSecurityOfficersToJadwal') {
      result = syncSecurityOfficersToJadwal(params.token, params.bulan, params.tahun);
    } else if (action === 'saveStaffEmployee') {
      result = saveStaffEmployee(params.token, params);
    } else if (action === 'deleteStaffEmployee') {
      result = deleteStaffEmployee(params.token, params);
    } else if (action === 'testGoogleDriveAccess') {
      var driveSess = getSessionUser(params.token);
      if (!driveSess || !isManagerSession(driveSess)) {
        result = { success: false, message: 'Akses ditolak. Hanya Admin atau Pengawas yang dapat menguji akses Google Drive.' };
      } else {
        result = { success: true, data: testGoogleDriveAccess() };
      }
    } else {
      result = { success: false, message: 'Aksi "' + action + '" tidak dikenali.' };
    }
  } catch (e) {
    result = { success: false, message: 'Server error: ' + e.message };
  }

  return ContentService.createTextOutput(JSON.stringify(result))
    .setMimeType(ContentService.MimeType.JSON);
}

function include(filename) {
  return HtmlService.createHtmlOutputFromFile(filename).getContent();
}

// <<<<<<<<<< END MODUL: backend/ApiRouter.gs <<<<<<<<<<
