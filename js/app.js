/**
 * ========================================================================
 * SIMPEL-KU - APPLICATION CORE & GLOBAL CONTROLLER
 * ========================================================================
 */

/**
     * STATE MANAGER CLIENT-SIDE
     */
    let currentUser              = null;
    let sessionToken             = null;
    let activeView               = 'dashboard';
    let employeeJenis            = 'PIKET KEBERSIHAN KANTOR'; // jenis tugas pegawai
    let currentMonitoringJenis   = 'Kebersihan';              // 'Kebersihan' | 'Pelayanan'
    let monitoringPeriod         = 'harian';                  // 'harian' (default) | 'mingguan' | 'bulanan'
    let selectedMonitoringDay    = 1;                         // Hari aktif terpilih (1-31)
    let selectedMonitoringWeek   = 1;                         // Minggu terpilih (1-5)
    let harianWeekGroupIndex     = 0;                         // Indeks Partisi Kalender Harian (0..4)
    let displayFormatHarian      = 'cards';                   // 'cards' | 'table'
    let tableCurrentPage         = 1;                         // Pagination Halaman Tabel
    let isSidebarCollapsed       = false;                     // Collapse desktop sidebar
    let cachedMonitoringData     = null;
    let cachedKeamananData       = null;
    let cachedInspeksiData       = null;
    let selectedKeamananDay      = 1;
    let chartTrenInstance        = null;
    let chartRuanganInstance     = null;

    const HARI_SHORT = ['Mi', 'Sen', 'Sel', 'Ra', 'Ka', 'Ju', 'Sa'];

    const SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbxloHJeE5Qlr7EcStr0qRGVnLvQh07Tw-iVY7km6fNtjXKNVS_tA5pp3-Uu3kMC2_9-/exec';

    const isGasEnvironment = typeof google !== 'undefined' && google.script && google.script.run;

/**
     * UNIFIED BACKEND API CALLER
     * Mendukung:
     * 1. google.script.run (jika berjalan di Web App Google Apps Script)
     * 2. fetch() ke SCRIPT_URL (jika dideploy mandiri di GitHub Pages, Vercel, Netlify, dll.)
     */
    async function callBackend(action, params = {}) {
      if (isGasEnvironment) {
        return new Promise((resolve, reject) => {
          const runner = google.script.run
            .withSuccessHandler((res) => resolve(res))
            .withFailureHandler((err) => reject(err));

          if (action === 'login') {
            runner.login(params.username, params.password);
          } else if (action === 'logout') {
            runner.logout(params.token);
          } else if (action === 'getDashboardData') {
            runner.getDashboardData(params.token, params.bulan, params.tahun);
          } else if (action === 'getMonitoringData') {
            runner.getMonitoringData(params.token, params.jenis, params.bulan, params.tahun, params.filterRuangan || 'SEMUA', params.filterStatus || 'SEMUA');
          } else if (action === 'updateMonitoringStatus') {
            runner.updateMonitoringStatus(params.token, params.sheetRowIndex, params.colIndex, params.newStatus, params.dayNum, params.bulan, params.tahun, params.targetSheetName);
          } else if (action === 'getRekapMonitoring') {
            runner.getRekapMonitoring(params.token, params.bulan, params.tahun);
          } else if (action === 'getJadwalKeamanan') {
            runner.getJadwalKeamanan(params.token, params.bulan, params.tahun);
          } else if (action === 'changeCredentials') {
            runner.changeCredentials(params.token, params.oldPassword, params.newUsername, params.newPassword);
          } else if (action === 'getSupervisorDashboardData') {
            runner.getSupervisorDashboardData(params.token, params.bulan, params.tahun);
          } else if (action === 'getIntegratedMonitoringData') {
            runner.getIntegratedMonitoringData(params.token, params.bulan, params.tahun, params.filterUnit || params.unit || 'SEMUA', params.filterPegawai || params.pegawai || 'SEMUA', params.filterRuangan || 'SEMUA', params.filterStatus || 'SEMUA');
          } else if (action === 'getIntegratedRekapMonitoring') {
            runner.getIntegratedRekapMonitoring(params.token, params.bulan, params.tahun);
          } else if (action === 'getEmployeeDetailProgress') {
            runner.getEmployeeDetailProgress(params.token, params.employeeIdentifier || params.namaPegawai, params.bulan, params.tahun);
          } else if (action === 'getJadwalPiketSecurityMatrix') {
            runner.getJadwalPiketSecurityMatrix(params.token, params.bulan, params.tahun);
          } else if (action === 'updateSecurityShift') {
            const nama = params.namaPegawai || params.nama;
            const tgl = params.tanggal || params.dayNum;
            const shift = params.shiftBaru || params.newShift;
            runner.updateSecurityShift(params.token, nama, tgl, shift, params.bulan, params.tahun);
          } else if (action === 'swapSecurityShift') {
            const p1 = params.petugas1 ? (params.petugas1.namaPegawai || params.petugas1.nama) : (params.pegawai1 || params.nama1);
            const t1 = params.petugas1 ? params.petugas1.tanggal : (params.tanggal1 || params.tanggal || params.dayNum);
            const p2 = params.petugas2 ? (params.petugas2.namaPegawai || params.petugas2.nama) : (params.pegawai2 || params.nama2);
            const t2 = params.petugas2 ? params.petugas2.tanggal : (params.tanggal2 || params.tanggal || params.dayNum);
            runner.swapSecurityShift(params.token, p1, p2, t1, t2, params.bulan, params.tahun);
          } else if (action === 'getExportLaporanData') {
            runner.getExportLaporanData(params.token, params.tipe, params.bulan, params.tahun, params.username || params.targetUsername, params.includeGeneratedStatus);
          } else if (action === 'getSavedGeneratedDocuments') {
            runner.getSavedGeneratedDocuments(params.token, params.targetUsername || params.username, params.bulan, params.tahun);
          } else if (action === 'generateDokumenPerKegiatan') {
            runner.generateDokumenPerKegiatan(params.token, params.targetUsername || params.username, params.bulan, params.tahun, params.startIndex, params.batchSize, params.forceRegen);
          } else if (action === 'generateKipappDanPdf') {
            runner.generateKipappDanPdf(params.token, params.targetUsername || params.username, params.bulan, params.tahun, params.startIndex, params.batchSize, params.forceRegen);
          } else if (action === 'uploadBuktiDukung') {
            runner.uploadBuktiDukungFoto(params.token, params);
          } else if (action === 'updateSupervisorChecklist') {
            runner.updateSupervisorChecklist(params.token, params);
          } else if (action === 'supervisorToggleStaffTaskCheck') {
            runner.supervisorToggleStaffTaskCheck(params.token, params);
          } else if (action === 'getBuktiDukungData') {
            runner.getBuktiDukungData(params.token, params.bulan, params.tahun, params.unit, params.namaPegawai);
          } else if (action === 'getInspeksiMutuData') {
            runner.getInspeksiMutuData(params.token, params.bulan, params.tahun, params.unit);
          } else if (action === 'saveInspeksiMutu') {
            runner.saveInspeksiMutu(params.token, params);
          } else if (action === 'getAvailableYears') {
            runner.getAvailableYears(params.token);
          } else if (action === 'getTahunKegiatanOverview') {
            runner.getTahunKegiatanOverview(params.token);
          } else if (action === 'createAndCloneTahunKegiatan') {
            runner.createAndCloneTahunKegiatan(params.token, params);
          } else if (action === 'updateTahunKegiatanConfig') {
            runner.updateTahunKegiatanConfig(params.token, params);
          } else if (action === 'deleteTahunKegiatan') {
            runner.deleteTahunKegiatan(params.token, params);
          } else if (action === 'getYearTemplateConfig') {
            runner.getYearTemplateConfig(params.token, params.tahun || params.year, params.username || params.employeeUsername);
          } else if (action === 'saveYearTemplateConfig') {
            runner.saveYearTemplateConfig(params.token, params);
          } else if (action === 'cloneSingleEmployeeSheet') {
            runner.cloneSingleEmployeeSheet(params.token, params);
          } else if (action === 'getHariLiburList') {
            runner.getHariLiburList(params.token, params.tahun || params.year);
          } else if (action === 'saveHariLiburItem') {
            runner.saveHariLiburItem(params.token, params);
          } else if (action === 'deleteHariLiburItem') {
            runner.deleteHariLiburItem(params.token, params);
          } else if (action === 'seedHariLibur2027') {
            runner.seedHariLibur2027(params.token);
          } else if (action === 'formatAndSyncYearSheets') {
            runner.formatAndSyncYearSheets(params.token, params);
          } else if (action === 'getEmployeeScheduleGridAdmin') {
            runner.getEmployeeScheduleGridAdmin(params.token, params.tahun || params.year, params.bulan || params.month, params.username);
          } else if (action === 'saveEmployeeScheduleGridAdmin') {
            runner.saveEmployeeScheduleGridAdmin(params.token, params);
          } else if (action === 'bulkUpdateSecurityShifts') {
            runner.bulkUpdateSecurityShifts(params.token, params);
          } else if (action === 'syncSecurityOfficersToJadwal') {
            runner.syncSecurityOfficersToJadwal(params.token, params.bulan, params.tahun);
          } else if (action === 'saveStaffEmployee') {
            runner.saveStaffEmployee(params.token, params);
          } else if (action === 'deleteStaffEmployee') {
            runner.deleteStaffEmployee(params.token, params);
          } else if (action === 'testGoogleDriveAccess') {
            runner.testGoogleDriveAccess();
          } else if (typeof runner[action] === 'function') {
            runner[action](params);
          } else {
            reject(new Error('Aksi tidak dikenali: ' + action));
          }
        });
      }

      if (SCRIPT_URL && SCRIPT_URL.startsWith('https://script.google.com/')) {
        const payload = Object.assign({ action: action }, params);
        const isHeavyAction = (action === 'generateDokumenPerKegiatan' || action === 'generateKipappDanPdf' || action === 'uploadBuktiDukung');
        const timeoutMs = isHeavyAction ? 90000 : 35000;
        const controller = (typeof AbortController !== 'undefined') ? new AbortController() : null;
        const timeoutId = controller ? setTimeout(() => controller.abort(), timeoutMs) : null;

        try {
          const response = await fetch(SCRIPT_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'text/plain;charset=utf-8' },
            body: JSON.stringify(payload),
            redirect: 'follow',
            signal: controller ? controller.signal : undefined
          });

          if (!response.ok) {
            throw new Error('Gagal menghubungi server (HTTP ' + response.status + ')');
          }

          const rawText = await response.text();
          try {
            return JSON.parse(rawText);
          } catch (parseErr) {
            throw new Error('Respons server bukan format JSON yang valid. Pastikan Web App Apps Script sudah di-deploy ulang dengan akses terbaru.');
          }
        } catch (fetchErr) {
          if (fetchErr && fetchErr.name === 'AbortError') {
            throw new Error('Permintaan ke server melebihi batas waktu (' + Math.round(timeoutMs / 1000) + ' detik). Silakan coba kembali.');
          }
          throw fetchErr;
        } finally {
          if (timeoutId) clearTimeout(timeoutId);
        }
      }

      throw new Error('URL App Script belum dikonfigurasi.');
    }

    window._availableYears = [];

    function ensureSelectHasYearOption(sel, yearVal) {
      if (!sel || !yearVal) return;
      const yStr = String(yearVal);
      if (!Array.from(sel.options).some(o => o.value === yStr)) {
        const opt = document.createElement('option');
        opt.value = yStr;
        opt.textContent = yStr;
        sel.appendChild(opt);
      }
    }

    function populateYearSelectElement(selectId, yearsList, selectedYear) {
      const sel = document.getElementById(selectId);
      if (!sel) return;
      const prevVal = selectedYear !== undefined && selectedYear !== null ? String(selectedYear) : sel.value;
      sel.innerHTML = (yearsList || []).map(y => {
        const yr = typeof y === 'object' ? y.tahun : y;
        const st = (typeof y === 'object' && y.status && y.status !== 'AKTIF') ? ` (${y.status})` : '';
        return `<option value="${yr}">${yr}${st}</option>`;
      }).join('');
      if (prevVal && Array.from(sel.options).some(o => o.value === prevVal)) {
        sel.value = prevVal;
      } else if (sel.options.length > 0) {
        sel.value = sel.options[sel.options.length - 1].value;
      }
    }

    async function loadAvailableYears(preferredYear = null) {
      if (!sessionToken) return;
      try {
        const res = await callBackend('getAvailableYears', { token: sessionToken });
        if (res && res.success && res.data && Array.isArray(res.data.years) && res.data.years.length > 0) {
          window._availableYears = res.data.years;
          const targetGlobalYear = preferredYear
            ? String(preferredYear)
            : (document.getElementById('globalYearSelect')?.value || String(res.data.defaultYear));
          const hasTarget = res.data.years.some(y => String(y.tahun) === targetGlobalYear);
          const finalGlobalYear = hasTarget ? targetGlobalYear : String(res.data.defaultYear);
          populateYearSelectElement('globalYearSelect', res.data.years, finalGlobalYear);
          populateYearSelectElement('exportYearSelect', res.data.years, finalGlobalYear);
          return res.data;
        }
      } catch (e) {
        console.warn('Gagal memuat tahun kegiatan dinamis:', e);
      }
      return null;
    }

    function isAdminRole(user) {
      if (!user) return false;
      const r = (user.role || '').toLowerCase();
      const u = (user.username || '').toLowerCase();
      return r.includes('admin') || u === 'admin';
    }

    document.addEventListener('DOMContentLoaded', () => {
      const today = new Date();
      document.getElementById('globalMonthSelect').value = String(today.getMonth() + 1);
      const gySel = document.getElementById('globalYearSelect');
      ensureSelectHasYearOption(gySel, today.getFullYear());
      gySel.value = String(today.getFullYear());
      initPwaManager();

      const savedCollapse = localStorage.getItem('simpelkeb_sidebar_collapsed');
      if (savedCollapse === 'true') {
        isSidebarCollapsed = true;
        applySidebarCollapseState();
      }

      const savedToken = sessionStorage.getItem('simpelkeb_token');
      const savedUser = sessionStorage.getItem('simpelkeb_user');

      if (savedToken && savedUser) {
        try {
          sessionToken = savedToken;
          currentUser = JSON.parse(savedUser);
          initAuthenticatedApp();
        } catch (e) {
          showLoginPage();
        }
      } else {
        showLoginPage();
      }
    });

/**
     * TOGGLE NAVIGASI MOBILE DRAWER
     */
    function toggleMobileSidebar() {
      const sidebar  = document.getElementById('appSidebar');
      const backdrop = document.getElementById('sidebarBackdrop');
      if (sidebar && backdrop) {
        sidebar.classList.toggle('-translate-x-full');
        backdrop.classList.toggle('hidden');
      }
    }

/**
     * TOGGLE COLLAPSE SIDEBAR DESKTOP (PRESI RAPI TANPA BORDER MELUAP)
     */
    function toggleSidebarCollapse() {
      isSidebarCollapsed = !isSidebarCollapsed;
      localStorage.setItem('simpelkeb_sidebar_collapsed', String(isSidebarCollapsed));
      applySidebarCollapseState();
    }

function applySidebarCollapseState() {
      const sidebar     = document.getElementById('appSidebar');
      const content     = document.getElementById('contentWrapper');
      const profileBox  = document.getElementById('sidebarProfileBox');
      const avatar      = document.getElementById('sidebarAvatar');
      const labels      = document.querySelectorAll('.sidebar-label');
      const iconInner   = document.getElementById('sidebarInnerToggleIcon');
      const logoIcon    = document.getElementById('sidebarHeaderLogoIcon');
      const collapseBtn = document.getElementById('sidebarCollapseBtn');
      const navItems    = document.querySelectorAll('#sidebarNav .nav-item');
      const installBtn  = document.getElementById('sidebarInstallBtn');
      const logoutBtn   = document.getElementById('sidebarLogoutBtn');

      if (isSidebarCollapsed) {
        sidebar.classList.remove('w-64');
        sidebar.classList.add('w-16');

        content.classList.remove('md:ml-64');
        content.classList.add('md:ml-16');

        labels.forEach(el => el.classList.add('hidden', 'md:hidden'));

        if (collapseBtn) collapseBtn.classList.add('hidden', 'md:hidden');
        if (logoIcon) logoIcon.className = 'fa-solid fa-angles-right text-xs';

        if (profileBox) {
          profileBox.className = 'py-3 px-0 mx-auto my-2 flex justify-center items-center bg-transparent border-0 rounded-none w-full';
        }
        if (avatar) {
          avatar.className = 'w-9 h-9 rounded-full bg-brand-100 text-brand-700 flex items-center justify-center font-bold text-xs shadow-xs mx-auto';
        }

        navItems.forEach(item => {
          item.classList.remove('px-3', 'space-x-3');
          item.classList.add('px-0', 'justify-center', 'w-10', 'h-10', 'mx-auto');
        });

        if (installBtn) {
          installBtn.classList.remove('px-3', 'space-x-3', 'w-full');
          installBtn.classList.add('px-0', 'justify-center', 'w-10', 'h-10', 'mx-auto');
        }

        if (logoutBtn) {
          logoutBtn.classList.remove('px-3', 'space-x-3', 'w-full');
          logoutBtn.classList.add('px-0', 'justify-center', 'w-10', 'h-10', 'mx-auto');
        }
      } else {
        sidebar.classList.remove('w-16');
        sidebar.classList.add('w-64');

        content.classList.remove('md:ml-16');
        content.classList.add('md:ml-64');

        labels.forEach(el => el.classList.remove('hidden', 'md:hidden'));

        if (collapseBtn) collapseBtn.classList.remove('hidden', 'md:hidden');
        if (logoIcon) logoIcon.className = 'fa-solid fa-clipboard-check text-sm';
        if (iconInner) iconInner.className = 'fa-solid fa-chevron-left text-xs';

        if (profileBox) {
          profileBox.className = 'p-3 mx-2 my-3 bg-slate-50 rounded-xl border border-slate-200/70 flex items-center space-x-3 overflow-hidden';
        }
        if (avatar) {
          avatar.className = 'w-9 h-9 rounded-full bg-brand-100 text-brand-700 flex items-center justify-center font-bold text-xs flex-shrink-0 mx-auto';
        }

        navItems.forEach(item => {
          item.classList.remove('px-0', 'justify-center', 'w-10', 'h-10', 'mx-auto');
          item.classList.add('px-3', 'space-x-3');
        });

        if (installBtn) {
          installBtn.classList.remove('px-0', 'justify-center', 'w-10', 'h-10', 'mx-auto');
          installBtn.classList.add('px-3', 'space-x-3', 'w-full');
        }

        if (logoutBtn) {
          logoutBtn.classList.remove('px-0', 'justify-center', 'w-10', 'h-10', 'mx-auto');
          logoutBtn.classList.add('px-3', 'space-x-3', 'w-full');
        }
      }
    }

/**
     * RENDER AKSI CEPAT DASHBOARD (SELEKTIF SESUAI PERAN PEGAWAI)
     */
    function renderQuickActions() {
      const container = document.getElementById('dashQuickActionsContainer');
      if (!container) return;

      const j = (employeeJenis || '').toUpperCase();
      let html = '';

      if (j.includes('KEBERSIHAN')) {
        html += `
          <button onclick="navigateTo('kebersihan')" class="w-full p-3.5 rounded-xl border border-slate-200 hover:border-accent-500/50 hover:bg-accent-50/30 transition-all flex items-center justify-between text-left group">
            <div class="flex items-center space-x-3">
              <div class="w-9 h-9 rounded-xl bg-orange-100 text-accent-600 flex items-center justify-center text-sm group-hover:scale-105 transition-transform">
                <i class="fa-solid fa-sparkles"></i>
              </div>
              <div>
                <p class="text-xs font-bold text-slate-800">Checklist Kebersihan</p>
                <p class="text-[10px] text-slate-400">Ruang kerja, toilet, lobby</p>
              </div>
            </div>
            <i class="fa-solid fa-chevron-right text-xs text-slate-400 group-hover:text-accent-600"></i>
          </button>
        `;
      } else if (j.includes('RESEPSIONIS') || j.includes('PELAYANAN')) {
        html += `
          <button onclick="navigateTo('pelayanan')" class="w-full p-3.5 rounded-xl border border-slate-200 hover:border-brand-500/50 hover:bg-brand-50/30 transition-all flex items-center justify-between text-left group">
            <div class="flex items-center space-x-3">
              <div class="w-9 h-9 rounded-xl bg-blue-100 text-brand-600 flex items-center justify-center text-sm group-hover:scale-105 transition-transform">
                <i class="fa-solid fa-hand-holding-heart"></i>
              </div>
              <div>
                <p class="text-xs font-bold text-slate-800">Checklist Pelayanan</p>
                <p class="text-[10px] text-slate-400">Standar PST, tamu, ATK</p>
              </div>
            </div>
            <i class="fa-solid fa-chevron-right text-xs text-slate-400 group-hover:text-brand-600"></i>
          </button>
        `;
      } else if (j.includes('KEAMANAN')) {
        html += `
          <button onclick="navigateTo('keamanan')" class="w-full p-3.5 rounded-xl border border-slate-200 hover:border-indigo-500/50 hover:bg-indigo-50/30 transition-all flex items-center justify-between text-left group">
            <div class="flex items-center space-x-3">
              <div class="w-9 h-9 rounded-xl bg-indigo-100 text-indigo-600 flex items-center justify-center text-sm group-hover:scale-105 transition-transform">
                <i class="fa-solid fa-shield-halved"></i>
              </div>
              <div>
                <p class="text-xs font-bold text-slate-800">Monitoring Keamanan</p>
                <p class="text-[10px] text-slate-400">Jadwal shift & checklist piket</p>
              </div>
            </div>
            <i class="fa-solid fa-chevron-right text-xs text-slate-400 group-hover:text-indigo-600"></i>
          </button>
        `;
      } else {
        html += `
          <button onclick="navigateTo('kebersihan')" class="w-full p-3.5 rounded-xl border border-slate-200 hover:border-accent-500/50 hover:bg-accent-50/30 transition-all flex items-center justify-between text-left group">
            <div class="flex items-center space-x-3">
              <div class="w-9 h-9 rounded-xl bg-orange-100 text-accent-600 flex items-center justify-center text-sm group-hover:scale-105 transition-transform">
                <i class="fa-solid fa-sparkles"></i>
              </div>
              <div>
                <p class="text-xs font-bold text-slate-800">Checklist Kebersihan</p>
                <p class="text-[10px] text-slate-400">Ruang kerja, toilet, lobby</p>
              </div>
            </div>
            <i class="fa-solid fa-chevron-right text-xs text-slate-400 group-hover:text-accent-600"></i>
          </button>
        `;
      }

      html += `
        <button onclick="navigateTo('rekap')" class="w-full p-3.5 rounded-xl border border-slate-200 hover:border-emerald-500/50 hover:bg-emerald-50/30 transition-all flex items-center justify-between text-left group">
          <div class="flex items-center space-x-3">
            <div class="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-600 flex items-center justify-center text-sm group-hover:scale-105 transition-transform">
              <i class="fa-solid fa-chart-pie"></i>
            </div>
            <div>
              <p class="text-xs font-bold text-slate-800">Grafik & Rekapitulasi</p>
              <p class="text-[10px] text-slate-400">Laporan visual bulanan</p>
            </div>
          </div>
          <i class="fa-solid fa-chevron-right text-xs text-slate-400 group-hover:text-emerald-600"></i>
        </button>
        <button onclick="openExportModal()" class="w-full p-3.5 rounded-xl border border-slate-200 hover:border-teal-500/50 hover:bg-teal-50/30 transition-all flex items-center justify-between text-left group">
          <div class="flex items-center space-x-3">
            <div class="w-9 h-9 rounded-xl bg-teal-100 text-teal-600 flex items-center justify-center text-sm group-hover:scale-105 transition-transform">
              <i class="fa-solid fa-file-export"></i>
            </div>
            <div>
              <p class="text-xs font-bold text-slate-800">Export Laporan</p>
              <p class="text-[10px] text-slate-400">Unduh Excel & Cetak PDF</p>
            </div>
          </div>
          <i class="fa-solid fa-chevron-right text-xs text-slate-400 group-hover:text-teal-600"></i>
        </button>
      `;

      container.innerHTML = html;
    }

function renderDynamicMenu(jenis) {
      // Sembunyikan semua menu dinamis terlebih dahulu
      ['nav-dashboard', 'nav-kebersihan', 'nav-pelayanan', 'nav-keamanan', 'nav-dashboard-supervisor', 'nav-monitoring-admin', 'nav-shift-security', 'nav-tahun-kegiatan'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.classList.add('hidden');
      });

      if (isManagerRole(currentUser)) {
        // Tampilkan Menu Khusus Admin & Supervisor
        ['nav-dashboard-supervisor', 'nav-rekap', 'nav-monitoring-admin', 'nav-shift-security', 'nav-profil'].forEach(id => {
          const el = document.getElementById(id);
          if (el) el.classList.remove('hidden');
        });
        if (isAdminRole(currentUser)) {
          const elTahun = document.getElementById('nav-tahun-kegiatan');
          if (elTahun) elTahun.classList.remove('hidden');
        }
      } else {
        // Menu Staf Teknis (Kebersihan, Pelayanan, Keamanan) - 100% Persis Asli
        const j = (jenis || '').toUpperCase();
        if (j.includes('KEBERSIHAN')) {
          const elK = document.getElementById('nav-kebersihan');
          if (elK) elK.classList.remove('hidden');
          const elD = document.getElementById('nav-dashboard');
          if (elD) elD.classList.remove('hidden');
        } else if (j.includes('RESEPSIONIS') || j.includes('PELAYANAN')) {
          const elP = document.getElementById('nav-pelayanan');
          if (elP) elP.classList.remove('hidden');
          const elD = document.getElementById('nav-dashboard');
          if (elD) elD.classList.remove('hidden');
        } else if (j.includes('KEAMANAN')) {
          const elKea = document.getElementById('nav-keamanan');
          if (elKea) elKea.classList.remove('hidden');
        } else {
          const elK = document.getElementById('nav-kebersihan');
          if (elK) elK.classList.remove('hidden');
          const elD = document.getElementById('nav-dashboard');
          if (elD) elD.classList.remove('hidden');
        }
      }
    }

function navigateTo(viewName) {
      activeView = viewName;

      document.querySelectorAll('.nav-item').forEach(el => el.classList.remove('active'));
      const navBtn = document.getElementById('nav-' + viewName);
      if (navBtn) navBtn.classList.add('active');

      ['view-dashboard-supervisor','view-dashboard','view-monitoring-admin','view-monitoring','view-rekap','view-shift-security','view-profil','view-keamanan','view-tahun-kegiatan'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.classList.add('hidden');
      });

      // Tutup drawer sidebar pada mobile setelah memilih menu
      const sidebar  = document.getElementById('appSidebar');
      const backdrop = document.getElementById('sidebarBackdrop');
      if (sidebar) sidebar.classList.add('-translate-x-full');
      if (backdrop) backdrop.classList.add('hidden');

      if (viewName === 'dashboard-supervisor') {
        document.getElementById('topbarTitle').innerText   = 'Dashboard Supervisor';
        document.getElementById('topbarSubtitle').innerText = 'Pengawasan manajerial operasional dan checklist';
        document.getElementById('view-dashboard-supervisor')?.classList.remove('hidden');
        loadSupervisorDashboardData();
      } else if (viewName === 'monitoring-admin') {
        document.getElementById('topbarTitle').innerText   = 'Monitoring Terpadu';
        document.getElementById('topbarSubtitle').innerText = 'Pengawasan checklist operasional lintas unit kerja';
        document.getElementById('view-monitoring-admin')?.classList.remove('hidden');
        loadIntegratedMonitoringData();
      } else if (viewName === 'shift-security') {
        document.getElementById('topbarTitle').innerText   = 'Pengaturan Shift Security';
        document.getElementById('topbarSubtitle').innerText = 'Matriks jadwal piket dan pertukaran shift satpam';
        document.getElementById('view-shift-security')?.classList.remove('hidden');
        loadJadwalPiketSecurityMatrix();
      } else if (viewName === 'tahun-kegiatan') {
        if (!isAdminRole(currentUser)) {
          showToast('Akses ditolak. Menu Tahun Kegiatan khusus untuk Admin.', 'error');
          return;
        }
        document.getElementById('topbarTitle').innerText   = 'Tahun Kegiatan';
        document.getElementById('topbarSubtitle').innerText = 'Pengelolaan tahun dinamis dan replikasi konfigurasi';
        document.getElementById('view-tahun-kegiatan')?.classList.remove('hidden');
        loadTahunKegiatanOverview();
      } else if (viewName === 'dashboard') {
        document.getElementById('topbarTitle').innerText   = 'Dashboard Ringkasan';
        document.getElementById('topbarSubtitle').innerText = 'Ringkasan data checklist aktif';
        document.getElementById('view-dashboard')?.classList.remove('hidden');
        loadDashboardData();
      } else if (viewName === 'kebersihan') {
        currentMonitoringJenis = 'Kebersihan';
        monitoringPeriod = 'harian';
        tableCurrentPage = 1;
        document.getElementById('topbarTitle').innerText   = 'Monitoring Kebersihan';
        document.getElementById('topbarSubtitle').innerText = 'Checklist kebersihan harian, mingguan, & bulanan';
        const sTitle = document.getElementById('monitoringSectionTitle');
        if (sTitle) sTitle.innerHTML = '<i class="fa-solid fa-sparkles text-accent-500"></i><span>Monitoring Kebersihan Umum</span>';
        document.getElementById('view-monitoring')?.classList.remove('hidden');
        loadMonitoringData('Kebersihan');
      } else if (viewName === 'pelayanan') {
        currentMonitoringJenis = 'Pelayanan';
        monitoringPeriod = 'harian';
        tableCurrentPage = 1;
        document.getElementById('topbarTitle').innerText   = 'Monitoring Pelayanan';
        document.getElementById('topbarSubtitle').innerText = 'Checklist standar pelayanan kantor';
        const sTitle = document.getElementById('monitoringSectionTitle');
        if (sTitle) sTitle.innerHTML = '<i class="fa-solid fa-hand-holding-heart text-brand-500"></i><span>Monitoring Standar Pelayanan</span>';
        document.getElementById('view-monitoring')?.classList.remove('hidden');
        loadMonitoringData('Pelayanan');
      } else if (viewName === 'keamanan') {
        document.getElementById('topbarTitle').innerText   = 'Monitoring Keamanan';
        document.getElementById('topbarSubtitle').innerText = 'Jadwal piket shift dari Jadwal Piket Security';
        document.getElementById('view-keamanan')?.classList.remove('hidden');
        loadJadwalKeamanan();
      } else if (viewName === 'rekap') {
        document.getElementById('topbarTitle').innerText   = 'Rekap Monitoring';
        document.getElementById('topbarSubtitle').innerText = 'Visualisasi statistik dan rekapitulasi';
        document.getElementById('view-rekap')?.classList.remove('hidden');
        if (isManagerRole(currentUser)) {
          loadIntegratedRekapData();
        } else {
          loadRekapData();
        }
      } else if (viewName === 'profil') {
        document.getElementById('topbarTitle').innerText   = 'Profil Akun';
        document.getElementById('topbarSubtitle').innerText = 'Informasi akun dan pengaturan kredensial';
        document.getElementById('view-profil')?.classList.remove('hidden');
        initProfilView();
      }
    }

function onGlobalDateChange() {
      if (activeView === 'dashboard-supervisor') {
        loadSupervisorDashboardData();
      } else if (activeView === 'monitoring-admin') {
        loadIntegratedMonitoringData();
      } else if (activeView === 'shift-security') {
        loadJadwalPiketSecurityMatrix();
      } else if (activeView === 'dashboard') {
        loadDashboardData();
      } else if (activeView === 'kebersihan' || activeView === 'pelayanan') {
        loadMonitoringData(currentMonitoringJenis);
      } else if (activeView === 'keamanan') {
        loadJadwalKeamanan();
      } else if (activeView === 'rekap') {
        if (isManagerRole(currentUser)) {
          loadIntegratedRekapData();
        } else {
          loadRekapData();
        }
        if (typeof refreshActiveRekapSubTab === 'function') {
          refreshActiveRekapSubTab();
        }
      }
    }

function refreshCurrentPage() {
      if (typeof clearManagerClientCache === 'function') {
        clearManagerClientCache();
      }
      if (activeView === 'dashboard-supervisor') {
        loadSupervisorDashboardData(true);
      } else if (activeView === 'monitoring-admin') {
        loadIntegratedMonitoringData(true);
      } else if (activeView === 'shift-security') {
        loadJadwalPiketSecurityMatrix(true);
      } else if (activeView === 'dashboard') {
        loadDashboardData();
      } else if (activeView === 'kebersihan' || activeView === 'pelayanan') {
        loadMonitoringData(currentMonitoringJenis);
      } else if (activeView === 'keamanan') {
        loadJadwalKeamanan();
      } else if (activeView === 'rekap') {
        if (isManagerRole(currentUser)) {
          loadIntegratedRekapData(true);
        } else {
          loadRekapData();
        }
        if (typeof refreshActiveRekapSubTab === 'function') {
          refreshActiveRekapSubTab();
        }
      } else if (activeView === 'profil') {
        initProfilView();
      } else if (activeView === 'tahun-kegiatan') {
        if (typeof loadTahunKegiatanOverview === 'function') loadTahunKegiatanOverview(true);
      }
    }

let _toastTimerId = null;
let _confirmDialogResolver = null;

function showConfirmDialog(options) {
      const opts = (typeof options === 'string') ? { message: options } : (options || {});
      const modal = document.getElementById('modalAppConfirm');
      if (!modal) {
        return Promise.resolve(false);
      }

      const variant = opts.variant || 'danger'; // 'danger' | 'primary' | 'warning'
      const titleEl = document.getElementById('appConfirmTitle');
      const msgEl = document.getElementById('appConfirmMessage');
      const noteEl = document.getElementById('appConfirmNote');
      const iconWrap = document.getElementById('appConfirmIconWrap');
      const iconEl = document.getElementById('appConfirmIcon');
      const okBtn = document.getElementById('appConfirmOkBtn');
      const cancelBtn = document.getElementById('appConfirmCancelBtn');

      if (titleEl) titleEl.innerText = opts.title || 'Konfirmasi Tindakan';
      if (msgEl) msgEl.innerText = opts.message || '';
      if (noteEl) {
        if (opts.note) {
          noteEl.innerText = opts.note;
          noteEl.classList.remove('hidden');
        } else {
          noteEl.innerText = '';
          noteEl.classList.add('hidden');
        }
      }
      if (cancelBtn) cancelBtn.innerText = opts.cancelText || 'Batal';
      if (okBtn) okBtn.innerText = opts.confirmText || 'Ya, Lanjutkan';

      if (variant === 'primary') {
        if (iconWrap) iconWrap.className = 'w-10 h-10 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center flex-shrink-0 text-base';
        if (iconEl) iconEl.className = 'fa-solid fa-circle-question';
        if (okBtn) okBtn.className = 'px-4 py-2 rounded-xl bg-blue-800 hover:bg-blue-900 text-white text-xs font-semibold transition cursor-pointer';
      } else if (variant === 'warning') {
        if (iconWrap) iconWrap.className = 'w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center flex-shrink-0 text-base';
        if (iconEl) iconEl.className = 'fa-solid fa-circle-exclamation';
        if (okBtn) okBtn.className = 'px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold transition cursor-pointer';
      } else {
        if (iconWrap) iconWrap.className = 'w-10 h-10 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center flex-shrink-0 text-base';
        if (iconEl) iconEl.className = 'fa-solid fa-triangle-exclamation';
        if (okBtn) okBtn.className = 'px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold transition cursor-pointer';
      }

      if (_confirmDialogResolver) {
        const prev = _confirmDialogResolver;
        _confirmDialogResolver = null;
        prev(false);
      }

      modal.classList.remove('hidden');
      return new Promise((resolve) => {
        _confirmDialogResolver = resolve;
      });
    }

function resolveConfirmDialog(result) {
      const modal = document.getElementById('modalAppConfirm');
      if (modal) modal.classList.add('hidden');
      if (_confirmDialogResolver) {
        const fn = _confirmDialogResolver;
        _confirmDialogResolver = null;
        fn(Boolean(result));
      }
    }

function showToast(message, type = 'info') {
      const toast = document.getElementById('toastNotification');
      const toastCard = document.getElementById('toastCard');
      const toastMsg = document.getElementById('toastMessage');
      const toastIcon = document.getElementById('toastIcon');
      if (!toast || !toastMsg || !toastIcon) return;

      toastMsg.innerText = message;

      if (type === 'success') {
        if (toastCard) toastCard.className = 'flex items-start p-3.5 rounded-xl shadow-lg border border-slate-200 border-l-4 border-l-emerald-600 bg-white text-slate-800 gap-3';
        toastIcon.className = 'w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 text-emerald-700 bg-emerald-50 text-sm';
        toastIcon.innerHTML = '<i class="fa-solid fa-check"></i>';
      } else if (type === 'error') {
        if (toastCard) toastCard.className = 'flex items-start p-3.5 rounded-xl shadow-lg border border-slate-200 border-l-4 border-l-rose-600 bg-white text-slate-800 gap-3';
        toastIcon.className = 'w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 text-rose-700 bg-rose-50 text-sm';
        toastIcon.innerHTML = '<i class="fa-solid fa-triangle-exclamation"></i>';
      } else if (type === 'warning') {
        if (toastCard) toastCard.className = 'flex items-start p-3.5 rounded-xl shadow-lg border border-slate-200 border-l-4 border-l-amber-500 bg-white text-slate-800 gap-3';
        toastIcon.className = 'w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 text-amber-700 bg-amber-50 text-sm';
        toastIcon.innerHTML = '<i class="fa-solid fa-circle-exclamation"></i>';
      } else {
        if (toastCard) toastCard.className = 'flex items-start p-3.5 rounded-xl shadow-lg border border-slate-200 border-l-4 border-l-blue-600 bg-white text-slate-800 gap-3';
        toastIcon.className = 'w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 text-blue-700 bg-blue-50 text-sm';
        toastIcon.innerHTML = '<i class="fa-solid fa-info"></i>';
      }

      toast.classList.remove('translate-x-[120%]', 'opacity-0', 'pointer-events-none');
      if (_toastTimerId) clearTimeout(_toastTimerId);
      _toastTimerId = setTimeout(() => {
        closeToast();
      }, 3600);
    }

function closeToast() {
      const toast = document.getElementById('toastNotification');
      if (toast) toast.classList.add('translate-x-[120%]', 'opacity-0', 'pointer-events-none');
    }

function showLoader(show) {
      const loader = document.getElementById('globalLoader');
      if (show) loader.classList.remove('hidden');
      else loader.classList.add('hidden');
    }

function handleApiError(res) {
      if (res && res.message && res.message.includes("Sesi")) {
        showToast(res.message, "error");
        showLoginPage();
      } else {
        showToast((res && res.message) ? res.message : "Terjadi kesalahan.", "error");
      }
    }
  

    /**
     * STATE MANAGER TAMBAHAN (ADMIN & SUPERVISOR)
     */
    let cachedSupervisorData            = null;
    let cachedSupervisorPegawai         = [];
    let cachedIntegratedMonitoringData  = null;
    let cachedSecurityMatrix            = null;
    let adminMonitoringPeriod           = 'harian';
    let adminSelectedDayNum             = new Date().getDate();
    let adminSelectedWeekNum            = 1;

function isManagerRole(user) {
      if (!user) return false;
      const r = (user.role || '').toLowerCase();
      const u = (user.username || '').toLowerCase();
      const j = (user.jenis || '').toLowerCase();
      return (
        r.includes('admin') ||
        r.includes('supervisor') ||
        r.includes('kabag') ||
        r.includes('humas') ||
        r.includes('korlap') ||
        r.includes('koordinator') ||
        j.includes('manajemen') ||
        u === 'admin' ||
        u === 'supervisor'
      );
    }

function openModal(modalId) {
      const m = document.getElementById(modalId);
      if (m) m.classList.remove('hidden');
    }

function closeModal(modalId) {
      const m = document.getElementById(modalId);
      if (m) m.classList.add('hidden');
    }

/**
 * ========================================================================
 * BUKTI DUKUNG CONTROLLER: KAMERA, WATERMARK, KOMPRESI & GOOGLE DRIVE
 * ========================================================================
 */
let currentUploadTaskPayload = null;
let liveMediaStream          = null;
let currentFacingMode        = 'environment';
let currentCapturedBase64    = null;
let currentPhotoMetadata     = null;

function openUploadBuktiModal(taskInfo) {
  currentUploadTaskPayload = taskInfo;
  currentCapturedBase64 = null;
  currentPhotoMetadata = null;

  const unitBadge = document.getElementById('uploadBuktiUnitBadge');
  const tglText = document.getElementById('uploadBuktiTanggalText');
  const tugasText = document.getElementById('uploadBuktiNamaTugas');
  const ruangText = document.getElementById('uploadBuktiRuangan');
  const pegText = document.getElementById('uploadBuktiPegawai');

  if (unitBadge) unitBadge.innerText = taskInfo.unit || 'Umum';
  if (tglText) tglText.innerText = formatDateIndo(taskInfo.dayNum, taskInfo.bulan, taskInfo.tahun);
  if (tugasText) tugasText.innerText = taskInfo.namaTugas || '-';
  if (ruangText) ruangText.innerText = taskInfo.ruangan || 'Area Umum';
  if (pegText) pegText.innerText = taskInfo.namaPegawai || '-';

  resetBuktiCapture();
  openModal('modalUploadBukti');
}

function closeModalUploadBukti() {
  stopLiveCamera();
  closeModal('modalUploadBukti');
}

async function toggleLiveCamera() {
  if (liveMediaStream) {
    stopLiveCamera();
  } else {
    await startLiveCamera();
  }
}

async function startLiveCamera() {
  const video = document.getElementById('buktiCameraVideo');
  const placeholder = document.getElementById('buktiCameraPlaceholder');
  const loader = document.getElementById('buktiCameraLoading');
  const btnToggle = document.getElementById('btnToggleCameraText');
  const btnSnap = document.getElementById('btnSnapPhoto');
  const btnSwitch = document.getElementById('btnSwitchCamera');

  if (loader) {
    loader.classList.remove('hidden');
    const loadingText = document.getElementById('buktiCameraLoadingText');
    if (loadingText) loadingText.innerText = 'Menghubungkan kamera & GPS...';
  }

  try {
    const constraints = {
      video: {
        facingMode: currentFacingMode,
        width: { ideal: 1280 },
        height: { ideal: 720 }
      },
      audio: false
    };

    liveMediaStream = await navigator.mediaDevices.getUserMedia(constraints);
    if (video) {
      video.srcObject = liveMediaStream;
      video.classList.remove('hidden');
    }
    if (placeholder) placeholder.classList.add('hidden');
    if (btnToggle) btnToggle.innerText = 'Tutup Kamera';
    if (btnSnap) btnSnap.classList.remove('hidden');
    if (btnSwitch) btnSwitch.classList.remove('hidden');
  } catch (err) {
    showToast('Kamera tidak dapat dibuka: ' + err.message + '. Anda dapat memilih foto dari galeri.', 'warning');
  } finally {
    if (loader) loader.classList.add('hidden');
  }
}

function stopLiveCamera() {
  if (liveMediaStream) {
    liveMediaStream.getTracks().forEach(t => t.stop());
    liveMediaStream = null;
  }
  const video = document.getElementById('buktiCameraVideo');
  const placeholder = document.getElementById('buktiCameraPlaceholder');
  const btnToggle = document.getElementById('btnToggleCameraText');
  const btnSnap = document.getElementById('btnSnapPhoto');
  const btnSwitch = document.getElementById('btnSwitchCamera');

  if (video) {
    video.srcObject = null;
    video.classList.add('hidden');
  }
  if (placeholder) placeholder.classList.remove('hidden');
  if (btnToggle) btnToggle.innerText = 'Buka Kamera';
  if (btnSnap) btnSnap.classList.add('hidden');
  if (btnSwitch) btnSwitch.classList.add('hidden');
}

async function switchCameraFacing() {
  currentFacingMode = (currentFacingMode === 'environment') ? 'user' : 'environment';
  if (liveMediaStream) {
    stopLiveCamera();
    await startLiveCamera();
  }
}

function getDeviceGeolocation() {
  return new Promise((resolve) => {
    if (!navigator.geolocation) {
      resolve({
        coords: '-0.026330, 109.342512',
        lokasi: 'BPS Provinsi Kalimantan Barat, Jl. Sutan Syahrir No. 24, Pontianak'
      });
      return;
    }

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = pos.coords.latitude.toFixed(6);
        const lng = pos.coords.longitude.toFixed(6);
        const coordStr = `${lat}, ${lng}`;
        let locationName = 'Area Kantor BPS Provinsi Kalimantan Barat';

        try {
          const controller = new AbortController();
          const timeoutId = setTimeout(() => controller.abort(), 2000);
          const res = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}`, {
            signal: controller.signal,
            headers: { 'Accept': 'application/json' }
          });
          clearTimeout(timeoutId);
          if (res.ok) {
            const data = await res.json();
            if (data && data.display_name) {
              const road = data.address?.road || data.address?.suburb || data.address?.city || '';
              locationName = road ? `${road}, Pontianak` : data.display_name.split(',').slice(0, 3).join(',');
            }
          }
        } catch (e) {
          locationName = 'Jl. Sutan Syahrir No. 24, Pontianak, Kalbar';
        }

        resolve({ coords: coordStr, lokasi: locationName });
      },
      () => {
        resolve({
          coords: '-0.026330, 109.342512',
          lokasi: 'BPS Provinsi Kalimantan Barat, Jl. Sutan Syahrir No. 24, Pontianak'
        });
      },
      { enableHighAccuracy: true, timeout: 4000, maximumAge: 60000 }
    );
  });
}

async function captureSnapshotFromCamera() {
  const video = document.getElementById('buktiCameraVideo');
  if (!video || !liveMediaStream) {
    showToast('Kamera tidak aktif.', 'warning');
    return;
  }
  if (!video.videoWidth || !video.videoHeight) {
    showToast('Kamera masih menyiapkan tampilan gambar. Tunggu sebentar lalu coba lagi.', 'warning');
    return;
  }

  const loader = document.getElementById('buktiCameraLoading');
  if (loader) {
    loader.classList.remove('hidden');
    const loadingText = document.getElementById('buktiCameraLoadingText');
    if (loadingText) loadingText.innerText = 'Mengambil foto & GPS metadata...';
  }

  const tempCanvas = document.createElement('canvas');
  tempCanvas.width = video.videoWidth;
  tempCanvas.height = video.videoHeight;
  const ctx = tempCanvas.getContext('2d');
  ctx.drawImage(video, 0, 0, tempCanvas.width, tempCanvas.height);

  stopLiveCamera();

  const img = new Image();
  img.onload = async () => {
    try {
      await processImageForBukti(img);
    } catch (err) {
      console.error('Error processing camera snapshot:', err);
      showToast('Gagal memproses foto kamera: ' + err.message, 'error');
    } finally {
      if (loader) loader.classList.add('hidden');
    }
  };
  img.onerror = () => {
    if (loader) loader.classList.add('hidden');
    showToast('Gagal memuat hasil jepretan kamera.', 'error');
  };
  img.src = tempCanvas.toDataURL('image/jpeg', 0.9);
}

function handleBuktiFileSelected(event) {
  const file = event.target.files && event.target.files[0];
  if (!file) return;

  // Hentikan kamera live jika sedang berjalan
  stopLiveCamera();

  const loader = document.getElementById('buktiCameraLoading');
  const loadingText = document.getElementById('buktiCameraLoadingText');
  if (loader) {
    loader.classList.remove('hidden');
    if (loadingText) loadingText.innerText = 'Memuat foto dari galeri...';
  }

  const reader = new FileReader();
  reader.onload = (e) => {
    const img = new Image();
    img.onload = async () => {
      try {
        if (loadingText) loadingText.innerText = 'Menerapkan watermark & kompresi...';
        await processImageForBukti(img);
      } catch (err) {
        console.error('Error processing gallery image:', err);
        showToast('Gagal memproses foto dari galeri: ' + err.message, 'error');
      } finally {
        if (loader) loader.classList.add('hidden');
      }
    };
    img.onerror = () => {
      if (loader) loader.classList.add('hidden');
      showToast('Format gambar galeri tidak didukung atau file rusak.', 'error');
    };
    img.src = e.target.result;
  };
  reader.onerror = () => {
    if (loader) loader.classList.add('hidden');
    showToast('Gagal membaca file dari galeri.', 'error');
  };
  reader.readAsDataURL(file);
  event.target.value = '';
}

async function processImageForBukti(imgElement) {
  const geoData = await getDeviceGeolocation();
  const result = applyWatermarkAndCompress(imgElement, geoData);

  currentCapturedBase64 = result.base64;
  currentPhotoMetadata = {
    coords: geoData.coords,
    lokasi: geoData.lokasi,
    waktuWib: result.waktuWib,
    fileSizeKB: result.sizeKB
  };

  const previewImg = document.getElementById('buktiPreviewImg');
  const sizeBadge = document.getElementById('buktiSizeBadge');
  const waktuText = document.getElementById('buktiWaktuText');
  const coordText = document.getElementById('buktiKoordinatText');
  const lokasiText = document.getElementById('buktiLokasiText');
  const btnSubmit = document.getElementById('btnSubmitUploadBukti');
  const previewSection = document.getElementById('buktiPreviewSection');
  const camContainer = document.getElementById('buktiCameraContainer');
  const captureBtns = document.getElementById('buktiCaptureButtons');

  if (previewImg) previewImg.src = result.dataUrl;
  if (sizeBadge) {
    sizeBadge.innerText = `${result.sizeKB} KB (Maks 1 MB - Memenuhi Syarat)`;
    sizeBadge.className = 'px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800 text-[11px] font-mono font-bold';
  }
  if (waktuText) waktuText.innerText = result.waktuWib;
  if (coordText) coordText.innerText = geoData.coords;
  if (lokasiText) lokasiText.innerText = geoData.lokasi;

  if (camContainer) camContainer.classList.add('hidden');
  if (captureBtns) captureBtns.classList.add('hidden');
  if (previewSection) previewSection.classList.remove('hidden');
  if (btnSubmit) btnSubmit.disabled = false;
}

/**
 * Memecah teks ke beberapa baris agar pas dengan batas maxWidth pada Canvas 2D.
 * Mendukung indentasi elegan untuk baris lanjutan (hanging indent) jika teks panjang.
 */
function wrapCanvasText(ctx, text, maxWidth, indentWidth = 0) {
  if (!text) return [];
  const words = text.trim().split(/\s+/);
  const lines = [];
  let currentLine = '';
  let isContinuation = false;

  for (let i = 0; i < words.length; i++) {
    const word = words[i];
    if (!word) continue;

    const limit = isContinuation ? (maxWidth - indentWidth) : maxWidth;
    const testLine = currentLine ? `${currentLine} ${word}` : word;

    if (ctx.measureText(testLine).width <= limit) {
      currentLine = testLine;
    } else {
      if (currentLine) {
        lines.push({ text: currentLine, isContinuation });
        isContinuation = true;

        const contLimit = maxWidth - indentWidth;
        if (ctx.measureText(word).width <= contLimit) {
          currentLine = word;
        } else {
          // Jika satu kata melebihi lebar batas, potong per karakter
          let chunk = '';
          for (const ch of word) {
            if (ctx.measureText(chunk + ch).width <= contLimit) {
              chunk += ch;
            } else {
              if (chunk) lines.push({ text: chunk, isContinuation: true });
              chunk = ch;
            }
          }
          currentLine = chunk;
        }
      } else {
        // Kata pertama itu sendiri sudah melebihi batas
        let chunk = '';
        for (const ch of word) {
          if (ctx.measureText(chunk + ch).width <= limit) {
            chunk += ch;
          } else {
            if (chunk) lines.push({ text: chunk, isContinuation });
            isContinuation = true;
            chunk = ch;
          }
        }
        currentLine = chunk;
      }
    }
  }

  if (currentLine) {
    lines.push({ text: currentLine, isContinuation });
  }

  return lines;
}

function applyWatermarkAndCompress(img, geoData) {
  const canvas = document.getElementById('buktiWatermarkCanvas') || document.createElement('canvas');
  
  // Skala proporsional maksimal 1280px lebar
  const maxDimension = 1280;
  let targetWidth = img.naturalWidth || img.width || 1280;
  let targetHeight = img.naturalHeight || img.height || 720;

  if (targetWidth > maxDimension || targetHeight > maxDimension) {
    if (targetWidth > targetHeight) {
      targetHeight = Math.round((targetHeight * maxDimension) / targetWidth);
      targetWidth = maxDimension;
    } else {
      targetWidth = Math.round((targetWidth * maxDimension) / targetHeight);
      targetHeight = maxDimension;
    }
  }

  canvas.width = targetWidth;
  canvas.height = targetHeight;
  const ctx = canvas.getContext('2d');

  // Gambar foto dasar
  ctx.drawImage(img, 0, 0, targetWidth, targetHeight);

  // Waktu WIB Sekarang (Zona Waktu Asia/Jakarta)
  const now = new Date();
  let hariStr = '';
  let tglStr = '';
  let jamStr = '';
  try {
    const wibDate = new Date(now.toLocaleString('en-US', { timeZone: 'Asia/Jakarta' }));
    const daysID = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
    const monthsID = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
    hariStr = daysID[wibDate.getDay()];
    tglStr = `${wibDate.getDate()} ${monthsID[wibDate.getMonth()]} ${wibDate.getFullYear()}`;
    jamStr = [wibDate.getHours(), wibDate.getMinutes(), wibDate.getSeconds()].map(n => String(n).padStart(2, '0')).join(':');
  } catch (eTz) {
    const daysID = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
    const monthsID = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
    hariStr = daysID[now.getDay()];
    tglStr = `${now.getDate()} ${monthsID[now.getMonth()]} ${now.getFullYear()}`;
    jamStr = [now.getHours(), now.getMinutes(), now.getSeconds()].map(n => String(n).padStart(2, '0')).join(':');
  }
  const waktuLengkapWib = `${hariStr}, ${tglStr} - ${jamStr} WIB`;

  // Ukuran font responsif berdasarkan dimensi terkecil (agar proporsional di foto portrait & landscape)
  const baseDim = Math.min(targetWidth, targetHeight);
  const fontSize = Math.max(12, Math.min(22, Math.round(baseDim * 0.024)));
  const fontTitle = `bold ${fontSize}px "Plus Jakarta Sans", sans-serif`;
  const fontBody = `600 ${Math.round(fontSize * 0.92)}px "Plus Jakarta Sans", sans-serif`;
  const fontSub = `600 ${Math.round(fontSize * 0.86)}px "Plus Jakarta Sans", sans-serif`;
  const lineSpacing = Math.round(fontSize * 1.38);
  const padX = Math.max(14, Math.round(targetWidth * 0.032));
  const maxTextWidth = targetWidth - (padX * 2);
  const indentWidth = Math.round(fontSize * 1.6); // Indentasi baris lanjutan agar rapi

  // Susun data metadata yang akan dicetak
  const taskName = (currentUploadTaskPayload?.namaTugas || 'Pelaksanaan Tugas').trim();
  const ruangan = (currentUploadTaskPayload?.ruangan || '').trim();
  const pegawai = (currentUploadTaskPayload?.namaPegawai || currentUser?.namaPegawai || '-').trim();
  const unit = (currentUploadTaskPayload?.unit || 'Umum').trim();
  const instansi = 'BPS PROVINSI KALIMANTAN BARAT';

  const items = [];

  // 1. Data Tugas & Ruangan
  const taskUpper = taskName.toUpperCase();
  const ruangUpper = ruangan.toUpperCase();
  const hasRuang = Boolean(ruangUpper && ruangUpper !== '-' && ruangUpper !== 'AREA UMUM');

  if (hasRuang) {
    const combinedTaskRuang = `📋 TUGAS: ${taskUpper} • RUANG: ${ruangUpper}`;
    ctx.font = fontTitle;
    if (ctx.measureText(combinedTaskRuang).width <= maxTextWidth) {
      items.push({
        text: combinedTaskRuang,
        color: '#ffffff',
        font: fontTitle,
        indent: indentWidth
      });
    } else {
      // Jika terlalu panjang untuk 1 baris, pisahkan menjadi Tugas & Ruang tersendiri agar tidak berdesakan
      items.push({
        text: `📋 TUGAS: ${taskUpper}`,
        color: '#ffffff',
        font: fontTitle,
        indent: indentWidth
      });
      items.push({
        text: `🏢 RUANG: ${ruangUpper}`,
        color: '#93c5fd', // aksen biru muda yang kontras & rapi
        font: fontBody,
        indent: indentWidth
      });
    }
  } else {
    items.push({
      text: `📋 TUGAS: ${taskUpper}`,
      color: '#ffffff',
      font: fontTitle,
      indent: indentWidth
    });
  }

  // 2. Data Waktu
  items.push({
    text: `📅 WAKTU: ${waktuLengkapWib}`,
    color: '#f8fafc',
    font: fontBody,
    indent: indentWidth
  });

  // 3. Data Lokasi & Koordinat
  const coordsPart = geoData && geoData.coords ? ` (${geoData.coords})` : '';
  const lokasiPart = (geoData && geoData.lokasi) ? geoData.lokasi : 'Lokasi Kantor';
  items.push({
    text: `📍 LOKASI: ${lokasiPart}${coordsPart}`,
    color: '#f8fafc',
    font: fontBody,
    indent: indentWidth
  });

  // 4. Data Petugas & Instansi
  const petugasStr = `👤 PETUGAS: ${pegawai} (${unit})`;
  const combinedPetugas = `${petugasStr} | ${instansi}`;
  ctx.font = fontBody;
  if (ctx.measureText(combinedPetugas).width <= maxTextWidth) {
    items.push({
      text: combinedPetugas,
      color: '#93c5fd',
      font: fontBody,
      indent: indentWidth
    });
  } else {
    items.push({
      text: petugasStr,
      color: '#93c5fd',
      font: fontBody,
      indent: indentWidth
    });
    items.push({
      text: `🏛️ SATKER: ${instansi}`,
      color: '#bfdbfe',
      font: fontSub,
      indent: indentWidth
    });
  }

  // Pecah seluruh item menjadi baris-baris nyata yang tidak akan pernah terpotong
  const renderedLines = [];
  items.forEach(item => {
    ctx.font = item.font;
    const wrapped = wrapCanvasText(ctx, item.text, maxTextWidth, item.indent);
    wrapped.forEach(wl => {
      renderedLines.push({
        text: wl.text,
        color: item.color,
        font: item.font,
        isContinuation: wl.isContinuation,
        indent: item.indent
      });
    });
  });

  // Hitung tinggi banner secara dinamis berdasarkan total baris aktual
  const accentHeight = Math.max(3, Math.round(targetHeight * 0.005));
  const padYTop = Math.max(10, Math.round(fontSize * 0.85));
  const padYBottom = Math.max(10, Math.round(fontSize * 0.85));
  const totalTextHeight = renderedLines.length * lineSpacing;
  const bannerHeight = totalTextHeight + padYTop + padYBottom + accentHeight;
  const bannerY = targetHeight - bannerHeight;

  // Gambar background banner (gradien semi-transparan slate gelap elegan)
  const bgGrad = ctx.createLinearGradient(0, bannerY, 0, targetHeight);
  bgGrad.addColorStop(0, 'rgba(15, 23, 42, 0.90)');
  bgGrad.addColorStop(1, 'rgba(15, 23, 42, 0.97)');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, bannerY, targetWidth, bannerHeight);

  // Garis aksen atas banner (gradien biru khas SIMPEL-KU / BPS)
  const accentGrad = ctx.createLinearGradient(0, bannerY, targetWidth, bannerY);
  accentGrad.addColorStop(0, '#2563eb');
  accentGrad.addColorStop(0.5, '#3b82f6');
  accentGrad.addColorStop(1, '#1d4ed8');
  ctx.fillStyle = accentGrad;
  ctx.fillRect(0, bannerY, targetWidth, accentHeight);

  // Render teks metadata dengan drop shadow tajam untuk keterbacaan optimal
  ctx.shadowColor = 'rgba(0, 0, 0, 0.85)';
  ctx.shadowBlur = 4;
  ctx.shadowOffsetX = 1;
  ctx.shadowOffsetY = 1;
  ctx.textBaseline = 'alphabetic';

  let currentY = bannerY + accentHeight + padYTop + Math.round(fontSize * 0.85);
  renderedLines.forEach(line => {
    ctx.font = line.font;
    ctx.fillStyle = line.color;
    const x = padX + (line.isContinuation ? line.indent : 0);
    ctx.fillText(line.text, x, currentY);
    currentY += lineSpacing;
  });

  // Reset shadow sebelum menggambar badge
  ctx.shadowColor = 'transparent';
  ctx.shadowBlur = 0;
  ctx.shadowOffsetX = 0;
  ctx.shadowOffsetY = 0;

  // 3. Watermark Badge di sudut kanan atas (Badge Kapsul SIMPEL-KU)
  const badgeFont = Math.max(10, Math.min(16, Math.round(baseDim * 0.02)));
  ctx.font = `bold ${badgeFont}px "Plus Jakarta Sans", sans-serif`;
  const badgeText = 'SIMPEL-KU • BPS KALBAR';
  const badgeMetrics = ctx.measureText(badgeText);
  const badgePadX = Math.round(badgeFont * 0.9);
  const badgePadY = Math.round(badgeFont * 0.45);
  const badgeW = badgeMetrics.width + (badgePadX * 2);
  const badgeH = badgeFont + (badgePadY * 2);
  const badgeMargin = Math.max(12, Math.round(targetWidth * 0.02));
  const badgeX = targetWidth - badgeW - badgeMargin;
  const badgeY = badgeMargin;

  ctx.fillStyle = 'rgba(15, 23, 42, 0.75)';
  ctx.beginPath();
  if (ctx.roundRect) {
    ctx.roundRect(badgeX, badgeY, badgeW, badgeH, 6);
  } else {
    ctx.rect(badgeX, badgeY, badgeW, badgeH);
  }
  ctx.fill();

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.18)';
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.fillStyle = '#ffffff';
  ctx.textBaseline = 'middle';
  ctx.fillText(badgeText, badgeX + badgePadX, badgeY + (badgeH / 2));
  ctx.textBaseline = 'alphabetic';

  // 4. Kompresi Foto (Maksimal 1 MB)
  let quality = 0.82;
  let dataUrl = canvas.toDataURL('image/jpeg', quality);
  let sizeBytes = Math.round((dataUrl.length * 3) / 4);

  let iterations = 0;
  while (sizeBytes > 1024 * 1024 && quality > 0.3 && iterations < 6) {
    quality -= 0.12;
    dataUrl = canvas.toDataURL('image/jpeg', quality);
    sizeBytes = Math.round((dataUrl.length * 3) / 4);
    iterations++;
  }

  const sizeKB = Math.round(sizeBytes / 1024);
  const base64Pure = dataUrl.split('base64,')[1];

  return {
    dataUrl: dataUrl,
    base64: base64Pure,
    sizeKB: sizeKB,
    waktuWib: waktuLengkapWib
  };
}

function resetBuktiCapture() {
  currentCapturedBase64 = null;
  currentPhotoMetadata = null;

  const previewSection = document.getElementById('buktiPreviewSection');
  const camContainer = document.getElementById('buktiCameraContainer');
  const captureBtns = document.getElementById('buktiCaptureButtons');
  const previewImg = document.getElementById('buktiPreviewImg');
  const btnSubmit = document.getElementById('btnSubmitUploadBukti');
  const fileInput = document.getElementById('buktiFileInput');
  const galleryInput = document.getElementById('buktiGalleryInput');

  if (fileInput) fileInput.value = '';
  if (galleryInput) galleryInput.value = '';

  if (previewSection) previewSection.classList.add('hidden');
  if (camContainer) camContainer.classList.remove('hidden');
  if (captureBtns) captureBtns.classList.remove('hidden');
  if (previewImg) previewImg.src = '';
  if (btnSubmit) {
    btnSubmit.disabled = true;
    btnSubmit.innerHTML = '<i class="fa-solid fa-cloud-arrow-up text-xs"></i><span>Simpan ke Google Drive</span>';
  }
}

async function submitUploadBuktiFoto() {
  if (!currentCapturedBase64 || !currentUploadTaskPayload) {
    showToast('Silakan ambil foto bukti terlebih dahulu.', 'warning');
    return;
  }

  const btn = document.getElementById('btnSubmitUploadBukti');
  if (btn) {
    btn.disabled = true;
    btn.innerHTML = '<div class="w-4 h-4 border-2 border-white/20 border-t-white rounded-full animate-spin mr-1.5"></div><span>Mengunggah ke Drive...</span>';
  }

  showToast('Mengunggah bukti foto ke Google Drive...', 'info');

  try {
    const res = await callBackend('uploadBuktiDukung', {
      token: sessionToken,
      imageBase64: currentCapturedBase64,
      namaTugas: currentUploadTaskPayload.namaTugas,
      ruangan: currentUploadTaskPayload.ruangan,
      unit: currentUploadTaskPayload.unit,
      tanggal: currentUploadTaskPayload.dayNum,
      bulan: currentUploadTaskPayload.bulan,
      tahun: currentUploadTaskPayload.tahun,
      targetNamaPegawai: currentUploadTaskPayload.namaPegawai,
      targetUsername: currentUploadTaskPayload.username,
      koordinat: currentPhotoMetadata?.coords || '',
      lokasi: currentPhotoMetadata?.lokasi || '',
      waktuWib: currentPhotoMetadata?.waktuWib || '',
      catatan: ''
    });

    if (res && res.success) {
      const isFallback = res.isFallbackFolder || (res.data && res.data.isFallbackFolder);
      showToast(res.message || 'Bukti foto berhasil disimpan ke Google Drive!', isFallback ? 'info' : 'success');
      closeModalUploadBukti();

      if (typeof currentUploadTaskPayload.onSuccess === 'function') {
        currentUploadTaskPayload.onSuccess(res.data);
      } else {
        refreshCurrentPage();
      }
    } else {
      handleApiError(res);
      if (btn) {
        btn.disabled = false;
        btn.innerHTML = '<i class="fa-solid fa-cloud-arrow-up text-xs"></i><span>Coba Unggah Lagi</span>';
      }
    }
  } catch (err) {
    showToast('Kesalahan pengunggahan: ' + err.message, 'error');
    if (btn) {
      btn.disabled = false;
      btn.innerHTML = '<i class="fa-solid fa-cloud-arrow-up text-xs"></i><span>Coba Unggah Lagi</span>';
    }
  }
}

function openViewBuktiModal(data) {
  if (!data) return;

  const imgEl = document.getElementById('viewBuktiImg');
  const namaTugasEl = document.getElementById('viewBuktiNamaTugas');
  const ruanganEl = document.getElementById('viewBuktiRuangan');
  const pegawaiEl = document.getElementById('viewBuktiPegawai');
  const waktuEl = document.getElementById('viewBuktiWaktu');
  const koordinatEl = document.getElementById('viewBuktiKoordinat');
  const lokasiEl = document.getElementById('viewBuktiLokasi');
  const driveLinkEl = document.getElementById('viewBuktiDriveLink');
  const spvBox = document.getElementById('viewBuktiStatusPengawasBox');
  const spvText = document.getElementById('viewBuktiStatusPengawasText');
  const spvDetail = document.getElementById('viewBuktiPengawasDetail');
  const spvBadge = document.getElementById('viewBuktiStatusPengawasBadge');

  if (namaTugasEl) namaTugasEl.innerText = data.namaTugas || '-';
  if (ruanganEl) ruanganEl.innerText = data.ruangan || '-';
  if (pegawaiEl) pegawaiEl.innerText = `${data.namaPegawai || '-'} (${data.unit || 'Umum'})`;
  if (waktuEl) waktuEl.innerHTML = `<i class="fa-solid fa-clock text-blue-500 mr-1.5"></i><span>${escapeHtml(data.waktu || '-')}</span>`;
  if (koordinatEl) koordinatEl.innerHTML = `<i class="fa-solid fa-location-crosshairs text-emerald-500 mr-1.5"></i><span>${escapeHtml(data.koordinat || 'Tidak tercatat')}</span>`;
  if (lokasiEl) lokasiEl.innerText = data.lokasi || 'Kantor BPS Provinsi Kalimantan Barat';

  const rawFileUrl = data.fileUrl || (data.fileId ? `https://drive.google.com/file/d/${encodeURIComponent(data.fileId)}/view` : '');
  const safeFileUrl = isSafeHttpUrl(rawFileUrl) ? rawFileUrl : '#';
  if (driveLinkEl) driveLinkEl.href = safeFileUrl;

  if (imgEl) {
    imgEl.onerror = function() {
      this.onerror = null;
      this.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="400" height="240" viewBox="0 0 400 240"><rect width="400" height="240" fill="#0f172a"/><text x="200" y="125" fill="#94a3b8" font-family="sans-serif" font-size="14" text-anchor="middle">Pratinjau foto tidak tersedia</text></svg>');
    };
    imgEl.src = '';
    if (data.fileId) {
      imgEl.src = `https://drive.google.com/thumbnail?id=${encodeURIComponent(data.fileId)}&sz=w1000`;
    } else if (isSafeHttpUrl(data.fileUrl)) {
      imgEl.src = data.fileUrl;
    } else {
      imgEl.onerror();
    }
  }

  if (spvBox && spvText && spvDetail && spvBadge) {
    if (data.statusPengawas) {
      spvBox.className = 'p-3.5 rounded-2xl border flex items-center justify-between bg-emerald-50/80 border-emerald-200 text-emerald-950';
      spvText.innerText = '✓ Telah Divalidasi oleh Pengawas';
      spvText.className = 'text-xs font-bold text-emerald-800 mt-0.5';
      spvDetail.innerText = data.namaPengawas ? `Divalidasi oleh ${data.namaPengawas} pada ${data.waktuValidasi || '-'}` : 'Pemeriksaan pengawas selesai';
      spvBadge.className = 'w-9 h-9 rounded-xl flex items-center justify-center text-sm shadow-xs bg-emerald-500 text-white';
      spvBadge.innerHTML = '<i class="fa-solid fa-check"></i>';
    } else {
      spvBox.className = 'p-3.5 rounded-2xl border flex items-center justify-between bg-slate-50 border-slate-200/80 text-slate-800';
      spvText.innerText = 'Belum Divalidasi oleh Pengawas';
      spvText.className = 'text-xs font-bold text-slate-700 mt-0.5';
      spvDetail.innerText = 'Tugas ini menunggu checklist verifikasi dari Supervisor / Pengawas';
      spvBadge.className = 'w-9 h-9 rounded-xl flex items-center justify-center text-sm shadow-xs bg-slate-200 text-slate-500';
      spvBadge.innerHTML = '<i class="fa-solid fa-clock-rotate-left"></i>';
    }
  }

  openModal('modalViewBukti');
}

    /**
     * ========================================================================
     * CLIENT-SIDE MANAGER DATA CACHE & TAB ACCELERATOR
     * ========================================================================
     */
    window._managerDataCache = {
      dashboard: {},
      monitoring: {},
      rekap: {},
      security: {},
      inspeksi: {}
    };

    /**
     * ========================================================================
     * PWA SERVICE WORKER & INSTALLATION MANAGER (ANDROID & IOS)
     * ========================================================================
     */
    let deferredPwaPrompt = null;

    function initPwaManager() {
      const isIos = /iphone|ipad|ipod/i.test(navigator.userAgent) && !window.MSStream;
      const isStandalone = window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;

      // Jika aplikasi sudah dibuka dalam mode standalone (terinstal), sembunyikan tombol instal
      if (isStandalone) {
        console.log('[PWA] Berjalan dalam mode Standalone PWA.');
        hidePwaInstallButtons();
        return;
      }

      // Pada iOS, tombol instal siap menampilkan instruksi penambahan ke Home Screen
      if (isIos) {
        showPwaInstallButtons();
      }

      // Tangkap event instalasi browser bawaan Android & Desktop
      window.addEventListener('beforeinstallprompt', (e) => {
        e.preventDefault();
        deferredPwaPrompt = e;
        showPwaInstallButtons();
        console.log('[PWA] beforeinstallprompt ditangkap, tombol instal aktif.');
      });

      window.addEventListener('appinstalled', () => {
        console.log('[PWA] Aplikasi SIMPEL-KU berhasil dipasang.');
        deferredPwaPrompt = null;
        hidePwaInstallButtons();
        showToast('Aplikasi SIMPEL-KU berhasil dipasang di perangkat Anda!', 'success');
      });

      // Daftarkan Service Worker jika didukung browser
      if ('serviceWorker' in navigator && (window.location.protocol === 'https:' || window.location.hostname === 'localhost')) {
        window.addEventListener('load', () => {
          navigator.serviceWorker.register('./sw.js')
            .then((reg) => {
              console.log('[PWA] Service Worker aktif:', reg.scope);
            })
            .catch((err) => {
              console.warn('[PWA] Registrasi Service Worker diabaikan:', err.message);
            });
        });
      }
    }

    function showPwaInstallButtons() {
      const btnHeader = document.getElementById('btnPwaInstallHeader');
      const btnSidebar = document.getElementById('sidebarInstallBtn');
      if (btnHeader) btnHeader.classList.remove('hidden');
      if (btnSidebar) btnSidebar.classList.remove('hidden');
    }

    function hidePwaInstallButtons() {
      const btnHeader = document.getElementById('btnPwaInstallHeader');
      const btnSidebar = document.getElementById('sidebarInstallBtn');
      if (btnHeader) btnHeader.classList.add('hidden');
      if (btnSidebar) btnSidebar.classList.add('hidden');
    }

    function showPwaInstallPrompt() {
      const isIos = /iphone|ipad|ipod/i.test(navigator.userAgent) && !window.MSStream;
      const androidSec = document.getElementById('pwaAndroidSection');
      const iosSec = document.getElementById('pwaIosSection');

      if (isIos) {
        if (androidSec) androidSec.classList.add('hidden');
        if (iosSec) iosSec.classList.remove('hidden');
      } else {
        if (androidSec) androidSec.classList.remove('hidden');
        if (iosSec) iosSec.classList.add('hidden');
      }

      openModal('modalPwaInstall');
    }

    async function triggerNativePwaInstall() {
      if (deferredPwaPrompt) {
        closeModal('modalPwaInstall');
        deferredPwaPrompt.prompt();
        const choice = await deferredPwaPrompt.userChoice;
        if (choice && choice.outcome === 'accepted') {
          showToast('Memasang aplikasi SIMPEL-KU...', 'info');
          hidePwaInstallButtons();
        }
        deferredPwaPrompt = null;
      } else {
        closeModal('modalPwaInstall');
        showToast('Buka menu browser Anda (titik tiga) lalu pilih "Instal Aplikasi" atau "Tambahkan ke Layar Utama".', 'info');
      }
    }

