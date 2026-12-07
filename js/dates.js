// Date handling. LinkedIn writes timestamps in UTC, in several formats depending on the file.
// Everything here is pure so it can be tested in Node.

const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
export const MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
export const WEEKDAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

const mon = s => MONTHS.indexOf((s || '').slice(0, 3).toLowerCase());
const utc = (y, mo, d, h = 0, mi = 0, s = 0) => {
  const t = Date.UTC(y, mo, d, h, mi, s);
  return Number.isNaN(t) ? null : new Date(t);
};
const hour12 = (h, ap) => {
  h = +h % 12;
  return ap && ap.toUpperCase() === 'PM' ? h + 12 : h;
};

/**
 * Parses every date format seen in LinkedIn exports. All are read as UTC. Returns a Date or null.
 *   2026-03-14 09:30:00 UTC · 2026-03-14 09:30:00 · 2026/03/14 09:30:00 UTC · 2026-03-14T09:30:00Z
 *   Sat Mar 14 09:30:00 GMT 2026 · 14 Mar 2026 · Mar 14, 2026 · 3/14/26, 9:30 AM
 */
export function parseDate(s) {
  s = (s || '').trim();
  if (!s) return null;
  let m = s.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})(?:[ T](\d{1,2}):(\d{2})(?::(\d{2}))?(?:\.\d+)?)?\s*(?:Z|UTC|GMT)?$/i);
  if (m) return utc(+m[1], +m[2] - 1, +m[3], +(m[4] || 0), +(m[5] || 0), +(m[6] || 0));
  m = s.match(/^[A-Za-z]{3},?\s+([A-Za-z]{3})\s+(\d{1,2})\s+(\d{1,2}):(\d{2}):(\d{2})\s+(?:UTC|GMT)\s+(\d{4})$/i);
  if (m && mon(m[1]) >= 0) return utc(+m[6], mon(m[1]), +m[2], +m[3], +m[4], +m[5]);
  m = s.match(/^(\d{1,2})\s+([A-Za-z]{3,})\.?\s+(\d{4})$/);
  if (m && mon(m[2]) >= 0) return utc(+m[3], mon(m[2]), +m[1]);
  m = s.match(/^([A-Za-z]{3,})\.?\s+(\d{1,2}),?\s+(\d{4})(?:,?\s+(?:at\s+)?(\d{1,2}):(\d{2})\s*([AP]M)?)?/i);
  if (m && mon(m[1]) >= 0) return utc(+m[3], mon(m[1]), +m[2], m[4] ? hour12(m[4], m[6] || (+m[4] >= 12 ? 'PM' : '')) : 0, +(m[5] || 0));
  m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{2}|\d{4}),?\s+(\d{1,2}):(\d{2})\s*([AP]M)$/i);
  if (m) {
    const y = m[3].length === 2 ? 2000 + +m[3] : +m[3];
    return utc(y, +m[1] - 1, +m[2], hour12(m[4], m[6]), +m[5]);
  }
  return null;
}

/** LinkedIn post, activity and comment IDs encode their creation time: (id >> 22) ms since the Unix epoch. */
export function idTime(id) {
  if (!/^\d{10,}$/.test(String(id || ''))) return null;
  return Number(BigInt(id) >> 22n);
}

const fmtCache = new Map();
function formatter(tz) {
  if (!fmtCache.has(tz)) {
    fmtCache.set(tz, new Intl.DateTimeFormat('en-US', {
      timeZone: tz, year: 'numeric', month: 'numeric', day: 'numeric',
      hour: 'numeric', minute: 'numeric', hourCycle: 'h23', weekday: 'short',
    }));
  }
  return fmtCache.get(tz);
}
const WD = { Mon: 0, Tue: 1, Wed: 2, Thu: 3, Fri: 4, Sat: 5, Sun: 6 };

/** A UTC Date seen in the user's time zone: {year, month (0-11), day, hour, minute, weekday (0 = Monday)}. */
export function localParts(date, tz = 'UTC') {
  const p = Object.fromEntries(formatter(tz).formatToParts(date).map(x => [x.type, x.value]));
  return { year: +p.year, month: +p.month - 1, day: +p.day, hour: +p.hour % 24, minute: +p.minute, weekday: WD[p.weekday] };
}

export const isValidTimeZone = tz => {
  try { new Intl.DateTimeFormat('en-US', { timeZone: tz }); return true; } catch { return false; }
};

/** "Eastern" for America/New_York, "Central European" for Europe/Berlin; falls back to the IANA name. */
export function zoneName(tz, at = new Date()) {
  try {
    const p = new Intl.DateTimeFormat('en-US', { timeZone: tz, timeZoneName: 'longGeneric' }).formatToParts(at);
    const n = (p.find(x => x.type === 'timeZoneName') || {}).value || tz;
    return n.replace(/ (Standard )?Time$/, '');
  } catch { return tz; }
}

/** 13 → "1 PM", 0 → "12 AM". */
export function hourLabel(h) {
  h = ((h % 24) + 24) % 24;
  return `${h % 12 === 0 ? 12 : h % 12} ${h < 12 ? 'AM' : 'PM'}`;
}

/** A start hour and length → "7 to 10 AM", "11 AM to 2 PM". */
export function windowLabel(start, len) {
  const end = (start + len) % 24;
  const a = hourLabel(start), b = hourLabel(end);
  const [an, ap] = a.split(' '), [, bp] = b.split(' ');
  return ap === bp ? `${an} to ${b}` : `${a} to ${b}`;
}

export const monthDay = p => `${MONTH_NAMES[p.month]} ${p.day}`;
