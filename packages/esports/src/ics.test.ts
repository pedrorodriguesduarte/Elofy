import { describe, expect, it } from 'vitest';
import { buildIcs, escapeIcs, foldLine } from './ics';
import { type EsportsMatch } from './types';

const match: EsportsMatch = {
  id: 'leaguepedia:x;1',
  source: 'leaguepedia',
  league: 'CBLOL',
  tournament: 'CBLOL/2026 Season/Split 2',
  stage: 'Week 1',
  team1: 'paiN Gaming',
  team2: 'LOUD, Esports',
  startsAt: new Date('2026-11-08T18:00:00Z'),
  bestOf: 3,
  team1Score: null,
  team2Score: null,
  winner: null,
};

describe('ics', () => {
  it('escapa caracteres especiais', () => {
    expect(escapeIcs('a,b;c\\d\ne')).toBe('a\\,b\\;c\\\\d\\ne');
  });

  it('dobra linhas longas em 75 octetos', () => {
    const folded = foldLine('X'.repeat(200));
    expect(folded.split('\r\n ').every((l) => Buffer.byteLength(l) <= 75)).toBe(true);
    expect(folded.replace(/\r\n /g, '')).toBe('X'.repeat(200));
  });

  it('gera VEVENT com lembrete e duração pela série', () => {
    const ics = buildIcs([match], {
      name: 'Elofy · CBLOL',
      attribution: 'Leaguepedia',
      now: new Date('2026-11-01T00:00:00Z'),
    });
    expect(ics.startsWith('BEGIN:VCALENDAR\r\n')).toBe(true);
    expect(ics).toContain('DTSTART:20261108T180000Z');
    expect(ics).toContain('DTEND:20261108T210000Z');
    expect(ics).toContain('SUMMARY:[CBLOL] paiN Gaming vs LOUD\\, Esports');
    expect(ics).toContain('TRIGGER:-PT30M');
    expect(ics).toContain('UID:leaguepedia:x\\;1@elofy');
    expect(ics.endsWith('END:VCALENDAR\r\n')).toBe(true);
  });

  it.each([
    [15, 'TRIGGER:-PT15M'],
    [60, 'TRIGGER:-PT60M'],
    [1440, 'TRIGGER:-PT1440M'],
  ])('usa o lembrete de %i min pedido', (reminderMinutes, trigger) => {
    const ics = buildIcs([match], {
      name: 'Elofy',
      attribution: 'Leaguepedia',
      reminderMinutes,
      now: new Date('2026-11-01T00:00:00Z'),
    });
    expect(ics).toContain(trigger);
    expect(ics.match(/BEGIN:VALARM/g)).toHaveLength(1);
  });

  it('cada partida recebe o seu próprio lembrete', () => {
    const second: EsportsMatch = { ...match, id: 'leaguepedia:y;2' };
    const ics = buildIcs([match, second], { name: 'Elofy', attribution: 'Leaguepedia' });
    expect(ics.match(/BEGIN:VALARM/g)).toHaveLength(2);
    expect(ics.match(/TRIGGER:-PT30M/g)).toHaveLength(2);
  });
});
