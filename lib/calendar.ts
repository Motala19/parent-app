export type CalType = { key: string; label: string; color: string; bg: string; hint: string };
export type CalEvent = { id: string | number; title: string; type: string; start: string; end: string; description: string | null; auto: boolean };
export type CalData = { month: string; from: string; to: string; types: CalType[]; priority: string[]; events: CalEvent[] };

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
export const pad = (n: number) => String(n).padStart(2, '0');

// Dates travel as "2026-10-05" text. These helpers never use the phone's time zone, so a date can't slip a day.
export function parseDay(s: string) {
  const [y, m, d] = s.split('-').map(Number);
  return { y, m, d };
}

export function addDays(s: string, n: number): string {
  const { y, m, d } = parseDay(s);
  const t = new Date(Date.UTC(y, m - 1, d + n));
  return `${t.getUTCFullYear()}-${pad(t.getUTCMonth() + 1)}-${pad(t.getUTCDate())}`;
}

// 0 = Monday ... 6 = Sunday
export function weekday(s: string): number {
  const { y, m, d } = parseDay(s);
  return (new Date(Date.UTC(y, m - 1, d)).getUTCDay() + 6) % 7;
}

export function today(): string {
  const n = new Date();
  return `${n.getFullYear()}-${pad(n.getMonth() + 1)}-${pad(n.getDate())}`;
}

export const monthOf = (s: string) => s.slice(0, 7);

export function shiftMonth(month: string, delta: number): string {
  const [y, m] = month.split('-').map(Number);
  const t = new Date(Date.UTC(y, m - 1 + delta, 1));
  return `${t.getUTCFullYear()}-${pad(t.getUTCMonth() + 1)}`;
}

export function monthTitle(month: string): string {
  const [y, m] = month.split('-').map(Number);
  return `${MONTHS[m - 1]} ${y}`;
}

export function daysInMonth(month: string): number {
  const [y, m] = month.split('-').map(Number);
  return new Date(Date.UTC(y, m, 0)).getUTCDate();
}

// The weeks (Monday to Sunday) that contain the month
export function weeks(month: string): string[][] {
  const first = `${month}-01`;
  const offset = weekday(first);
  const start = addDays(first, -offset);
  const count = Math.ceil((offset + daysInMonth(month)) / 7);

  return Array.from({ length: count }, (_, w) => Array.from({ length: 7 }, (_, d) => addDays(start, w * 7 + d)));
}

export function longDay(s: string): string {
  const { y, m, d } = parseDay(s);
  return `${DAYS[weekday(s)]} ${d} ${MONTHS[m - 1]} ${y}`;
}

export function rangeLabel(a: string, b: string): string {
  const A = parseDay(a);
  const B = parseDay(b);

  if (a === b) return `${A.d} ${SHORT[A.m - 1]} ${A.y}`;
  if (A.y === B.y) return `${A.d} ${SHORT[A.m - 1]} – ${B.d} ${SHORT[B.m - 1]} ${B.y}`;

  return `${A.d} ${SHORT[A.m - 1]} ${A.y} – ${B.d} ${SHORT[B.m - 1]} ${B.y}`;
}

export function dayCount(a: string, b: string): number {
  const A = parseDay(a);
  const B = parseDay(b);

  return Math.round((Date.UTC(B.y, B.m - 1, B.d) - Date.UTC(A.y, A.m - 1, A.d)) / 86400000) + 1;
}