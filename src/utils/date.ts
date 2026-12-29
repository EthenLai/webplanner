import type { DateFormat, Semester, TimeFormat, UserSettings } from '../types/models';

export const pad = (n: number) => String(n).padStart(2, '0');

export function toYmd(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function parseYmd(ymd: string): Date {
  const [y, m, d] = ymd.slice(0, 10).split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

export function toLocalDateTime(date: Date): string {
  return `${toYmd(date)}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function parseDateTime(str: string): Date {
  if (!str.includes('T')) return parseYmd(str);
  const [dPart, tPart] = str.split('T');
  const [y, m, d] = dPart.split('-').map(Number);
  const [hh, mm] = tPart.slice(0, 5).split(':').map(Number);
  return new Date(y, (m || 1) - 1, d || 1, hh || 0, mm || 0);
}

export function addDays(date: Date, days: number): Date {
  const d = new Date(date);
  d.setDate(d.getDate() + days);
  return d;
}

export function addMonths(date: Date, months: number): Date {
  const d = new Date(date);
  d.setMonth(d.getMonth() + months);
  return d;
}

export function startOfWeek(date: Date, weekStart: number): Date {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const diff = (d.getDay() - weekStart + 7) % 7;
  d.setDate(d.getDate() - diff);
  return d;
}

export function getMonthMatrix(year: number, month: number, weekStart: number): Date[][] {
  const first = new Date(year, month, 1);
  const start = startOfWeek(first, weekStart);
  const weeks: Date[][] = [];
  let cursor = new Date(start);
  for (let w = 0; w < 6; w++) {
    const row: Date[] = [];
    for (let d = 0; d < 7; d++) {
      row.push(new Date(cursor));
      cursor.setDate(cursor.getDate() + 1);
    }
    weeks.push(row);
    // Stop after 5 weeks if the next week is entirely next month
    if (w >= 4 && cursor.getMonth() !== month) break;
  }
  return weeks;
}

export function getMultiWeekMatrix(anchor: Date, weekCount: number, weekStart: number): Date[][] {
  const start = startOfWeek(anchor, weekStart);
  const weeks: Date[][] = [];
  let cursor = new Date(start);
  for (let w = 0; w < weekCount; w++) {
    const row: Date[] = [];
    for (let d = 0; d < 7; d++) {
      row.push(new Date(cursor));
      cursor.setDate(cursor.getDate() + 1);
    }
    weeks.push(row);
  }
  return weeks;
}

export function getIsoWeekNumber(date: Date): number {
  const target = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const dayNr = (target.getUTCDay() + 6) % 7;
  target.setUTCDate(target.getUTCDate() - dayNr + 3);
  const firstThursday = new Date(Date.UTC(target.getUTCFullYear(), 0, 4));
  const diff = target.getTime() - firstThursday.getTime();
  return 1 + Math.round(diff / (7 * 86400000));
}

export function getSemesterWeekLabel(date: Date, semesters: Semester[]): string | null {
  const ymd = toYmd(date);
  for (const sem of semesters) {
    if (!sem.start_date || !sem.end_date) continue;
    if (ymd < sem.start_date || ymd > sem.end_date) continue;

    if (sem.break_start && sem.break_end && ymd >= sem.break_start && ymd <= sem.break_end) {
      return 'Break';
    }

    const startMs = parseYmd(sem.start_date).getTime();
    const curMs = parseYmd(ymd).getTime();
    let elapsedDays = Math.floor((curMs - startMs) / 86400000);

    if (sem.break_start && sem.break_end && ymd > sem.break_end) {
      const breakDays =
        Math.floor(
          (parseYmd(sem.break_end).getTime() - parseYmd(sem.break_start).getTime()) / 86400000
        ) + 1;
      elapsedDays = Math.max(0, elapsedDays - breakDays);
    }

    const weekNum = Math.floor(elapsedDays / 7) + 1;
    return `S${weekNum}`;
  }
  return null;
}

export function isSameDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

export function formatDate(ymd: string, fmt: DateFormat): string {
  if (!ymd) return '';
  const d = parseYmd(ymd);
  const y = d.getFullYear();
  const m = pad(d.getMonth() + 1);
  const day = pad(d.getDate());
  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  if (fmt === 'DD/MM/YYYY') return `${day}/${m}/${y}`;
  if (fmt === 'MM/DD/YYYY') return `${m}/${day}/${y}`;
  if (fmt === 'DD MMM YYYY') return `${day} ${monthNames[d.getMonth()]} ${y}`;
  return `${y}-${m}-${day}`;
}

export function formatTime(hhmm: string, fmt: TimeFormat): string {
  if (!hhmm) return '';
  const [hRaw, mRaw] = hhmm.slice(0, 5).split(':').map(Number);
  const h = hRaw || 0;
  const m = mRaw || 0;
  if (fmt === '24h') return `${pad(h)}:${pad(m)}`;
  const period = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${pad(m)} ${period}`;
}

export function formatHourLabel(hour: number, fmt: TimeFormat): string {
  if (fmt === '24h') return `${pad(hour)}:00`;
  if (hour === 0 || hour === 24) return '12 AM';
  if (hour === 12) return '12 PM';
  return hour > 12 ? `${hour - 12} PM` : `${hour} AM`;
}

export function formatMinutesAsTime(totalMins: number, fmt: TimeFormat): string {
  const clamped = Math.max(0, Math.min(23 * 60 + 59, Math.round(totalMins)));
  const hh = Math.floor(clamped / 60);
  const mm = clamped % 60;
  return formatTime(`${pad(hh)}:${pad(mm)}`, fmt);
}

export function minutesSinceMidnight(dateTimeStr: string): number {
  if (!dateTimeStr.includes('T')) return 0;
  const t = dateTimeStr.split('T')[1].slice(0, 5);
  const [hh, mm] = t.split(':').map(Number);
  return (hh || 0) * 60 + (mm || 0);
}

export function diffDaysFromToday(targetYmd: string, repeatYearly = false): number {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  let target = parseYmd(targetYmd);
  target.setHours(0, 0, 0, 0);
  if (repeatYearly) {
    target = new Date(today.getFullYear(), target.getMonth(), target.getDate());
    if (target.getTime() < today.getTime()) {
      target.setFullYear(today.getFullYear() + 1);
    }
  }
  return Math.round((target.getTime() - today.getTime()) / 86400000);
}

export function resolveTheme(settings: UserSettings, now = new Date()): 'light' | 'dark' {
  if (settings.appearance === 'light') return 'light';
  if (settings.appearance === 'dark') return 'dark';

  try {
    const hourStr = new Intl.DateTimeFormat('en-US', {
      hour: 'numeric',
      hour12: false,
      timeZone: settings.timezone || undefined,
    }).format(now);
    const hour = parseInt(hourStr, 10) % 24;
    const morning = settings.morningHour ?? 6;
    const night = settings.nightHour ?? 18;
    return hour >= morning && hour < night ? 'light' : 'dark';
  } catch {
    const hour = now.getHours();
    return hour >= (settings.morningHour ?? 6) && hour < (settings.nightHour ?? 18) ? 'light' : 'dark';
  }
}

export function hexToSoftBg(hex: string, dark: boolean): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return dark ? 'rgba(10,132,255,0.2)' : 'rgba(0,122,255,0.12)';
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${dark ? 0.24 : 0.14})`;
}

export const DAY_NAMES_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
export const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

export const COLOR_PALETTE = [
  '#007AFF', '#34C759', '#FF9500', '#FF3B30',
  '#5856D6', '#00C7BE', '#FF2D55', '#AF52DE',
  '#8E8E93', '#30B0C7', '#A2845E', '#1D1D1F',
];
