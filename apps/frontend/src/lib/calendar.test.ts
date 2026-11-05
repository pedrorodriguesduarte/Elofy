import { describe, expect, it } from 'vitest';
import {
  addDays,
  DEFAULT_REMINDER,
  dayKey,
  groupByDay,
  monthGrid,
  navigate,
  parseDayKey,
  parseReminder,
  rangeFor,
  safeTimeZone,
  weekDays,
} from './calendar';

describe('calendário', () => {
  it('dia no fuso do usuário (madrugada UTC ainda é dia anterior em SP)', () => {
    const d = new Date('2026-11-08T02:00:00Z');
    expect(dayKey(d, 'America/Sao_Paulo')).toBe('2026-11-07');
    expect(dayKey(d, 'Asia/Seoul')).toBe('2026-11-08');
  });

  it('fuso inválido cai no padrão', () => {
    expect(safeTimeZone('Marte/Base')).toBe('America/Sao_Paulo');
    expect(safeTimeZone('Europe/Berlin')).toBe('Europe/Berlin');
  });

  it('semana domingo a sábado e grade do mês', () => {
    expect(weekDays('2026-11-04')).toEqual([
      '2026-11-01',
      '2026-11-02',
      '2026-11-03',
      '2026-11-04',
      '2026-11-05',
      '2026-11-06',
      '2026-11-07',
    ]);
    const grid = monthGrid('2026-11-15');
    expect(grid[0]?.[0]).toBe('2026-11-01');
    expect(grid.flat()).toContain('2026-11-30');
    expect(grid.every((w) => w.length === 7)).toBe(true);
  });

  it('navegação e intervalo', () => {
    expect(navigate('month', '2026-01-31', 1)).toBe('2026-02-15');
    expect(navigate('week', '2026-11-04', -1)).toBe('2026-10-28');
    expect(rangeFor('week', '2026-11-04')).toMatchObject({
      from: '2026-10-31T00:00:00Z',
      to: '2026-11-08T23:59:59Z',
    });
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(parseDayKey('2026-02-30x')).toBeNull();
  });

  it('agrupa por dia no fuso', () => {
    const g = groupByDay(
      [{ startsAt: '2026-11-08T02:00:00Z' }, { startsAt: '2026-11-08T20:00:00Z' }],
      'America/Sao_Paulo',
    );
    expect([...g.keys()]).toEqual(['2026-11-07', '2026-11-08']);
  });
});

describe('parseReminder', () => {
  it('aceita as opções oferecidas', () => {
    expect(parseReminder('15')).toBe(15);
    expect(parseReminder('60')).toBe(60);
    expect(parseReminder('1440')).toBe(1440);
  });

  it('volta ao padrão para ausente, inválido ou fora da lista', () => {
    expect(parseReminder(undefined)).toBe(DEFAULT_REMINDER);
    expect(parseReminder('')).toBe(DEFAULT_REMINDER);
    expect(parseReminder('abc')).toBe(DEFAULT_REMINDER);
    expect(parseReminder('7')).toBe(DEFAULT_REMINDER);
    expect(parseReminder('-30')).toBe(DEFAULT_REMINDER);
    expect(parseReminder('99999')).toBe(DEFAULT_REMINDER);
  });
});
