import { DEFAULT_TIMEZONE } from '@elofy/shared';

export const CALENDAR_VIEWS = ['list', 'week', 'month'] as const;
export type CalendarView = (typeof CALENDAR_VIEWS)[number];

export function isValidTimeZone(tz: string): boolean {
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: tz });
    return true;
  } catch {
    return false;
  }
}

export function safeTimeZone(tz: unknown): string {
  return typeof tz === 'string' && tz.length < 64 && isValidTimeZone(tz) ? tz : DEFAULT_TIMEZONE;
}

/** "YYYY-MM-DD" do instante no fuso. */
export function dayKey(date: Date, timeZone: string): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date);
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? '';
  return `${get('year')}-${get('month')}-${get('day')}`;
}

export function parseDayKey(key: unknown): string | null {
  if (typeof key !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(key)) return null;
  const d = new Date(`${key}T12:00:00Z`);
  return Number.isNaN(d.getTime()) ? null : key;
}

/** Soma dias a uma chave de data (aritmética de calendário, sem fuso). */
export function addDays(key: string, days: number): string {
  const d = new Date(`${key}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/** 0 = domingo. */
export function weekday(key: string): number {
  return new Date(`${key}T12:00:00Z`).getUTCDay();
}

/** Dias da semana (domingo a sábado) que contém a data. */
export function weekDays(key: string): string[] {
  const start = addDays(key, -weekday(key));
  return Array.from({ length: 7 }, (_, i) => addDays(start, i));
}

/** Grade do mês: semanas completas (domingo a sábado). */
export function monthGrid(key: string): string[][] {
  const first = `${key.slice(0, 7)}-01`;
  const start = addDays(first, -weekday(first));
  const month = key.slice(5, 7);
  const weeks: string[][] = [];
  let cursor = start;
  do {
    weeks.push(Array.from({ length: 7 }, (_, i) => addDays(cursor, i)));
    cursor = addDays(cursor, 7);
  } while (cursor.slice(5, 7) === month);
  return weeks;
}

/** Intervalo a pedir para a API (com 1 dia de folga para fusos). */
export function rangeFor(
  view: CalendarView,
  anchor: string,
): { from: string; to: string; days: string[] } {
  const days =
    view === 'month'
      ? monthGrid(anchor).flat()
      : view === 'week'
        ? weekDays(anchor)
        : Array.from({ length: 21 }, (_, i) => addDays(anchor, i));
  const from = `${addDays(days[0]!, -1)}T00:00:00Z`;
  const to = `${addDays(days[days.length - 1]!, 1)}T23:59:59Z`;
  return { from, to, days };
}

export function navigate(view: CalendarView, anchor: string, dir: -1 | 1): string {
  if (view === 'month') {
    const d = new Date(`${anchor.slice(0, 7)}-15T12:00:00Z`);
    d.setUTCMonth(d.getUTCMonth() + dir);
    return d.toISOString().slice(0, 10);
  }
  return addDays(anchor, dir * (view === 'week' ? 7 : 21));
}

export function groupByDay<T extends { startsAt: string }>(
  items: T[],
  timeZone: string,
): Map<string, T[]> {
  const map = new Map<string, T[]>();
  for (const item of items) {
    const key = dayKey(new Date(item.startsAt), timeZone);
    map.set(key, [...(map.get(key) ?? []), item]);
  }
  return map;
}

/** Antecedência do lembrete (minutos) oferecida no .ics. 30 é o padrão da API. */
export const REMINDER_OPTIONS = [15, 30, 60, 1440] as const;
export type ReminderMinutes = (typeof REMINDER_OPTIONS)[number];
export const DEFAULT_REMINDER: ReminderMinutes = 30;

/** Aceita só valores da lista; qualquer outra coisa volta ao padrão (a URL vem do usuário). */
export function parseReminder(raw: string | undefined): ReminderMinutes {
  const n = Number(raw);
  return (REMINDER_OPTIONS as readonly number[]).includes(n)
    ? (n as ReminderMinutes)
    : DEFAULT_REMINDER;
}
