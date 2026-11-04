import { describe, expect, it } from 'vitest';
import { fakeMatch, fakeParticipant, fakeTimeline } from '@elofy/riot-client/fixtures';
import { durationSeconds, normalizeMatch } from './normalize';

describe('normalizeMatch', () => {
  it('normaliza patch, função, itens, spells e runas', () => {
    const m = normalizeMatch(fakeMatch('BR1_1'), 'GOLD', null);
    expect(m.patch).toBe('16.21');
    expect(m.isRemake).toBe(false);
    expect(m.bans).toHaveLength(10);
    const p = m.participants[0];
    expect(p).toMatchObject({
      role: 'TOP',
      cs: 160,
      items: [3006, 3031, 6672],
      trinket: 3340,
      spells: [4, 14],
      keystone: 8008,
      perks: [8008, 9111, 9104, 8014, 8345, 8304],
      statPerks: [5005, 5008, 5011],
      skillOrder: null,
      buildOrder: null,
    });
  });

  it('usa a timeline quando existe', () => {
    const m = normalizeMatch(fakeMatch('BR1_1'), 'GOLD', fakeTimeline('BR1_1'));
    expect(m.hasTimeline).toBe(true);
    expect(m.participants[0]?.buildOrder).toEqual([6672, 3006, 3031]);
    expect(m.participants[0]?.startItems).toEqual([1055, 2003]);
  });

  it('marca remake por flag de rendição antecipada', () => {
    const participants = Array.from({ length: 10 }, (_, i) =>
      fakeParticipant(i, { gameEndedInEarlySurrender: i === 0 }),
    );
    expect(normalizeMatch(fakeMatch('BR1_2', { participants }), 'GOLD', null).isRemake).toBe(true);
  });

  it('marca remake por duração curta', () => {
    expect(normalizeMatch(fakeMatch('BR1_3', { duration: 200 }), 'GOLD', null).isRemake).toBe(true);
  });

  it('teamPosition desconhecido vira função null', () => {
    const participants = Array.from({ length: 10 }, (_, i) =>
      fakeParticipant(i, i === 0 ? { teamPosition: '' } : {}),
    );
    expect(
      normalizeMatch(fakeMatch('BR1_4', { participants }), 'GOLD', null).participants[0]?.role,
    ).toBeNull();
  });

  it('ignora bans vazios (-1)', () => {
    const m = normalizeMatch(
      fakeMatch('BR1_5', { bans: [-1, 2, 3, 4, 5, 6, 7, 8, 9, 10] }),
      'GOLD',
      null,
    );
    expect(m.bans).toHaveLength(9);
  });

  it('rejeita gameVersion inválida', () => {
    expect(() => normalizeMatch(fakeMatch('BR1_6', { gameVersion: 'x' }), 'GOLD', null)).toThrow();
  });
});

describe('durationSeconds', () => {
  it('converte ms quando não há gameEndTimestamp', () => {
    const info = fakeMatch('a').info;
    expect(durationSeconds({ ...info, gameEndTimestamp: undefined, gameDuration: 1_800_000 })).toBe(
      1800,
    );
  });
});
