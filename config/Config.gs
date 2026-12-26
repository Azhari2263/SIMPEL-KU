/**
 * ========================================================================
 * SIMPEL-KU - CONFIGURATION MODULE (BACKEND)
 * Sistem Monitoring Pelayanan, Keamanan & Kebersihan Umum
 * BPS Provinsi Kalimantan Barat
 * ========================================================================
 */

// SPREADSHEET ID: Fallback jika tidak terikat ke container
var SPREADSHEET_ID = "1c2XUeoYFt_UEqJruBSciKPAIiPEdNoJvTO9epLWVTqs";
// GOOGLE DRIVE ROOT FOLDER ID: Folder Induk Penyimpanan Bukti Dukung Foto
// URL Folder: https://drive.google.com/drive/folders/1WvFEHzdredv8wQEBRivNY9iDk5C6iktR?usp=sharing
var GOOGLE_DRIVE_ROOT_FOLDER_ID = "1WvFEHzdredv8wQEBRivNY9iDk5C6iktR";
// Nama Folder Cadangan (Fallback) jika Folder Eksternal belum dibagikan langsung ke email deployer:
var GOOGLE_DRIVE_FALLBACK_FOLDER_NAME = "[SIMPEL-KU] Bukti Dukung Foto";
var SESSION_DURATION_SEC = 21600; // Durasi sesi login: 6 Jam
var CACHE_TTL_SEC = 60;           // Cache script data: 60 detik

// Tahun dasar legacy (sheet tanpa akhiran tahun tetap dipakai untuk 2026)
var BASE_LEGACY_YEAR = 2026;

// Nama-nama sheet standar dalam spreadsheet
var SHEET_NAMES = {
  USERS: 'Users',
  JADWAL_SECURITY: 'JadwalPiketSecurity',
  INSPEKSI_MUTU: 'InspeksiMutu',
  BUKTI_DUKUNG: 'ValidasiDanBuktiDukung',
  DOKUMEN_GENERATED: 'DokumenGenerated',
  TAHUN_KEGIATAN: 'TahunKegiatan',
  HARI_LIBUR: 'HariLibur'
};

// Daftar resmi Hari Libur Nasional & Cuti Bersama Tahun 2027 (seed awal, dapat diubah Admin dari aplikasi)
var SEED_HARI_LIBUR_2027 = [
  // Hari Libur Nasional 2027 (17 butir / 18 tanggal)
  { tahun: 2027, tanggal: '2027-01-01', jenis: 'LIBUR_NASIONAL', keterangan: 'Tahun Baru 2027 Masehi' },
  { tahun: 2027, tanggal: '2027-01-05', jenis: 'LIBUR_NASIONAL', keterangan: 'Isra Mikraj Nabi Muhammad saw.' },
  { tahun: 2027, tanggal: '2027-02-06', jenis: 'LIBUR_NASIONAL', keterangan: 'Tahun Baru Imlek 2578 Kongzili' },
  { tahun: 2027, tanggal: '2027-03-08', jenis: 'LIBUR_NASIONAL', keterangan: 'Hari Suci Nyepi (Tahun Baru Saka 1949)' },
  { tahun: 2027, tanggal: '2027-03-10', jenis: 'LIBUR_NASIONAL', keterangan: 'Idulfitri 1448 Hijriah' },
  { tahun: 2027, tanggal: '2027-03-11', jenis: 'LIBUR_NASIONAL', keterangan: 'Idulfitri 1448 Hijriah' },
  { tahun: 2027, tanggal: '2027-03-26', jenis: 'LIBUR_NASIONAL', keterangan: 'Wafat Yesus Kristus' },
  { tahun: 2027, tanggal: '2027-03-28', jenis: 'LIBUR_NASIONAL', keterangan: 'Hari Kebangkitan Yesus Kristus (Paskah)' },
  { tahun: 2027, tanggal: '2027-05-01', jenis: 'LIBUR_NASIONAL', keterangan: 'Hari Buruh Internasional' },
  { tahun: 2027, tanggal: '2027-05-06', jenis: 'LIBUR_NASIONAL', keterangan: 'Kenaikan Yesus Kristus' },
  { tahun: 2027, tanggal: '2027-05-17', jenis: 'LIBUR_NASIONAL', keterangan: 'Iduladha 1448 Hijriah' },
  { tahun: 2027, tanggal: '2027-05-20', jenis: 'LIBUR_NASIONAL', keterangan: 'Hari Raya Waisak 2571 BE' },
  { tahun: 2027, tanggal: '2027-06-01', jenis: 'LIBUR_NASIONAL', keterangan: 'Hari Lahir Pancasila' },
  { tahun: 2027, tanggal: '2027-06-06', jenis: 'LIBUR_NASIONAL', keterangan: '1 Muharam Tahun Baru Islam 1449 Hijriah' },
  { tahun: 2027, tanggal: '2027-08-15', jenis: 'LIBUR_NASIONAL', keterangan: 'Maulid Nabi Muhammad SAW' },
  { tahun: 2027, tanggal: '2027-08-17', jenis: 'LIBUR_NASIONAL', keterangan: 'Proklamasi Kemerdekaan' },
  { tahun: 2027, tanggal: '2027-12-25', jenis: 'LIBUR_NASIONAL', keterangan: 'Kelahiran Yesus Kristus (Natal)' },
  { tahun: 2027, tanggal: '2027-12-26', jenis: 'LIBUR_NASIONAL', keterangan: 'Isra Mikraj Nabi Muhammad saw.' },
  // Cuti Bersama 2027 (6 butir / 8 tanggal)
  { tahun: 2027, tanggal: '2027-02-05', jenis: 'CUTI_BERSAMA', keterangan: 'Cuti Bersama Tahun Baru Imlek 2578 Kongzili' },
  { tahun: 2027, tanggal: '2027-03-09', jenis: 'CUTI_BERSAMA', keterangan: 'Cuti Bersama Hari Raya Idulfitri 1448 Hijriah' },
  { tahun: 2027, tanggal: '2027-03-12', jenis: 'CUTI_BERSAMA', keterangan: 'Cuti Bersama Hari Raya Idulfitri 1448 Hijriah' },
  { tahun: 2027, tanggal: '2027-03-15', jenis: 'CUTI_BERSAMA', keterangan: 'Cuti Bersama Hari Raya Idulfitri 1448 Hijriah' },
  { tahun: 2027, tanggal: '2027-03-25', jenis: 'CUTI_BERSAMA', keterangan: 'Cuti Bersama Wafat Yesus Kristus' },
  { tahun: 2027, tanggal: '2027-05-18', jenis: 'CUTI_BERSAMA', keterangan: 'Cuti Bersama Iduladha 1448 H' },
  { tahun: 2027, tanggal: '2027-05-19', jenis: 'CUTI_BERSAMA', keterangan: 'Cuti Bersama Waisak 2571 BE' },
  { tahun: 2027, tanggal: '2027-12-24', jenis: 'CUTI_BERSAMA', keterangan: 'Cuti Bersama Kelahiran Yesus Kristus (Natal)' }
];

// Mapping Bulan Bahasa Indonesia
var MONTH_MAP_ID = {
  'JANUARI': 1, 'PEBRUARI': 2, 'FEBRUARI': 2, 'MARET': 3,
  'APRIL': 4, 'MEI': 5, 'JUNI': 6, 'JULI': 7,
  'AGUSTUS': 8, 'SEPTEMBER': 9, 'OKTOBER': 10,
  'NOPEMBER': 11, 'NOVEMBER': 11, 'DESEMBER': 12
};

// Array Nama Bulan Standar Bahasa Indonesia
var MONTH_NAMES_ID = [
  '', 'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
];

// Daftar kata kunci header yang diabaikan saat pencarian nama pegawai
var IGNORE_HEADER_WORDS = [
  'JADWAL', 'PIKET', 'PETUGAS', 'BULAN', 'TAHUN', 'SHIFT', 'PAGI', 'SIANG',
  'SORE', 'MALAM', 'LIBUR', 'HARI', 'TANGGAL', 'NO', 'NAMA', 'KEGIATAN',
  'RUANGAN', 'LOKASI', 'STANDAR', 'PELAYANAN', 'KEBERSIHAN', 'KEAMANAN',
  'REKAP', 'REKAPITULASI', 'TOTAL', 'JUMLAH', 'PERSEN', 'STATUS',
  'URAIAN', 'CHECKLIST', 'MONITORING', 'BPS', 'PROVINSI', 'KALIMANTAN', 'BARAT'
];

// Daftar baris kegiatan yang dilewati dalam sheet checklist
var SKIP_ROW_KEYWORDS = [
  'NO', 'RUANGAN', 'NAMA RUANGAN', 'KEGIATAN', 'URAIAN KEGIATAN',
  'JADWAL', 'BULAN', 'TAHUN', 'TANGGAL', 'HARI', 'SUB TOTAL', 'TOTAL',
  'PARAF', 'KETERANGAN', 'CHECKLIST', 'CATATAN', 'STANDAR',
  'HITUNG SKOR', 'HITUNG_SKOR', 'HITUNGSKOR'
];

// Role dan Kewenangan Akses
var ROLE_PERMISSIONS = {
  'Admin': { canManageUsers: true, canManageYears: true, canEditAllShifts: true, canViewAll: true, canInspect: true, canValidateChecklist: true },
  'Supervisor': { canManageUsers: false, canManageYears: false, canEditAllShifts: true, canViewAll: true, canInspect: true, canValidateChecklist: true },
  'Tim Umum dan Humas': { canManageUsers: false, canManageYears: false, canEditAllShifts: true, canViewAll: true, canInspect: true, canValidateChecklist: true },
  'Koordinator Lapangan': { canManageUsers: false, canManageYears: false, canEditAllShifts: true, canViewAll: true, canInspect: true, canValidateChecklist: true },
  'Petugas Kebersihan': { canManageUsers: false, canManageYears: false, canEditAllShifts: false, canViewAll: false, canInspect: false, canValidateChecklist: false },
  'Petugas Pelayanan': { canManageUsers: false, canManageYears: false, canEditAllShifts: false, canViewAll: false, canInspect: false, canValidateChecklist: false },
  'Petugas Keamanan': { canManageUsers: false, canManageYears: false, canEditAllShifts: false, canViewAll: false, canInspect: false, canValidateChecklist: false }
};
