/**
 * ========================================================================
 * SIMPEL-KU - UTILITIES MODULE (FRONTEND)
 * ========================================================================
 */

function escapeHtml(text) {
  if (text === null || text === undefined) return "";
  return String(text)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

function isSafeHttpUrl(url) {
  if (!url) return false;
  return /^https?:\/\//i.test(String(url).trim());
}

function safePercent(done, total) {
  done = Number(done || 0);
  total = Number(total || 0);
  return (total > 0 && !isNaN(total)) ? Math.round((done / total) * 100) : 0;
}

function debounce(func, wait) {
  let timeout;
  return function(...args) {
    clearTimeout(timeout);
    timeout = setTimeout(() => func.apply(this, args), wait);
  };
}

function formatDateIndo(day, month, year) {
  const months = ['', 'Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  return `${day} ${months[month] || month} ${year}`;
}

function isKeamananTaskForShift(t, kodeShift) {
  if (!t || !kodeShift || kodeShift === 'O') return false;
  const combined = (String(t.ruangan || '') + ' ' + String(t.kegiatan || '') + ' ' + String(t.item || '')).toUpperCase();

  const hasPagi = combined.includes('PAGI') || combined.includes('JAM KERJA') || combined.includes('SIANG') || combined.includes('SHIFT P');
  const hasSore = combined.includes('SORE') || combined.includes('SHIFT S');
  const hasMalam = combined.includes('MALAM') || combined.includes('SHIFT M');

  if (!hasPagi && !hasSore && !hasMalam) {
    return true;
  }

  if (kodeShift === 'P') {
    if (hasMalam || hasSore) return false;
    return hasPagi;
  } else if (kodeShift === 'S') {
    if (hasPagi) return false;
    return hasSore || hasMalam;
  } else if (kodeShift === 'M') {
    if (hasPagi) return false;
    return hasMalam;
  }

  return false;
}
