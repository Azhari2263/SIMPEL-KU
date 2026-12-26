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

