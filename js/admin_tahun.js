/**
 * ========================================================================
 * SIMPEL-KU - ADMIN YEAR MANAGEMENT CONTROLLER (FRONTEND)
 * Khusus Admin: Pengelolaan tahun kegiatan dinamis (2026, 2027, 2028, ...),
 * replikasi konfigurasi tahun sebelumnya, dan penyesuaian kegiatan per tahun.
 * ========================================================================
 */

let _cachedTahunOverview = null;
let _activeTemplateYear = null;
let _activeTemplateGroups = [];
let _activeTemplateReadOnly = false;
let _activeTemplateJenis = 'Kebersihan';

function getNamaBulanLabel(m) {
  const names = ['', 'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
  return names[Number(m)] || ('Bulan ' + m);
}

/**
 * Memuat ringkasan semua tahun kegiatan (Khusus Admin)
 */
async function loadTahunKegiatanOverview(forceRefresh = false) {
  if (!isAdminRole(currentUser)) {
    showToast('Akses ditolak. Fitur ini khusus Admin.', 'error');
    return;
  }
  const container = document.getElementById('tahunKegiatanCardsContainer');
  if (!forceRefresh && _cachedTahunOverview) {
    renderTahunKegiatanCards(_cachedTahunOverview);
    return;
  }
  if (container) {
    container.innerHTML = '<div class="col-span-full bg-white rounded-2xl border border-slate-200 p-10 text-center text-xs text-slate-400"><i class="fa-solid fa-spinner fa-spin mr-2"></i>Memuat daftar tahun kegiatan...</div>';
  }
  showLoader(true);
  try {
    const res = await callBackend('getTahunKegiatanOverview', { token: sessionToken });
    showLoader(false);
    if (res && res.success) {
      _cachedTahunOverview = res.data;
      renderTahunKegiatanCards(res.data);
    } else {
      handleApiError(res);
      if (container) {
        container.innerHTML = '<div class="col-span-full bg-rose-50 rounded-3xl border border-rose-200 p-8 text-center text-xs text-rose-700">Gagal memuat daftar tahun kegiatan.</div>';
      }
    }
  } catch (err) {
    showLoader(false);
    showToast('Gagal memuat tahun kegiatan: ' + err.message, 'error');
  }
}

function renderTahunKegiatanCards(data) {
  const container = document.getElementById('tahunKegiatanCardsContainer');
  if (!container) return;

  const years = (data && data.years) ? data.years : [];
  if (years.length === 0) {
    container.innerHTML = '<div class="col-span-full bg-white rounded-3xl border border-slate-200/90 p-10 text-center text-xs text-slate-400">Belum ada tahun kegiatan yang terdaftar.</div>';
    return;
  }

  container.innerHTML = years.map(yr => {
    const status = String(yr.status || 'PERSIAPAN').toUpperCase();
    const statusClass = status === 'AKTIF'
      ? 'bg-emerald-100 text-emerald-800 border-emerald-200'
      : (status === 'ARSIP'
        ? 'bg-slate-200 text-slate-700 border-slate-300'
        : 'bg-amber-100 text-amber-800 border-amber-200');
    const borderAccent = status === 'AKTIF'
      ? 'border-emerald-200/90'
      : (status === 'ARSIP' ? 'border-slate-200' : 'border-amber-200/90');

    const r = yr.readiness || {};
    const readyCount = Number(r.readyChecklistStaff || 0);
    const totalCount = Number(r.totalChecklistStaff || 0);
    const missing = Array.isArray(r.missingEmployees) ? r.missingEmployees : [];
    const empPct = totalCount > 0 ? Math.round((readyCount / totalCount) * 100) : 0;

    const missingHtml = (!yr.isLegacyBase && missing.length > 0)
      ? `<div class="p-3 rounded-xl bg-amber-50/80 border border-amber-200 text-[11px] text-amber-900 space-y-1.5">
           <p class="font-bold flex items-center gap-1.5"><i class="fa-solid fa-triangle-exclamation text-amber-600"></i> ${missing.length} sheet pegawai belum dibuat:</p>
           <div class="flex flex-wrap gap-1.5">
             ${missing.map(m => `<button type="button" data-yr="${yr.tahun}" data-user="${escapeHtml(m.username)}" data-src="${yr.sumberTahun || (data.baseLegacyYear || 2026)}" onclick="cloneMissingEmployeeSheet(Number(this.dataset.yr), this.dataset.user, Number(this.dataset.src))" class="px-2 py-1 rounded-lg bg-white hover:bg-amber-100 border border-amber-300 text-amber-900 font-semibold text-[10px] cursor-pointer">+ ${escapeHtml(m.namaPegawai)}</button>`).join('')}
           </div>
         </div>`
      : '';

    const sumberText = yr.isLegacyBase
      ? 'Tahun Dasar (Existing)'
      : (yr.sumberTahun ? `Disalin dari ${yr.sumberTahun}` : 'Manual / Deteksi Tab');

    return `
      <div class="bg-white rounded-2xl border ${borderAccent} shadow-xs p-5 flex flex-col justify-between space-y-4">
        <div class="space-y-4">
          <div class="flex items-start justify-between gap-3">
            <div>
              <div class="flex items-center gap-2.5">
                <h3 class="text-2xl font-black text-slate-900 tracking-tight">${yr.tahun}</h3>
                <span class="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold border ${statusClass}">${escapeHtml(status)}</span>
                ${yr.isLegacyBase ? '<span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-50 text-blue-700 border border-blue-200">Data Awal</span>' : ''}
              </div>
              <p class="text-[11px] text-slate-500 mt-1">
                <i class="fa-solid fa-calendar-range mr-1 text-slate-400"></i>
                ${getNamaBulanLabel(yr.bulanMulai)} – ${getNamaBulanLabel(yr.bulanSelesai)} • ${escapeHtml(sumberText)}
              </p>
            </div>
            <button type="button" onclick="switchToTahun(${yr.tahun})" title="Buka & Pantau Tahun ${yr.tahun}" class="px-3 py-1.5 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 text-[11px] font-bold flex items-center gap-1.5 cursor-pointer flex-shrink-0">
              <i class="fa-solid fa-arrow-up-right-from-square text-[10px]"></i>
              <span>Buka Tahun</span>
            </button>
          </div>

          ${yr.keterangan ? `<p class="text-xs text-slate-600 bg-slate-50 px-3 py-2 rounded-xl border border-slate-100">${escapeHtml(yr.keterangan)}</p>` : ''}

          <!-- Indikator Kesiapan Sheet -->
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div class="p-3 rounded-2xl bg-slate-50 border border-slate-200/70 space-y-1.5">
              <div class="flex items-center justify-between">
                <span class="font-bold text-slate-600 text-[11px]">Checklist Pegawai</span>
                <span class="font-extrabold ${empPct === 100 ? 'text-emerald-600' : 'text-amber-600'}">${readyCount}/${totalCount}</span>
              </div>
              <div class="w-full h-1.5 rounded-full bg-slate-200 overflow-hidden">
                <div class="h-full rounded-full ${empPct === 100 ? 'bg-emerald-500' : 'bg-amber-500'}" style="width: ${empPct}%"></div>
              </div>
              <p class="text-[10px] text-slate-400">Unit Kebersihan & Pelayanan</p>
            </div>

            <div class="p-3 rounded-2xl bg-slate-50 border border-slate-200/70 space-y-1.5">
              <div class="flex items-center justify-between">
                <span class="font-bold text-slate-600 text-[11px]">Jadwal Security</span>
                <span class="px-2 py-0.5 rounded-full text-[10px] font-bold ${r.jadwalExists ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'}">
                  ${r.jadwalExists ? 'Siap' : 'Belum Ada'}
                </span>
              </div>
              <p class="text-[10px] font-mono text-slate-500 truncate">${escapeHtml(r.jadwalSheetName || '-')}</p>
              <p class="text-[10px] text-slate-400">${r.securityStaffCount || 0} petugas keamanan</p>
            </div>
          </div>

          ${missingHtml}
        </div>

        <!-- Tombol Aksi -->
        <div class="pt-3 border-t border-slate-100 flex flex-wrap items-center gap-2">
          <button type="button" onclick="openEditTahunConfigModal(${yr.tahun})" class="px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-bold flex items-center gap-1.5 cursor-pointer">
            <i class="fa-solid fa-sliders"></i>
            <span>Status & Periode</span>
          </button>
          <button type="button" onclick="openYearTemplateModal(${yr.tahun})" class="px-3 py-2 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 text-[11px] font-bold flex items-center gap-1.5 cursor-pointer">
            <i class="fa-solid fa-list-check"></i>
            <span>${yr.isLegacyBase || status === 'ARSIP' ? 'Lihat Kegiatan' : 'Sesuaikan Kegiatan'}</span>
          </button>
          <button type="button" onclick="openHariLiburModal(${yr.tahun})" class="px-3 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-[11px] font-bold flex items-center gap-1.5 cursor-pointer">
            <i class="fa-solid fa-calendar-xmark"></i>
            <span>Hari Libur</span>
          </button>
          ${!yr.isLegacyBase ? `
            <button type="button" onclick="openEmployeeScheduleModal(${yr.tahun})" class="px-3 py-2 rounded-xl bg-teal-50 hover:bg-teal-100 text-teal-700 border border-teal-200 text-[11px] font-bold flex items-center gap-1.5 cursor-pointer">
              <i class="fa-solid fa-calendar-days"></i>
              <span>Atur Jadwal</span>
            </button>
          ` : ''}
          ${!yr.isLegacyBase && status !== 'ARSIP' ? `
            <button type="button" onclick="runFormatAndSyncYearSheets(${yr.tahun})" class="px-3 py-2 rounded-xl bg-cyan-50 hover:bg-cyan-100 text-cyan-800 border border-cyan-200 text-[11px] font-bold flex items-center gap-1.5 cursor-pointer" title="Rapikan struktur header, warna bulan, akhir pekan & sinkronisasi libur nasional ke semua sheet tahun ini">
              <i class="fa-solid fa-table-columns"></i>
              <span>Rapikan & Libur</span>
            </button>
          ` : ''}
          ${!yr.isLegacyBase && !r.jadwalExists ? `
            <button type="button" onclick="quickCompleteYear(${yr.tahun}, ${yr.sumberTahun || (data.baseLegacyYear || 2026)})" class="px-3 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 text-[11px] font-bold flex items-center gap-1.5 cursor-pointer">
              <i class="fa-solid fa-wand-magic-sparkles"></i>
              <span>Lengkapi Sheet</span>
            </button>
          ` : ''}
          ${!yr.isLegacyBase ? `
            <button type="button" onclick="openDeleteTahunModal(${yr.tahun})" class="ml-auto px-3 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-[11px] font-bold flex items-center gap-1.5 cursor-pointer">
              <i class="fa-solid fa-trash"></i>
              <span>Hapus Tahun</span>
            </button>
          ` : ''}
        </div>
      </div>
    `;
  }).join('');
}

function switchToTahun(year) {
  const gSel = document.getElementById('globalYearSelect');
  if (gSel) {
    ensureSelectHasYearOption(gSel, year);
    gSel.value = String(year);
  }
  showToast(`Periode global dialihkan ke tahun ${year}.`, 'info');
  navigateTo('dashboard-supervisor');
}

function openCreateTahunModal() {
  const data = _cachedTahunOverview;
  const years = (data && data.years) ? data.years : [{ tahun: 2026 }];
  const staff = (data && data.staffCatalog) ? data.staffCatalog : [];
  const suggested = (data && data.suggestedNextYear) ? data.suggestedNextYear : (new Date().getFullYear() + 1);

  const targetInp = document.getElementById('newTahunTarget');
  if (targetInp) targetInp.value = String(suggested);

  const srcSel = document.getElementById('newTahunSource');
  if (srcSel) {
    srcSel.innerHTML = years.slice().reverse().map(y =>
      `<option value="${y.tahun}">${y.tahun} (${escapeHtml(y.status || 'AKTIF')})</option>`
    ).join('');
  }

  const ketInp = document.getElementById('newTahunKeterangan');
  if (ketInp) ketInp.value = '';

  const chkEmp = document.getElementById('chkCloneEmpSheets');
  if (chkEmp) chkEmp.checked = true;
  const chkSec = document.getElementById('chkCloneSecurity');
  if (chkSec) chkSec.checked = true;
  toggleEmployeePickerVisibility();
  toggleSecurityModeVisibility();

  closeInlineEmployeeForm();
  renderCreateTahunEmployeeChecklist(staff);

  openModal('modalCreateTahun');
}

function renderCreateTahunEmployeeChecklist(staffList, selectedSet) {
  const empListEl = document.getElementById('createTahunEmpChecklist');
  if (!empListEl) return;

  const checklistEligible = (staffList || []).filter(s => s.unit !== 'Keamanan');
  if (checklistEligible.length === 0) {
    empListEl.innerHTML = '<p class="text-[11px] text-slate-400 col-span-full py-2 text-center">Belum ada pegawai kebersihan/pelayanan. Klik "Tambah Pegawai" untuk menambahkan.</p>';
    return;
  }

  empListEl.innerHTML = checklistEligible.map(emp => {
    const isChecked = selectedSet ? selectedSet.has(String(emp.username || '').toLowerCase()) : true;
    return `
      <div class="flex items-center justify-between gap-1 p-1.5 rounded-lg hover:bg-slate-50 group">
        <label class="flex items-center gap-2 min-w-0 flex-1 cursor-pointer">
          <input type="checkbox" name="createTahunEmpItem" value="${escapeHtml(emp.username)}" ${isChecked ? 'checked' : ''} class="rounded text-cyan-600 focus:ring-cyan-500 flex-shrink-0">
          <span class="truncate font-medium text-slate-700">${escapeHtml(emp.namaPegawai)} <span class="text-[10px] text-slate-400">(${escapeHtml(emp.unit)})</span></span>
        </label>
        <div class="flex items-center gap-0.5 flex-shrink-0">
          <button type="button" title="Edit Pegawai"
            data-user="${escapeHtml(emp.username)}"
            data-nama="${escapeHtml(emp.namaPegawai)}"
            data-unit="${escapeHtml(emp.unit || 'Kebersihan')}"
            data-nip="${escapeHtml(emp.nip || '')}"
            onclick="openInlineEmployeeForm(this.dataset.user, this.dataset.nama, this.dataset.unit, this.dataset.nip)"
            class="w-6 h-6 rounded hover:bg-blue-50 text-slate-400 hover:text-blue-600 flex items-center justify-center cursor-pointer">
            <i class="fa-solid fa-pen text-[10px]"></i>
          </button>
          <button type="button" title="Hapus Pegawai"
            data-user="${escapeHtml(emp.username)}"
            data-nama="${escapeHtml(emp.namaPegawai)}"
            onclick="deleteInlineEmployeeAction(this.dataset.user, this.dataset.nama)"
            class="w-6 h-6 rounded hover:bg-rose-50 text-slate-400 hover:text-rose-600 flex items-center justify-center cursor-pointer">
            <i class="fa-solid fa-trash text-[10px]"></i>
          </button>
        </div>
      </div>
    `;
  }).join('');
}

function openInlineEmployeeForm(username = '', nama = '', unit = 'Kebersihan', nip = '') {
  const box = document.getElementById('inlineEmpFormBox');
  if (!box) return;
  const isEdit = Boolean(username);
  document.getElementById('inlineEmpFormTitle').innerText = isEdit ? 'Edit Data Pegawai' : 'Tambah Pegawai Baru';
  document.getElementById('inlineEmpOriginalUsername').value = username || '';
  document.getElementById('inlineEmpNama').value = nama || '';
  document.getElementById('inlineEmpUnit').value = unit || 'Kebersihan';
  document.getElementById('inlineEmpUsername').value = username || '';
  document.getElementById('inlineEmpNip').value = nip || '';
  document.getElementById('inlineEmpPassword').value = '';
  const hint = document.getElementById('inlineEmpPassHint');
  if (hint) hint.innerText = isEdit ? '(kosongkan jika tidak ingin mengubah password)' : '(opsional, default: username123)';
  box.classList.remove('hidden');
  document.getElementById('inlineEmpNama')?.focus();
}

function closeInlineEmployeeForm() {
  const box = document.getElementById('inlineEmpFormBox');
  if (box) box.classList.add('hidden');
}

async function submitInlineEmployeeForm() {
  const originalUsername = document.getElementById('inlineEmpOriginalUsername')?.value?.trim() || '';
  const namaPegawai = document.getElementById('inlineEmpNama')?.value?.trim() || '';
  const unit = document.getElementById('inlineEmpUnit')?.value || 'Kebersihan';
  const username = document.getElementById('inlineEmpUsername')?.value?.trim() || '';
  const nip = document.getElementById('inlineEmpNip')?.value?.trim() || '';
  const password = document.getElementById('inlineEmpPassword')?.value || '';

  if (!namaPegawai || namaPegawai.length < 2) {
    showToast('Nama pegawai wajib diisi (minimal 2 karakter).', 'warning');
    return;
  }

  const checkedBefore = new Set(
    Array.from(document.querySelectorAll('input[name="createTahunEmpItem"]:checked')).map(el => el.value.toLowerCase())
  );

  const btn = document.getElementById('btnSaveInlineEmp');
  if (btn) { btn.disabled = true; btn.innerText = 'Menyimpan...'; }
  showLoader(true);
  try {
    const res = await callBackend('saveStaffEmployee', {
      token: sessionToken,
      originalUsername,
      namaPegawai,
      unit,
      username,
      nip,
      password
    });
    showLoader(false);
    if (btn) { btn.disabled = false; btn.innerText = 'Simpan Pegawai'; }

    if (res && res.success) {
      showToast(res.message || 'Data pegawai berhasil disimpan!', 'success');
      if (res.data && res.data.username) {
        checkedBefore.add(String(res.data.username).toLowerCase());
      }
      closeInlineEmployeeForm();
      clearManagerClientCache();
      const ov = await callBackend('getTahunKegiatanOverview', { token: sessionToken });
      if (ov && ov.success && ov.data) {
        _cachedTahunOverview = ov.data;
        renderTahunKegiatanCards(ov.data);
        renderCreateTahunEmployeeChecklist(ov.data.staffCatalog || [], checkedBefore);
      }
    } else {
      handleApiError(res);
    }
  } catch (err) {
    showLoader(false);
    if (btn) { btn.disabled = false; btn.innerText = 'Simpan Pegawai'; }
    showToast('Gagal menyimpan pegawai: ' + err.message, 'error');
  }
}

async function deleteInlineEmployeeAction(username, namaPegawai) {
  const ok = await showConfirmDialog({
    title: 'Hapus Pegawai',
    message: `Hapus "${namaPegawai}" dari daftar pegawai aktif?`,
    note: 'Tab sheet dan data historis tahun sebelumnya tidak akan dihapus.',
    confirmText: 'Hapus Pegawai',
    variant: 'danger'
  });
  if (!ok) {
    return;
  }
  const checkedBefore = new Set(
    Array.from(document.querySelectorAll('input[name="createTahunEmpItem"]:checked')).map(el => el.value.toLowerCase())
  );
  showLoader(true);
  try {
    const res = await callBackend('deleteStaffEmployee', { token: sessionToken, username });
    showLoader(false);
    if (res && res.success) {
      showToast(res.message || 'Pegawai berhasil dihapus.', 'success');
      checkedBefore.delete(String(username).toLowerCase());
      clearManagerClientCache();
      const ov = await callBackend('getTahunKegiatanOverview', { token: sessionToken });
      if (ov && ov.success && ov.data) {
        _cachedTahunOverview = ov.data;
        renderTahunKegiatanCards(ov.data);
        renderCreateTahunEmployeeChecklist(ov.data.staffCatalog || [], checkedBefore);
      }
    } else {
      handleApiError(res);
    }
  } catch (err) {
    showLoader(false);
    showToast('Gagal menghapus pegawai: ' + err.message, 'error');
  }
}

function toggleEmployeePickerVisibility() {
  const checked = document.getElementById('chkCloneEmpSheets')?.checked;
  const wrap = document.getElementById('createTahunEmpPickerWrap');
  if (wrap) wrap.classList.toggle('hidden', !checked);
}

function toggleSecurityModeVisibility() {
  const checked = document.getElementById('chkCloneSecurity')?.checked;
  const wrap = document.getElementById('createTahunSecModeWrap');
  if (wrap) wrap.classList.toggle('hidden', !checked);
}

function toggleAllCreateTahunEmps() {
  const items = Array.from(document.querySelectorAll('input[name="createTahunEmpItem"]'));
  if (items.length === 0) return;
  const allChecked = items.every(el => el.checked);
  items.forEach(el => { el.checked = !allChecked; });
}

async function submitCreateTahunKegiatan(event) {
  event.preventDefault();
  const targetYear = Number(document.getElementById('newTahunTarget')?.value || 0);
  const sourceYear = Number(document.getElementById('newTahunSource')?.value || 2026);
  const bulanMulai = Number(document.getElementById('newTahunBulanMulai')?.value || 1);
  const bulanSelesai = Number(document.getElementById('newTahunBulanSelesai')?.value || 12);
  const status = document.getElementById('newTahunStatus')?.value || 'PERSIAPAN';
  const keterangan = document.getElementById('newTahunKeterangan')?.value?.trim() || '';
  const cloneEmployeeSheets = Boolean(document.getElementById('chkCloneEmpSheets')?.checked);
  const cloneSecuritySchedule = Boolean(document.getElementById('chkCloneSecurity')?.checked);
  const securityInitMode = document.querySelector('input[name="securityInitMode"]:checked')?.value || 'EMPTY';

  if (targetYear < 2027 || targetYear > 2100) {
    showToast('Tahun target harus antara 2027 hingga 2100 (tahun 2026 dilindungi).', 'warning');
    return;
  }
  if (targetYear === sourceYear) {
    showToast('Tahun target dan tahun sumber tidak boleh sama.', 'warning');
    return;
  }
  if (bulanSelesai < bulanMulai) {
    showToast('Bulan selesai tidak boleh lebih awal dari bulan mulai.', 'warning');
    return;
  }

  const selectedEmployees = Array.from(document.querySelectorAll('input[name="createTahunEmpItem"]:checked')).map(el => el.value);

  const btn = document.getElementById('btnSubmitCreateTahun');
  if (btn) {
    btn.disabled = true;
    btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i><span>Mereplikasi Tahun...</span>';
  }
  showLoader(true);

  try {
    const res = await callBackend('createAndCloneTahunKegiatan', {
      token: sessionToken,
      targetYear,
      sourceYear,
      bulanMulai,
      bulanSelesai,
      status,
      keterangan,
      cloneEmployeeSheets,
      cloneSecuritySchedule,
      securityInitMode,
      selectedEmployees: cloneEmployeeSheets ? selectedEmployees : []
    });
    showLoader(false);
    if (btn) {
      btn.disabled = false;
      btn.innerHTML = '<i class="fa-solid fa-copy"></i><span>Buat & Replikasi Tahun Baru</span>';
    }

    if (res && res.success) {
      closeModal('modalCreateTahun');
      showToast(res.message || `Tahun ${targetYear} berhasil disiapkan!`, 'success');
      if (res.data && Array.isArray(res.data.warnings) && res.data.warnings.length > 0) {
        showToast('Catatan: ' + res.data.warnings[0], 'warning');
      }
      clearManagerClientCache();
      await loadAvailableYears(null);
      await loadTahunKegiatanOverview(true);
    } else {
      handleApiError(res);
    }
  } catch (err) {
    showLoader(false);
    if (btn) {
      btn.disabled = false;
      btn.innerHTML = '<i class="fa-solid fa-copy"></i><span>Buat & Replikasi Tahun Baru</span>';
    }
    showToast('Gagal menyiapkan tahun baru: ' + err.message, 'error');
  }
}

async function quickCompleteYear(targetYear, sourceYear) {
  showLoader(true);
  try {
    const res = await callBackend('createAndCloneTahunKegiatan', {
      token: sessionToken,
      targetYear,
      sourceYear,
      cloneEmployeeSheets: true,
      cloneSecuritySchedule: true,
      securityInitMode: 'EMPTY'
    });
    showLoader(false);
    if (res && res.success) {
      showToast(res.message || 'Sheet tahun ' + targetYear + ' berhasil dilengkapi!', 'success');
      await loadTahunKegiatanOverview(true);
    } else {
      handleApiError(res);
    }
  } catch (err) {
    showLoader(false);
    showToast('Gagal melengkapi sheet: ' + err.message, 'error');
  }
}

async function cloneMissingEmployeeSheet(targetYear, username, sourceYear) {
  showLoader(true);
  try {
    const res = await callBackend('cloneSingleEmployeeSheet', {
      token: sessionToken,
      targetYear,
      sourceYear,
      username
    });
    showLoader(false);
    if (res && res.success) {
      showToast(res.message || 'Sheet pegawai berhasil disalin!', 'success');
      await loadTahunKegiatanOverview(true);
    } else {
      handleApiError(res);
    }
  } catch (err) {
    showLoader(false);
    showToast('Gagal menyalin sheet pegawai: ' + err.message, 'error');
  }
}

function openEditTahunConfigModal(year) {
  const data = _cachedTahunOverview;
  const yrObj = (data && data.years) ? data.years.find(y => Number(y.tahun) === Number(year)) : null;
  if (!yrObj) return;

  document.getElementById('editTahunConfigTitle').innerText = `Pengaturan Tahun ${yrObj.tahun}`;
  document.getElementById('editTahunConfigYear').value = String(yrObj.tahun);
  document.getElementById('editTahunConfigStatus').value = yrObj.status || 'PERSIAPAN';
  document.getElementById('editTahunConfigBulanMulai').value = String(yrObj.bulanMulai || 1);
  document.getElementById('editTahunConfigBulanSelesai').value = String(yrObj.bulanSelesai || 12);
  document.getElementById('editTahunConfigKeterangan').value = yrObj.keterangan || '';

  openModal('modalEditTahunConfig');
}

async function submitEditTahunConfig(event) {
  event.preventDefault();
  const tahun = Number(document.getElementById('editTahunConfigYear').value);
  const status = document.getElementById('editTahunConfigStatus').value;
  const bulanMulai = Number(document.getElementById('editTahunConfigBulanMulai').value);
  const bulanSelesai = Number(document.getElementById('editTahunConfigBulanSelesai').value);
  const keterangan = document.getElementById('editTahunConfigKeterangan').value.trim();

  if (bulanSelesai < bulanMulai) {
    showToast('Bulan selesai tidak boleh lebih awal dari bulan mulai.', 'warning');
    return;
  }

  const btn = document.getElementById('btnSubmitEditTahunConfig');
  if (btn) { btn.disabled = true; btn.innerText = 'Menyimpan...'; }
  showLoader(true);

  try {
    const res = await callBackend('updateTahunKegiatanConfig', {
      token: sessionToken,
      tahun,
      status,
      bulanMulai,
      bulanSelesai,
      keterangan
    });
    showLoader(false);
    if (btn) { btn.disabled = false; btn.innerText = 'Simpan Pengaturan'; }

    if (res && res.success) {
      closeModal('modalEditTahunConfig');
      showToast(res.message || 'Pengaturan tahun berhasil disimpan!', 'success');
      clearManagerClientCache();
      await loadAvailableYears(null);
      await loadTahunKegiatanOverview(true);
    } else {
      handleApiError(res);
    }
  } catch (err) {
    showLoader(false);
    if (btn) { btn.disabled = false; btn.innerText = 'Simpan Pengaturan'; }
    showToast('Gagal menyimpan pengaturan: ' + err.message, 'error');
  }
}

/* ========================================================================
 * EDITOR STRUKTUR RUANGAN & KEGIATAN PER TAHUN (DINAMIS >= 2027)
 * ======================================================================== */
async function openYearTemplateModal(year, employeeUsername = '') {
  _activeTemplateYear = Number(year);
  document.getElementById('templateModalTitle').innerText = `Struktur Kegiatan Tahun ${_activeTemplateYear}`;
  document.getElementById('templateGroupsContainer').innerHTML = '<div class="py-8 text-center text-slate-400"><i class="fa-solid fa-spinner fa-spin mr-1.5"></i>Memuat struktur kegiatan...</div>';
  openModal('modalEditYearTemplate');
  await fetchYearTemplateData(_activeTemplateYear, employeeUsername);
}

async function onTemplateEmployeeChange() {
  const emp = document.getElementById('templateEmpSelect')?.value || '';
  if (_activeTemplateYear && emp) {
    await fetchYearTemplateData(_activeTemplateYear, emp);
  }
}

async function fetchYearTemplateData(year, employeeUsername) {
  try {
    const res = await callBackend('getYearTemplateConfig', {
      token: sessionToken,
      tahun: year,
      username: employeeUsername
    });
    if (res && res.success) {
      const d = res.data;
      _activeTemplateReadOnly = Boolean(d.isReadOnly);
      _activeTemplateJenis = (d.template && d.template.jenis) ? d.template.jenis : (d.selectedEmployee?.unit || 'Kebersihan');
      _activeTemplateGroups = (d.template && Array.isArray(d.template.groups))
        ? d.template.groups.map(g => ({ ruangan: g.ruangan || '', kegiatan: (g.kegiatan || []).slice() }))
        : [];

      const empSel = document.getElementById('templateEmpSelect');
      if (empSel && Array.isArray(d.employees)) {
        empSel.innerHTML = d.employees.map(e =>
          `<option value="${escapeHtml(e.username)}" ${d.selectedEmployee && d.selectedEmployee.username === e.username ? 'selected' : ''}>${escapeHtml(e.namaPegawai)} (${escapeHtml(e.unit)})${e.hasSheet ? '' : ' — belum ada sheet'}</option>`
        ).join('');
      }

      const shBadge = document.getElementById('templateSheetBadge');
      if (shBadge) shBadge.innerText = d.sheetName || '-';

      const roBanner = document.getElementById('templateReadOnlyBanner');
      if (roBanner) roBanner.classList.toggle('hidden', !_activeTemplateReadOnly);

      const btnAdd = document.getElementById('btnAddTemplateRoom');
      const btnSave = document.getElementById('btnSaveYearTemplate');
      if (btnAdd) btnAdd.classList.toggle('hidden', _activeTemplateReadOnly);
      if (btnSave) btnSave.classList.toggle('hidden', _activeTemplateReadOnly);

      renderTemplateGroupsEditor();
    } else {
      handleApiError(res);
    }
  } catch (err) {
    showToast('Gagal memuat struktur kegiatan: ' + err.message, 'error');
  }
}

function renderTemplateGroupsEditor() {
  const container = document.getElementById('templateGroupsContainer');
  if (!container) return;

  if (_activeTemplateGroups.length === 0) {
    container.innerHTML = `<div class="py-8 text-center text-slate-400 border border-dashed border-slate-200 rounded-2xl">Belum ada ruangan/kegiatan pada sheet ini.${_activeTemplateReadOnly ? '' : ' Klik <strong>Tambah Ruangan</strong> untuk mulai menyusun.'}</div>`;
    return;
  }

  container.innerHTML = _activeTemplateGroups.map((grp, gi) => `
    <div class="p-4 rounded-2xl border border-slate-200 bg-slate-50/70 space-y-2.5">
      <div class="flex items-center gap-2">
        <i class="fa-solid fa-door-open text-indigo-600 text-xs"></i>
        <input type="text" value="${escapeHtml(grp.ruangan)}" ${_activeTemplateReadOnly ? 'disabled' : ''}
          onchange="_activeTemplateGroups[${gi}].ruangan = this.value"
          placeholder="Nama Ruangan / Area"
          class="flex-1 px-3 py-1.5 rounded-lg border border-slate-200 bg-white font-bold text-slate-800 text-xs disabled:bg-slate-100">
        ${_activeTemplateReadOnly ? '' : `
          <button type="button" onclick="addTemplateActivity(${gi})" class="px-2.5 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 text-[11px] font-bold cursor-pointer">+ Kegiatan</button>
          <button type="button" onclick="removeTemplateRoom(${gi})" title="Hapus Ruangan" class="px-2 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200 text-[11px] cursor-pointer"><i class="fa-solid fa-trash"></i></button>
        `}
      </div>
      <div class="pl-5 space-y-1.5">
        ${(grp.kegiatan || []).map((keg, ki) => `
          <div class="flex items-center gap-2">
            <span class="text-[10px] text-slate-400 w-5 text-right">${ki + 1}.</span>
            <input type="text" value="${escapeHtml(keg)}" ${_activeTemplateReadOnly ? 'disabled' : ''}
              onchange="_activeTemplateGroups[${gi}].kegiatan[${ki}] = this.value"
              placeholder="Uraian kegiatan..."
              class="flex-1 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-700 text-xs disabled:bg-slate-100">
            ${_activeTemplateReadOnly ? '' : `
              <button type="button" onclick="removeTemplateActivity(${gi}, ${ki})" title="Hapus Kegiatan" class="px-2 py-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"><i class="fa-solid fa-xmark"></i></button>
            `}
          </div>
        `).join('')}
      </div>
    </div>
  `).join('');
}

function addTemplateRoomGroup() {
  _activeTemplateGroups.push({ ruangan: 'Ruangan Baru', kegiatan: ['Uraian kegiatan baru'] });
  renderTemplateGroupsEditor();
}

function removeTemplateRoom(gi) {
  _activeTemplateGroups.splice(gi, 1);
  renderTemplateGroupsEditor();
}

function addTemplateActivity(gi) {
  if (!_activeTemplateGroups[gi].kegiatan) _activeTemplateGroups[gi].kegiatan = [];
  _activeTemplateGroups[gi].kegiatan.push('');
  renderTemplateGroupsEditor();
}

function removeTemplateActivity(gi, ki) {
  _activeTemplateGroups[gi].kegiatan.splice(ki, 1);
  renderTemplateGroupsEditor();
}

async function submitSaveYearTemplate() {
  if (_activeTemplateReadOnly) return;
  const username = document.getElementById('templateEmpSelect')?.value || '';
  if (!username || !_activeTemplateYear) return;

  const cleanGroups = _activeTemplateGroups
    .map(g => ({
      ruangan: String(g.ruangan || '').trim(),
      kegiatan: (g.kegiatan || []).map(k => String(k || '').trim()).filter(Boolean)
    }))
    .filter(g => g.ruangan && g.kegiatan.length > 0);

  if (cleanGroups.length === 0) {
    showToast('Minimal harus terdapat 1 ruangan dan 1 kegiatan yang terisi.', 'warning');
    return;
  }

  const btn = document.getElementById('btnSaveYearTemplate');
  if (btn) { btn.disabled = true; btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i><span>Menyimpan...</span>'; }
  showLoader(true);

  try {
    const res = await callBackend('saveYearTemplateConfig', {
      token: sessionToken,
      tahun: _activeTemplateYear,
      username,
      jenis: _activeTemplateJenis,
      groups: cleanGroups
    });
    showLoader(false);
    if (btn) { btn.disabled = false; btn.innerHTML = '<i class="fa-solid fa-floppy-disk"></i><span>Simpan Struktur Kegiatan</span>'; }

    if (res && res.success) {
      showToast(res.message || 'Struktur kegiatan berhasil disimpan!', 'success');
      clearManagerClientCache();
      await loadTahunKegiatanOverview(true);
      await fetchYearTemplateData(_activeTemplateYear, username);
    } else {
      handleApiError(res);
    }
  } catch (err) {
    showLoader(false);
    if (btn) { btn.disabled = false; btn.innerHTML = '<i class="fa-solid fa-floppy-disk"></i><span>Simpan Struktur Kegiatan</span>'; }
    showToast('Gagal menyimpan struktur kegiatan: ' + err.message, 'error');
  }
}


/* ========================================================================
 * KELOLA HARI LIBUR NASIONAL & CUTI BERSAMA (ADMIN)
 * ======================================================================== */
let _holidayModalItems = [];

async function openHariLiburModal(defaultYear) {
  const yr = defaultYear || Number(document.getElementById('globalYearSelect')?.value || 2027);
  const yrInput = document.getElementById('holidayYearInput');
  if (yrInput) yrInput.value = String(yr);
  const tglInput = document.getElementById('holTanggalInput');
  if (tglInput) tglInput.value = `${yr}-01-01`;
  openModal('modalHariLibur');
  await loadHariLiburModalData();
}

async function loadHariLiburModalData() {
  const year = Number(document.getElementById('holidayYearInput')?.value || 2027);
  const tbody = document.getElementById('holidayTableBody');
  const btnSeed = document.getElementById('btnSeedHoliday2027');
  if (btnSeed) btnSeed.classList.toggle('hidden', year !== 2027);
  if (tbody) tbody.innerHTML = '<tr><td colspan="4" class="py-6 text-center text-slate-400"><i class="fa-solid fa-spinner fa-spin mr-1.5"></i>Memuat hari libur ' + year + '...</td></tr>';

  try {
    const res = await callBackend('getHariLiburList', { token: sessionToken, tahun: year });
    if (res && res.success) {
      const d = res.data || {};
      _holidayModalItems = Array.isArray(d.items) ? d.items : [];
      const badge = document.getElementById('holidaySummaryBadge');
      if (badge) badge.innerText = `${d.totalLiburNasional || 0} Libur • ${d.totalCutiBersama || 0} Cuti Bersama`;
      renderHolidayTableRows();
    } else {
      handleApiError(res);
    }
  } catch (err) {
    showToast('Gagal memuat hari libur: ' + err.message, 'error');
  }
}

function renderHolidayTableRows() {
  const tbody = document.getElementById('holidayTableBody');
  if (!tbody) return;
  if (!_holidayModalItems.length) {
    tbody.innerHTML = '<tr><td colspan="4" class="py-6 text-center text-slate-400">Belum ada data hari libur untuk tahun ini. Tambahkan melalui form di atas.</td></tr>';
    return;
  }
  const dayNames = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
  tbody.innerHTML = _holidayModalItems.map(h => {
    const parts = String(h.tanggal || '').split('-');
    const dow = parts.length === 3 ? new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2])).getDay() : 0;
    const isCuti = h.jenis === 'CUTI_BERSAMA';
    const badgeCls = isCuti ? 'bg-amber-100 text-amber-800 border-amber-200' : 'bg-rose-100 text-rose-800 border-rose-200';
    return `
      <tr class="hover:bg-slate-50">
        <td class="py-2 px-3 font-mono font-bold text-slate-800 whitespace-nowrap">${escapeHtml(h.tanggal)} <span class="font-sans font-normal text-[10px] text-slate-400">(${dayNames[dow] || ''})</span></td>
        <td class="py-2 px-3 whitespace-nowrap"><span class="px-2 py-0.5 rounded-full text-[10px] font-bold border ${badgeCls}">${isCuti ? 'Cuti Bersama' : 'Libur Nasional'}</span></td>
        <td class="py-2 px-3 text-slate-700">${escapeHtml(h.keterangan)}</td>
        <td class="py-2 px-3 text-right whitespace-nowrap">
          <button type="button" data-tgl="${escapeHtml(h.tanggal)}" data-jenis="${escapeHtml(h.jenis)}" data-ket="${escapeHtml(h.keterangan)}" onclick="editHolidayIntoForm(this.dataset.tgl, this.dataset.jenis, this.dataset.ket)" class="px-2 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-[10px] font-bold mr-1 cursor-pointer"><i class="fa-solid fa-pen"></i></button>
          <button type="button" data-tgl="${escapeHtml(h.tanggal)}" onclick="deleteHolidayAction(this.dataset.tgl)" class="px-2 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600 text-[10px] font-bold cursor-pointer"><i class="fa-solid fa-trash"></i></button>
        </td>
      </tr>
    `;
  }).join('');
}

function editHolidayIntoForm(tanggal, jenis, keterangan) {
  const tglEl = document.getElementById('holTanggalInput');
  const jnsEl = document.getElementById('holJenisInput');
  const ketEl = document.getElementById('holKeteranganInput');
  if (tglEl) tglEl.value = tanggal;
  if (jnsEl) jnsEl.value = jenis;
  if (ketEl) { ketEl.value = keterangan; ketEl.focus(); }
}

async function submitHariLiburItem(event) {
  event.preventDefault();
  const tanggal = document.getElementById('holTanggalInput')?.value || '';
  const jenis = document.getElementById('holJenisInput')?.value || 'LIBUR_NASIONAL';
  const keterangan = document.getElementById('holKeteranganInput')?.value?.trim() || '';
  if (!tanggal || !keterangan) return;

  showLoader(true);
  try {
    const res = await callBackend('saveHariLiburItem', { token: sessionToken, tanggal, jenis, keterangan });
    showLoader(false);
    if (res && res.success) {
      showToast(res.message || 'Hari libur disimpan!', 'success');
      document.getElementById('holKeteranganInput').value = '';
      const yr = Number(tanggal.substring(0, 4));
      if (yr) document.getElementById('holidayYearInput').value = String(yr);
      clearManagerClientCache();
      await loadHariLiburModalData();
    } else {
      handleApiError(res);
    }
  } catch (err) {
    showLoader(false);
    showToast('Gagal menyimpan hari libur: ' + err.message, 'error');
  }
}

async function deleteHolidayAction(tanggal) {
  const ok = await showConfirmDialog({
    title: 'Hapus Hari Libur',
    message: `Hapus data hari libur tanggal ${tanggal}?`,
    confirmText: 'Hapus',
    variant: 'danger'
  });
  if (!ok) return;
  showLoader(true);
  try {
    const res = await callBackend('deleteHariLiburItem', { token: sessionToken, tanggal });
    showLoader(false);
    if (res && res.success) {
      showToast(res.message || 'Hari libur dihapus.', 'success');
      clearManagerClientCache();
      await loadHariLiburModalData();
    } else {
      handleApiError(res);
    }
  } catch (err) {
    showLoader(false);
    showToast('Gagal menghapus hari libur: ' + err.message, 'error');
  }
}

async function runSeedHariLibur2027() {
  showLoader(true);
  try {
    const res = await callBackend('seedHariLibur2027', { token: sessionToken });
    showLoader(false);
    if (res && res.success) {
      showToast(res.message || 'Daftar resmi 2027 dimuat.', 'success');
      clearManagerClientCache();
      await loadHariLiburModalData();
    } else {
      handleApiError(res);
    }
  } catch (err) {
    showLoader(false);
    showToast('Gagal memuat daftar resmi 2027: ' + err.message, 'error');
  }
}

/* ========================================================================
 * RAPIKAN STRUKTUR SHEET & SINKRONISASI LIBUR NASIONAL
 * ======================================================================== */
async function runFormatAndSyncYearSheets(year) {
  const ok = await showConfirmDialog({
    title: `Rapikan Sheet Tahun ${year}`,
    message: `Rapikan seluruh sheet tahun ${year} (header, warna bulan, akhir pekan, dan sinkronisasi hari libur nasional)?`,
    note: 'Centang selesai (TRUE) dan jadwal shift yang sudah terisi tetap aman.',
    confirmText: 'Ya, Rapikan',
    variant: 'primary'
  });
  if (!ok) {
    return;
  }
  showLoader(true);
  try {
    const res = await callBackend('formatAndSyncYearSheets', { token: sessionToken, tahun: year });
    showLoader(false);
    if (res && res.success) {
      showToast(res.message || `Sheet tahun ${year} berhasil dirapikan!`, 'success');
      clearManagerClientCache();
      await loadTahunKegiatanOverview(true);
    } else {
      handleApiError(res);
    }
  } catch (err) {
    showLoader(false);
    showToast('Gagal merapikan sheet: ' + err.message, 'error');
  }
}

/* ========================================================================
 * EDITOR JADWAL KEBERSIHAN & PELAYANAN PER BULAN (ADMIN)
 * ======================================================================== */
let _empSchedYear = null;
let _empSchedData = null;

async function openEmployeeScheduleModal(year) {
  _empSchedYear = Number(year);
  document.getElementById('empSchedModalTitle').innerText = `Atur Jadwal Kebersihan & Pelayanan — Tahun ${_empSchedYear}`;
  const mSel = document.getElementById('empSchedMonthSelect');
  const globalM = document.getElementById('globalMonthSelect')?.value || '1';
  if (mSel) mSel.value = String(globalM);
  document.getElementById('empSchedGridContainer').innerHTML = '<div class="py-10 text-center text-slate-400"><i class="fa-solid fa-spinner fa-spin mr-1.5"></i>Memuat jadwal...</div>';
  openModal('modalEditEmployeeSchedule');
  await fetchEmployeeScheduleGrid('');
}

async function fetchEmployeeScheduleGrid(forcedUser) {
  const empSel = document.getElementById('empSchedEmpSelect');
  const username = forcedUser !== undefined ? forcedUser : (empSel?.value || '');
  const bulan = Number(document.getElementById('empSchedMonthSelect')?.value || 1);
  if (!_empSchedYear) return;

  try {
    const res = await callBackend('getEmployeeScheduleGridAdmin', {
      token: sessionToken,
      tahun: _empSchedYear,
      bulan,
      username
    });
    if (res && res.success) {
      _empSchedData = res.data;
      if (empSel && Array.isArray(res.data.employees)) {
        empSel.innerHTML = res.data.employees.map(e =>
          `<option value="${escapeHtml(e.username)}" ${res.data.selectedEmployee && res.data.selectedEmployee.username === e.username ? 'selected' : ''}>${escapeHtml(e.namaPegawai)} (${escapeHtml(e.unit)})${e.hasSheet ? '' : ' — belum ada sheet'}</option>`
        ).join('');
      }
      const badge = document.getElementById('empSchedSheetBadge');
      if (badge) badge.innerText = res.data.sheetName || '-';
      const ro = Boolean(res.data.isReadOnly);
      document.getElementById('empSchedReadOnlyBanner')?.classList.toggle('hidden', !ro);
      document.getElementById('btnSaveEmpSchedule')?.classList.toggle('hidden', ro);
      document.getElementById('btnEmpSchedAutoHolidays')?.classList.toggle('hidden', ro);
      renderEmployeeScheduleGridUI();
    } else {
      handleApiError(res);
    }
  } catch (err) {
    showToast('Gagal memuat jadwal pegawai: ' + err.message, 'error');
  }
}

function renderEmployeeScheduleGridUI() {
  const container = document.getElementById('empSchedGridContainer');
  if (!container || !_empSchedData) return;

  const d = _empSchedData;
  if (!d.sheetExists || !d.rows || !d.rows.length) {
    container.innerHTML = '<div class="py-10 text-center text-slate-400">Sheet atau kegiatan belum tersedia untuk pegawai & bulan ini.</div>';
    return;
  }

  const days = [];
  for (let i = 1; i <= d.daysInMonth; i++) days.push(i);
  const holMap = d.holidays || {};
  const ro = Boolean(d.isReadOnly);
  const dayShort = ['Mi', 'Sn', 'Sl', 'Rb', 'Km', 'Jm', 'Sb'];

  const thead = `
    <thead class="bg-slate-50 text-[10px] font-bold text-slate-600 border-b border-slate-200">
      <tr>
        <th class="py-2 px-3 text-left sticky left-0 bg-slate-50 z-20 min-w-[210px]">Ruangan / Kegiatan</th>
        ${days.map(day => {
          const dow = new Date(d.tahun, d.bulan - 1, day).getDay();
          const hol = holMap[day];
          const cls = hol
            ? (hol.jenis === 'CUTI_BERSAMA' ? 'bg-amber-100 text-amber-800' : 'bg-rose-100 text-rose-700')
            : (dow === 0 || dow === 6 ? 'bg-slate-200/70 text-slate-500' : '');
          const ttl = hol ? `${hol.jenis === 'CUTI_BERSAMA' ? 'Cuti Bersama' : 'Libur Nasional'}: ${hol.keterangan}` : '';
          return `<th title="${escapeHtml(ttl)}" class="py-1.5 px-1 text-center min-w-[28px] ${cls}">${day}<br><span class="font-normal text-[9px]">${dayShort[dow]}</span></th>`;
        }).join('')}
      </tr>
    </thead>
  `;

  const tbody = `<tbody class="divide-y divide-slate-100">` + d.rows.map((row, ri) => `
    <tr class="hover:bg-slate-50/70">
      <td class="py-1.5 px-3 sticky left-0 bg-white z-10 border-r border-slate-100">
        <span class="block text-[9px] font-bold uppercase text-indigo-600 truncate max-w-[200px]">${escapeHtml(row.ruangan)}</span>
        <span class="block text-[11px] text-slate-800 truncate max-w-[200px]" title="${escapeHtml(row.kegiatan)}">${escapeHtml(row.kegiatan)}</span>
      </td>
      ${days.map(day => {
        const st = row.states[day] || 'OFF';
        const btnCls = st === 'DONE'
          ? 'bg-emerald-500 text-white border-emerald-600'
          : (st === 'ACTIVE'
            ? 'bg-blue-100 text-blue-700 border-blue-400'
            : 'bg-slate-100 text-slate-400 border-slate-200');
        const sym = st === 'DONE' ? '✓' : (st === 'ACTIVE' ? '•' : '');
        return `<td class="p-0.5 text-center">
          <button type="button" ${ro ? 'disabled' : `onclick="toggleEmpSchedCell(${ri}, ${day})"`}
            class="w-6 h-6 rounded border text-[10px] font-bold transition ${btnCls} ${ro ? 'cursor-not-allowed opacity-80' : 'cursor-pointer hover:scale-110'}">${sym}</button>
        </td>`;
      }).join('')}
    </tr>
  `).join('') + `</tbody>`;

  container.innerHTML = `<table class="w-full border-collapse">${thead}${tbody}</table>`;
}

function toggleEmpSchedCell(rowIdx, day) {
  if (!_empSchedData || !_empSchedData.rows || !_empSchedData.rows[rowIdx] || _empSchedData.isReadOnly) return;
  const cur = _empSchedData.rows[rowIdx].states[day] || 'OFF';
  const next = cur === 'ACTIVE' ? 'OFF' : (cur === 'OFF' ? 'DONE' : 'ACTIVE');
  _empSchedData.rows[rowIdx].states[day] = next;
  renderEmployeeScheduleGridUI();
}

function applyWorkdaysAndHolidaysToGrid() {
  if (!_empSchedData || !_empSchedData.rows || _empSchedData.isReadOnly) return;
  const d = _empSchedData;
  const holMap = d.holidays || {};
  d.rows.forEach(row => {
    for (let day = 1; day <= d.daysInMonth; day++) {
      if (row.states[day] === 'DONE') continue; // Jangan hapus centang selesai!
      const dow = new Date(d.tahun, d.bulan - 1, day).getDay();
      const isOff = (dow === 0 || dow === 6 || Boolean(holMap[day]));
      row.states[day] = isOff ? 'OFF' : 'ACTIVE';
    }
  });
  renderEmployeeScheduleGridUI();
  showToast('Pola hari kerja & libur nasional diterapkan. Klik Simpan Jadwal untuk menyimpan.', 'info');
}

async function submitSaveEmployeeSchedule() {
  if (!_empSchedData || _empSchedData.isReadOnly) return;
  const username = document.getElementById('empSchedEmpSelect')?.value || '';
  if (!username) return;

  const updates = _empSchedData.rows.map(r => ({
    sheetRowIndex: r.sheetRowIndex,
    states: r.states
  }));

  const btn = document.getElementById('btnSaveEmpSchedule');
  if (btn) { btn.disabled = true; btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin mr-1"></i>Menyimpan...'; }
  showLoader(true);
  try {
    const res = await callBackend('saveEmployeeScheduleGridAdmin', {
      token: sessionToken,
      tahun: _empSchedData.tahun,
      bulan: _empSchedData.bulan,
      username,
      updates
    });
    showLoader(false);
    if (btn) { btn.disabled = false; btn.innerHTML = '<i class="fa-solid fa-floppy-disk mr-1"></i>Simpan Jadwal'; }
    if (res && res.success) {
      showToast(res.message || 'Jadwal pegawai berhasil disimpan!', 'success');
      clearManagerClientCache();
      await fetchEmployeeScheduleGrid(username);
    } else {
      handleApiError(res);
    }
  } catch (err) {
    showLoader(false);
    if (btn) { btn.disabled = false; btn.innerHTML = '<i class="fa-solid fa-floppy-disk mr-1"></i>Simpan Jadwal'; }
    showToast('Gagal menyimpan jadwal: ' + err.message, 'error');
  }
}


/* ========================================================================
 * HAPUS / BATALKAN TAHUN KEGIATAN (KHUSUS ADMIN, KECUALI 2026)
 * ======================================================================== */
function openDeleteTahunModal(year) {
  const yr = Number(year);
  const baseYr = (_cachedTahunOverview && _cachedTahunOverview.baseLegacyYear) ? Number(_cachedTahunOverview.baseLegacyYear) : 2026;
  if (!yr || yr === baseYr) {
    showToast(`Tahun data awal ${baseYr} tidak boleh dihapus.`, 'error');
    return;
  }

  const yrObj = (_cachedTahunOverview && Array.isArray(_cachedTahunOverview.years))
    ? _cachedTahunOverview.years.find(y => Number(y.tahun) === yr)
    : null;
  if (!yrObj || yrObj.isLegacyBase) {
    showToast('Tahun kegiatan tidak ditemukan atau dilindungi.', 'error');
    return;
  }

  document.getElementById('delTahunModalTitle').innerText = `Hapus Tahun Kegiatan ${yr}`;
  document.getElementById('delTahunTargetValue').value = String(yr);
  document.getElementById('delTahunLabelText').innerText = `${yr} (${yrObj.status || 'PERSIAPAN'})`;
  document.getElementById('delTahunConfirmHint').innerText = String(yr);
  const inp = document.getElementById('delTahunConfirmInput');
  if (inp) {
    inp.value = '';
    inp.placeholder = `Ketik ${yr}`;
  }

  const sheets = (yrObj.readiness && Array.isArray(yrObj.readiness.dedicatedSheets)) ? yrObj.readiness.dedicatedSheets : [];
  const listEl = document.getElementById('delTahunSheetsList');
  if (listEl) {
    if (sheets.length === 0) {
      listEl.innerHTML = '<span class="text-[11px] text-rose-700 italic">Tidak ada tab sheet khusus untuk tahun ini (hanya menghapus konfigurasi tahun).</span>';
    } else {
      listEl.innerHTML = sheets.map(s => `<span class="px-2 py-0.5 rounded-lg bg-white border border-rose-300 font-mono text-[10px] font-bold text-rose-800">${escapeHtml(s)}</span>`).join('');
    }
  }

  openModal('modalConfirmDeleteTahun');
}

async function submitDeleteTahunKegiatan(event) {
  event.preventDefault();
  const targetYear = Number(document.getElementById('delTahunTargetValue')?.value || 0);
  const typed = String(document.getElementById('delTahunConfirmInput')?.value || '').trim();
  const baseYr = (_cachedTahunOverview && _cachedTahunOverview.baseLegacyYear) ? Number(_cachedTahunOverview.baseLegacyYear) : 2026;

  if (!targetYear || targetYear === baseYr) {
    showToast(`Tahun data awal ${baseYr} tidak boleh dihapus.`, 'error');
    return;
  }
  if (typed !== String(targetYear)) {
    showToast(`Konfirmasi tidak sesuai. Ketik tepat "${targetYear}" untuk melanjutkan.`, 'warning');
    return;
  }

  const btn = document.getElementById('btnConfirmDeleteTahun');
  if (btn) {
    btn.disabled = true;
    btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i><span>Menghapus...</span>';
  }
  showLoader(true);

  try {
    const res = await callBackend('deleteTahunKegiatan', {
      token: sessionToken,
      tahun: targetYear,
      confirmYear: Number(typed)
    });
    showLoader(false);
    if (btn) {
      btn.disabled = false;
      btn.innerHTML = '<i class="fa-solid fa-trash"></i><span>Hapus Permanen Tahun Ini</span>';
    }

    if (res && res.success) {
      closeModal('modalConfirmDeleteTahun');
      showToast(res.message || `Tahun ${targetYear} berhasil dihapus.`, 'success');
      clearManagerClientCache();

      const gSel = document.getElementById('globalYearSelect');
      const fallbackPreferred = (gSel && Number(gSel.value) === targetYear) ? String(baseYr) : null;
      await loadAvailableYears(fallbackPreferred);
      await loadTahunKegiatanOverview(true);
    } else {
      handleApiError(res);
    }
  } catch (err) {
    showLoader(false);
    if (btn) {
      btn.disabled = false;
      btn.innerHTML = '<i class="fa-solid fa-trash"></i><span>Hapus Permanen Tahun Ini</span>';
    }
    showToast('Gagal menghapus tahun kegiatan: ' + err.message, 'error');
  }
}
