import { translations } from './i18n.js';

export function formatPrice(val) {
  if (val == null || val === '') return '—';
  const num = Number(val);
  if (isNaN(num)) return String(val);
  if (num === 0) return '0';

  const abs = Math.abs(num);
  let decimals;
  if (abs >= 1000)      decimals = 2;
  else if (abs >= 100)  decimals = 3;
  else if (abs >= 10)   decimals = 4;
  else if (abs >= 1)    decimals = 4;
  else if (abs >= 0.1)  decimals = 5;
  else if (abs >= 0.01) decimals = 6;
  else if (abs >= 0.001) decimals = 7;
  else if (abs >= 0.0001) decimals = 8;
  else                  decimals = 10;

  return num.toFixed(decimals);
}

/* Короткая дата: 26.11 или 26.11 15:08 */
export function formatShortDate(dateStr, withTime = true) {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return '—';
  const day = String(d.getDate()).padStart(2, '0');
  const month = String(d.getMonth() + 1).padStart(2, '0');
  if (!withTime) return `${day}.${month}`;
  const h = String(d.getHours()).padStart(2, '0');
  const m = String(d.getMinutes()).padStart(2, '0');
  return `${day}.${month} ${h}:${m}`;
}

export function calculateLevelAge(firstIso, lastIso) {
  if (!firstIso || !lastIso) return '—';
  const diffMs = new Date(lastIso).getTime() - new Date(firstIso).getTime();
  if (isNaN(diffMs) || diffMs <= 0) return translations.just_created;

  const totalHrs = Math.floor(diffMs / (1000 * 60 * 60));
  const days = Math.floor(totalHrs / 24);
  const hrs = totalHrs % 24;

  if (days > 0) return `${days}${translations.days_short} ${hrs}${translations.hours_short}`;
  return `${hrs}${translations.hours_short}`;
}

export function maxTouches(t) {
  return (t.levels || []).reduce((m, l) => Math.max(m, l.touch_count || 0), 0);
}

export function maxBreakout4h(t) {
  return (t.levels || []).reduce((m, l) => {
    const p = l.ml && l.ml.breakout_4h != null ? l.ml.breakout_4h : 0;
    return Math.max(m, p);
  }, 0);
}

export function mlBadgeClass(p) {
  if (p == null || p === 0) return 'probability-badge--none';
  if (p >= 0.6) return 'probability-badge--high';
  if (p >= 0.3) return 'probability-badge--mid';
  return 'probability-badge--low';
}

export function isLevelSupport(lvl, currentPrice) {
  const typeStr = String(lvl.type || lvl.kind || lvl.side || '').toLowerCase();
  if (typeStr.includes('sup') || lvl.is_support === true) return true;
  if (typeStr.includes('res') || lvl.is_support === false) return false;
  const lvlPrice = lvl.center ?? lvl.price;
  if (currentPrice && lvlPrice) return lvlPrice < currentPrice;
  return true;
}
