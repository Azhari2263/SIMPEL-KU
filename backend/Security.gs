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
