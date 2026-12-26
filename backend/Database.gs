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
