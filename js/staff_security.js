/**
 * ========================================================================
 * SIMPEL-KU - STAFF SECURITY CONTROLLER
 * ========================================================================
 */

/**
     * =========================================================================
     * KEAMANAN VIEW & REKAP & DASHBOARD
     * =========================================================================
     */
    async function loadJadwalKeamanan() {
      const bulan = document.getElementById('globalMonthSelect').value;
      const tahun = document.getElementById('globalYearSelect').value;
      showLoader(true);

      try {
        const res = await callBackend('getJadwalKeamanan', {
          token: sessionToken,
          bulan: bulan,
          tahun: tahun
        });
        showLoader(false);
        if (res && res.success) {
          cachedKeamananData = res.data;
          initKeamananSelectedDay();
          renderJadwalKeamananUI();
        } else {
          const msg = (res && res.message) ? res.message : 'Gagal memuat jadwal keamanan.';
          document.getElementById('keamananScheduleContainer').innerHTML =
            `<div class="text-center py-10 text-xs text-rose-500"><i class="fa-solid fa-circle-exclamation mr-1"></i>${escapeHtml(msg)}</div>`;
          showToast(msg, 'error');
        }
      } catch (err) {
        showLoader(false);
        showToast('Gagal memuat jadwal: ' + err.message, 'error');
      }
    }

function initKeamananSelectedDay() {
      if (!cachedKeamananData || !cachedKeamananData.jadwal || cachedKeamananData.jadwal.length === 0) {
        selectedKeamananDay = 1;
        return;
      }
      const today = new Date();
      const currentBulan = Number(document.getElementById('globalMonthSelect').value);
      const currentTahun = Number(document.getElementById('globalYearSelect').value);
      if (today.getMonth() + 1 === currentBulan && today.getFullYear() === currentTahun) {
        const foundDay = cachedKeamananData.jadwal.find(j => j.tanggal === today.getDate());
        selectedKeamananDay = foundDay ? today.getDate() : cachedKeamananData.jadwal[0].tanggal;
      } else {
        selectedKeamananDay = cachedKeamananData.jadwal[0].tanggal;
      }
    }

function selectKeamananDay(dayNum) {
      selectedKeamananDay = dayNum;
      renderJadwalKeamananUI();
    }

function renderJadwalKeamananUI() {
      if (!cachedKeamananData) return;
      const d = cachedKeamananData;

      document.getElementById('kSum-total').innerText = d.totalHariKerja || 0;
      document.getElementById('kSum-pagi').innerText  = (d.summary && d.summary.P) || 0;
      document.getElementById('kSum-sore').innerText  = (d.summary && d.summary.S) || 0;
      document.getElementById('kSum-malam').innerText = (d.summary && d.summary.M) || 0;

      const scheduleContainer = document.getElementById('keamananScheduleContainer');
      if (!d.jadwal || d.jadwal.length === 0) {
        scheduleContainer.innerHTML = `<div class="text-center py-10 text-xs text-slate-400">Tidak ada data jadwal untuk bulan ini.</div>`;
        document.getElementById('keamananTaskListContainer').innerHTML = '';
        return;
      }

      const SHIFT_STYLE = {
        'P': { bg: 'bg-blue-100',   text: 'text-blue-700',   border: 'border-blue-200',   dot: 'bg-blue-500',   label: 'Pagi'  },
        'S': { bg: 'bg-amber-100',  text: 'text-amber-700',  border: 'border-amber-200',  dot: 'bg-amber-500',  label: 'Sore'  },
        'M': { bg: 'bg-indigo-100', text: 'text-indigo-700', border: 'border-indigo-200', dot: 'bg-indigo-500', label: 'Malam' },
        'O': { bg: 'bg-slate-100',  text: 'text-slate-400',  border: 'border-slate-200',  dot: 'bg-slate-300',  label: 'Libur' }
      };

      const HARI_MAP = {
        'Sen': 'Senin', 'Sel': 'Selasa', 'Ra': 'Rabu', 'Ka': 'Kamis',
        'Ju': 'Jumat',  'Sa': 'Sabtu',   'Mi': 'Minggu'
      };

      let html = '<div class="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8 xl:grid-cols-10 gap-2 overflow-x-auto pb-1">';

      d.jadwal.forEach(item => {
        const kode  = item.kodeShift || 'O';
        const style = SHIFT_STYLE[kode] || SHIFT_STYLE['O'];
        const isSelected = (item.tanggal === selectedKeamananDay);
        const isLibur = (kode === 'O');
        const hariLengkap = HARI_MAP[item.hari] || item.hari || '';

        let isDoneCount = 0;
        let dayTaskTotal = 0;
        if (d.taskItems && !isLibur) {
          const shiftTasks = d.taskItems.filter(t => isKeamananTaskForShift(t, kode));
          dayTaskTotal = shiftTasks.length;
          isDoneCount = shiftTasks.filter(t => t.dailyStatus && (t.dailyStatus[item.tanggal] === '1' || t.dailyStatus[item.tanggal] === 1)).length;
        }

        html += `
          <div onclick="selectKeamananDay(${item.tanggal})"
            class="rounded-xl border transition-all cursor-pointer p-2.5 flex flex-col justify-between ${
              isSelected
                ? 'bg-gradient-to-b from-indigo-50/90 to-blue-50/60 border-indigo-500 shadow-md ring-2 ring-indigo-400/50 scale-[1.02]'
                : isLibur
                  ? 'bg-slate-50/60 border-slate-200/60 hover:bg-slate-100/60 opacity-60'
                  : 'bg-white border-slate-200/80 hover:border-indigo-300 hover:shadow-xs'
            }">
            <div class="flex items-start justify-between">
              <span class="text-lg font-black ${isSelected ? 'text-indigo-900' : (isLibur ? 'text-slate-400' : 'text-slate-800')} leading-none">${item.tanggal}</span>
              <span class="text-[10px] font-bold px-1.5 py-0.5 rounded ${style.bg} ${style.text}">
                ${style.label}
              </span>
            </div>
            <div class="mt-1.5 flex items-center justify-between text-[10px]">
              <span class="font-semibold ${isSelected ? 'text-indigo-700' : 'text-slate-400'}">${escapeHtml(hariLengkap)}</span>
              ${!isLibur && dayTaskTotal > 0 ? `
                <span class="font-bold ${isDoneCount === dayTaskTotal ? 'text-emerald-600' : 'text-slate-400'}">
                  ${isDoneCount}/${dayTaskTotal}
                </span>
              ` : ''}
            </div>
          </div>
        `;
      });

      html += '</div>';
      scheduleContainer.innerHTML = html;

      const taskContainer = document.getElementById('keamananTaskListContainer');
      const shiftObj = d.jadwal.find(j => j.tanggal === selectedKeamananDay) || { tanggal: selectedKeamananDay, hari: '', kodeShift: 'O' };
      const shiftKode = shiftObj.kodeShift || 'O';
      const shiftStyle = SHIFT_STYLE[shiftKode] || SHIFT_STYLE['O'];
      const hariStr = HARI_MAP[shiftObj.hari] || shiftObj.hari || '';

      const bulanSelect = document.getElementById('globalMonthSelect');
      const bulanText = bulanSelect.options[bulanSelect.selectedIndex] ? bulanSelect.options[bulanSelect.selectedIndex].text : '';
      const tahunText = document.getElementById('globalYearSelect').value;
      const fullDateStr = `${hariStr}, ${selectedKeamananDay} ${bulanText} ${tahunText}`;

      let shiftTitleStr = '';
      let shiftDescStr = '';
      if (shiftKode === 'P') {
        shiftTitleStr = 'Shift Pagi (06.00 – 16.00)';
        shiftDescStr = 'Menampilkan tugas bagian: PAGI (06.00–07.30) dan SELAMA JAM KERJA (07.30–16.00)';
      } else if (shiftKode === 'S') {
        shiftTitleStr = 'Shift Sore (15.30 – 23.30)';
        shiftDescStr = 'Menampilkan tugas bagian: MALAM';
      } else if (shiftKode === 'M') {
        shiftTitleStr = 'Shift Malam (23.00 – 07.30)';
        shiftDescStr = 'Menampilkan tugas bagian: MALAM';
      } else {
        shiftTitleStr = 'Status: LIBUR (Bebas Tugas)';
        shiftDescStr = 'Tidak ada tugas yang harus dikerjakan pada hari libur.';
      }

      const allTasks = d.taskItems || [];
      const filteredTasks = allTasks.filter(t => isKeamananTaskForShift(t, shiftKode));

      const totalCount = filteredTasks.length;
      const completedCount = filteredTasks.filter(t => t.dailyStatus && (t.dailyStatus[selectedKeamananDay] === '1' || t.dailyStatus[selectedKeamananDay] === 1)).length;
      const percentVal = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

      let taskHtml = `
        <div class="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 space-y-4">
          <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
            <div>
              <div class="flex flex-wrap items-center gap-2">
                <span class="text-xs font-bold px-2.5 py-1 rounded-lg ${shiftStyle.bg} ${shiftStyle.text} border ${shiftStyle.border}">
                  <span class="w-1.5 h-1.5 rounded-full ${shiftStyle.dot} inline-block mr-1"></span>
                  ${shiftTitleStr}
                </span>
                <span class="text-xs font-semibold text-slate-700">${escapeHtml(fullDateStr)}</span>
              </div>
              <p class="text-xs text-slate-500 mt-1.5">${escapeHtml(shiftDescStr)}</p>
            </div>
            ${shiftKode !== 'O' && totalCount > 0 ? `
              <div class="sm:text-right">
                <span class="text-xs font-bold text-slate-700">Pencapaian: ${completedCount}/${totalCount} Selesai (${percentVal}%)</span>
                <div class="w-36 bg-slate-100 rounded-full h-2 mt-1 sm:ml-auto">
                  <div class="bg-emerald-500 h-2 rounded-full transition-all duration-300" style="width: ${percentVal}%"></div>
                </div>
              </div>
            ` : ''}
          </div>
      `;

      if (shiftKode === 'O') {
        taskHtml += `
          <div class="bg-slate-50 border border-slate-200/80 rounded-2xl p-8 text-center space-y-3">
            <div class="w-14 h-14 bg-slate-100 text-slate-400 rounded-2xl flex items-center justify-center mx-auto text-2xl">
              <i class="fa-solid fa-umbrella-beach text-indigo-400"></i>
            </div>
            <h4 class="text-sm font-bold text-slate-800">Status: LIBUR (Bebas Tugas)</h4>
            <p class="text-xs text-slate-500 max-w-md mx-auto leading-relaxed">
              Anda tidak memiliki jadwal shift piket keamanan pada <strong class="text-slate-700">${escapeHtml(fullDateStr)}</strong>.
            </p>
          </div>
        `;
      } else if (filteredTasks.length === 0) {
        taskHtml += `<div class="p-6 text-center text-slate-400 text-xs">Tidak ada item tugas untuk shift ini.</div>`;
      } else {
        const grouped = {};
        filteredTasks.forEach(t => {
          const grpName = t.ruangan || 'TUGAS KEAMANAN';
          if (!grouped[grpName]) grouped[grpName] = [];
          grouped[grpName].push(t);
        });

        taskHtml += '<div class="space-y-4 pt-1">';
        Object.keys(grouped).forEach(grpName => {
          taskHtml += `
            <div class="space-y-2">
              <div class="flex items-center space-x-2 text-xs font-bold text-slate-700 uppercase tracking-wider bg-slate-50 px-3 py-1.5 rounded-lg border border-slate-200/60">
                <i class="fa-solid fa-list-check text-indigo-500"></i>
                <span>${escapeHtml(grpName)}</span>
              </div>
              <div class="space-y-2">
          `;

          grouped[grpName].forEach(item => {
            const isChecked = item.dailyStatus && (item.dailyStatus[selectedKeamananDay] === '1' || item.dailyStatus[selectedKeamananDay] === 1);
            const colIndex  = (item.colMapping && item.colMapping[selectedKeamananDay]) ? item.colMapping[selectedKeamananDay] : (selectedKeamananDay + 1);
            const ev = (item.dailyEvidence && item.dailyEvidence[selectedKeamananDay]) ? item.dailyEvidence[selectedKeamananDay] : {};
            const hasEvidence = (ev.adaBukti === true);
            const isSupervisorValid = (ev.statusPengawas === true);

            taskHtml += `
              <div class="p-3.5 rounded-xl border transition-all ${isChecked ? 'bg-emerald-50/50 border-emerald-200/80 shadow-2xs' : 'bg-white border-slate-200/80 hover:border-indigo-300'} space-y-2.5">
                <div class="flex items-start justify-between gap-3">
                  <div onclick="toggleKeamananTaskCheck(${item.sheetRowIndex}, ${colIndex}, ${!isChecked}, ${selectedKeamananDay})"
                    class="flex items-start space-x-3 flex-1 min-w-0 cursor-pointer select-none">
                    <div class="w-6 h-6 rounded-lg ${isChecked ? 'bg-emerald-500 text-white shadow-xs' : 'bg-white border-2 border-slate-300 text-transparent'} flex-shrink-0 flex items-center justify-center text-xs mt-0.5 transition-colors">
                      <i class="fa-solid fa-check text-[10px]"></i>
                    </div>
                    <p class="text-xs font-medium ${isChecked ? 'text-slate-700 line-through decoration-slate-400' : 'text-slate-800'} leading-relaxed">
                      ${escapeHtml(item.kegiatan)}
                    </p>
                  </div>
                  <button onclick="toggleKeamananTaskCheck(${item.sheetRowIndex}, ${colIndex}, ${!isChecked}, ${selectedKeamananDay})"
                    class="px-2.5 py-1 rounded-lg text-[10px] font-bold flex-shrink-0 transition-colors cursor-pointer active:scale-95 ${
                      isChecked
                        ? 'bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200'
                        : 'bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200'
                    }">
                    ${isChecked ? 'Batal Centang' : 'Tandai Selesai'}
                  </button>
                </div>

                <!-- Toolbar Bukti Dukung & Status Validasi Pengawas -->
                <div class="pt-2 border-t ${isChecked ? 'border-emerald-200/60' : 'border-slate-100'} flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div class="flex items-center gap-2 flex-wrap">
                    ${hasEvidence ? `
                      <span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-emerald-100 text-emerald-800 text-[11px] font-bold">
                        <i class="fa-solid fa-camera text-emerald-600"></i>
                        <span>Bukti Dukung Tersedia</span>
                      </span>
                      <button onclick="openBuktiPhotoViewerSecurity(${item.sheetRowIndex}, ${selectedKeamananDay})" class="px-2.5 py-1 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold shadow-2xs transition flex items-center gap-1.5 cursor-pointer active:scale-95">
                        <i class="fa-solid fa-eye text-[10px]"></i>
                        <span>Buka Foto</span>
                      </button>
                      <button onclick="triggerUploadBuktiSecurity(${item.sheetRowIndex}, ${selectedKeamananDay})" class="px-2.5 py-1 rounded-xl bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 text-[11px] font-semibold transition flex items-center gap-1 cursor-pointer" title="Upload ulang foto bukti">
                        <i class="fa-solid fa-camera-rotate text-[10px] text-slate-500"></i>
                        <span>Ganti</span>
                      </button>
                    ` : `
                      <span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-slate-100 text-slate-500 text-[11px] font-medium border border-slate-200/60">
                        <i class="fa-solid fa-camera text-slate-400"></i>
                        <span>Belum ada bukti dukung</span>
                      </span>
                      <button onclick="triggerUploadBuktiSecurity(${item.sheetRowIndex}, ${selectedKeamananDay})" class="px-2.5 py-1 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 text-[11px] font-bold transition flex items-center gap-1.5 cursor-pointer shadow-2xs active:scale-95">
                        <i class="fa-solid fa-camera text-xs"></i>
                        <span>Upload Bukti Foto</span>
                      </button>
                    `}
                  </div>

                  <div class="flex items-center">
                    ${isSupervisorValid ? `
                      <span class="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg bg-blue-50 text-blue-800 border border-blue-200 text-[11px] font-bold" title="Divalidasi oleh ${escapeHtml(ev.namaPengawas || 'Pengawas')} (${escapeHtml(ev.waktuValidasiPengawas || '')})">
                        <i class="fa-solid fa-shield-check text-blue-600"></i>
                        <span>Tervalidasi Pengawas ${ev.namaPengawas ? '(' + escapeHtml(ev.namaPengawas) + ')' : ''}</span>
                      </span>
                    ` : `
                      <span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-slate-100/80 text-slate-400 text-[10px] font-medium border border-slate-200/50">
                        <i class="fa-solid fa-clock-rotate-left text-[9px]"></i>
                        <span>Belum Divalidasi Pengawas</span>
                      </span>
                    `}
                  </div>
                </div>
              </div>
            `;
          });

          taskHtml += `</div></div>`;
        });
        taskHtml += '</div>';
      }

      taskHtml += '</div>';
      taskContainer.innerHTML = taskHtml;
    }

const _pendingSecChecks = new Set();

async function toggleKeamananTaskCheck(sheetRowIndex, colIndex, newStatus, dayNum) {
      const lockKey = `${sheetRowIndex}_${dayNum}`;
      if (_pendingSecChecks.has(lockKey)) return;

      const currentBulan = Number(document.getElementById('globalMonthSelect').value);
      const currentTahun = Number(document.getElementById('globalYearSelect').value);
      const now = new Date();
      const cellDate = new Date(currentTahun, currentBulan - 1, dayNum);
      const currentDate = new Date(now.getFullYear(), now.getMonth(), now.getDate());

      if (cellDate > currentDate && !isManagerRole(currentUser)) {
        showToast("Checklist untuk tanggal mendatang belum dapat diisi.", "warning");
        return;
      }

      let oldStatus = '0';
      if (cachedKeamananData && cachedKeamananData.taskItems) {
        const item = cachedKeamananData.taskItems.find(i => i.sheetRowIndex === sheetRowIndex);
        if (item) {
          if (!item.dailyStatus) item.dailyStatus = {};
          oldStatus = item.dailyStatus[dayNum] || '0';
          if (cellDate < currentDate && (oldStatus === '1' || oldStatus === 1) && !isManagerRole(currentUser)) {
            showToast("Data tanggal lampau yang sudah selesai dikunci dan tidak dapat diubah.", "info");
            return;
          }
          item.dailyStatus[dayNum] = newStatus ? '1' : '0';
        }
      }
      renderJadwalKeamananUI();
      _pendingSecChecks.add(lockKey);

      try {
        const res = await callBackend('updateMonitoringStatus', {
          token: sessionToken,
          sheetRowIndex: sheetRowIndex,
          colIndex: colIndex,
          newStatus: newStatus,
          dayNum: dayNum,
          bulan: currentBulan,
          tahun: currentTahun
        });
        if (res && res.success) {
          showToast(newStatus ? "Tugas keamanan berhasil ditandai selesai!" : "Centang tugas keamanan dibatalkan.", newStatus ? "success" : "info");
        } else {
          handleApiError(res);
          refreshCurrentPage();
        }
      } catch (err) {
        showToast('Kesalahan server: ' + err.message, 'error');
        refreshCurrentPage();
      } finally {
        _pendingSecChecks.delete(lockKey);
      }
    }

/**
 * Membuka modal upload bukti dukung untuk staf keamanan
 */
function triggerUploadBuktiSecurity(sheetRowIndex, dayNum) {
  if (!cachedKeamananData || !cachedKeamananData.taskItems) return;
  const item = cachedKeamananData.taskItems.find(i => i.sheetRowIndex === sheetRowIndex);
  if (!item) return;

  const currentBulan = Number(document.getElementById('globalMonthSelect').value);
  const currentTahun = Number(document.getElementById('globalYearSelect').value);

  openUploadBuktiModal({
    sheetRowIndex: sheetRowIndex,
    ruangan: item.ruangan || 'Pos Keamanan',
    namaTugas: item.kegiatan,
    unit: 'Keamanan',
    namaPegawai: cachedKeamananData.namaPegawai || currentUser?.namaPegawai,
    username: currentUser?.username,
    dayNum: dayNum,
    bulan: currentBulan,
    tahun: currentTahun,
    onSuccess: function() {
      loadJadwalKeamanan();
    }
  });
}

/**
 * Membuka viewer bukti foto untuk staf keamanan
 */
function openBuktiPhotoViewerSecurity(sheetRowIndex, dayNum) {
  if (!cachedKeamananData || !cachedKeamananData.taskItems) return;
  const item = cachedKeamananData.taskItems.find(i => i.sheetRowIndex === sheetRowIndex);
  if (!item) return;

  const ev = (item.dailyEvidence && item.dailyEvidence[dayNum]) ? item.dailyEvidence[dayNum] : {};
  const currentBulan = Number(document.getElementById('globalMonthSelect').value);
  const currentTahun = Number(document.getElementById('globalYearSelect').value);

  openViewBuktiModal({
    namaTugas: item.kegiatan,
    ruangan: item.ruangan || 'Pos Keamanan',
    namaPegawai: cachedKeamananData.namaPegawai || currentUser?.namaPegawai,
    unit: 'Keamanan',
    tanggal: dayNum,
    bulan: currentBulan,
    tahun: currentTahun,
    waktu: ev.waktu || '-',
    koordinat: ev.koordinat || '',
    lokasi: ev.lokasi || '',
    fileId: ev.fileId || '',
    fileUrl: ev.fileUrl || '',
    fileName: ev.fileName || '',
    statusPengawas: ev.statusPengawas,
    namaPengawas: ev.namaPengawas,
    waktuValidasi: ev.waktuValidasiPengawas,
    statusPetugas: item.dailyStatus && (item.dailyStatus[dayNum] === '1' || item.dailyStatus[dayNum] === 1)
  });
}
