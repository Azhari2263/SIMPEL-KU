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
