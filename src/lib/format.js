const LOCALE = 'en-US';

export function yearOf(date) {
  if (!date || typeof date !== 'string') return null;
  const year = Number.parseInt(date.slice(0, 4), 10);
  return Number.isFinite(year) && year > 1800 ? year : null;
}

export function formatRuntime(minutes) {
  if (!Number.isFinite(minutes) || minutes <= 0) return null;
  const hours = Math.floor(minutes / 60);
  const mins = Math.round(minutes % 60);
  if (!hours) return `${mins}m`;
  return mins ? `${hours}h ${mins}m` : `${hours}h`;
}

/** e.g. 5400 minutes → "3d 18h", 130 → "2h 10m" */
export function formatDuration(minutes) {
  if (!Number.isFinite(minutes) || minutes <= 0) return '0h';
  const days = Math.floor(minutes / 1440);
  const hours = Math.floor((minutes % 1440) / 60);
  if (days) return hours ? `${days}d ${hours}h` : `${days}d`;
  return formatRuntime(minutes);
}

export function formatMoney(amount) {
  if (!Number.isFinite(amount) || amount <= 0) return null;
  return new Intl.NumberFormat(LOCALE, {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatCompactMoney(amount) {
  if (!Number.isFinite(amount) || amount <= 0) return null;
  return new Intl.NumberFormat(LOCALE, {
    style: 'currency',
    currency: 'USD',
    notation: 'compact',
    maximumFractionDigits: 1,
  }).format(amount);
}

export function formatCount(value) {
  if (!Number.isFinite(value)) return '0';
  return new Intl.NumberFormat(LOCALE, { notation: 'compact', maximumFractionDigits: 1 }).format(value);
}

export function formatNumber(value) {
  if (!Number.isFinite(value)) return '0';
  return new Intl.NumberFormat(LOCALE).format(value);
}

/** Parses "YYYY-MM-DD" as a local date (avoids the UTC off-by-one-day bug). */
export function parseDate(value) {
  if (!value || typeof value !== 'string') return null;
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  const date = match ? new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3])) : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function formatDate(value, options = { year: 'numeric', month: 'long', day: 'numeric' }) {
  const date = parseDate(value);
  return date ? date.toLocaleDateString(LOCALE, options) : null;
}

export function formatShortDate(value) {
  return formatDate(value, { year: 'numeric', month: 'short', day: 'numeric' });
}

export function formatMonthYear(value) {
  return formatDate(value, { year: 'numeric', month: 'long' });
}

const RELATIVE = new Intl.RelativeTimeFormat(LOCALE, { numeric: 'auto' });

export function formatRelative(value, now = Date.now()) {
  const date = parseDate(value);
  if (!date) return null;
  const seconds = Math.round((date.getTime() - now) / 1000);
  const abs = Math.abs(seconds);
  if (abs < 60) return 'just now';
  if (abs < 3600) return RELATIVE.format(Math.round(seconds / 60), 'minute');
  if (abs < 86400) return RELATIVE.format(Math.round(seconds / 3600), 'hour');
  if (abs < 86400 * 30) return RELATIVE.format(Math.round(seconds / 86400), 'day');
  if (abs < 86400 * 365) return RELATIVE.format(Math.round(seconds / (86400 * 30)), 'month');
  return RELATIVE.format(Math.round(seconds / (86400 * 365)), 'year');
}

/** Days from today until a date (negative when in the past). */
export function daysUntil(value, now = new Date()) {
  const date = parseDate(value);
  if (!date) return null;
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.round((date - today) / 86400000);
}

export function formatRating(value) {
  return Number.isFinite(value) && value > 0 ? value.toFixed(1) : '—';
}

export function pluralize(count, singular, plural = `${singular}s`) {
  return `${formatNumber(count)} ${count === 1 ? singular : plural}`;
}

export function ageFrom(birthday, deathday) {
  const birth = parseDate(birthday);
  if (!birth) return null;
  const end = parseDate(deathday) || new Date();
  let age = end.getFullYear() - birth.getFullYear();
  const beforeBirthday =
    end.getMonth() < birth.getMonth() || (end.getMonth() === birth.getMonth() && end.getDate() < birth.getDate());
  if (beforeBirthday) age -= 1;
  return age >= 0 ? age : null;
}

const LANGUAGE_NAMES = typeof Intl.DisplayNames === 'function' ? new Intl.DisplayNames([LOCALE], { type: 'language' }) : null;
const REGION_NAMES = typeof Intl.DisplayNames === 'function' ? new Intl.DisplayNames([LOCALE], { type: 'region' }) : null;

export function languageName(code) {
  if (!code) return null;
  try {
    return LANGUAGE_NAMES?.of(code) || code.toUpperCase();
  } catch {
    return code.toUpperCase();
  }
}

export function regionName(code) {
  if (!code) return null;
  try {
    return REGION_NAMES?.of(code) || code;
  } catch {
    return code;
  }
}

/** Only allow http(s) links from API data to reach an href. */
export function safeExternalUrl(value) {
  if (!value || typeof value !== 'string') return null;
  try {
    const url = new URL(value);
    return url.protocol === 'https:' || url.protocol === 'http:' ? url.toString() : null;
  } catch {
    return null;
  }
}

/** YouTube video ids are 11 characters of [A-Za-z0-9_-]. */
export function isValidYouTubeKey(key) {
  return typeof key === 'string' && /^[A-Za-z0-9_-]{6,20}$/.test(key);
}
