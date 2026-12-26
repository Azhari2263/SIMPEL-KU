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

