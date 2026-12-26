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

