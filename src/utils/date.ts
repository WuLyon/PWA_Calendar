const weekDays = ['一', '二', '三', '四', '五', '六', '日'];

export function startOfDay(date: Date): Date {
  const next = new Date(date);
  next.setHours(0, 0, 0, 0);
  return next;
}

export function endOfDay(date: Date): Date {
  const next = startOfDay(date);
  next.setHours(23, 59, 59, 999);
  return next;
}

export function addDays(date: Date, days: number): Date {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

export function addMonths(date: Date, months: number): Date {
  const next = new Date(date);
  next.setMonth(next.getMonth() + months);
  return next;
}

export function startOfMonth(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), 1);
}

export function endOfMonth(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth() + 1, 0, 23, 59, 59, 999);
}

export function startOfWeek(date: Date, weekStartsOn: 0 | 1 = 1): Date {
  const next = startOfDay(date);
  const day = next.getDay();
  const diff = weekStartsOn === 1 ? (day === 0 ? -6 : 1 - day) : -day;
  next.setDate(next.getDate() + diff);
  return next;
}

export function endOfWeek(date: Date, weekStartsOn: 0 | 1 = 1): Date {
  const next = startOfWeek(date, weekStartsOn);
  next.setDate(next.getDate() + 6);
  next.setHours(23, 59, 59, 999);
  return next;
}

export function sameDay(left: Date | number, right: Date | number): boolean {
  const a = new Date(left);
  const b = new Date(right);
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}

export function getMonthMatrix(anchor: Date, weekStartsOn: 0 | 1 = 1): Date[] {
  const start = startOfWeek(startOfMonth(anchor), weekStartsOn);
  return Array.from({ length: 42 }, (_, index) => addDays(start, index));
}

export function getWeekDays(weekStartsOn: 0 | 1 = 1): string[] {
  return weekStartsOn === 1 ? weekDays : ['日', ...weekDays.slice(0, 6)];
}

export function formatMonthTitle(date: Date): string {
  return `${date.getFullYear()}年 ${date.getMonth() + 1}月`;
}

export function formatDateCN(value: Date | number): string {
  const date = new Date(value);
  return `${date.getMonth() + 1}月${date.getDate()}日 周${weekDays[(date.getDay() + 6) % 7]}`;
}

export function formatShortDate(value: Date | number): string {
  const date = new Date(value);
  return `${date.getMonth() + 1}/${date.getDate()}`;
}

export function formatTime(value: Date | number): string {
  const date = new Date(value);
  return `${date.getHours().toString().padStart(2, '0')}:${date.getMinutes().toString().padStart(2, '0')}`;
}

export function formatTimeRange(start: number, end: number, allDay = false): string {
  if (allDay) return '全天';
  return `${formatTime(start)}-${formatTime(end)}`;
}

export function toInputDate(value: Date | number): string {
  const date = new Date(value);
  return `${date.getFullYear()}-${(date.getMonth() + 1).toString().padStart(2, '0')}-${date
    .getDate()
    .toString()
    .padStart(2, '0')}`;
}

export function toInputTime(value: Date | number): string {
  return formatTime(value);
}

export function mergeDateAndTime(dateValue: string, timeValue: string): number {
  const [year, month, day] = dateValue.split('-').map(Number);
  const [hour, minute] = timeValue.split(':').map(Number);
  return new Date(year, month - 1, day, hour, minute, 0, 0).getTime();
}

export function isoDateKey(value: Date | number): string {
  return toInputDate(value);
}

export function minutesFromNow(minutes: number): number {
  return Date.now() + minutes * 60_000;
}
