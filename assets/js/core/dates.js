// Month-Year dates for the Experience section (and project dates).
//
// Accepts whatever people naturally type:
//   "Jan 2024", "January 2024", "jan. 2024", "Sept 2024", "Jan '24",
//   "2024 Jan", "01/2024", "1-2024", "2024-01", "2024/1", "2024"
//   "Present", "Now", "Current", "Ongoing", "" (empty)  -> still going
//
// Ranges can be written in one line too: "Jan 2024 - Present", "Mar 2023 - Aug 2023".

const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
export const MONTH_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const PRESENT_RE = /^(present|now|current|currently|ongoing|today|till date|till now|to date|still|continuing|running|-|\u2013|\u2014)$/i; // \u2013 and \u2014: long dashes people may type

function monthFromName(name) {
  const key = String(name || '').toLowerCase().replace(/\./g, '').slice(0, 3);
  const idx = MONTHS.indexOf(key);
  return idx >= 0 ? idx : null;
}

function fullYear(y) {
  const n = Number(y);
  if (String(y).length === 2) return n < 70 ? 2000 + n : 1900 + n;
  return n;
}

/**
 * @returns {{y:number, m:number|null, present?:false} | {present:true} | null}
 *   m is 0-11, or null when only a year was given. null = couldn't understand it.
 */
export function parseMonthYear(input) {
  const s = String(input ?? '').trim().replace(/\s+/g, ' ');
  if (!s || PRESENT_RE.test(s)) return { present: true };

  let m;
  // Jan 2024 · January, 2024 · Jan-2024 · Jan '24 · Sept. 2024
  if ((m = s.match(/^([a-z]{3,9})\.?,?\s*[-/ ]?\s*'?(\d{4}|\d{2})$/i))) {
    const month = monthFromName(m[1]);
    if (month !== null) return { y: fullYear(m[2]), m: month };
  }
  // 2024 Jan · 2024-Jan
  if ((m = s.match(/^(\d{4})\s*[-/ ,]\s*([a-z]{3,9})\.?$/i))) {
    const month = monthFromName(m[2]);
    if (month !== null) return { y: Number(m[1]), m: month };
  }
  // 01/2024 · 1-2024 · 01.2024
  if ((m = s.match(/^(\d{1,2})\s*[-/.]\s*(\d{4})$/))) {
    const month = Number(m[1]) - 1;
    if (month >= 0 && month < 12) return { y: Number(m[2]), m: month };
  }
  // 2024-01 · 2024/1 · 2024.01
  if ((m = s.match(/^(\d{4})\s*[-/.]\s*(\d{1,2})$/))) {
    const month = Number(m[2]) - 1;
    if (month >= 0 && month < 12) return { y: Number(m[1]), m: month };
  }
  // 2024
  if ((m = s.match(/^(\d{4})$/))) return { y: Number(m[1]), m: null };

  return null;
}

/** "Jan 2024 - Present" -> [start, end] (either may be null if unreadable). */
export function parseRange(input) {
  const s = String(input ?? '').trim();
  if (!s) return [null, null];
  const parts = s.split(/\s+(?:-|\u2013|\u2014|to|until|till)\s+|\s*[\u2013\u2014]\s*/i);
  if (parts.length >= 2) return [parseMonthYear(parts[0]), parseMonthYear(parts.slice(1).join(' '))];
  // "2023-2024" (two plain years)
  const years = s.match(/^(\d{4})\s*-\s*(\d{4})$/);
  if (years) return [parseMonthYear(years[1]), parseMonthYear(years[2])];
  return [parseMonthYear(s), null];
}

function nowIndex(now = new Date()) {
  return now.getFullYear() * 12 + now.getMonth();
}

/** A comparable month number. Present = this month. Year-only = Jan (start) / Dec (end). */
export function monthIndex(date, { end = false, now } = {}) {
  if (!date) return null;
  if (date.present) return nowIndex(now);
  return date.y * 12 + (date.m ?? (end ? 11 : 0));
}

export function formatMonthYear(date) {
  if (!date) return '';
  if (date.present) return 'Present';
  return date.m == null ? String(date.y) : `${MONTH_SHORT[date.m]} ${date.y}`;
}

/** "Jan 2024 - Present" (a plain hyphen, like LinkedIn) */
export function formatRange(start, end) {
  const a = formatMonthYear(start);
  const b = formatMonthYear(end || { present: true });
  if (!a) return b === 'Present' ? '' : b;
  if (a === b) return a; // a single month
  return `${a} - ${b}`;
}

/**
 * Work out the start/end of an experience item from its fields.
 * Supports "From"/"To" fields or a single "Date: Jan 2024 - Present" field.
 */
export function resolveDates(fields = {}) {
  let start = null;
  let end = null;
  if (fields.date) [start, end] = parseRange(fields.date);
  if (fields.from) start = parseMonthYear(fields.from);
  if ('to' in fields) end = parseMonthYear(fields.to); // empty "To:" means Present
  if (start && start.present) start = null;
  if (!end) end = { present: true };
  return { start, end };
}

/**
 * Newest first, like LinkedIn:
 *   1. ongoing ("Present") roles on top
 *   2. later end date first, then later start date first
 *   3. exact same dates -> alphabetical (A->Z) by title, then organization
 */
export function compareExperience(a, b, now) {
  const endA = a.end?.present ? Infinity : monthIndex(a.end, { end: true, now }) ?? -Infinity;
  const endB = b.end?.present ? Infinity : monthIndex(b.end, { end: true, now }) ?? -Infinity;
  if (endA !== endB) return endB - endA;
  const startA = monthIndex(a.start, { now }) ?? -Infinity;
  const startB = monthIndex(b.start, { now }) ?? -Infinity;
  if (startA !== startB) return startB - startA;
  const byTitle = String(a.title || '').localeCompare(String(b.title || ''), 'en', { sensitivity: 'base' });
  if (byTitle) return byTitle;
  return String(a.organization || '').localeCompare(String(b.organization || ''), 'en', { sensitivity: 'base' });
}
