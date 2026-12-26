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
