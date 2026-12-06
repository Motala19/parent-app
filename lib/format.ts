const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const FULL_MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const pad = (n: number) => String(n).padStart(2, '0');

export function timeAgo(iso: string): string {
  const mins = Math.floor(Math.max(0, Date.now() - new Date(iso).getTime()) / 60000);

  if (mins < 1) return 'now';
  if (mins < 60) return `${mins}m`;

  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h`;

  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d`;

  const d = new Date(iso);
  return `${d.getDate()} ${MONTHS[d.getMonth()]}`;
}

export function clock(iso: string): string {
  const d = new Date(iso);
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function sameDay(a: string, b: string): boolean {
  return new Date(a).toDateString() === new Date(b).toDateString();
}

export function dayLabel(iso: string): string {
  const now = new Date().toISOString();
  const yesterday = new Date(Date.now() - 86400000).toISOString();

  if (sameDay(iso, now)) return 'Today';
  if (sameDay(iso, yesterday)) return 'Yesterday';

  const d = new Date(iso);
  return `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
}

// "2025-11-14" -> "Friday 14 November 2025"
export function longDate(isoDate: string): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  const date = new Date(y, m - 1, d);

  return `${DAYS[date.getDay()]} ${d} ${FULL_MONTHS[m - 1]} ${y}`;
}

export const gradeLabel = (g: string | null) => (g ? (g === 'R' ? 'Grade R' : `Grade ${g}`) : '');

const orange = { bg: '#fdeadb', fg: '#9a4a0b', bar: '#d9701b' };
const blue = { bg: '#e3ebfb', fg: '#1f4096', bar: '#2f55b8' };

const tones: Record<string, { bg: string; fg: string; bar: string }> = {
  general: { bg: '#eef1f6', fg: '#3b4a68', bar: '#64748b' },
  urgent: { bg: '#fde8ec', fg: '#a3263c', bar: '#c9485e' },
  event: { bg: '#def5f7', fg: '#0a6a73', bar: '#0e9aa7' },
  newsletter: { bg: '#ece6fb', fg: '#5a3fb0', bar: '#7c5cd6' },
  timetable: { bg: '#e1f1fb', fg: '#0b5f8a', bar: '#1b8fc9' },
  stationery: { bg: '#fde8f1', fg: '#a3265f', bar: '#d1478a' },
  year_plan: { bg: '#e8f0dc', fg: '#4a6b17', bar: '#7aa02a' },
  reminder: { bg: '#fdf1d6', fg: '#8a5d05', bar: '#d99a1b' },
  project: { bg: '#dff3ee', fg: '#176b5b', bar: '#1f8f7a' },
  homework: blue,
  assignment: blue,
  test: orange,
  question_paper: orange,
};

export const toneFor = (type: string) => tones[type] ?? tones.general;

const due: Record<string, { bg: string; fg: string }> = {
  overdue: { bg: '#fde8ec', fg: '#a3263c' },
  today: { bg: '#fdeadb', fg: '#9a4a0b' },
  soon: { bg: '#fdf1d6', fg: '#8a5d05' },
  later: { bg: '#e3ebfb', fg: '#1f4096' },
  done: { bg: '#e9f8f0', fg: '#15683f' },
};

export const dueTone = (state: string | null | undefined) => due[state ?? 'later'] ?? due.later;