/**
 * ========================================================================
 * SIMPEL-KU - INTEGRATED MONITORING CONTROLLER (SUPERVISOR / ADMIN)
 * ========================================================================
 */

let adminMonitoringRenderLimit = 150;

async function loadIntegratedMonitoringData(forceRefresh = false) {
      const bulan = document.getElementById('globalMonthSelect').value;
      const tahun = document.getElementById('globalYearSelect').value;
      const cacheKey = `${bulan}_${tahun}`;

      if (!forceRefresh && window._managerDataCache.monitoring[cacheKey]) {
        cachedIntegratedMonitoringData = window._managerDataCache.monitoring[cacheKey];
        populateAdminFilterDropdowns(cachedIntegratedMonitoringData);
        renderAdminPeriodSubNav();
        renderIntegratedMonitoringUI();
        return;
      }

      showLoader(true);
      try {
        const res = await callBackend('getIntegratedMonitoringData', {
          token: sessionToken,
          bulan,
          tahun,
          filterUnit: 'SEMUA',
          filterPegawai: 'SEMUA',
          filterRuangan: 'SEMUA',
          filterStatus: 'SEMUA'
        });
        showLoader(false);
        if (res && res.success) {
          window._managerDataCache.monitoring[cacheKey] = res.data;
          cachedIntegratedMonitoringData = res.data;

          if (res.data.activeDays && res.data.activeDays.length > 0) {
            const now = new Date();
            const curBulan = Number(bulan);
            const curTahun = Number(tahun);
            if (now.getMonth() + 1 === curBulan && now.getFullYear() === curTahun) {
              if (res.data.activeDays.includes(now.getDate())) {
                adminMonitoringCurrentDay = now.getDate();
              } else {
                adminMonitoringCurrentDay = res.data.activeDays[0];
              }
            } else if (!res.data.activeDays.includes(adminMonitoringCurrentDay)) {
              adminMonitoringCurrentDay = res.data.activeDays[0];
            }
          }

          populateAdminFilterDropdowns(res.data);
          renderAdminPeriodSubNav();
          renderIntegratedMonitoringUI();
        } else {
          handleApiError(res);
        }
      } catch (err) {
        showLoader(false);
        showToast('Gagal memuat data monitoring terpadu: ' + err.message, 'error');
      }
    }

function populateAdminFilterDropdowns(data) {
  if (!data) return;
  const unitSelect = document.getElementById('adminFilterUnit');
  const pegSelect = document.getElementById('adminFilterPegawai');

  if (pegSelect && data.daftarPegawai) {
    const cur = pegSelect.value;
    const currentUnit = unitSelect?.value || 'SEMUA';
    let filteredPeg = data.daftarPegawai;
    if (currentUnit !== 'SEMUA') {
      filteredPeg = filteredPeg.filter(p => p.unit === currentUnit);
    }

    pegSelect.innerHTML = '<option value="SEMUA">Semua Pegawai</option>' +
      filteredPeg.map(p => `<option value="${escapeHtml(p.username)}" ${p.username === cur ? 'selected' : ''}>${escapeHtml(p.namaPegawai)} (${p.unit})</option>`).join('');
  }

  populateRuanganFilterDropdown(data);
}

function populateRuanganFilterDropdown(data) {
  data = data || cachedIntegratedMonitoringData;
  if (!data) return;
  const unitSelect = document.getElementById('adminFilterUnit');
  const pegSelect = document.getElementById('adminFilterPegawai');
  const rSelect = document.getElementById('adminFilterRuangan');
  if (!rSelect) return;

  const currentUnit = unitSelect?.value || 'SEMUA';
  const curPeg = pegSelect?.value || 'SEMUA';
  const curRuang = rSelect.value || 'SEMUA';

  const items = data.items || [];
  const ruanganSet = new Set();

  items.forEach(it => {
    if (currentUnit !== 'SEMUA' && it.unit !== currentUnit) return;
    if (curPeg !== 'SEMUA' && it.pegawai !== curPeg && it.username !== curPeg) return;
    if (it.ruangan && it.ruangan.trim()) {
      ruanganSet.add(it.ruangan.trim());
    }
  });

  if (ruanganSet.size === 0 && data.daftarRuangan) {
    data.daftarRuangan.forEach(r => {
      if (r && r.trim()) ruanganSet.add(r.trim());
    });
  }

  const sortedRuangan = Array.from(ruanganSet).sort();
  let rHtml = '<option value="SEMUA">Semua Ruangan / Pos</option>';
  sortedRuangan.forEach(r => {
    const isSel = (r === curRuang);
    rHtml += `<option value="${escapeHtml(r)}" ${isSel ? 'selected' : ''}>${escapeHtml(r)}</option>`;
  });
  rSelect.innerHTML = rHtml;
}

function onAdminFilterUnitChange() {
  if (cachedIntegratedMonitoringData) {
    const pegSelect = document.getElementById('adminFilterPegawai');
    if (pegSelect) pegSelect.value = 'SEMUA';
    const rSelect = document.getElementById('adminFilterRuangan');
    if (rSelect) rSelect.value = 'SEMUA';

    populateAdminFilterDropdowns(cachedIntegratedMonitoringData);
  }
  filterAdminMonitoringRealtime();
}

function onAdminFilterPegawaiChange() {
  if (cachedIntegratedMonitoringData) {
    const rSelect = document.getElementById('adminFilterRuangan');
    if (rSelect) rSelect.value = 'SEMUA';

    populateRuanganFilterDropdown(cachedIntegratedMonitoringData);
  }
  filterAdminMonitoringRealtime();
}

function filterAdminMonitoringRealtime() {
  adminMonitoringRenderLimit = 150;
  renderIntegratedMonitoringUI();
}

const debouncedFilterAdminMonitoring = (typeof debounce === 'function')
  ? debounce(() => filterAdminMonitoringRealtime(), 180)
  : filterAdminMonitoringRealtime;

function showMoreAdminMonitoringRows(showAll = false) {
  if (showAll && window._currentFilteredSupervisorItems) {
    adminMonitoringRenderLimit = window._currentFilteredSupervisorItems.length;
  } else {
    adminMonitoringRenderLimit += 150;
  }
  renderIntegratedMonitoringUI();
}

function changeAdminMonitoringPeriod(p) {
      adminMonitoringCurrentPeriod = p;
      adminMonitoringRenderLimit = 150;
      renderAdminPeriodSubNav();
      renderIntegratedMonitoringUI();
    }

function renderAdminPeriodSubNav() {
      const container = document.getElementById('adminPeriodSubNavContainer');
      if (!container) return;

      if (adminMonitoringCurrentPeriod === 'bulanan') {
        container.innerHTML = '<span class="text-xs text-slate-500 font-medium">Menampilkan seluruh data checklist pada bulan terpilih.</span>';
        return;
      }

      if (adminMonitoringCurrentPeriod === 'harian') {
        const days = (cachedIntegratedMonitoringData && cachedIntegratedMonitoringData.activeDays && cachedIntegratedMonitoringData.activeDays.length)
          ? cachedIntegratedMonitoringData.activeDays
          : Array.from({ length: 31 }, (_, i) => i + 1);

        container.innerHTML = `
          <div class="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-thin">
            <span class="text-xs font-bold text-slate-600 mr-1 whitespace-nowrap">Pilih Hari:</span>
            ${days.map(d => {
              const isSel = (d === adminMonitoringCurrentDay);
              return `<button onclick="setAdminMonitoringDay(${d})" class="px-2.5 py-1 rounded-lg text-xs font-semibold transition ${isSel ? 'bg-teal-600 text-white shadow-sm' : 'bg-slate-100 hover:bg-slate-200 text-slate-700'}">Tgl ${d}</button>`;
            }).join('')}
          </div>
        `;
        return;
      }

      if (adminMonitoringCurrentPeriod === 'mingguan') {
        container.innerHTML = `
          <div class="flex items-center gap-2">
            <span class="text-xs font-bold text-slate-600 mr-1">Pilih Minggu:</span>
            ${[1, 2, 3, 4, 5].map(w => {
              const isSel = (w === adminMonitoringCurrentWeek);
              return `<button onclick="setAdminMonitoringWeek(${w})" class="px-3 py-1 rounded-lg text-xs font-semibold transition ${isSel ? 'bg-teal-600 text-white shadow-sm' : 'bg-slate-100 hover:bg-slate-200 text-slate-700'}">Minggu ke-${w}</button>`;
            }).join('')}
          </div>
        `;
      }
    }

function setAdminMonitoringDay(d) {
      adminMonitoringCurrentDay = d;
      renderAdminPeriodSubNav();
      renderIntegratedMonitoringUI();
    }

function setAdminMonitoringWeek(w) {
      adminMonitoringCurrentWeek = w;
      renderAdminPeriodSubNav();
      renderIntegratedMonitoringUI();
    }

function renderIntegratedMonitoringUI() {
      const tbody = document.getElementById('adminMonitoringTableBody');
      const countBadge = document.getElementById('adminMonitoringCountBadge');
      if (!tbody) return;

      if (!cachedIntegratedMonitoringData || !cachedIntegratedMonitoringData.items || !cachedIntegratedMonitoringData.items.length) {
        tbody.innerHTML = '<tr><td colspan="7" class="py-8 text-center text-slate-400">Tidak ada data checklist ditemukan.</td></tr>';
        if (countBadge) countBadge.innerText = '0 Item';
        return;
      }

      const items = cachedIntegratedMonitoringData.items;
      const unitFilter = document.getElementById('adminFilterUnit')?.value || 'SEMUA';
      const pegFilter = document.getElementById('adminFilterPegawai')?.value || 'SEMUA';
      const rFilter = document.getElementById('adminFilterRuangan')?.value || 'SEMUA';
      const stFilter = document.getElementById('adminFilterStatus')?.value || 'SEMUA';
      const searchQ = (document.getElementById('searchAdminMonitoring')?.value || '').toLowerCase().trim();

      let filtered = items.filter(it => {
        // Unit Filter
        if (unitFilter !== 'SEMUA' && it.unit !== unitFilter) return false;
        // Pegawai Filter
        if (pegFilter !== 'SEMUA' && it.pegawai !== pegFilter && it.username !== pegFilter) return false;
        // Ruangan Filter
        if (rFilter !== 'SEMUA' && it.ruangan !== rFilter) return false;
        // Status Filter
        if (stFilter === 'SELESAI' && !it.isDone) return false;
        if (stFilter === 'BELUM' && it.isDone) return false;
        if ((stFilter === 'VALID' || stFilter === 'TERVALIDASI') && it.statusPengawas !== true) return false;
        if ((stFilter === 'BELUM_VALID' || stFilter === 'BELUM_TERVALIDASI') && it.statusPengawas === true) return false;
        if (stFilter === 'ADA_BUKTI' && it.adaBukti !== true) return false;
        if (stFilter === 'TANPA_BUKTI' && it.adaBukti === true) return false;
        // Period Filter
        if (adminMonitoringCurrentPeriod === 'harian' && it.dayNum !== adminMonitoringCurrentDay) return false;
        if (adminMonitoringCurrentPeriod === 'mingguan' && it.weekNum !== adminMonitoringCurrentWeek) return false;
        // Real-time Search Query
        if (searchQ) {
          const combined = `${it.item || ''} ${it.pegawai || ''} ${it.ruangan || ''} ${it.unit || ''} ${it.shift || ''} ${it.namaShift || ''}`.toLowerCase();
          if (!combined.includes(searchQ)) return false;
        }
        return true;
      });

      const subTitleEl = document.getElementById('adminMonitoringSubtitle');
      if (subTitleEl) {
        if (adminMonitoringCurrentPeriod === 'harian') {
          subTitleEl.innerText = `Menampilkan tugas checklist yang harus dikerjakan pada tanggal ${adminMonitoringCurrentDay} (sesuai shift & jadwal harian)`;
        } else if (adminMonitoringCurrentPeriod === 'mingguan') {
          subTitleEl.innerText = `Menampilkan tugas checklist pada Minggu ke-${adminMonitoringCurrentWeek} (sesuai shift & jadwal tugas)`;
        } else {
          subTitleEl.innerText = 'Menampilkan seluruh tugas checklist sesuai shift & jadwal operasional';
        }
      }

      if (countBadge) countBadge.innerText = `${filtered.length} Item Checklist`;

      window._currentFilteredSupervisorItems = filtered;

      if (!filtered.length) {
        tbody.innerHTML = '<tr><td colspan="9" class="py-8 text-center text-slate-400 font-medium">Tidak ada data checklist yang cocok dengan kriteria pencarian / filter.</td></tr>';
        return;
      }

      const visibleItems = filtered.slice(0, adminMonitoringRenderLimit);
      const remainingCount = filtered.length - visibleItems.length;

      let rowsHtml = visibleItems.map((it, idx) => {
        const isDone = it.isDone;
        const isPengawasValid = (it.statusPengawas === true);
        const hasEvidence = (it.adaBukti === true);

        return `
          <tr class="hover:bg-slate-50 transition border-t border-slate-100">
            <td class="py-3 px-3 font-semibold text-slate-400">${idx + 1}</td>
            <td class="py-3 px-3 font-semibold text-slate-700">
              <span class="inline-flex items-center gap-1.5 flex-wrap">
                <span>${escapeHtml(it.unit || '-')}</span>
                ${it.shift ? `<span class="text-[10px] font-bold px-1.5 py-0.5 rounded-full ${it.shift === 'P' ? 'bg-blue-100 text-blue-700 border border-blue-200' : it.shift === 'S' ? 'bg-amber-100 text-amber-700 border border-amber-200' : it.shift === 'M' ? 'bg-indigo-100 text-indigo-700 border border-indigo-200' : 'bg-slate-100 text-slate-600'}">Shift ${escapeHtml(it.namaShift || it.shift)}</span>` : ''}
              </span>
            </td>
            <td class="py-3 px-3 font-bold text-slate-800">${escapeHtml(it.pegawai || '-')}</td>
            <td class="py-3 px-3 text-slate-600">${escapeHtml(it.ruangan || '-')}</td>
            <td class="py-3 px-4 text-slate-800 font-medium">${escapeHtml(it.item || '-')}</td>
            
            <!-- Kolom Status Petugas (Interaktif: Pengawas Dapat Mencetak Centang Selesai Jika Pegawai Belum Centang) -->
            <td class="py-3 px-3 text-center">
              ${isDone ? `
                <div class="flex flex-col items-center gap-1">
                  <span class="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
                    <i class="fa-solid fa-circle-check text-emerald-600"></i>
                    <span>Selesai</span>
                  </span>
                  <button onclick="toggleStaffTaskCheckFromSupervisor(${idx}, false)" title="Batalkan checklist tugas pegawai ini" class="text-[10px] text-slate-400 hover:text-rose-600 font-medium transition-colors cursor-pointer">
                    Batal Centang
                  </button>
                </div>
              ` : `
                <div class="flex flex-col items-center gap-1">
                  <button onclick="toggleStaffTaskCheckFromSupervisor(${idx}, true)" title="Pengawas mencentang tugas pegawai ini yang belum diceklist pegawai" class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-xs font-bold bg-blue-600 hover:bg-emerald-600 text-white shadow-xs transition-all cursor-pointer active:scale-95">
                    <i class="fa-solid fa-check text-xs"></i>
                    <span>Centang Selesai</span>
                  </button>
                  <span class="text-[10px] text-rose-500 font-semibold">Belum Diceklist</span>
                </div>
              `}
            </td>

            <!-- Kolom Bukti Dukung Foto -->
            <td class="py-3 px-3 text-center">
              ${hasEvidence ? `
                <button onclick="openBuktiPhotoViewerFromRow(${idx})" title="Lihat Bukti Foto" class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-xs font-bold bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 shadow-2xs transition cursor-pointer active:scale-95">
                  <i class="fa-solid fa-camera text-emerald-600"></i>
                  <span>Tersedia</span>
                </button>
              ` : `
                <span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[11px] font-medium bg-slate-100 text-slate-400 border border-slate-200/60">
                  <i class="fa-solid fa-minus text-[9px]"></i>
                  <span>Belum Ada</span>
                </span>
              `}
            </td>

            <!-- Kolom Validasi Pengawas (Interactive Checklist & Uncheck) -->
            <td class="py-3 px-3 text-center">
              ${isPengawasValid ? `
                <div class="flex flex-col items-center">
                  <button onclick="toggleSupervisorValidationFromRow(${idx}, false)" title="Klik untuk membatalkan checklist validasi pengawas (Uncheck)" class="group inline-flex items-center gap-1.5 px-3 py-1 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-rose-600 text-white shadow-xs transition-all cursor-pointer active:scale-95">
                    <i class="fa-solid fa-check group-hover:hidden text-xs"></i>
                    <i class="fa-solid fa-xmark hidden group-hover:inline text-xs"></i>
                    <span class="group-hover:hidden">Tervalidasi</span>
                    <span class="hidden group-hover:inline">Batalkan</span>
                  </button>
                  <span class="text-[10px] text-slate-500 mt-1 max-w-[130px] truncate text-center" title="Divalidasi oleh ${escapeHtml(it.namaPengawas || 'Pengawas')} (${escapeHtml(it.waktuValidasi || '')})">
                    ${escapeHtml(it.namaPengawas ? 'Oleh ' + it.namaPengawas : 'Tervalidasi')}
                  </span>
                </div>
              ` : `
                <div class="flex flex-col items-center">
                  <button onclick="toggleSupervisorValidationFromRow(${idx}, true)" title="Berikan checklist validasi terhadap tugas ini" class="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl text-xs font-bold bg-teal-600 hover:bg-teal-700 text-white shadow-xs transition-all cursor-pointer active:scale-95">
                    <i class="fa-solid fa-clipboard-check text-xs"></i>
                    <span>Validasi</span>
                  </button>
                  <span class="text-[10px] text-slate-400 mt-1">Belum Valid</span>
                </div>
              `}
            </td>

            <td class="py-3 px-3 text-slate-400 font-mono text-[11px] text-right">
              ${escapeHtml(it.waktuValidasi || it.updatedAt || '-')}
            </td>
          </tr>
        `;
      }).join('');

      if (remainingCount > 0) {
        rowsHtml += `
          <tr class="bg-slate-50/90 border-t border-slate-200">
            <td colspan="9" class="py-3.5 px-4 text-center">
              <div class="flex flex-wrap items-center justify-center gap-2.5 text-xs">
                <span class="text-slate-500 font-medium">Menampilkan <strong>${visibleItems.length}</strong> dari <strong>${filtered.length}</strong> item checklist</span>
                <button type="button" onclick="showMoreAdminMonitoringRows(false)" class="px-3.5 py-1.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold shadow-xs transition cursor-pointer">
                  <i class="fa-solid fa-angles-down mr-1"></i>Tampilkan +${Math.min(150, remainingCount)} Item Berikutnya
                </button>
                <button type="button" onclick="showMoreAdminMonitoringRows(true)" class="px-3 py-1.5 rounded-xl bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 font-semibold transition cursor-pointer">
                  Tampilkan Semua (${filtered.length})
                </button>
              </div>
            </td>
          </tr>
        `;
      }

      tbody.innerHTML = rowsHtml;
    }

    /**
     * Pengawas mencentang / membatalkan tugas pegawai yang belum diceklist pegawai
     */
    async function toggleStaffTaskCheckFromSupervisor(idx, newStatus) {
      const list = window._currentFilteredSupervisorItems || [];
      const it = list[idx];
      if (!it) return;

      const bulan = document.getElementById('globalMonthSelect').value;
      const tahun = document.getElementById('globalYearSelect').value;

      // Optimistic update
      const oldDone = it.isDone;
      it.isDone = newStatus;
      it.updatedAt = newStatus ? `${tahun}-${String(bulan).padStart(2, '0')}-${String(it.dayNum).padStart(2, '0')} (Diceklist Pengawas)` : '-';
      renderIntegratedMonitoringUI();

      showToast(newStatus ? 'Mencatat checklist tugas pegawai...' : 'Membatalkan centang tugas pegawai...', 'info');

      try {
        const res = await callBackend('supervisorToggleStaffTaskCheck', {
          token: sessionToken,
          taskKey: it.taskKey,
          sheetRowIndex: it.sheetRowIndex,
          colIndex: it.colIndex,
          targetSheetName: it.targetSheetName,
          namaPegawai: it.pegawai || it.namaPegawai,
          username: it.username,
          unit: it.unit,
          ruangan: it.ruangan,
          namaTugas: it.item,
          dayNum: it.dayNum,
          bulan: bulan,
          tahun: tahun,
          newStatus: newStatus
        });

        if (res && res.success) {
          showToast(res.message || (newStatus ? 'Tugas pegawai berhasil dicentang selesai oleh Pengawas!' : 'Centang tugas dibatalkan.'), 'success');
          if (res.data && res.data.taskKey) {
            it.taskKey = res.data.taskKey;
          }
          if (window._managerDataCache) {
            window._managerDataCache.dashboard = {};
            window._managerDataCache.rekap = {};
          }
          renderIntegratedMonitoringUI();
        } else {
          it.isDone = oldDone;
          renderIntegratedMonitoringUI();
          showToast((res && res.message) ? res.message : 'Gagal memperbarui status tugas pegawai.', 'error');
        }
      } catch (err) {
        it.isDone = oldDone;
        renderIntegratedMonitoringUI();
        showToast('Kesalahan server: ' + err.message, 'error');
      }
    }

    async function toggleSupervisorValidationFromRow(idx, newStatus) {
      const list = window._currentFilteredSupervisorItems || [];
      const it = list[idx];
      if (!it) return;

      const bulan = document.getElementById('globalMonthSelect').value;
      const tahun = document.getElementById('globalYearSelect').value;

      // Optimistic update
      it.statusPengawas = newStatus;
      it.namaPengawas = newStatus ? (currentUser?.namaPegawai || currentUser?.username || 'Pengawas') : '';
      it.waktuValidasi = newStatus ? (new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) + ' WIB') : '';

      // Jika memvalidasi tugas yang belum selesai, otomatis centang selesai tugas pegawai juga!
      const alsoCheckStaff = (!it.isDone && newStatus);
      if (alsoCheckStaff) {
        it.isDone = true;
      }

      renderIntegratedMonitoringUI();

      showToast(newStatus ? (alsoCheckStaff ? 'Memvalidasi & mencentang tugas pegawai...' : 'Memvalidasi tugas...') : 'Membatalkan checklist validasi...', 'info');

      try {
        const res = await callBackend('updateSupervisorChecklist', {
          token: sessionToken,
          taskKey: it.taskKey,
          sheetRowIndex: it.sheetRowIndex,
          colIndex: it.colIndex,
          targetSheetName: it.targetSheetName,
          namaPegawai: it.pegawai || it.namaPegawai,
          username: it.username,
          unit: it.unit,
          ruangan: it.ruangan,
          namaTugas: it.item,
          tanggal: it.dayNum,
          bulan: bulan,
          tahun: tahun,
          newStatus: newStatus,
          statusPetugas: it.isDone,
          alsoCheckStaff: alsoCheckStaff
        });

        if (res && res.success) {
          showToast(res.message || (newStatus ? 'Tugas berhasil divalidasi!' : 'Validasi pengawas dibatalkan!'), 'success');
          if (res.data) {
            it.taskKey = res.data.taskKey || it.taskKey;
            it.statusPengawas = res.data.statusPengawas;
            it.namaPengawas = res.data.namaPengawas;
            it.waktuValidasi = res.data.waktuValidasiPengawas;
          }
          if (window._managerDataCache) {
            window._managerDataCache.dashboard = {};
            window._managerDataCache.rekap = {};
          }
          renderIntegratedMonitoringUI();
        } else {
          it.statusPengawas = !newStatus;
          if (alsoCheckStaff) it.isDone = false;
          renderIntegratedMonitoringUI();
          showToast((res && res.message) ? res.message : 'Gagal memperbarui validasi pengawas.', 'error');
        }
      } catch (err) {
        it.statusPengawas = !newStatus;
        if (alsoCheckStaff) it.isDone = false;
        renderIntegratedMonitoringUI();
        showToast('Kesalahan server: ' + err.message, 'error');
      }
    }

    function openBuktiPhotoViewerFromRow(idx) {
      const list = window._currentFilteredSupervisorItems || [];
      const it = list[idx];
      if (!it) return;
      openViewBuktiModal({
        namaTugas: it.item,
        ruangan: it.ruangan,
        namaPegawai: it.pegawai || it.namaPegawai,
        unit: it.unit,
        tanggal: it.dayNum,
        bulan: document.getElementById('globalMonthSelect').value,
        tahun: document.getElementById('globalYearSelect').value,
        waktu: it.waktuPelaksanaan || it.updatedAt,
        koordinat: it.koordinat,
        lokasi: it.lokasi,
        fileId: it.fileId,
        fileUrl: it.fileUrl,
        fileName: it.fileName,
        statusPengawas: it.statusPengawas,
        namaPengawas: it.namaPengawas,
        waktuValidasi: it.waktuValidasi,
        statusPetugas: it.isDone
      });
    }

/**
     * ========================================================================
     * 3. REKAPITULASI TERPADU & TREN (ANTI-NAN & FAST)
     * ========================================================================
     */
    async function loadIntegratedRekapData(forceRefresh = false) {
      const bulan = document.getElementById('globalMonthSelect').value;
      const tahun = document.getElementById('globalYearSelect').value;
      const cacheKey = `${bulan}_${tahun}`;

      if (!forceRefresh && window._managerDataCache && window._managerDataCache.rekap && window._managerDataCache.rekap[cacheKey]) {
        const d = window._managerDataCache.rekap[cacheKey];
        renderRekapTable(d.rekapRuangan);
        try {
          renderRekapCharts(d);
        } catch (chartErr) {
          console.warn('Chart render warning:', chartErr);
        }
        return;
      }

      showLoader(true);
      try {
        const res = await callBackend('getIntegratedRekapMonitoring', { token: sessionToken, bulan, tahun });
        showLoader(false);
        if (res && res.success) {
          if (window._managerDataCache && window._managerDataCache.rekap) {
            window._managerDataCache.rekap[cacheKey] = res.data;
          }
          renderRekapTable(res.data.rekapRuangan);
          try {
            renderRekapCharts(res.data);
          } catch (chartErr) {
            console.warn('Chart render warning:', chartErr);
          }
        } else {
          handleApiError(res);
        }
      } catch (err) {
        showLoader(false);
        showToast('Gagal memuat rekap: ' + err.message, 'error');
      }
    }

    /**
     * ========================================================================
     * 4. PENGATURAN SHIFT SECURITY & MATRIKS JADWAL (OPTIMIZED)
     * ========================================================================
     */
    // cachedSecurityMatrix declared globally
    let secActiveOfficerIdx = 0;
    let secActiveDayNum = new Date().getDate();
    let secPendingShiftChoice = 'P';

    /**
     * ========================================================================
     * 5. FITUR EXPORT LAPORAN (EXCEL & CETAK/PDF DENGAN LIVE PREVIEW)
     * ========================================================================
     */
    let _lastExportReportData = null;
    let _currentGeneratedStatus = null;
    let _exportPreviewReqCounter = 0;

    function openExportModal(defaultEmpUsername = null) {
      const curMonth = document.getElementById('globalMonthSelect')?.value || (new Date().getMonth() + 1);
      const curYear = document.getElementById('globalYearSelect')?.value || new Date().getFullYear();

      const mSel = document.getElementById('exportMonthSelect');
      const ySel = document.getElementById('exportYearSelect');
      if (mSel) mSel.value = curMonth;
      if (ySel) ySel.value = curYear;

      const role = (currentUser?.role || '').toLowerCase();
      const isManager = role.includes('admin') || role.includes('supervisor') || role.includes('kabag') || role.includes('umum');

      const scopeWrapper = document.getElementById('exportScopeWrapper');
      const empWrapper = document.getElementById('exportEmployeeSelectWrapper');
      const radioSemua = document.getElementById('radioScopeSemua');
      const radioIndividu = document.getElementById('radioScopeIndividu');

      if (!isManager) {
        if (scopeWrapper) scopeWrapper.classList.add('hidden');
        if (empWrapper) empWrapper.classList.add('hidden');
        if (radioIndividu) radioIndividu.checked = true;
      } else {
        if (scopeWrapper) scopeWrapper.classList.remove('hidden');
        populateExportEmployeeSelect(defaultEmpUsername);

        if (defaultEmpUsername) {
          if (radioIndividu) radioIndividu.checked = true;
          if (empWrapper) empWrapper.classList.remove('hidden');
          const empSel = document.getElementById('exportEmployeeSelect');
          if (empSel) empSel.value = defaultEmpUsername;
        } else {
          if (radioSemua) radioSemua.checked = true;
          if (empWrapper) empWrapper.classList.add('hidden');
        }
      }

      if (typeof resetSavedDocsUiState === 'function') {
        resetSavedDocsUiState();
      } else {
        const resArea = document.getElementById('rekapKegiatanResultArea');
        if (resArea) resArea.classList.add('hidden');
        const btnKipapp = document.getElementById('btnBuatKipapp');
        if (btnKipapp) btnKipapp.classList.add('hidden');
      }
      openModal('modalExportLaporan');
      // Trigger live preview begitu modal terbuka
      setTimeout(() => {
        triggerLiveExportPreview();
      }, 50);
    }

    function onExportScopeChange() {
      const scope = document.querySelector('input[name="exportScope"]:checked')?.value || 'semua';
      const empWrapper = document.getElementById('exportEmployeeSelectWrapper');
      if (empWrapper) {
        if (scope === 'individu') {
          empWrapper.classList.remove('hidden');
          populateExportEmployeeSelect();
        } else {
          empWrapper.classList.add('hidden');
        }
      }
      triggerLiveExportPreview();
    }

    function populateExportEmployeeSelect(selectedUsername = null) {
      const sel = document.getElementById('exportEmployeeSelect');
      if (!sel) return;

      const userMap = new Map();

      // Dari cachedIntegratedMonitoringData
      if (typeof cachedIntegratedMonitoringData !== 'undefined' && cachedIntegratedMonitoringData?.daftarPegawai?.length) {
        cachedIntegratedMonitoringData.daftarPegawai.forEach(p => {
          if (p?.username && !userMap.has(p.username)) {
            userMap.set(p.username, { username: p.username, namaPegawai: p.namaPegawai, unit: p.unit });
          }
        });
      }

      // Dari cachedSupervisorPegawai
      if (typeof cachedSupervisorPegawai !== 'undefined' && Array.isArray(cachedSupervisorPegawai)) {
        cachedSupervisorPegawai.forEach(p => {
          const u = p?.username || p?.namaPegawai;
          if (u && !userMap.has(u)) {
            userMap.set(u, { username: u, namaPegawai: p.namaPegawai, unit: p.unit || p.role });
          }
        });
      }

      // Dari adminFilterPegawai select
      const adminPegSelect = document.getElementById('adminFilterPegawai');
      if (adminPegSelect && adminPegSelect.options.length > 1) {
        for (let i = 0; i < adminPegSelect.options.length; i++) {
          const opt = adminPegSelect.options[i];
          if (opt.value && opt.value !== 'SEMUA' && !userMap.has(opt.value)) {
            userMap.set(opt.value, { username: opt.value, namaPegawai: opt.text });
          }
        }
      }

      // Fallback
      if (userMap.size === 0 && currentUser) {
        userMap.set(currentUser.username, { username: currentUser.username, namaPegawai: currentUser.namaPegawai, unit: currentUser.unit });
      }

      const list = Array.from(userMap.values());
      sel.innerHTML = list.map(p => {
        const uLabel = p.unit ? ` (${p.unit})` : '';
        const isSel = (p.username === selectedUsername || (!selectedUsername && p.username === currentUser?.username));
        return `<option value="${escapeHtml(p.username)}" ${isSel ? 'selected' : ''}>${escapeHtml(p.namaPegawai)}${uLabel}</option>`;
      }).join('');
    }

    /**
     * Muat dan perbarui pratinjau langsung di dalam modal export
     */
    async function triggerLiveExportPreview() {
      const previewArea = document.getElementById('modalExportPreviewArea');
      if (!previewArea) return;

      const reqId = ++_exportPreviewReqCounter;

      const role = (currentUser?.role || '').toLowerCase();
      const isManager = role.includes('admin') || role.includes('supervisor') || role.includes('kabag') || role.includes('umum');
      let scope = document.querySelector('input[name="exportScope"]:checked')?.value || 'semua';
      if (!isManager) scope = 'individu';

      const bulan = document.getElementById('exportMonthSelect')?.value || (new Date().getMonth() + 1);
      const tahun = document.getElementById('exportYearSelect')?.value || new Date().getFullYear();

      let targetUser = '';
      if (scope === 'individu') {
        if (isManager) {
          targetUser = document.getElementById('exportEmployeeSelect')?.value || currentUser?.username;
        } else {
          targetUser = currentUser?.username;
        }
      }

      if (typeof resetSavedDocsUiState === 'function') {
        resetSavedDocsUiState(scope === 'individu');
      }

      previewArea.innerHTML = `
        <div class="text-center py-10 text-slate-400">
          <div class="w-6 h-6 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin mx-auto mb-2"></div>
          <span class="text-xs font-medium">Memuat pratinjau lembar laporan BPS...</span>
        </div>
      `;

      try {
        const res = await callBackend('getExportLaporanData', {
          token: sessionToken,
          tipe: scope,
          bulan: bulan,
          tahun: tahun,
          targetUsername: targetUser,
          includeGeneratedStatus: (scope === 'individu')
        });

        if (reqId !== _exportPreviewReqCounter) return;

        if (res && res.success && res.data) {
          _lastExportReportData = res.data;
          previewArea.innerHTML = renderLaporanPreviewHtml(res.data);
          if (scope === 'individu' && typeof applySavedGeneratedDocsState === 'function') {
            applySavedGeneratedDocsState(res.data.generatedStatus || null);
          } else if (typeof resetSavedDocsUiState === 'function') {
            resetSavedDocsUiState(false);
          }
        } else {
          if (typeof resetSavedDocsUiState === 'function') resetSavedDocsUiState(false);
          previewArea.innerHTML = `
            <div class="p-6 text-center text-xs text-rose-500 font-medium">
              <i class="fa-solid fa-circle-exclamation mr-1"></i>${escapeHtml(res?.message || 'Gagal memuat pratinjau laporan.')}
            </div>
          `;
        }
      } catch (err) {
        if (reqId !== _exportPreviewReqCounter) return;
        if (typeof resetSavedDocsUiState === 'function') resetSavedDocsUiState(false);
        previewArea.innerHTML = `
          <div class="p-6 text-center text-xs text-rose-500 font-medium">
            Kesalahan: ${escapeHtml(err.message)}
          </div>
        `;
      }
    }

    /**
     * Mengelompokkan daftar bukti dukung berdasarkan nama tugas
     * Memastikan setiap tanggal pelaksanaan hanya memiliki satu foto dokumentasi utama (anti-duplikasi per tanggal).
     */
    function groupBuktiDukungByTask(buktiList) {
      if (!buktiList || !Array.isArray(buktiList) || buktiList.length === 0) return {};
      const rawGroups = {};
      buktiList.forEach(it => {
        const taskName = (it.namaTugas || 'Tugas Operasional').trim();
        if (!rawGroups[taskName]) rawGroups[taskName] = [];
        rawGroups[taskName].push(it);
      });

      const finalGroups = {};
      Object.keys(rawGroups).forEach(taskName => {
        const items = rawGroups[taskName];
        const byDate = {};
        const seenFiles = {};

        items.forEach(p => {
          const fileId = p.fileId || p.fileUrl || '';
          if (fileId && seenFiles[fileId]) return;
          if (fileId) seenFiles[fileId] = true;

          const tglKey = Number(p.tanggal) || 0;
          const pegKey = String(p.namaPegawai || p.username || '').toLowerCase().trim();
          const ruangKey = String(p.ruangan || '').toLowerCase().trim();
          const groupKey = (tglKey > 0)
            ? `${tglKey}_${pegKey}_${ruangKey}`
            : (fileId ? ('file_' + fileId) : ('idx_' + Math.random()));

          if (!byDate[groupKey]) {
            byDate[groupKey] = p;
          } else {
            // Prioritas 1: Foto yang telah divalidasi pengawas (statusPengawas === true)
            // Prioritas 2: Foto unggahan terbaru (berdasarkan timestamp / waktu)
            const currentBest = byDate[groupKey];
            const isCurVal = !!currentBest.statusPengawas;
            const isNewVal = !!p.statusPengawas;

            if (!isCurVal && isNewVal) {
              byDate[groupKey] = p;
            } else if (isCurVal === isNewVal) {
              const curW = String(currentBest.waktu || '');
              const newW = String(p.waktu || '');
              if (newW && newW > curW) {
                byDate[groupKey] = p;
              } else if (!curW && newW) {
                byDate[groupKey] = p;
              }
            }
          }
        });

        const list = Object.values(byDate);
        list.sort((a, b) => {
          const tA = Number(a.tanggal) || 0;
          const tB = Number(b.tanggal) || 0;
          if (tA !== tB) return tA - tB;
          return String(a.waktu || '').localeCompare(String(b.waktu || ''));
        });

        finalGroups[taskName] = list;
      });

      return finalGroups;
    }

    /**
     * Format tampilan tanggal dan waktu bukti dukung yang rapi & konsisten
     * Contoh: "Rabu, 4 November 2026 - 07:44:59 WIB"
     * Mencegah tanggal berulang seperti "4 November 2026 (Rabu, 4 November 2026 - 07:44:59 WIB)".
     */
    function formatBuktiDateTime(it, periode) {
      if (!it) return '-';
      const w = (it.waktu || '').trim();

      // 1. Jika w sudah memuat nama hari atau tanggal lengkap
      if (w && /^(senin|selasa|rabu|kamis|jumat|sabtu|minggu)/i.test(w)) {
        return w.replace(/\s*WIB\s*WIB/gi, ' WIB');
      }
      if (w && /^\d{1,2}\s+[a-zA-Z]+\s+\d{4}/.test(w)) {
        return w.replace(/\s*WIB\s*WIB/gi, ' WIB');
      }

      // 2. Ekstraksi tanggal, bulan, tahun
      const tgl = it.tanggal ? String(it.tanggal).trim() : '';
      const bln = periode && (periode.namaBulan || periode.bulanNama) ? String(periode.namaBulan || periode.bulanNama).trim() : '';
      const thn = periode && periode.tahun ? String(periode.tahun).trim() : '';

      let hariStr = '';
      if (tgl && bln && thn) {
        const monthsID = ['januari', 'februari', 'maret', 'april', 'mei', 'juni', 'juli', 'agustus', 'september', 'oktober', 'november', 'desember'];
        const mIdx = monthsID.indexOf(bln.toLowerCase());
        if (mIdx !== -1) {
          const dObj = new Date(parseInt(thn, 10), mIdx, parseInt(tgl, 10));
          const daysID = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
          hariStr = daysID[dObj.getDay()];
        }
      }

      let datePart = '';
      if (hariStr && tgl && bln && thn) {
        datePart = `${hariStr}, ${tgl} ${bln} ${thn}`;
      } else if (tgl && bln && thn) {
        datePart = `${tgl} ${bln} ${thn}`;
      } else if (tgl) {
        datePart = `Tanggal ${tgl}`;
      }

      if (w) {
        let cleanTime = w.replace(/\s*WIB\s*WIB/gi, ' WIB');
        if (!/WIB$/i.test(cleanTime) && /^\d{1,2}:\d{2}/.test(cleanTime)) {
          cleanTime += ' WIB';
        }
        return datePart ? `${datePart} - ${cleanTime}` : cleanTime;
      }
      return datePart || '-';
    }

    /**
     * Render lampiran dokumentasi foto bukti dukung untuk pratinjau inline / modal
     */
    function renderLampiranHtmlForPreview(buktiList, periode) {
      if (!buktiList || !Array.isArray(buktiList) || buktiList.length === 0) {
        return `
          <div class="pt-6 border-t border-slate-200 mt-6 text-center py-6 bg-slate-50 rounded-2xl border border-slate-200 text-xs text-slate-500">
            <i class="fa-solid fa-camera text-slate-400 text-lg mb-1 block"></i>
            <span>Belum ada foto bukti dukung yang diunggah pada periode ini.</span>
          </div>
        `;
      }

      const groups = groupBuktiDukungByTask(buktiList);
      const taskNames = Object.keys(groups);

      const groupsHtml = taskNames.map((taskName, gIdx) => {
        const items = groups[taskName];
        const cards = items.map(it => {
          const imgUrl = it.thumbnailUrl || it.fileUrl || '';
          const statusBadge = it.statusPengawas
            ? '<span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800 text-[10px] font-bold">✓ Validasi Pengawas</span>'
            : '<span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-100 text-amber-800 text-[10px] font-medium">⏳ Menunggu Validasi</span>';

          return `
            <div class="rounded-xl border border-slate-200 bg-white overflow-hidden shadow-2xs hover:shadow-xs transition flex flex-col">
              <div class="relative bg-slate-950 flex items-center justify-center h-48 overflow-hidden">
                ${imgUrl ? `
                  <img src="${imgUrl}" alt="Bukti ${escapeHtml(it.namaTugas)}" class="w-full h-full object-contain mx-auto" loading="lazy" onerror="this.onerror=null; this.src='img/logo_simpelku.png';">
                ` : `
                  <div class="text-slate-400 text-xs flex flex-col items-center"><i class="fa-solid fa-image text-2xl mb-1"></i>Foto tidak tersedia</div>
                `}
                <span class="absolute top-2.5 left-2.5 px-2 py-0.5 rounded-md bg-slate-900/85 text-white text-[10px] font-bold backdrop-blur-xs">
                  Tgl ${it.tanggal || '-'}
                </span>
              </div>
              <div class="p-3 text-[11px] space-y-1.5 flex-1 flex flex-col justify-between">
                <div class="space-y-1 text-slate-600">
                  <div class="flex items-center justify-between gap-1">
                    <span class="font-bold text-slate-900 flex items-center gap-1">
                      <i class="fa-solid fa-clock text-blue-600"></i> ${escapeHtml(formatBuktiDateTime(it, periode))}
                    </span>
                    ${statusBadge}
                  </div>
                  <div class="flex items-start gap-1">
                    <i class="fa-solid fa-door-open text-slate-400 mt-0.5 w-3 text-center"></i>
                    <span class="font-medium text-slate-800">${escapeHtml(it.ruangan || '-')}</span>
                  </div>
                  <div class="flex items-start gap-1">
                    <i class="fa-solid fa-user text-slate-400 mt-0.5 w-3 text-center"></i>
                    <span>${escapeHtml(it.namaPegawai || '-')}</span>
                  </div>
                  ${it.lokasi ? `
                    <div class="text-[10px] text-slate-500 flex items-start gap-1">
                      <i class="fa-solid fa-location-dot text-rose-500 mt-0.5 w-3 text-center"></i>
                      <span class="truncate">${escapeHtml(it.lokasi)} ${it.koordinat ? `(${escapeHtml(it.koordinat)})` : ''}</span>
                    </div>
                  ` : ''}
                  ${it.catatan ? `
                    <div class="text-[10px] text-slate-500 italic mt-1">
                      Catatan: "${escapeHtml(it.catatan)}"
                    </div>
                  ` : ''}
                </div>
                ${it.fileUrl ? `
                  <div class="pt-2 border-t border-slate-100 mt-2">
                    <a href="${it.fileUrl}" target="_blank" rel="noopener noreferrer" class="text-blue-600 hover:text-blue-800 font-bold inline-flex items-center gap-1 text-[10px]">
                      <i class="fa-solid fa-arrow-up-right-from-square"></i> Buka Foto di Google Drive
                    </a>
                  </div>
                ` : ''}
              </div>
            </div>
          `;
        }).join('');

        return `
          <div class="rounded-2xl border border-slate-200 overflow-hidden shadow-2xs">
            <div class="bg-gradient-to-r from-slate-900 via-blue-950 to-slate-900 text-white px-4 py-3 flex items-center justify-between">
              <div class="flex items-center gap-2.5 min-w-0">
                <span class="w-6 h-6 rounded-lg bg-blue-600 flex items-center justify-center text-xs font-bold flex-shrink-0">
                  ${gIdx + 1}
                </span>
                <div class="min-w-0">
                  <h5 class="text-xs font-bold truncate uppercase tracking-wide text-white">
                    📋 TUGAS: ${escapeHtml(taskName)}
                  </h5>
                  <p class="text-[10px] text-slate-300">
                    ${escapeHtml(items[0]?.ruangan || 'Area Operasional')} &bull; ${items.length} Foto Bukti
                  </p>
                </div>
              </div>
              <span class="px-2.5 py-0.5 rounded-full bg-blue-500/20 text-blue-300 text-[10px] font-bold border border-blue-400/30 flex-shrink-0">
                ${items.length} Dokumentasi
              </span>
            </div>
            <div class="p-3.5 bg-slate-50/50 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
              ${cards}
            </div>
          </div>
        `;
      }).join('');

      return `
        <div class="pt-6 border-t-2 border-dashed border-slate-300 mt-6 space-y-4">
          <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1 pb-2 border-b border-slate-200">
            <div>
              <div class="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-blue-100 text-blue-800 text-[10px] font-bold uppercase tracking-wider mb-1">
                <i class="fa-solid fa-paperclip"></i>
                <span>Lampiran Dokumen</span>
              </div>
              <h4 class="text-sm font-extrabold text-slate-900 uppercase tracking-tight">
                Dokumentasi Foto Bukti Dukung Pelaksanaan Tugas
              </h4>
              <p class="text-xs text-slate-500">
                Dikelompokkan berdasarkan tugas yang dikerjakan &bull; Total <strong>${buktiList.length}</strong> foto bukti terverifikasi
              </p>
            </div>
          </div>
          <div class="space-y-4">
            ${groupsHtml}
          </div>
        </div>
      `;
    }

    /**
     * Render lampiran dokumentasi foto bukti dukung untuk cetak / PDF
     */
    function renderLampiranHtmlForPrint(buktiList, periode) {
      if (!buktiList || !Array.isArray(buktiList) || buktiList.length === 0) {
        return `
          <div style="page-break-before: always; break-before: page; margin-top: 30px;">
            <div class="kop-header">
              <h1 class="kop-instansi">BADAN PUSAT STATISTIK PROVINSI KALIMANTAN BARAT</h1>
              <div class="kop-aplikasi">LAMPIRAN BUKTI DUKUNG DOKUMENTASI PEKERJAAN (SIMPEL-KU)</div>
            </div>
            <div style="text-align: center; padding: 40px 20px; background-color: #f8fafc; border: 1px dashed #cbd5e1; border-radius: 8px; font-size: 9pt; color: #64748b;">
              Tidak ada dokumentasi foto bukti dukung yang diunggah pada periode ini.
            </div>
          </div>
        `;
      }

      const groups = groupBuktiDukungByTask(buktiList);
      const taskNames = Object.keys(groups);

      const groupsHtml = taskNames.map((taskName, gIdx) => {
        const items = groups[taskName];
        const cards = items.map(it => {
          const imgUrl = it.thumbnailUrl || it.fileUrl || '';
          const statusText = it.statusPengawas
            ? `<span style="color: #047857; font-weight: bold;">&#10003; Divalidasi Pengawas${it.namaPengawas ? ': ' + escapeHtml(it.namaPengawas) : ''}</span>`
            : `<span style="color: #d97706; font-weight: 600;">&#9203; Menunggu Validasi</span>`;

          return `
            <div class="print-photo-card">
              <div class="print-photo-box">
                ${imgUrl ? `
                  <img src="${imgUrl}" alt="Foto Bukti" class="print-photo-img" onerror="this.onerror=null; this.src='img/logo_simpelku.png';">
                ` : `
                  <div style="height: 180px; display: flex; align-items: center; justify-content: center; color: #94a3b8; font-size: 8pt;">Foto tidak tersedia</div>
                `}
              </div>
              <div class="print-photo-meta">
                <div style="display: flex; justify-content: space-between; margin-bottom: 2px;">
                  <strong>${escapeHtml(formatBuktiDateTime(it, periode))}</strong>
                  <span>${statusText}</span>
                </div>
                <div><strong>Ruangan:</strong> ${escapeHtml(it.ruangan || '-')}</div>
                <div><strong>Petugas:</strong> ${escapeHtml(it.namaPegawai || '-')}</div>
                ${it.lokasi ? `<div style="font-size: 7pt; color: #64748b;"><strong>Lokasi:</strong> ${escapeHtml(it.lokasi)} ${it.koordinat ? `(${escapeHtml(it.koordinat)})` : ''}</div>` : ''}
                ${it.catatan ? `<div style="font-size: 7pt; color: #64748b; font-style: italic;"><strong>Catatan:</strong> "${escapeHtml(it.catatan)}"</div>` : ''}
                ${it.fileUrl ? `<div style="margin-top: 3px; font-size: 7pt;"><a href="${it.fileUrl}" target="_blank" style="color: #2563eb; text-decoration: none;">&#128279; Tautan Berkas Google Drive</a></div>` : ''}
              </div>
            </div>
          `;
        }).join('');

        return `
          <div class="print-task-group">
            <div class="print-task-header">
              <span style="font-weight: 800;">&#128203; TUGAS ${gIdx + 1}: ${escapeHtml(taskName.toUpperCase())}</span>
              <span style="font-size: 8pt; font-weight: normal; opacity: 0.9;">${items.length} Foto Bukti Terlampir</span>
            </div>
            <div class="print-photo-grid">
              ${cards}
            </div>
          </div>
        `;
      }).join('');

      return `
        <div style="page-break-before: always; break-before: page; margin-top: 24px;">
          <div class="kop-header">
            <h1 class="kop-instansi">BADAN PUSAT STATISTIK PROVINSI KALIMANTAN BARAT</h1>
            <p class="kop-alamat">Jl. Sutan Syahrir No. 24/42, Pontianak 78116 | Telp: (0561) 732049 | Email: bps6100@bps.go.id</p>
            <div class="kop-aplikasi">LAMPIRAN BUKTI DUKUNG DOKUMENTASI PEKERJAAN (SIMPEL-KU)</div>
          </div>

          <div class="doc-title" style="margin: 8px 0 16px;">
            <h2 style="font-size: 11pt;">LAMPIRAN DOKUMENTASI FOTO BUKTI DUKUNG PELAKSANAAN TUGAS</h2>
            <p style="font-size: 8.5pt;">Periode: <strong>${escapeHtml(periode.labelPeriode || '')}</strong> &bull; Total <strong>${buktiList.length}</strong> Foto Bukti Terverifikasi</p>
          </div>

          <div style="margin-bottom: 14px; font-size: 8pt; color: #475569; background: #f8fafc; padding: 6px 10px; border-radius: 6px; border: 1px solid #e2e8f0;">
            Seluruh foto di bawah ini memuat identitas tugas, stempel waktu (WIB), koordinat lokasi GPS, dan nama petugas pelaksana secara otomatis.
          </div>

          ${groupsHtml}
        </div>
      `;
    }

    /**
     * Render lampiran dokumentasi foto bukti dukung untuk berkas Excel (.xls)
     */
    function renderLampiranHtmlForExcel(buktiList, periode, colSpanTotal) {
      const spanVal = Math.max(9, colSpanTotal || 9);
      if (!buktiList || !Array.isArray(buktiList) || buktiList.length === 0) {
        return `
          <table style="border: none; margin-top: 30px;">
            <tr>
              <td colspan="${spanVal}" style="border: none; font-size: 12pt; font-weight: bold; color: #1e3a8a;">
                LAMPIRAN: DOKUMENTASI FOTO BUKTI DUKUNG PELAKSANAAN TUGAS
              </td>
            </tr>
            <tr>
              <td colspan="${spanVal}" style="border: none; font-size: 9.5pt; color: #64748b; font-style: italic;">
                Belum ada foto bukti dukung yang diunggah pada periode ini.
              </td>
            </tr>
          </table>
        `;
      }

      const groups = groupBuktiDukungByTask(buktiList);
      const taskNames = Object.keys(groups);

      let rowsHtml = '';
      let counter = 1;

      taskNames.forEach((taskName, gIdx) => {
        const items = groups[taskName];
        rowsHtml += `
          <tr style="background-color: #1e3a8a; color: #ffffff;">
            <td colspan="${spanVal}" style="font-weight: bold; font-size: 10pt; padding: 6px 8px; color: #ffffff; background-color: #1e3a8a;">
              &#128203; TUGAS: ${escapeHtml(taskName.toUpperCase())} (${items.length} Foto Bukti)
            </td>
          </tr>
        `;

        items.forEach(it => {
          const bgClass = (counter % 2 === 1) ? 'class="bg-alt"' : '';
          const tglWaktu = formatBuktiDateTime(it, periode);
          const statusText = it.statusPengawas ? `Divalidasi (${escapeHtml(it.namaPengawas || 'Pengawas')})` : 'Menunggu Validasi';
          const linkDrive = it.fileUrl ? `<a href="${it.fileUrl}">Buka Foto Drive</a>` : '-';

          rowsHtml += `
            <tr ${bgClass}>
              <td class="text-center">${counter}</td>
              <td class="text-left font-bold">${escapeHtml(taskName)}</td>
              <td class="text-left">${escapeHtml(it.ruangan || '-')}</td>
              <td class="text-center">${tglWaktu}</td>
              <td class="text-left">${escapeHtml(it.namaPegawai || '-')}</td>
              <td class="text-left">${escapeHtml(it.lokasi || '-')} ${it.koordinat ? `(${escapeHtml(it.koordinat)})` : ''}</td>
              <td class="text-center font-bold" style="color: ${it.statusPengawas ? '#047857' : '#d97706'};">${statusText}</td>
              <td class="text-center font-bold">${linkDrive}</td>
              <td class="text-left">${escapeHtml(it.catatan || '-')}</td>
            </tr>
          `;
          counter++;
        });
      });

      return `
        <table style="border: none; margin-top: 35px;">
          <tr>
            <td colspan="${spanVal}" style="border: none; font-size: 13pt; font-weight: bold; color: #1e3a8a;">
              LAMPIRAN: DOKUMENTASI FOTO BUKTI DUKUNG PELAKSANAAN TUGAS
            </td>
          </tr>
          <tr>
            <td colspan="${spanVal}" style="border: none; font-size: 10pt; color: #475569;">
              Daftar seluruh foto bukti dukung dikelompokkan berdasarkan tugas yang dikerjakan pada periode ${escapeHtml(periode.labelPeriode || '')} (Total: ${buktiList.length} Foto)
            </td>
          </tr>
        </table>

        <table>
          <thead>
            <tr>
              <th style="width: 45px;">No</th>
              <th style="width: 250px;">Uraian Tugas / Kegiatan</th>
              <th style="width: 150px;">Ruangan / Area</th>
              <th style="width: 170px;">Tanggal & Waktu Pelaksanaan</th>
              <th style="width: 160px;">Petugas Pelaksana</th>
              <th style="width: 220px;">Lokasi & Koordinat GPS</th>
              <th style="width: 150px;">Status Validasi</th>
              <th style="width: 180px;">Tautan Foto Google Drive</th>
              <th style="width: 160px;">Catatan</th>
            </tr>
          </thead>
          <tbody>
            ${rowsHtml}
          </tbody>
        </table>
      `;
    }

    /**
     * Render dokumen laporan resmi berformat HTML bersih untuk preview inline & modal
     */
    function renderLaporanPreviewHtml(d) {
      if (!d) return '<div class="p-4 text-center text-slate-400 text-xs">Data tidak tersedia.</div>';
      const isSemua = (d.tipe === 'semua');
      const periode = d.periode || {};
      const summary = d.summary || {};

      let tableHtml = '';
      if (isSemua) {
        const rows = (d.rekapPegawai || []).map((p, idx) => {
          const badgeClass = p.persen >= 90
            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
            : (p.persen >= 70 ? 'bg-amber-50 text-amber-700 border-amber-200' : 'bg-rose-50 text-rose-700 border-rose-200');
          return `
            <tr class="hover:bg-slate-50 border-b border-slate-100 transition-colors">
              <td class="p-2.5 text-center text-slate-400 font-medium text-xs">${idx + 1}</td>
              <td class="p-2.5 font-bold text-slate-800 text-xs">${escapeHtml(p.namaPegawai)}</td>
              <td class="p-2.5 text-center text-xs text-slate-600">${escapeHtml(p.unit || '-')}</td>
              <td class="p-2.5 text-right font-medium text-slate-700 text-xs">${p.totalTarget || 0}</td>
              <td class="p-2.5 text-right font-bold text-emerald-600 text-xs">${p.selesai || 0}</td>
              <td class="p-2.5 text-right font-bold text-rose-600 text-xs">${p.belum || 0}</td>
              <td class="p-2.5 text-center font-black text-xs ${p.persen >= 90 ? 'text-emerald-600' : (p.persen >= 70 ? 'text-amber-600' : 'text-rose-600')}">${p.persen || 0}%</td>
              <td class="p-2.5 text-center text-xs">
                <span class="px-2 py-0.5 rounded-full text-[10px] font-bold border ${badgeClass}">${escapeHtml(p.status || '-')}</span>
              </td>
            </tr>
          `;
        }).join('');

        tableHtml = `
          <div class="overflow-x-auto rounded-xl border border-slate-200 shadow-2xs">
            <table class="w-full text-left border-collapse">
              <thead>
                <tr class="bg-slate-900 text-white text-[11px] font-bold uppercase tracking-wider">
                  <th class="p-2.5 text-center w-10">No</th>
                  <th class="p-2.5">Nama Pegawai / Petugas</th>
                  <th class="p-2.5 text-center w-28">Unit Kerja</th>
                  <th class="p-2.5 text-right w-24">Target</th>
                  <th class="p-2.5 text-right w-24">Selesai</th>
                  <th class="p-2.5 text-right w-24">Belum</th>
                  <th class="p-2.5 text-center w-24">Capaian</th>
                  <th class="p-2.5 text-center w-32">Status Kinerja</th>
                </tr>
              </thead>
              <tbody>
                ${rows}
                <tr class="bg-slate-100 font-bold border-t-2 border-slate-300 text-xs">
                  <td colspan="3" class="p-2.5 text-center uppercase text-slate-900 font-extrabold tracking-wider">TOTAL KESELURUHAN</td>
                  <td class="p-2.5 text-right text-slate-900 font-bold">${summary.totalTarget || 0}</td>
                  <td class="p-2.5 text-right text-emerald-700 font-black">${summary.totalSelesai || 0}</td>
                  <td class="p-2.5 text-right text-rose-700 font-black">${summary.totalBelum || 0}</td>
                  <td class="p-2.5 text-center text-brand-700 font-black">${summary.persen || 0}%</td>
                  <td class="p-2.5 text-center font-bold text-slate-700">${summary.persen >= 90 ? 'Optimal' : (summary.persen >= 70 ? 'Cukup' : 'Perlu Perhatian')}</td>
                </tr>
              </tbody>
            </table>
          </div>
        `;
      } else {
        // INDIVIDU (Detail per tanggal 1..31)
        const days = periode.daysInMonth || 31;
        let dayHeaders = '';
        for (let d = 1; d <= days; d++) {
          dayHeaders += `<th class="p-1 text-center font-bold text-[10px] w-6 border border-slate-700/60">${d}</th>`;
        }

        const rows = (d.items || []).map((it, idx) => {
          let dayCells = '';
          for (let d = 1; d <= days; d++) {
            const val = it.dailyStatus ? it.dailyStatus[d] : '-';
            let cellDisp = '-';
            let cellClass = 'text-slate-300';
            if (val === '1' || val === 1 || val === true) {
              cellDisp = '✓';
              cellClass = 'text-emerald-600 font-black bg-emerald-50/70';
            } else if (val === '0' || val === 0 || val === false) {
              cellDisp = '✗';
              cellClass = 'text-rose-600 font-black bg-rose-50/70';
            }
            dayCells += `<td class="p-1 text-center text-[10px] border border-slate-200 ${cellClass}">${cellDisp}</td>`;
          }

          return `
            <tr class="hover:bg-slate-50 border-b border-slate-100 transition-colors">
              <td class="p-2 text-center text-slate-400 font-medium text-xs border border-slate-200">${idx + 1}</td>
              <td class="p-2 font-bold text-slate-800 text-xs border border-slate-200 whitespace-nowrap">${escapeHtml(it.ruangan || '-')}</td>
              <td class="p-2 text-slate-700 text-xs border border-slate-200 min-w-[200px]">${escapeHtml(it.kegiatan || '-')}</td>
              ${dayCells}
              <td class="p-2 text-right font-medium text-slate-700 text-xs border border-slate-200">${it.target || 0}</td>
              <td class="p-2 text-right font-bold text-emerald-600 text-xs border border-slate-200">${it.selesai || 0}</td>
              <td class="p-2 text-right font-bold text-rose-600 text-xs border border-slate-200">${it.belum || 0}</td>
              <td class="p-2 text-center font-black text-xs border border-slate-200 ${it.persen >= 90 ? 'text-emerald-600' : (it.persen >= 70 ? 'text-amber-600' : 'text-rose-600')}">${it.persen || 0}%</td>
            </tr>
          `;
        }).join('');

        tableHtml = `
          <div class="overflow-x-auto rounded-xl border border-slate-200 shadow-2xs">
            <table class="w-full text-left border-collapse">
              <thead>
                <tr class="bg-slate-900 text-white text-[10px] font-bold uppercase tracking-wider">
                  <th class="p-2 text-center w-8 border border-slate-700" rowspan="2">No</th>
                  <th class="p-2 w-32 border border-slate-700" rowspan="2">Ruangan / Pos</th>
                  <th class="p-2 border border-slate-700" rowspan="2">Uraian Tugas / Kegiatan</th>
                  <th class="p-1.5 text-center border border-slate-700" colspan="${days}">Tanggal (Bulan ${escapeHtml(periode.namaBulan || '')})</th>
                  <th class="p-1.5 text-center border border-slate-700" colspan="4">Ringkasan Capaian</th>
                </tr>
                <tr class="bg-slate-800 text-slate-200 text-[10px]">
                  ${dayHeaders}
                  <th class="p-1.5 text-right w-14 border border-slate-700">Target</th>
                  <th class="p-1.5 text-right w-14 border border-slate-700">Selesai</th>
                  <th class="p-1.5 text-right w-14 border border-slate-700">Belum</th>
                  <th class="p-1.5 text-center w-14 border border-slate-700">(%)</th>
                </tr>
              </thead>
              <tbody>
                ${rows}
                <tr class="bg-slate-100 font-bold border-t-2 border-slate-300 text-xs">
                  <td colspan="${3 + days}" class="p-2 text-center uppercase text-slate-900 font-extrabold tracking-wider border border-slate-200">TOTAL CAPAIAN BULAN INI</td>
                  <td class="p-2 text-right text-slate-900 font-bold border border-slate-200">${summary.totalTarget || 0}</td>
                  <td class="p-2 text-right text-emerald-700 font-black border border-slate-200">${summary.totalSelesai || 0}</td>
                  <td class="p-2 text-right text-rose-700 font-black border border-slate-200">${summary.totalBelum || 0}</td>
                  <td class="p-2 text-center text-brand-700 font-black border border-slate-200">${summary.persen || 0}%</td>
                </tr>
              </tbody>
            </table>
          </div>
        `;
      }

      return `
        <div class="space-y-4 font-sans bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
          <!-- KOP SURAT RESMI BPS KALBAR -->
          <div class="text-center pb-3 border-b-2 border-slate-900">
            <h2 class="text-base sm:text-lg font-black tracking-wide text-slate-900 uppercase">BADAN PUSAT STATISTIK PROVINSI KALIMANTAN BARAT</h2>
            <p class="text-[11px] text-slate-600 mt-0.5">Jl. Sutan Syahrir No. 24/42, Pontianak 78116 | Telp: (0561) 732049 | Email: bps6100@bps.go.id</p>
            <div class="mt-1 font-bold text-xs text-brand-700 uppercase tracking-wider">SISTEM MONITORING OPERASIONAL (SIMPEL-KU)</div>
          </div>

          <!-- JUDUL LAPORAN -->
          <div class="text-center py-1">
            <h3 class="text-sm font-extrabold text-slate-900 uppercase tracking-tight">
              ${isSemua ? 'REKAPITULASI CAPAIAN KINERJA OPERASIONAL PEGAWAI' : 'LAPORAN DETAIL MONITORING & CHECKLIST TUGAS PEGAWAI'}
            </h3>
            <p class="text-xs text-slate-500 font-medium mt-0.5">Periode: <strong class="text-slate-800">${escapeHtml(periode.labelPeriode || '')}</strong></p>
          </div>

          <!-- META INFORMASI -->
          <div class="p-3 bg-slate-50 rounded-xl border border-slate-200 grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
            ${isSemua ? `
              <div><span class="text-slate-500 font-medium">Total Petugas:</span> <strong class="text-slate-900">${summary.totalPegawai || 0} Orang</strong></div>
              <div><span class="text-slate-500 font-medium">Bulan Pelaporan:</span> <strong class="text-slate-900">${escapeHtml(periode.labelPeriode || '')}</strong></div>
              <div><span class="text-slate-500 font-medium">Status Kepatuhan:</span> <strong class="text-emerald-700">${summary.persen || 0}% Terpenuhi</strong></div>
              <div><span class="text-slate-500 font-medium">Format Dokumen:</span> <strong class="text-slate-900">Rekap Gabungan</strong></div>
            ` : `
              <div><span class="text-slate-500 font-medium">Nama Petugas:</span> <strong class="text-slate-900">${escapeHtml(d.pegawai?.namaPegawai || '')}</strong></div>
              <div><span class="text-slate-500 font-medium">Unit Kerja:</span> <strong class="text-slate-900">${escapeHtml(d.pegawai?.unit || '')} (${escapeHtml(d.pegawai?.role || '')})</strong></div>
              <div><span class="text-slate-500 font-medium">Akun Pengguna:</span> <strong class="text-slate-700">@${escapeHtml(d.pegawai?.username || '')}</strong></div>
              <div><span class="text-slate-500 font-medium">Bulan Pelaporan:</span> <strong class="text-slate-900">${escapeHtml(periode.labelPeriode || '')}</strong></div>
            `}
          </div>

          <!-- KARTU RINGKASAN KPI -->
          <div class="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <div class="p-3 bg-slate-50 rounded-xl border border-slate-200 text-center">
              <span class="block text-[10px] font-bold text-slate-400 uppercase tracking-wider">Total Target</span>
              <span class="text-base font-black text-slate-800">${summary.totalTarget || 0}</span>
            </div>
            <div class="p-3 bg-emerald-50/70 rounded-xl border border-emerald-200/80 text-center">
              <span class="block text-[10px] font-bold text-emerald-600 uppercase tracking-wider">Tugas Selesai</span>
              <span class="text-base font-black text-emerald-700">${summary.totalSelesai || 0}</span>
            </div>
            <div class="p-3 bg-rose-50/70 rounded-xl border border-rose-200/80 text-center">
              <span class="block text-[10px] font-bold text-rose-500 uppercase tracking-wider">Belum Selesai</span>
              <span class="text-base font-black text-rose-700">${summary.totalBelum || 0}</span>
            </div>
            <div class="p-3 bg-blue-50/70 rounded-xl border border-blue-200/80 text-center">
              <span class="block text-[10px] font-bold text-blue-600 uppercase tracking-wider">Capaian (%)</span>
              <span class="text-base font-black text-blue-700">${summary.persen || 0}%</span>
            </div>
          </div>

          <!-- TABEL DATA -->
          ${tableHtml}

          <!-- LEMBAR PENGESAHAN TANDA TANGAN (Format Resmi BPS) -->
          <div class="pt-6 grid grid-cols-2 gap-4 text-xs text-center border-t border-slate-200 mt-6">
            <div>
              <p class="font-medium text-slate-600">
                <span class="text-[11px] text-slate-400 block mb-0.5">Petugas Pelaksana:</span>
                <strong class="text-slate-900">${isSemua ? 'Supervisor Operasional' : `Petugas ${escapeHtml(d.pegawai?.unit || 'Operasional')}`}</strong>
              </p>
              <div class="h-16"></div>
              <p class="font-bold underline text-slate-900">( ${isSemua ? 'Supervisor Operasional' : escapeHtml(d.pegawai?.namaPegawai || 'Petugas')} )</p>
              <p class="text-[10px] text-slate-400 mt-0.5">${isSemua ? 'Koordinator Lapangan' : `@${escapeHtml(d.pegawai?.username || '')}`}</p>
            </div>
            <div>
              <p class="font-medium text-slate-600">
                Pontianak, ${new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}<br>
                Mengetahui,<br>
                <strong class="text-slate-900">Kasubbag Umum BPS Prov. Kalbar</strong>
              </p>
              <div class="h-16"></div>
              <p class="font-bold underline text-slate-900">( .................................................... )</p>
              <p class="text-[10px] text-slate-400 mt-0.5">NIP. ........................................</p>
            </div>
          </div>

          <!-- LAMPIRAN BUKTI DUKUNG DOKUMENTASI FOTO (DIKELOMPOKKAN BERDASARKAN TUGAS) -->
          ${renderLampiranHtmlForPreview(d.buktiDukung, periode)}
        </div>
      `;
    }

    async function runExportLaporan(format) {
      const role = (currentUser?.role || '').toLowerCase();
      const isManager = role.includes('admin') || role.includes('supervisor') || role.includes('kabag') || role.includes('umum');
      let scope = document.querySelector('input[name="exportScope"]:checked')?.value || 'semua';
      if (!isManager) scope = 'individu';

      const bulan = document.getElementById('exportMonthSelect')?.value || (new Date().getMonth() + 1);
      const tahun = document.getElementById('exportYearSelect')?.value || new Date().getFullYear();

      let targetUser = '';
      if (scope === 'individu') {
        if (isManager) {
          targetUser = document.getElementById('exportEmployeeSelect')?.value || currentUser?.username;
        } else {
          targetUser = currentUser?.username;
        }
      }

      // Jika data pratinjau terakhir sudah sama persis, gunakan langsung tanpa round-trip tambahan
      if (_lastExportReportData && 
          _lastExportReportData.tipe === scope && 
          _lastExportReportData.periode?.bulan == bulan && 
          _lastExportReportData.periode?.tahun == tahun && 
          (scope !== 'individu' || _lastExportReportData.pegawai?.username === targetUser)) {
        closeModal('modalExportLaporan');
        if (format === 'excel') {
          downloadExcelReport(_lastExportReportData);
        } else {
          printPdfReport(_lastExportReportData);
        }
        return;
      }

      showLoader(true, 'Menyiapkan berkas laporan...');
      try {
        const res = await callBackend('getExportLaporanData', {
          token: sessionToken,
          tipe: scope,
          bulan: bulan,
          tahun: tahun,
          targetUsername: targetUser
        });
        showLoader(false);

        if (res && res.success && res.data) {
          _lastExportReportData = res.data;
          closeModal('modalExportLaporan');
          if (format === 'excel') {
            downloadExcelReport(res.data);
          } else {
            printPdfReport(res.data);
          }
        } else {
          showToast(res?.message || 'Gagal menyiapkan data laporan.', 'error');
        }
      } catch (err) {
        showLoader(false);
        showToast('Terjadi kesalahan export: ' + err.message, 'error');
      }
    }

    function downloadExcelReport(d) {
      if (!d) return;
      const isSemua = (d.tipe === 'semua');
      const periode = d.periode || {};
      const summary = d.summary || {};

      let sheetName = isSemua ? 'Rekap_Semua_Pegawai' : 'Detail_Tugas_Individu';
      let fileName = isSemua 
        ? `SIMPELKU_Rekap_Semua_Pegawai_${periode.namaBulan || 'Bulan'}_${periode.tahun || 'Tahun'}.xls`
        : `SIMPELKU_Laporan_${(d.pegawai?.namaPegawai || 'Pegawai').replace(/\s+/g, '_')}_${periode.namaBulan || 'Bulan'}_${periode.tahun || 'Tahun'}.xls`;

      let tableHtml = '';

      if (isSemua) {
        const rows = (d.rekapPegawai || []).map((p, idx) => {
          const bgClass = (idx % 2 === 1) ? 'class="bg-alt"' : '';
          const statusBadge = p.persen >= 90 ? 'badge-optimal' : (p.persen >= 70 ? 'badge-cukup' : 'badge-kurang');
          return `
            <tr ${bgClass}>
              <td class="text-center">${idx + 1}</td>
              <td class="text-left font-bold">${escapeHtml(p.namaPegawai)}</td>
              <td class="text-center">${escapeHtml(p.unit || '-')}</td>
              <td class="text-right">${p.totalTarget || 0}</td>
              <td class="text-right font-bold" style="color: #047857;">${p.selesai || 0}</td>
              <td class="text-right font-bold" style="color: #be123c;">${p.belum || 0}</td>
              <td class="text-center font-bold">${p.persen || 0}%</td>
              <td class="${statusBadge}">${escapeHtml(p.status || '-')}</td>
            </tr>
          `;
        }).join('');

        tableHtml = `
          <table>
            <thead>
              <tr>
                <th style="width: 45px;">No</th>
                <th style="width: 240px;">Nama Pegawai / Petugas</th>
                <th style="width: 140px;">Unit Kerja</th>
                <th style="width: 110px;">Target Tugas</th>
                <th style="width: 110px;">Tugas Selesai</th>
                <th style="width: 110px;">Belum Selesai</th>
                <th style="width: 110px;">Capaian (%)</th>
                <th style="width: 130px;">Status Kinerja</th>
              </tr>
            </thead>
            <tbody>
              ${rows}
              <tr class="bg-total">
                <td colspan="3" class="text-center font-bold">TOTAL KESELURUHAN</td>
                <td class="text-right font-bold">${summary.totalTarget || 0}</td>
                <td class="text-right font-bold" style="color: #047857;">${summary.totalSelesai || 0}</td>
                <td class="text-right font-bold" style="color: #be123c;">${summary.totalBelum || 0}</td>
                <td class="text-center font-bold">${summary.persen || 0}%</td>
                <td class="text-center font-bold">${summary.persen >= 90 ? 'Optimal' : (summary.persen >= 70 ? 'Cukup' : 'Perlu Perhatian')}</td>
              </tr>
            </tbody>
          </table>
        `;
      } else {
        // INDIVIDU (Detail Tanggal 1..31)
        const days = periode.daysInMonth || 31;
        let dayHeaders = '';
        for (let day = 1; day <= days; day++) {
          dayHeaders += `<th style="width: 32px;">${day}</th>`;
        }

        const rows = (d.items || []).map((it, idx) => {
          const bgClass = (idx % 2 === 1) ? 'class="bg-alt"' : '';
          let dayCells = '';
          for (let day = 1; day <= days; day++) {
            const val = it.dailyStatus ? it.dailyStatus[day] : '-';
            let cellDisp = '-';
            let cellStyle = 'color: #94a3b8; text-align: center;';
            if (val === '1' || val === 1 || val === true) {
              cellDisp = '&#10003;';
              cellStyle = 'color: #047857; font-weight: bold; background-color: #ecfdf5; text-align: center;';
            } else if (val === '0' || val === 0 || val === false) {
              cellDisp = '&#10007;';
              cellStyle = 'color: #e11d48; font-weight: bold; background-color: #fff1f2; text-align: center;';
            }
            dayCells += `<td style="${cellStyle}">${cellDisp}</td>`;
          }

          return `
            <tr ${bgClass}>
              <td class="text-center">${idx + 1}</td>
              <td class="text-left font-bold">${escapeHtml(it.ruangan || '-')}</td>
              <td class="text-left">${escapeHtml(it.kegiatan || '-')}</td>
              ${dayCells}
              <td class="text-right font-bold">${it.target || 0}</td>
              <td class="text-right font-bold" style="color: #047857;">${it.selesai || 0}</td>
              <td class="text-right font-bold" style="color: #be123c;">${it.belum || 0}</td>
              <td class="text-center font-bold">${it.persen || 0}%</td>
            </tr>
          `;
        }).join('');

        tableHtml = `
          <table>
            <thead>
              <tr>
                <th style="width: 40px;" rowspan="2">No</th>
                <th style="width: 150px;" rowspan="2">Ruangan / Pos</th>
                <th style="width: 260px;" rowspan="2">Uraian Tugas / Kegiatan</th>
                <th colspan="${days}">Tanggal (Bulan ${escapeHtml(periode.namaBulan || '')})</th>
                <th colspan="4">Ringkasan Capaian</th>
              </tr>
              <tr>
                ${dayHeaders}
                <th style="width: 65px;">Target</th>
                <th style="width: 65px;">Selesai</th>
                <th style="width: 65px;">Belum</th>
                <th style="width: 70px;">(%)</th>
              </tr>
            </thead>
            <tbody>
              ${rows}
              <tr class="bg-total">
                <td colspan="${3 + days}" class="text-center font-bold">TOTAL CAPAIAN BULAN INI</td>
                <td class="text-right font-bold">${summary.totalTarget || 0}</td>
                <td class="text-right font-bold" style="color: #047857;">${summary.totalSelesai || 0}</td>
                <td class="text-right font-bold" style="color: #be123c;">${summary.totalBelum || 0}</td>
                <td class="text-center font-bold">${summary.persen || 0}%</td>
              </tr>
            </tbody>
          </table>
        `;
      }

      const excelTemplate = `
        \x3Chtml xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40">
        \x3Chead>
          <meta http-equiv="Content-Type" content="text/html; charset=UTF-8">
          <!--[if gte mso 9]>
          <xml>
            <x:ExcelWorkbook>
              <x:ExcelWorksheets>
                <x:ExcelWorksheet>
                  <x:Name>${sheetName}</x:Name>
                  <x:WorksheetOptions>
                    <x:DisplayGridlines/>
                  </x:WorksheetOptions>
                </x:ExcelWorksheet>
              </x:ExcelWorksheets>
            </x:ExcelWorkbook>
          </xml>
          <![endif]-->
          <style>
            body { font-family: Calibri, 'Segoe UI', Arial, sans-serif; font-size: 11pt; color: #1e293b; }
            table { border-collapse: collapse; margin-top: 14px; }
            th { background-color: #1e3a8a; color: #ffffff; font-weight: bold; text-align: center; border: 1px solid #94a3b8; padding: 8px 6px; font-size: 10pt; }
            td { border: 1px solid #cbd5e1; padding: 6px 6px; font-size: 10pt; vertical-align: middle; }
            .text-center { text-align: center; }
            .text-right { text-align: right; }
            .text-left { text-align: left; }
            .font-bold { font-weight: bold; }
            .bg-alt { background-color: #f8fafc; }
            .bg-total { background-color: #e2e8f0; font-weight: bold; }
            .badge-optimal { background-color: #d1fae5; color: #065f46; font-weight: bold; text-align: center; }
            .badge-cukup { background-color: #fef3c7; color: #92400e; font-weight: bold; text-align: center; }
            .badge-kurang { background-color: #ffe4e6; color: #9f1239; font-weight: bold; text-align: center; }
          </style>
        \x3C/head\x3E
        \x3Cbody>
          <table style="border: none; margin-bottom: 10px;">
            <tr>
              <td colspan="6" style="border: none; font-size: 15pt; font-weight: bold; color: #0f172a;">BADAN PUSAT STATISTIK PROVINSI KALIMANTAN BARAT</td>
            </tr>
            <tr>
              <td colspan="6" style="border: none; font-size: 10pt; color: #475569;">Jl. Sutan Syahrir No. 24/42, Pontianak 78116 | Telp: (0561) 732049 | Email: bps6100@bps.go.id</td>
            </tr>
            <tr>
              <td colspan="6" style="border: none; font-size: 11pt; font-weight: bold; color: #1e3a8a;">SISTEM MONITORING OPERASIONAL (SIMPEL-KU)</td>
            </tr>
            <tr>
              <td colspan="6" style="border: none; font-size: 12pt; font-weight: bold; padding-top: 6px;">
                ${isSemua ? 'REKAPITULASI CAPAIAN KINERJA OPERASIONAL PEGAWAI' : `LAPORAN DETAIL MONITORING & CHECKLIST TUGAS: ${escapeHtml(d.pegawai?.namaPegawai || '')}`}
              </td>
            </tr>
            <tr>
              <td colspan="6" style="border: none; font-size: 10pt; color: #334155;">
                Periode: ${escapeHtml(periode.labelPeriode || '')} ${!isSemua ? ` | Unit: ${escapeHtml(d.pegawai?.unit || '')} | Peran: ${escapeHtml(d.pegawai?.role || '')}` : ''}
              </td>
            </tr>
            <tr>
              <td colspan="6" style="border: none; font-size: 10pt; color: #334155;">
                Total Target: ${summary.totalTarget || 0} Tugas | Selesai: ${summary.totalSelesai || 0} (${summary.persen || 0}%) | Belum: ${summary.totalBelum || 0}
              </td>
            </tr>
          </table>

          ${tableHtml}

          <table style="border: none; margin-top: 30px;">
            <tr>
              <td colspan="${isSemua ? 3 : 5}" style="border: none; text-align: center; font-size: 10pt;">
                Petugas Pelaksana:<br>
                <strong>${isSemua ? 'Supervisor Operasional' : `Petugas ${escapeHtml(d.pegawai?.unit || 'Operasional')}`}</strong><br><br><br><br>
                <strong>( ${isSemua ? 'Supervisor Operasional' : escapeHtml(d.pegawai?.namaPegawai || 'Petugas')} )</strong><br>
                ${isSemua ? 'Koordinator Lapangan' : `@${escapeHtml(d.pegawai?.username || '')}`}
              </td>
              <td colspan="${isSemua ? 2 : Math.max(1, (periode.daysInMonth || 31) - 4)}" style="border: none;"></td>
              <td colspan="${isSemua ? 3 : 5}" style="border: none; text-align: center; font-size: 10pt;">
                Pontianak, ${new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}<br>
                Mengetahui,<br><strong>Kasubbag Umum BPS Prov. Kalbar</strong><br><br><br><br>
                <strong>( .................................................... )</strong><br>
                NIP. ........................................
              </td>
            </tr>
          </table>

          ${renderLampiranHtmlForExcel(d.buktiDukung, periode, isSemua ? 8 : (7 + (periode.daysInMonth || 31)))}
        \x3C/body\x3E
        \x3C/html\x3E
      `;

      const blob = new Blob([excelTemplate], { type: 'application/vnd.ms-excel;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 2000);
      showToast('Laporan Excel berhasil diunduh!', 'success');
    }

    function printPdfReport(d) {
      if (!d) return;
      const isSemua = (d.tipe === 'semua');
      const periode = d.periode || {};
      const summary = d.summary || {};

      const printWindow = window.open('', '_blank', 'width=1150,height=850,scrollbars=yes,resizable=yes');
      if (!printWindow) {
        showToast('Pop-up jendela cetak diblokir browser. Harap izinkan pop-up untuk mencetak laporan.', 'warning');
        return;
      }

      const now = new Date();
      const namaBulanIndo = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
      const tglCetakStr = `${now.getDate()} ${namaBulanIndo[now.getMonth()]} ${now.getFullYear()}`;

      let contentTableHtml = '';
      if (isSemua) {
        const rows = (d.rekapPegawai || []).map((p, idx) => {
          const statusColor = p.persen >= 90 ? 'color: #065f46; font-weight: bold;' : (p.persen >= 70 ? 'color: #92400e;' : 'color: #9f1239; font-weight: bold;');
          return `
            <tr>
              <td style="text-align: center;">${idx + 1}</td>
              <td style="font-weight: 600;">${escapeHtml(p.namaPegawai)}</td>
              <td style="text-align: center;">${escapeHtml(p.unit || '-')}</td>
              <td style="text-align: right;">${p.totalTarget || 0}</td>
              <td style="text-align: right; color: #047857; font-weight: bold;">${p.selesai || 0}</td>
              <td style="text-align: right; color: #be123c;">${p.belum || 0}</td>
              <td style="text-align: center; font-weight: bold;">${p.persen || 0}%</td>
              <td style="text-align: center; ${statusColor}">${escapeHtml(p.status || '-')}</td>
            </tr>
          `;
        }).join('');

        contentTableHtml = `
          <table>
            <thead>
              <tr>
                <th style="width: 35px;">No</th>
                <th>Nama Pegawai / Petugas</th>
                <th style="width: 120px;">Unit Kerja</th>
                <th style="width: 95px;">Target Tugas</th>
                <th style="width: 95px;">Selesai</th>
                <th style="width: 95px;">Belum</th>
                <th style="width: 90px;">Capaian</th>
                <th style="width: 120px;">Status Kinerja</th>
              </tr>
            </thead>
            <tbody>
              ${rows}
              <tr class="total-row">
                <td colspan="3" style="text-align: center;">TOTAL KESELURUHAN</td>
                <td style="text-align: right;">${summary.totalTarget || 0}</td>
                <td style="text-align: right; color: #047857;">${summary.totalSelesai || 0}</td>
                <td style="text-align: right; color: #be123c;">${summary.totalBelum || 0}</td>
                <td style="text-align: center;">${summary.persen || 0}%</td>
                <td style="text-align: center;">${summary.persen >= 90 ? 'Optimal' : (summary.persen >= 70 ? 'Cukup' : 'Perlu Perhatian')}</td>
              </tr>
            </tbody>
          </table>
        `;
      } else {
        // INDIVIDU (Landscape dengan 31 hari & ringkasan)
        const days = periode.daysInMonth || 31;
        let dayHeaders = '';
        for (let day = 1; day <= days; day++) {
          dayHeaders += `<th style="width: 22px; font-size: 7.5pt; padding: 4px 1px;">${day}</th>`;
        }

        const rows = (d.items || []).map((it, idx) => {
          let dayCells = '';
          for (let day = 1; day <= days; day++) {
            const val = it.dailyStatus ? it.dailyStatus[day] : '-';
            let cellDisp = '-';
            let cellStyle = 'color: #94a3b8; font-size: 8pt;';
            if (val === '1' || val === 1 || val === true) {
              cellDisp = '&#10003;';
              cellStyle = 'color: #047857; font-weight: bold; background-color: #ecfdf5; font-size: 9pt;';
            } else if (val === '0' || val === 0 || val === false) {
              cellDisp = '&#10007;';
              cellStyle = 'color: #be123c; font-weight: bold; background-color: #fff1f2; font-size: 8pt;';
            }
            dayCells += `<td style="text-align: center; ${cellStyle}">${cellDisp}</td>`;
          }

          return `
            <tr>
              <td style="text-align: center; font-size: 8pt;">${idx + 1}</td>
              <td style="font-weight: 600; font-size: 8pt;">${escapeHtml(it.ruangan || '-')}</td>
              <td style="font-size: 8pt;">${escapeHtml(it.kegiatan || '-')}</td>
              ${dayCells}
              <td style="text-align: right; font-size: 8pt;">${it.target || 0}</td>
              <td style="text-align: right; color: #047857; font-weight: bold; font-size: 8pt;">${it.selesai || 0}</td>
              <td style="text-align: right; color: #be123c; font-size: 8pt;">${it.belum || 0}</td>
              <td style="text-align: center; font-weight: bold; font-size: 8pt;">${it.persen || 0}%</td>
            </tr>
          `;
        }).join('');

        contentTableHtml = `
          <table>
            <thead>
              <tr>
                <th style="width: 28px;" rowspan="2">No</th>
                <th style="width: 120px;" rowspan="2">Ruangan / Pos</th>
                <th rowspan="2">Uraian Tugas / Kegiatan</th>
                <th colspan="${days}">Tanggal (Bulan ${escapeHtml(periode.namaBulan || '')})</th>
                <th colspan="4" style="width: 160px;">Ringkasan Capaian</th>
              </tr>
              <tr>
                ${dayHeaders}
                <th style="width: 38px; font-size: 7.5pt;">Target</th>
                <th style="width: 38px; font-size: 7.5pt;">Selesai</th>
                <th style="width: 38px; font-size: 7.5pt;">Belum</th>
                <th style="width: 42px; font-size: 7.5pt;">(%)</th>
              </tr>
            </thead>
            <tbody>
              ${rows}
              <tr class="total-row">
                <td colspan="${3 + days}" style="text-align: center;">TOTAL CAPAIAN BULAN INI</td>
                <td style="text-align: right;">${summary.totalTarget || 0}</td>
                <td style="text-align: right; color: #047857;">${summary.totalSelesai || 0}</td>
                <td style="text-align: right; color: #be123c;">${summary.totalBelum || 0}</td>
                <td style="text-align: center;">${summary.persen || 0}%</td>
              </tr>
            </tbody>
          </table>
        `;
      }

      const namaTandaTanganKiri = isSemua ? 'Supervisor Operasional' : escapeHtml(d.pegawai?.namaPegawai || 'Petugas');
      const jabatanKiri = isSemua ? 'Koordinator Monitoring' : `Petugas ${escapeHtml(d.pegawai?.unit || 'Operasional')}`;

      const printHtml = `
        \x3C!DOCTYPE html>
        \x3Chtml lang="id">
        \x3Chead>
          <meta charset="UTF-8">
          <title>${isSemua ? 'Rekapitulasi Kinerja Pegawai' : `Laporan Tugas - ${escapeHtml(d.pegawai?.namaPegawai || '')}`} | BPS Kalbar</title>
          <style>
            @page {
              size: ${isSemua ? 'A4 portrait' : 'A4 landscape'};
              margin: ${isSemua ? '10mm 14mm 10mm 14mm' : '8mm 10mm 8mm 10mm'};
            }
            * { box-sizing: border-box; }
            body {
              font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
              color: #1e293b;
              margin: 0;
              padding: 16px;
              background-color: #ffffff;
              font-size: ${isSemua ? '9.5pt' : '8.5pt'};
              line-height: 1.35;
            }
            .no-print {
              background-color: #f8fafc;
              border: 1px solid #e2e8f0;
              border-radius: 10px;
              padding: 10px 16px;
              margin-bottom: 20px;
              display: flex;
              align-items: center;
              justify-content: space-between;
              box-shadow: 0 1px 3px rgba(0,0,0,0.05);
            }
            .btn {
              padding: 6px 15px;
              border-radius: 6px;
              font-size: 9pt;
              font-weight: 600;
              cursor: pointer;
              border: none;
              transition: all 0.2s;
            }
            .btn-primary { background-color: #1e3a8a; color: #ffffff; }
            .btn-primary:hover { background-color: #1e40af; }
            .btn-close { background-color: #e2e8f0; color: #334155; }
            .btn-close:hover { background-color: #cbd5e1; }
            
            /* KOP SURAT RESMI BPS */
            .kop-header {
              text-align: center;
              border-bottom: 3px double #1e293b;
              padding-bottom: 10px;
              margin-bottom: 16px;
            }
            .kop-instansi {
              font-size: 13pt;
              font-weight: 800;
              letter-spacing: 0.5px;
              color: #0f172a;
              text-transform: uppercase;
              margin: 0;
            }
            .kop-alamat {
              font-size: 8.5pt;
              color: #475569;
              margin: 3px 0 0;
            }
            .kop-aplikasi {
              margin-top: 5px;
              font-weight: bold;
              font-size: 9.5pt;
              color: #1e3a8a;
              letter-spacing: 0.3px;
              text-transform: uppercase;
            }

            .doc-title {
              text-align: center;
              margin: 12px 0 12px;
            }
            .doc-title h2 {
              margin: 0;
              font-size: 11pt;
              font-weight: 700;
              color: #0f172a;
              text-transform: uppercase;
              letter-spacing: 0.5px;
            }
            .doc-title p {
              margin: 2px 0 0;
              font-size: 9pt;
              color: #475569;
            }

            .meta-box {
              background-color: #f8fafc;
              border: 1px solid #e2e8f0;
              border-radius: 8px;
              padding: 8px 12px;
              margin-bottom: 14px;
              display: grid;
              grid-template-columns: repeat(2, 1fr);
              gap: 6px;
              font-size: 8.5pt;
            }
            .meta-item { display: flex; }
            .meta-label { width: 120px; font-weight: 600; color: #475569; }
            .meta-val { font-weight: 700; color: #0f172a; }

            .kpi-row {
              display: grid;
              grid-template-columns: repeat(4, 1fr);
              gap: 8px;
              margin-bottom: 14px;
            }
            .kpi-card {
              border: 1px solid #e2e8f0;
              border-radius: 8px;
              padding: 8px;
              text-align: center;
              background: #ffffff;
            }
            .kpi-num { font-size: 14pt; font-weight: 800; margin: 2px 0 0; }
            .kpi-label { font-size: 7.5pt; color: #64748b; font-weight: 600; text-transform: uppercase; }

            table {
              width: 100%;
              border-collapse: collapse;
              margin-top: 8px;
              font-size: ${isSemua ? '8.5pt' : '8pt'};
            }
            th {
              background-color: #1e3a8a;
              color: #ffffff;
              font-weight: 700;
              padding: 6px 4px;
              border: 1px solid #1e3a8a;
              text-align: center;
            }
            td {
              padding: 5px 4px;
              border: 1px solid #cbd5e1;
              vertical-align: middle;
            }
            tbody tr:nth-child(even) { background-color: #f8fafc; }
            .total-row td {
              background-color: #f1f5f9;
              font-weight: 700;
              border-top: 2px solid #94a3b8;
            }

            .sig-section {
              margin-top: 30px;
              display: flex;
              justify-content: space-between;
              page-break-inside: avoid;
            }
            .sig-box {
              width: 240px;
              text-align: center;
              font-size: 9pt;
            }
            .sig-space { height: 55px; }
            .sig-name {
              font-weight: 700;
              text-decoration: underline;
              margin: 0;
            }
            .sig-title {
              font-size: 8pt;
              color: #64748b;
              margin-top: 2px;
            }

            /* Lampiran Foto Bukti Dukung Cetak Styling */
            .print-task-group {
              margin-bottom: 16px;
              border: 1px solid #cbd5e1;
              border-radius: 6px;
              overflow: hidden;
              page-break-inside: avoid;
              break-inside: avoid;
            }
            .print-task-header {
              background-color: #1e3a8a;
              color: #ffffff;
              font-size: 8.5pt;
              font-weight: 700;
              padding: 6px 10px;
              display: flex;
              justify-content: space-between;
              align-items: center;
            }
            .print-photo-grid {
              display: grid;
              grid-template-columns: repeat(2, 1fr);
              gap: 12px;
              padding: 12px;
              background-color: #f8fafc;
            }
            .print-photo-card {
              border: 1px solid #e2e8f0;
              border-radius: 6px;
              background-color: #ffffff;
              padding: 8px;
              page-break-inside: avoid;
              break-inside: avoid;
              display: flex;
              flex-direction: column;
            }
            .print-photo-box {
              width: 100%;
              height: 190px;
              background-color: #0f172a;
              border-radius: 4px;
              overflow: hidden;
              margin-bottom: 6px;
              display: flex;
              align-items: center;
              justify-content: center;
            }
            .print-photo-img {
              width: 100%;
              height: 100%;
              object-fit: contain;
              display: block;
            }
            .print-photo-meta {
              font-size: 7.5pt;
              line-height: 1.4;
              color: #1e293b;
            }

            @media print {
              .no-print { display: none !important; }
              body { padding: 0; }
              -webkit-print-color-adjust: exact;
              print-color-adjust: exact;
            }
          </style>
        \x3C/head\x3E
        \x3Cbody>
          <div class="no-print">
            <div style="font-weight: 600; color: #334155;">
              <span>Dokumen Siap Dicetak</span> &bull; 
              <span style="font-size: 8.5pt; color: #64748b;">Pilih 'Save as PDF' di dialog printer browser untuk menyimpan file PDF.</span>
            </div>
            <div style="display: flex; gap: 8px;">
              <button onclick="window.close()" class="btn btn-close">Tutup</button>
              <button onclick="window.print()" class="btn btn-primary">&#128438; Cetak Sekarang</button>
            </div>
          </div>

          <div class="kop-header">
            <h1 class="kop-instansi">BADAN PUSAT STATISTIK PROVINSI KALIMANTAN BARAT</h1>
            <p class="kop-alamat">Jl. Sutan Syahrir No. 24/42, Pontianak 78116 | Telp: (0561) 732049 | Email: bps6100@bps.go.id</p>
            <div class="kop-aplikasi">Sistem Monitoring Pelayanan, Keamanan dan Kebersihan Umum (SIMPEL-KU)</div>
          </div>

          <div class="doc-title">
            <h2>${isSemua ? 'REKAPITULASI CAPAIAN KINERJA OPERASIONAL PEGAWAI' : 'LAPORAN DETAIL MONITORING & EVALUASI TUGAS PEGAWAI'}</h2>
            <p>Periode: <strong>${escapeHtml(periode.labelPeriode || '')}</strong></p>
          </div>

          <div class="meta-box">
            ${isSemua ? `
              <div class="meta-item"><span class="meta-label">Total Pegawai</span><span class="meta-val">: ${summary.totalPegawai || 0} Petugas</span></div>
              <div class="meta-item"><span class="meta-label">Bulan Pelaporan</span><span class="meta-val">: ${escapeHtml(periode.labelPeriode || '')}</span></div>
              <div class="meta-item"><span class="meta-label">Status Kepatuhan</span><span class="meta-val">: ${summary.persen || 0}% Terpenuhi</span></div>
              <div class="meta-item"><span class="meta-label">Tanggal Cetak</span><span class="meta-val">: ${tglCetakStr}</span></div>
            ` : `
              <div class="meta-item"><span class="meta-label">Nama Pegawai</span><span class="meta-val">: ${escapeHtml(d.pegawai?.namaPegawai || '')}</span></div>
              <div class="meta-item"><span class="meta-label">Unit Kerja</span><span class="meta-val">: ${escapeHtml(d.pegawai?.unit || '')} (${escapeHtml(d.pegawai?.role || '')})</span></div>
              <div class="meta-item"><span class="meta-label">Username / Akun</span><span class="meta-val">: @${escapeHtml(d.pegawai?.username || '')}</span></div>
              <div class="meta-item"><span class="meta-label">Bulan Pelaporan</span><span class="meta-val">: ${escapeHtml(periode.labelPeriode || '')}</span></div>
            `}
          </div>

          <div class="kpi-row">
            <div class="kpi-card">
              <div class="kpi-label">Total Target Tugas</div>
              <div class="kpi-num" style="color: #0f172a;">${summary.totalTarget || 0}</div>
            </div>
            <div class="kpi-card">
              <div class="kpi-label">Tugas Selesai</div>
              <div class="kpi-num" style="color: #047857;">${summary.totalSelesai || 0}</div>
            </div>
            <div class="kpi-card">
              <div class="kpi-label">Belum Dikerjakan</div>
              <div class="kpi-num" style="color: #be123c;">${summary.totalBelum || 0}</div>
            </div>
            <div class="kpi-card">
              <div class="kpi-label">Tingkat Capaian</div>
              <div class="kpi-num" style="color: #1e3a8a;">${summary.persen || 0}%</div>
            </div>
          </div>

          ${contentTableHtml}

          <!-- LEMBAR PENGESAHAN TANDA TANGAN (Format Resmi BPS) -->
          <div class="sig-section">
            <div class="sig-box">
              <p style="margin: 0;">
                <span style="font-size: 8pt; color: #64748b; display: block; margin-bottom: 2px;">Petugas Pelaksana:</span>
                <strong>${jabatanKiri}</strong>
              </p>
              <div class="sig-space"></div>
              <p class="sig-name">( ${namaTandaTanganKiri} )</p>
              <p class="sig-title">${isSemua ? 'Koordinator Tim' : `@${escapeHtml(d.pegawai?.username || '')}`}</p>
            </div>
            <div class="sig-box">
              <p style="margin: 0;">
                Pontianak, ${tglCetakStr}<br>
                Mengetahui,<br>
                <strong>Kasubbag Umum BPS Prov. Kalbar</strong>
              </p>
              <div class="sig-space"></div>
              <p class="sig-name">( .................................................... )</p>
              <p class="sig-title">NIP. ........................................</p>
            </div>
          </div>

          <!-- LAMPIRAN DOKUMENTASI FOTO BUKTI DUKUNG PELAKSANAAN TUGAS -->
          ${renderLampiranHtmlForPrint(d.buktiDukung, periode)}

        \x3C/body\x3E
        \x3C/html\x3E
      `;

      printWindow.document.open();
      printWindow.document.write(printHtml);
      printWindow.document.close();
      setTimeout(function() {
        try {
          if (printWindow && !printWindow.closed) {
            printWindow.focus();
            printWindow.print();
          }
        } catch (e) {}
      }, 500);
    }



    /**
     * ========================================================================
     * FITUR: GENERATE REKAPITULASI DOKUMEN PER KEGIATAN & BUAT KIPAPP
     * ========================================================================
     */
    let _lastGeneratedDokumenData = null;
    let _isGeneratingDokumen = false;
    let _isGeneratingKipapp = false;
    let _accumulatedDocItems = [];
    let _accumulatedDocData = null;
    let _accumulatedKipappItems = [];
    let _accumulatedKipappData = null;

    function renderBatchProgressUI(tipe, current, total, pct, detailText) {
      const resArea = document.getElementById('rekapKegiatanResultArea');
      if (!resArea) return;

      resArea.classList.remove('hidden');
      const isPdf = (tipe === 'kipapp');
      const title = isPdf ? 'Mengekspor PDF & Menyusun Kipapp...' : 'Membuat Dokumen Google Docs Per Kegiatan...';
      const borderSpin = isPdf ? 'border-emerald-600' : 'border-blue-600';
      const barColor = isPdf ? 'bg-emerald-600' : 'bg-blue-600';
      const textColor = isPdf ? 'text-emerald-700' : 'text-blue-700';
      const totalDisplay = (total !== null && total !== undefined && total > 0) ? total : '...';

      resArea.innerHTML = `
        <div class="space-y-2.5 py-1">
          <div class="flex items-center justify-between text-xs">
            <div class="flex items-center gap-2">
              <div class="w-4 h-4 border-2 ${borderSpin} border-t-transparent rounded-full animate-spin flex-shrink-0"></div>
              <span class="font-bold text-slate-800">${title}</span>
            </div>
            <span class="font-extrabold ${textColor} text-xs">${pct}%</span>
          </div>

          <div class="w-full bg-slate-100 rounded-full h-2.5 overflow-hidden border border-slate-200/80">
            <div class="h-2.5 rounded-full transition-all duration-300 ease-out ${barColor}" style="width: ${pct}%"></div>
          </div>

          <div class="flex items-center justify-between text-[11px] text-slate-500">
            <span class="truncate">${escapeHtml(detailText || '')}</span>
            <span class="font-semibold text-slate-700 flex-shrink-0 ml-2">${current} / ${totalDisplay} Kegiatan</span>
          </div>
          <div class="text-[10px] text-slate-400 italic flex items-center gap-1">
            <i class="fa-solid fa-shield-halved text-blue-500 text-[10px]"></i>
            <span>Pemrosesan bertahap aktif: efisien, anti-timeout, dan bebas duplikasi di Google Drive.</span>
          </div>
        </div>
      `;
    }

    function renderBatchErrorUI(tipe, failedIndex, total, errorMsg) {
      const resArea = document.getElementById('rekapKegiatanResultArea');
      if (!resArea) return;

      const isPdf = (tipe === 'kipapp');
      const resumeFn = isPdf ? `executeGenerateKipappDanPdf(${failedIndex})` : `executeGenerateDokumenPerKegiatan(${failedIndex})`;
      const restartFn = isPdf ? `executeGenerateKipappDanPdf(0)` : `executeGenerateDokumenPerKegiatan(0)`;

      resArea.innerHTML = `
        <div class="p-3.5 bg-rose-50 border border-rose-200 rounded-xl text-rose-800 space-y-2.5">
          <div class="flex items-start gap-2.5">
            <i class="fa-solid fa-circle-exclamation text-rose-600 mt-0.5 text-base flex-shrink-0"></i>
            <div>
              <strong class="font-bold text-xs block">Proses Terhenti pada Kegiatan ${failedIndex + 1}${total ? ' dari ' + total : ''}</strong>
              <p class="text-[11px] text-rose-700 mt-0.5">${escapeHtml(errorMsg || 'Terjadi kesalahan jaringan atau respons server.')}</p>
            </div>
          </div>
          <div class="flex items-center gap-2 pt-1 flex-wrap">
            <button type="button" onclick="${resumeFn}" class="px-3.5 py-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded-lg text-xs font-bold transition flex items-center gap-1.5 shadow-xs cursor-pointer active:scale-95">
              <i class="fa-solid fa-rotate-right text-xs"></i>
              <span>Lanjutkan Proses (Mulai Kegiatan ${failedIndex + 1})</span>
            </button>
            <button type="button" onclick="${restartFn}" class="px-3 py-1.5 bg-white hover:bg-rose-100 text-rose-700 border border-rose-300 rounded-lg text-xs font-semibold transition cursor-pointer">
              <span>Ulangi dari Awal</span>
            </button>
          </div>
        </div>
      `;
    }

    function resetSavedDocsUiState() {
      _currentGeneratedStatus = null;
      const resArea = document.getElementById('rekapKegiatanResultArea');
      if (resArea) {
        resArea.classList.add('hidden');
        resArea.innerHTML = '';
      }
      updateDocGenButtonsFromStatus(null);
    }

    function isStatusMatchingSelection(status, targetUser, bulan, tahun) {
      if (!status) return false;
      const norm = (v) => String(v || '').toLowerCase().replace(/[^a-z0-9]/g, '');
      const uTarget = norm(targetUser);
      const uStatus = norm(status.username);
      const nStatus = norm(status.namaPegawai);
      const userMatch = !uTarget || uTarget === uStatus || uTarget === nStatus;
      return userMatch && Number(status.bulan) === Number(bulan) && Number(status.tahun) === Number(tahun);
    }

    function updateDocGenButtonsFromStatus(status) {
      const btnGen = document.getElementById('btnGenerateDokumenKegiatan');
      const btnKipapp = document.getElementById('btnBuatKipapp');

      if (btnGen) {
        btnGen.className = 'px-3.5 py-2 rounded-xl text-xs font-bold transition flex items-center gap-1.5 shadow-xs';
        if (status && status.hasSavedDocs && !status.docsHasChanges) {
          btnGen.disabled = true;
          btnGen.classList.add('bg-slate-100', 'text-emerald-700', 'border', 'border-emerald-200', 'cursor-default');
          btnGen.innerHTML = '<i class="fa-solid fa-circle-check text-xs"></i><span>Dokumen Mutakhir</span>';
        } else if (status && status.hasSavedDocs && status.docsHasChanges) {
          btnGen.disabled = false;
          btnGen.classList.add('bg-amber-600', 'hover:bg-amber-700', 'text-white', 'cursor-pointer', 'active:scale-95');
          btnGen.innerHTML = '<i class="fa-solid fa-rotate text-xs"></i><span>Generate Ulang Dokumen</span>';
        } else {
          btnGen.disabled = false;
          btnGen.classList.add('bg-blue-600', 'hover:bg-blue-700', 'text-white', 'cursor-pointer', 'active:scale-95');
          btnGen.innerHTML = '<i class="fa-solid fa-wand-magic-sparkles text-xs"></i><span>Generate Dokumen Kegiatan</span>';
        }
      }

      if (btnKipapp) {
        btnKipapp.className = 'px-3.5 py-2 rounded-xl text-xs font-bold transition items-center gap-1.5 shadow-xs';
        if (!status || (!status.hasSavedDocs && !status.hasSavedKipapp)) {
          btnKipapp.classList.add('hidden');
          btnKipapp.disabled = false;
          btnKipapp.innerHTML = '<i class="fa-solid fa-table-list text-xs"></i><span>Buat Kipapp</span>';
        } else if (status.hasSavedKipapp && !status.kipappHasChanges) {
          btnKipapp.classList.add('inline-flex', 'bg-slate-100', 'text-emerald-700', 'border', 'border-emerald-200', 'cursor-default');
          btnKipapp.disabled = true;
          btnKipapp.innerHTML = '<i class="fa-solid fa-circle-check text-xs"></i><span>Kipapp Mutakhir</span>';
        } else if (status.hasSavedKipapp && status.kipappHasChanges) {
          btnKipapp.classList.add('inline-flex', 'bg-amber-600', 'hover:bg-amber-700', 'text-white', 'cursor-pointer', 'active:scale-95');
          btnKipapp.disabled = false;
          btnKipapp.innerHTML = '<i class="fa-solid fa-rotate text-xs"></i><span>Generate Ulang Kipapp</span>';
        } else {
          btnKipapp.classList.add('inline-flex', 'bg-emerald-600', 'hover:bg-emerald-700', 'text-white', 'cursor-pointer', 'active:scale-95');
          btnKipapp.disabled = false;
          btnKipapp.innerHTML = '<i class="fa-solid fa-table-list text-xs"></i><span>Buat Kipapp</span>';
        }
      }
    }

    function applySavedGeneratedDocsState(status) {
      _currentGeneratedStatus = status || null;
      const resArea = document.getElementById('rekapKegiatanResultArea');
      updateDocGenButtonsFromStatus(status);

      if (!resArea) return;
      if (!status || (!status.hasSavedDocs && !status.hasSavedKipapp)) {
        resArea.classList.add('hidden');
        resArea.innerHTML = '';
        return;
      }

      resArea.classList.remove('hidden');
      if (status.hasSavedKipapp && status.kipappResult) {
        _accumulatedKipappData = status.kipappResult;
        _lastGeneratedDokumenData = status.docsResult || null;
        renderHasilKipappDanPdfUI(status.kipappResult, status);
      } else if (status.hasSavedDocs && status.docsResult) {
        _lastGeneratedDokumenData = status.docsResult;
        renderHasilGenerateDokumenUI(status.docsResult, status);
      }
    }

    function renderSavedStatusNoticeHtml(st, viewType) {
      if (!st) return '';
      const isKipappView = (viewType === 'kipapp');
      const relevantChanged = isKipappView ? Boolean(st.hasChanges) : Boolean(st.docsHasChanges);

      if (!relevantChanged) {
        return `
          <div class="px-3 py-2 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-[11px] flex items-center justify-between gap-2 flex-wrap">
            <span class="flex items-center gap-1.5 font-semibold">
              <i class="fa-solid fa-circle-check text-emerald-600"></i>
              <span>${isKipappView ? 'Dokumen, PDF &amp; Kipapp tersimpan dan mutakhir (tidak ada perubahan data).' : 'Dokumen Google Docs tersimpan dan mutakhir (tidak ada perubahan data).'}</span>
            </span>
            <span class="text-[10px] text-emerald-700 font-medium">Siap dibuka/diunduh tanpa generate ulang</span>
          </div>
        `;
      }

      const reasonText = st.changeReason ? ` (${escapeHtml(st.changeReason)})` : '';
      const regenAction = (isKipappView && !st.docsHasChanges)
        ? 'executeGenerateKipappDanPdf(0, true)'
        : 'executeGenerateDokumenPerKegiatan(0, true)';
      const regenLabel = (isKipappView && !st.docsHasChanges)
        ? 'Generate Ulang Kipapp'
        : 'Generate Ulang Dokumen';

      return `
        <div class="px-3 py-2 rounded-lg bg-amber-50 border border-amber-200 text-amber-900 text-[11px] flex items-center justify-between gap-2 flex-wrap">
          <span class="flex items-center gap-1.5 font-semibold">
            <i class="fa-solid fa-triangle-exclamation text-amber-600"></i>
            <span>Terdeteksi perubahan data${reasonText}. Dokumen sebelumnya masih dapat diakses, atau perbarui sekarang.</span>
          </span>
          <button type="button" onclick="${regenAction}" class="px-2.5 py-1 bg-amber-600 hover:bg-amber-700 text-white rounded-md text-[10px] font-bold transition cursor-pointer flex items-center gap-1 shadow-2xs">
            <i class="fa-solid fa-rotate"></i>
            <span>${regenLabel}</span>
          </button>
        </div>
      `;
    }

    async function executeGenerateDokumenPerKegiatan(resumeStartIndex = 0, forceRegen = false) {
      if (_isGeneratingDokumen) {
        showToast('Proses generate dokumen sedang berjalan. Mohon tunggu...', 'info');
        return;
      }

      const role = (currentUser?.role || '').toLowerCase();
      const isManager = role.includes('admin') || role.includes('supervisor') || role.includes('kabag') || role.includes('umum');

      let scope = document.querySelector('input[name="exportScope"]:checked')?.value || 'individu';
      if (!isManager) scope = 'individu';

      let targetUser = '';
      if (scope === 'individu') {
        if (isManager) {
          targetUser = document.getElementById('exportEmployeeSelect')?.value || currentUser?.username;
        } else {
          targetUser = currentUser?.username;
        }
      } else {
        const radioIndividu = document.getElementById('radioScopeIndividu');
        if (radioIndividu) {
          radioIndividu.checked = true;
          onExportScopeChange();
          targetUser = document.getElementById('exportEmployeeSelect')?.value || currentUser?.username;
        }
      }

      const bulan = document.getElementById('exportMonthSelect')?.value || (new Date().getMonth() + 1);
      const tahun = document.getElementById('exportYearSelect')?.value || new Date().getFullYear();

      if (!targetUser) {
        showToast('Silakan pilih pegawai terlebih dahulu.', 'warning');
        return;
      }

      const startIdxNum = Math.max(0, Number(resumeStartIndex) || 0);
      if (
        startIdxNum === 0 &&
        !forceRegen &&
        isStatusMatchingSelection(_currentGeneratedStatus, targetUser, bulan, tahun) &&
        _currentGeneratedStatus.hasSavedDocs &&
        !_currentGeneratedStatus.docsHasChanges &&
        _currentGeneratedStatus.docsResult
      ) {
        showToast('Dokumen sudah mutakhir dan tidak ada perubahan data. Menampilkan dokumen tersimpan.', 'info');
        renderHasilGenerateDokumenUI(_currentGeneratedStatus.docsResult, _currentGeneratedStatus);
        updateDocGenButtonsFromStatus(_currentGeneratedStatus);
        return;
      }

      const btnGen = document.getElementById('btnGenerateDokumenKegiatan');
      const btnKipapp = document.getElementById('btnBuatKipapp');

      _isGeneratingDokumen = true;
      if (btnGen) {
        btnGen.disabled = true;
        btnGen.innerHTML = '<div class="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin"></div><span>Memproses Dokumen...</span>';
      }

      const BATCH_SIZE = 4;
      const MAX_RETRIES = 3;
      let startIndex = startIdxNum;

      if (startIndex === 0) {
        _accumulatedDocItems = [];
        _accumulatedDocData = null;
      }

      let totalItems = _accumulatedDocData ? _accumulatedDocData.totalItems : null;

      try {
        while (true) {
          const currentProgress = startIndex;
          const pct = totalItems ? Math.min(99, Math.round((currentProgress / totalItems) * 100)) : 5;
          renderBatchProgressUI('docs', currentProgress, totalItems, pct, `Menyiapkan & memproses batch kegiatan ${startIndex + 1}...`);

          let res = null;
          let batchSuccess = false;
          let lastErrorMessage = '';

          for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
            try {
              res = await callBackend('generateDokumenPerKegiatan', {
                token: sessionToken,
                targetUsername: targetUser,
                bulan: bulan,
                tahun: tahun,
                startIndex: startIndex,
                batchSize: BATCH_SIZE,
                forceRegen: Boolean(forceRegen)
              });

              if (res && res.success && res.data) {
                batchSuccess = true;
                break;
              } else {
                lastErrorMessage = (res && res.message) ? res.message : 'Terjadi kendala saat memproses dokumen.';
              }
            } catch (err) {
              lastErrorMessage = err.message || 'Kesalahan jaringan/server.';
            }

            if (attempt < MAX_RETRIES) {
              renderBatchProgressUI('docs', currentProgress, totalItems, pct, `Koneksi tersendat, mencoba ulang (percobaan ${attempt + 1}/${MAX_RETRIES})...`);
              await new Promise(r => setTimeout(r, 1500 * attempt));
            }
          }

          if (!batchSuccess) {
            _isGeneratingDokumen = false;
            updateDocGenButtonsFromStatus(_currentGeneratedStatus);
            renderBatchErrorUI('docs', startIndex, totalItems, lastErrorMessage);
            showToast('Gagal memproses kegiatan: ' + lastErrorMessage, 'error');
            return;
          }

          _accumulatedDocData = res.data;
          totalItems = res.data.totalItems || 0;

          if (Array.isArray(res.data.items)) {
            _accumulatedDocItems.push(...res.data.items);
          }

          // Periksa apakah seluruh kegiatan telah selesai diproses
          if (res.data.isComplete || res.data.nextIndex === null || res.data.nextIndex === undefined || startIndex + BATCH_SIZE >= totalItems) {
            renderBatchProgressUI('docs', totalItems, totalItems, 100, 'Selesai! Menyusun tampilan hasil...');
            break;
          }

          startIndex = res.data.nextIndex;
        }

        // Proses berhasil sepenuhnya
        _isGeneratingDokumen = false;

        _accumulatedDocData.items = _accumulatedDocItems;
        _lastGeneratedDokumenData = _accumulatedDocData;

        if (_accumulatedDocData.generatedStatus) {
          _currentGeneratedStatus = _accumulatedDocData.generatedStatus;
          if (_lastExportReportData && _lastExportReportData.tipe === 'individu') {
            _lastExportReportData.generatedStatus = _accumulatedDocData.generatedStatus;
          }
        }

        showToast(_accumulatedDocData.message || 'Dokumen rekapitulasi per kegiatan berhasil dibuat!', 'success');

        if (_currentGeneratedStatus) {
          updateDocGenButtonsFromStatus(_currentGeneratedStatus);
        } else {
          if (btnGen) {
            btnGen.disabled = false;
            btnGen.innerHTML = '<i class="fa-solid fa-wand-magic-sparkles text-xs"></i><span>Generate Dokumen Kegiatan</span>';
          }
          if (btnKipapp) {
            btnKipapp.classList.remove('hidden');
            btnKipapp.classList.add('inline-flex');
          }
        }

        renderHasilGenerateDokumenUI(_accumulatedDocData, _currentGeneratedStatus);

      } catch (fatalErr) {
        _isGeneratingDokumen = false;
        updateDocGenButtonsFromStatus(_currentGeneratedStatus);
        renderBatchErrorUI('docs', startIndex, totalItems, fatalErr.message);
        showToast('Kesalahan: ' + fatalErr.message, 'error');
      }
    }

    function renderHasilGenerateDokumenUI(d, statusOpt) {
      const resArea = document.getElementById('rekapKegiatanResultArea');
      if (!resArea) return;
      resArea.classList.remove('hidden');

      const st = statusOpt || _currentGeneratedStatus;
      const statusBannerHtml = renderSavedStatusNoticeHtml(st, 'docs');

      const items = d.items || [];
      const itemsHtml = items.map(it => {
        const statusCls = it.action === 'updated'
          ? 'text-amber-600'
          : (it.action === 'unchanged' ? 'text-blue-600' : 'text-emerald-600');
        const statusLbl = it.action === 'updated'
          ? 'Diperbarui'
          : (it.action === 'unchanged' ? 'Tersimpan (Mutakhir)' : 'Dibuat Baru');
        return `
        <div class="flex items-center justify-between p-2 rounded-lg bg-slate-50 border border-slate-200/80 text-[11px]">
          <div class="flex items-center gap-2 overflow-hidden">
            <span class="w-5 h-5 rounded-full bg-blue-100 text-blue-700 font-bold flex items-center justify-center text-[10px] flex-shrink-0">${it.no}</span>
            <div class="truncate">
              <span class="font-bold text-slate-800 block truncate">${escapeHtml(it.ruangan && it.ruangan !== '-' && it.ruangan !== 'Area Umum' && it.ruangan !== 'Umum' ? (it.ruangan + ' - ' + it.kegiatan) : it.kegiatan)}</span>
              <span class="text-[10px] text-slate-500">${it.kuantitas} checklist terlaksana &bull; ${it.totalFoto} foto terlampir &bull; Status: <strong class="${statusCls}">${statusLbl}</strong></span>
            </div>
          </div>
          <a href="${it.docUrl}" target="_blank" class="px-2.5 py-1 bg-white hover:bg-blue-50 text-blue-700 font-bold rounded-lg border border-blue-200 transition flex items-center gap-1 text-[10px] flex-shrink-0 ml-2 shadow-2xs">
            <i class="fa-solid fa-arrow-up-right-from-square"></i>
            <span>Buka Docs</span>
          </a>
        </div>
      `;
      }).join('');

      resArea.innerHTML = `
        <div class="space-y-2.5">
          ${statusBannerHtml}
          <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-slate-100">
            <div>
              <span class="font-extrabold text-emerald-700 flex items-center gap-1.5 text-xs">
                <i class="fa-solid fa-circle-check text-emerald-600"></i>
                <span>${items.length} Dokumen Google Docs Siap (${escapeHtml(d.namaPegawai)} - ${escapeHtml(d.periodeStr)})</span>
              </span>
              <p class="text-[10px] text-slate-500 mt-0.5">Setiap kegiatan tersimpan tersendiri dalam folder Bukti Dukung tanpa duplikasi.</p>
            </div>
            <div class="flex items-center gap-2">
              ${d.folderBuktiDukungUrl ? `
                <a href="${d.folderBuktiDukungUrl}" target="_blank" class="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-lg border border-slate-300 transition flex items-center gap-1 text-[10px] shadow-2xs">
                  <i class="fa-solid fa-folder-open text-amber-600"></i>
                  <span>Folder Bukti Dukung</span>
                </a>
              ` : ''}
            </div>
          </div>

          <div class="max-h-44 overflow-y-auto space-y-1.5 pr-1">
            ${itemsHtml}
          </div>

          <div class="p-2.5 rounded-xl bg-emerald-50/80 border border-emerald-200 flex items-center justify-between gap-2">
            <div class="text-[11px] text-emerald-800">
              <strong>Langkah Berikutnya:</strong> Klik tombol <strong>${st && st.hasSavedKipapp && !st.kipappHasChanges ? 'Lihat Kipapp Tersimpan' : (st && st.hasSavedKipapp ? 'Generate Ulang Kipapp' : 'Buat Kipapp')}</strong> untuk membuka atau menyusun Google Sheets Kipapp &amp; PDF.
            </div>
            <button type="button" onclick="executeGenerateKipappDanPdf()" class="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold transition flex items-center gap-1 shadow-xs flex-shrink-0 cursor-pointer active:scale-95">
              <i class="fa-solid fa-table-list"></i>
              <span>${st && st.hasSavedKipapp && !st.kipappHasChanges ? 'Buka Hasil Kipapp' : (st && st.hasSavedKipapp ? 'Generate Ulang Kipapp' : 'Buat Kipapp Sekarang')}</span>
            </button>
          </div>
        </div>
      `;
    }

    async function executeGenerateKipappDanPdf(resumeStartIndex = 0, forceRegen = false) {
      if (_isGeneratingKipapp) {
        showToast('Proses pembuatan Kipapp & PDF sedang berjalan. Mohon tunggu...', 'info');
        return;
      }

      const role = (currentUser?.role || '').toLowerCase();
      const isManager = role.includes('admin') || role.includes('supervisor') || role.includes('kabag') || role.includes('umum');

      let scope = document.querySelector('input[name="exportScope"]:checked')?.value || 'individu';
      if (!isManager) scope = 'individu';

      let targetUser = '';
      if (scope === 'individu') {
        if (isManager) {
          targetUser = document.getElementById('exportEmployeeSelect')?.value || currentUser?.username;
        } else {
          targetUser = currentUser?.username;
        }
      } else {
        targetUser = document.getElementById('exportEmployeeSelect')?.value || currentUser?.username;
      }

      const bulan = document.getElementById('exportMonthSelect')?.value || (new Date().getMonth() + 1);
      const tahun = document.getElementById('exportYearSelect')?.value || new Date().getFullYear();

      if (!targetUser) {
        showToast('Silakan pilih pegawai terlebih dahulu.', 'warning');
        return;
      }

      const startIdxNum = Math.max(0, Number(resumeStartIndex) || 0);
      if (
        startIdxNum === 0 &&
        !forceRegen &&
        isStatusMatchingSelection(_currentGeneratedStatus, targetUser, bulan, tahun) &&
        _currentGeneratedStatus.hasSavedKipapp &&
        !_currentGeneratedStatus.kipappHasChanges &&
        _currentGeneratedStatus.kipappResult
      ) {
        showToast('Kipapp & PDF sudah mutakhir dan tidak ada perubahan data. Menampilkan hasil tersimpan.', 'info');
        renderHasilKipappDanPdfUI(_currentGeneratedStatus.kipappResult, _currentGeneratedStatus);
        updateDocGenButtonsFromStatus(_currentGeneratedStatus);
        return;
      }

      const btnKipapp = document.getElementById('btnBuatKipapp');

      _isGeneratingKipapp = true;
      if (btnKipapp) {
        btnKipapp.disabled = true;
        btnKipapp.innerHTML = '<div class="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin"></div><span>Menyusun Kipapp & PDF...</span>';
      }

      const BATCH_SIZE = 4;
      const MAX_RETRIES = 3;
      let startIndex = startIdxNum;

      if (startIndex === 0) {
        _accumulatedKipappItems = [];
        _accumulatedKipappData = null;
      }

      let totalItems = _accumulatedKipappData ? _accumulatedKipappData.totalItems : null;

      try {
        while (true) {
          const currentProgress = startIndex;
          const pct = totalItems ? Math.min(99, Math.round((currentProgress / totalItems) * 100)) : 5;
          renderBatchProgressUI('kipapp', currentProgress, totalItems, pct, `Mengekspor PDF & menyusun kegiatan ${startIndex + 1}...`);

          let res = null;
          let batchSuccess = false;
          let lastErrorMessage = '';

          for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
            try {
              res = await callBackend('generateKipappDanPdf', {
                token: sessionToken,
                targetUsername: targetUser,
                bulan: bulan,
                tahun: tahun,
                startIndex: startIndex,
                batchSize: BATCH_SIZE,
                forceRegen: Boolean(forceRegen)
              });

              if (res && res.success && res.data) {
                batchSuccess = true;
                break;
              } else {
                lastErrorMessage = (res && res.message) ? res.message : 'Terjadi kendala saat menyusun Kipapp & PDF.';
              }
            } catch (err) {
              lastErrorMessage = err.message || 'Kesalahan jaringan/server.';
            }

            if (attempt < MAX_RETRIES) {
              renderBatchProgressUI('kipapp', currentProgress, totalItems, pct, `Koneksi tersendat, mencoba ulang (percobaan ${attempt + 1}/${MAX_RETRIES})...`);
              await new Promise(r => setTimeout(r, 1500 * attempt));
            }
          }

          if (!batchSuccess) {
            _isGeneratingKipapp = false;
            updateDocGenButtonsFromStatus(_currentGeneratedStatus);
            renderBatchErrorUI('kipapp', startIndex, totalItems, lastErrorMessage);
            showToast('Gagal memproses Kipapp & PDF: ' + lastErrorMessage, 'error');
            return;
          }

          _accumulatedKipappData = res.data;
          totalItems = res.data.totalItems || 0;

          // Ingat: pada batch terakhir, backend otomatis menyusun fullResults
          if (Array.isArray(res.data.items)) {
            _accumulatedKipappItems.push(...res.data.items);
          }

          if (res.data.isComplete || res.data.nextIndex === null || res.data.nextIndex === undefined || startIndex + BATCH_SIZE >= totalItems) {
            renderBatchProgressUI('kipapp', totalItems, totalItems, 100, 'Selesai! Google Sheets Kipapp & PDF berhasil diperbarui.');
            break;
          }

          startIndex = res.data.nextIndex;
        }

        _isGeneratingKipapp = false;

        // Jika pada batch terakhir backend telah mengembalikan full list di res.data.items, gunakan itu, jika tidak gunakan accumulated
        if (_accumulatedKipappData && (!_accumulatedKipappData.items || _accumulatedKipappData.items.length < totalItems)) {
          _accumulatedKipappData.items = _accumulatedKipappItems;
        }

        if (_accumulatedKipappData && _accumulatedKipappData.generatedStatus) {
          _currentGeneratedStatus = _accumulatedKipappData.generatedStatus;
          if (_lastExportReportData && _lastExportReportData.tipe === 'individu') {
            _lastExportReportData.generatedStatus = _accumulatedKipappData.generatedStatus;
          }
        }

        if (_currentGeneratedStatus) {
          updateDocGenButtonsFromStatus(_currentGeneratedStatus);
        } else if (btnKipapp) {
          btnKipapp.disabled = false;
          btnKipapp.innerHTML = '<i class="fa-solid fa-table-list text-xs"></i><span>Buat Kipapp</span>';
        }

        showToast(_accumulatedKipappData.message || 'Google Sheets Kipapp dan berkas PDF berhasil dibuat!', 'success');
        renderHasilKipappDanPdfUI(_accumulatedKipappData, _currentGeneratedStatus);

      } catch (fatalErr) {
        _isGeneratingKipapp = false;
        updateDocGenButtonsFromStatus(_currentGeneratedStatus);
        renderBatchErrorUI('kipapp', startIndex, totalItems, fatalErr.message);
        showToast('Kesalahan: ' + fatalErr.message, 'error');
      }
    }

    window.executeGenerateDokumenPerKegiatan = executeGenerateDokumenPerKegiatan;
    window.executeGenerateKipappDanPdf = executeGenerateKipappDanPdf;

    function renderHasilKipappDanPdfUI(d, statusOpt) {
      const resArea = document.getElementById('rekapKegiatanResultArea');
      if (!resArea) return;
      resArea.classList.remove('hidden');

      const st = statusOpt || _currentGeneratedStatus;
      const statusBannerHtml = renderSavedStatusNoticeHtml(st, 'kipapp');
      const ssIdMatch = String(d.kipappUrl || '').match(/\/spreadsheets\/d\/([a-zA-Z0-9_-]+)/);
      const xlsxDownloadUrl = ssIdMatch ? `https://docs.google.com/spreadsheets/d/${ssIdMatch[1]}/export?format=xlsx` : '';

      const defaultRencanaKinerja = 'Terlaksananya Pelaksanaan Kegiatan Keamanan dan Kebersihan serta Layanan Umum Perkantoran';
      const items = d.items || [];
      const rowsHtml = items.map(it => {
        const rencanaKinerja = it.rencanaKinerja || defaultRencanaKinerja;
        const tanggalMulai = it.tanggalMulai || '-';
        const tanggalSelesai = it.tanggalSelesai || '-';
        const kegiatan = it.kegiatan || it.uraianKegiatan || '-';
        const progres = (it.progres !== undefined && it.progres !== null) ? it.progres : 100;
        const capaian = it.capaian || it.rincianKegiatan || '-';
        const dataDukungRaw = String(it.dataDukung || it.linkPdf || '').trim();
        const isSafePdfUrl = /^https?:\/\//i.test(dataDukungRaw);

        return `
        <tr class="hover:bg-slate-50 transition border-b border-slate-100 align-top">
          <td class="p-2 text-slate-700 min-w-[200px]">${escapeHtml(rencanaKinerja)}</td>
          <td class="p-2 text-center font-mono text-slate-700 whitespace-nowrap">${escapeHtml(tanggalMulai)}</td>
          <td class="p-2 text-center font-mono text-slate-700 whitespace-nowrap">${escapeHtml(tanggalSelesai)}</td>
          <td class="p-2 font-medium text-slate-800 min-w-[180px]">${escapeHtml(kegiatan)}</td>
          <td class="p-2 text-center font-bold text-emerald-600 whitespace-nowrap">${escapeHtml(String(progres))}</td>
          <td class="p-2 text-slate-700 min-w-[220px]">${escapeHtml(capaian)}</td>
          <td class="p-2 min-w-[200px]">
            ${isSafePdfUrl ? `
              <a href="${escapeHtml(dataDukungRaw)}" target="_blank" rel="noopener noreferrer" title="${escapeHtml(dataDukungRaw)}" class="text-rose-600 hover:text-rose-800 underline text-[10px] break-all">
                ${escapeHtml(dataDukungRaw)}
              </a>
            ` : '-'}
          </td>
        </tr>
      `;
      }).join('');

      resArea.innerHTML = `
        <div class="space-y-3">
          ${statusBannerHtml}
          <!-- Banner Keberhasilan -->
          <div class="p-3 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 text-white shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <div>
              <span class="font-black text-sm flex items-center gap-1.5">
                <i class="fa-solid fa-circle-check"></i>
                <span>${d.fromSaved ? 'Kipapp &amp; PDF Tersimpan Siap Digunakan' : 'Kipapp &amp; PDF Berhasil Dibuat / Diperbarui!'}</span>
              </span>
              <p class="text-[10px] text-emerald-100 mt-0.5">
                Pegawai: <strong>${escapeHtml(d.namaPegawai)}</strong> &bull; Periode: <strong>${escapeHtml(d.periodeStr)}</strong>
              </p>
            </div>
            <div class="flex items-center gap-2 flex-wrap">
              ${d.kipappUrl ? `
                <a href="${d.kipappUrl}" target="_blank" class="px-3 py-1.5 bg-white text-emerald-800 hover:bg-emerald-50 rounded-lg text-xs font-bold transition flex items-center gap-1 shadow-xs">
                  <i class="fa-solid fa-file-excel text-emerald-600"></i>
                  <span>Buka Google Sheets Kipapp</span>
                </a>
              ` : ''}
              ${xlsxDownloadUrl ? `
                <a href="${xlsxDownloadUrl}" target="_blank" rel="noopener noreferrer" class="px-3 py-1.5 bg-emerald-700/80 hover:bg-emerald-800 text-white border border-white/25 rounded-lg text-xs font-bold transition flex items-center gap-1 shadow-xs">
                  <i class="fa-solid fa-download"></i>
                  <span>Unduh Excel (.xlsx)</span>
                </a>
              ` : ''}
            </div>
          </div>

          <!-- Tombol Pintasan Folder Drive -->
          <div class="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
            ${d.kipappUrl ? `
              <a href="${d.kipappUrl}" target="_blank" class="p-2.5 rounded-xl border border-emerald-200 bg-emerald-50/70 hover:bg-emerald-100/70 transition flex items-center gap-2">
                <i class="fa-solid fa-table text-emerald-600 text-base"></i>
                <div class="truncate">
                  <strong class="font-bold text-slate-800 block text-[11px] truncate">File Kipapp (Sheets)</strong>
                  <span class="text-[9px] text-slate-500">Tabel Rekapitulasi Resmi</span>
                </div>
              </a>
            ` : ''}
            ${d.folderPdfUrl ? `
              <a href="${d.folderPdfUrl}" target="_blank" class="p-2.5 rounded-xl border border-rose-200 bg-rose-50/70 hover:bg-rose-100/70 transition flex items-center gap-2">
                <i class="fa-solid fa-file-pdf text-rose-600 text-base"></i>
                <div class="truncate">
                  <strong class="font-bold text-slate-800 block text-[11px] truncate">Folder Bukti Dukung PDF</strong>
                  <span class="text-[9px] text-slate-500">PDF per kegiatan</span>
                </div>
              </a>
            ` : ''}
            ${d.folderBuktiDukungUrl ? `
              <a href="${d.folderBuktiDukungUrl}" target="_blank" class="p-2.5 rounded-xl border border-blue-200 bg-blue-50/70 hover:bg-blue-100/70 transition flex items-center gap-2">
                <i class="fa-solid fa-folder-open text-blue-600 text-base"></i>
                <div class="truncate">
                  <strong class="font-bold text-slate-800 block text-[11px] truncate">Folder Bukti Dukung Docs</strong>
                  <span class="text-[9px] text-slate-500">Google Docs per kegiatan</span>
                </div>
              </a>
            ` : ''}
          </div>

          <!-- Ringkasan Tabel Kipapp -->
          <div class="rounded-xl border border-slate-200 overflow-hidden bg-white">
            <div class="bg-slate-50 px-3 py-2 border-b border-slate-200 flex items-center justify-between text-[11px] font-bold text-slate-700">
              <span>Daftar Kegiatan Terhubung (${items.length} Baris)</span>
              <span class="text-[10px] text-slate-400">Sheet: Capaian Kegiatan</span>
            </div>
            <div class="max-h-48 overflow-auto">
              <table class="w-full text-left text-[11px] border-collapse">
                <thead class="bg-slate-100/95 text-slate-600 font-bold text-[10px] border-b border-slate-200 sticky top-0 z-10">
                  <tr>
                    <th class="p-2 whitespace-nowrap">Rencana Kinerja</th>
                    <th class="p-2 text-center whitespace-nowrap">Tanggal Mulai</th>
                    <th class="p-2 text-center whitespace-nowrap">Tanggal Selesai</th>
                    <th class="p-2 whitespace-nowrap">Kegiatan</th>
                    <th class="p-2 text-center whitespace-nowrap">Progres</th>
                    <th class="p-2 whitespace-nowrap">Capaian</th>
                    <th class="p-2 whitespace-nowrap">Data Dukung</th>
                  </tr>
                </thead>
                <tbody>
                  ${rowsHtml}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      `;
    }

    function openGenerateKipappModalFromPreview() {
      const scopeSel = document.getElementById('previewScopeSelect');
      const empSel = document.getElementById('previewEmployeeSelect');
      const scope = scopeSel ? scopeSel.value : 'individu';
      const targetUser = (scope === 'individu' && empSel) ? empSel.value : currentUser?.username;

      openExportModal(targetUser);

      setTimeout(() => {
        const card = document.getElementById('exportPerKegiatanCard');
        if (card) {
          card.scrollIntoView({ behavior: 'smooth', block: 'center' });
          card.classList.add('ring-2', 'ring-blue-500');
          setTimeout(() => card.classList.remove('ring-2', 'ring-blue-500'), 1500);
        }
      }, 200);
    }

