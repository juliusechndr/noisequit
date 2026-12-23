export const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

export const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

const pad = (n: number) => String(n).padStart(2, '0');

/** Local date -> 'YYYY-MM-DD' */
export function toDateStr(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function todayStr(): string {
  return toDateStr(new Date());
}

/** 'YYYY-MM-DD' -> local Date at midnight */
export function parseDate(s: string): Date {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function addDays(s: string, n: number): string {
  const d = parseDate(s);
  d.setDate(d.getDate() + n);
  return toDateStr(d);
}

export function daysBetween(a: string, b: string): number {
  return Math.round((parseDate(b).getTime() - parseDate(a).getTime()) / 86_400_000);
}

/** Every date from a..b inclusive (lexicographic ISO order works for compare) */
export function eachDate(start: string, end: string): string[] {
  if (start > end) return [];
  const out: string[] = [];
  let cur = start;
  // hard cap to keep walk bounded
  for (let i = 0; i < 4000 && cur <= end; i++) {
    out.push(cur);
    cur = addDays(cur, 1);
  }
  return out;
}

/** 'Wednesday, December 23' */
export function fmtHuman(s: string): string {
  const d = parseDate(s);
  return `${WEEKDAYS[d.getDay()]}, ${MONTHS[d.getMonth()]} ${d.getDate()}`;
}

/** 'Dec 23' */
export function fmtShort(s: string): string {
  const d = parseDate(s);
  return `${MONTHS[d.getMonth()].slice(0, 3)} ${d.getDate()}`;
}

/** '12/23' for chart ticks */
export function fmtTick(s: string): string {
  const d = parseDate(s);
  return `${d.getMonth() + 1}/${d.getDate()}`;
}

export function relativeDay(s: string, today = todayStr()): string {
  const diff = daysBetween(s, today);
  if (diff === 0) return 'Today';
  if (diff === 1) return 'Yesterday';
  if (diff === -1) return 'Tomorrow';
  return fmtHuman(s);
}

export function greeting(): string {
  const h = new Date().getHours();
  if (h < 5) return 'Up late';
  if (h < 12) return 'Good morning';
  if (h < 18) return 'Good afternoon';
  return 'Good evening';
}

export function fmtMinutes(min: number): string {
  const m = Math.max(0, Math.round(min));
  if (m < 60) return `${m}m`;
  const h = Math.floor(m / 60);
  const r = m % 60;
  return r === 0 ? `${h}h` : `${h}h ${r}m`;
}

/** Weekday of a local date string: 0 = Sunday .. 6 = Saturday */
export function weekdayOf(s: string): number {
  return parseDate(s).getDay();
}

/** 'December 2026' */
export function monthTitle(year: number, monthIndex: number): string {
  return `${MONTHS[monthIndex]} ${year}`;
}

/** Shift a (year, monthIndex) pair by delta months */
export function addMonths(year: number, monthIndex: number, delta: number): [number, number] {
  const total = year * 12 + monthIndex + delta;
  return [Math.floor(total / 12), ((total % 12) + 12) % 12];
}

/** Monday of the week containing the given date */
export function mondayOf(s: string): string {
  return addDays(s, -((weekdayOf(s) + 6) % 7));
}

/** 'YYYY-MM' for a (year, monthIndex) pair */
export function monthKey(year: number, monthIndex: number): string {
  return `${year}-${pad(monthIndex + 1)}`;
}

/** First day (YYYY-MM-DD) of a month */
export function monthStart(year: number, monthIndex: number): string {
  return `${year}-${pad(monthIndex + 1)}-01`;
}
