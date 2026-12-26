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
