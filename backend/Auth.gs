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
