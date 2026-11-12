import { describe, expect, it } from 'vitest';
import { aggregatePartition, buildOptionKeys, withAllTiers } from './aggregate';
import { fakeMatch, fakeParticipant, fakeTimeline } from '@elofy/riot-client/fixtures';
import { normalizeMatch } from './normalize';

const partition = { patch: '16.21', platform: 'BR1', queueId: 420, tier: 'GOLD' };
const now = new Date('2026-11-04T12:00:00Z');

/** Partida onde o time 100 vence se `blueWins`. */
function match(id: string, blueWins: boolean, over: { duration?: number; bans?: number[] } = {}) {
  const participants = Array.from({ length: 10 }, (_, i) =>
    fakeParticipant(i, { win: i < 5 ? blueWins : !blueWins }),
  );
  return normalizeMatch(fakeMatch(id, { participants, ...over }), 'GOLD', fakeTimeline(id));
}

describe('aggregatePartition', () => {
  const matches = [
    match('A', true),
    match('B', true),
    match('C', false),
    match('R', true, { duration: 120 }),
  ];
  const result = aggregatePartition(partition, matches, now);

  it('ignora remakes no total', () => {
    expect(result.totalMatches).toBe(3);
  });

  it('calcula win rate, pick rate e intervalo por campeão/função', () => {
    const top = result.championStats.find((r) => r.role === 'TOP' && r.championId === 100);
    expect(top).toMatchObject({ games: 3, wins: 2, pickRate: 1, seal: 'baixa', computedAt: now });
    expect(top?.winRate).toBeCloseTo(2 / 3);
    expect(top?.winRateLow).toBeLessThan(top?.winRate ?? 0);
    expect(top?.winRateHigh).toBeGreaterThan(top?.winRate ?? 1);
  });

  it('calcula ban rate por partida', () => {
    const banned = aggregatePartition(
      partition,
      [match('A', true, { bans: [100, 2, 3, 4, 5, 6, 7, 8, 9, 10] }), match('B', true)],
      now,
    );
    const top = banned.championStats.find((r) => r.championId === 100);
    expect(top?.bans).toBe(1);
    expect(top?.banRate).toBe(0.5);
  });

  it('gera matchups contra o oponente da mesma função', () => {
    const m = result.matchups.find((r) => r.championId === 100 && r.role === 'TOP');
    expect(m).toMatchObject({ opponentChampionId: 105, games: 3, wins: 2 });
    const reverse = result.matchups.find(
      (r) => r.championId === 105 && r.opponentChampionId === 100,
    );
    expect(reverse).toMatchObject({ games: 3, wins: 1 });
  });

  it('gera opções de build com pick rate relativo ao campeão', () => {
    const keystone = result.buildOptions.find(
      (r) => r.championId === 100 && r.kind === 'keystone' && r.optionKey === '8008',
    );
    expect(keystone).toMatchObject({ games: 3, wins: 2, pickRate: 1 });
    const core = result.buildOptions.find((r) => r.championId === 100 && r.kind === 'core_build');
    expect(core?.optionKey).toBe('6672>3006>3031');
  });

  it('descarta partidas de outra partição', () => {
    const other = { ...match('X', true), patch: '16.20' };
    expect(aggregatePartition(partition, [other], now).totalMatches).toBe(0);
  });

  it('não gera linhas para função desconhecida', () => {
    const participants = Array.from({ length: 10 }, (_, i) =>
      fakeParticipant(i, { teamPosition: '' }),
    );
    const m = normalizeMatch(fakeMatch('U', { participants }), 'GOLD', null);
    const r = aggregatePartition(partition, [m], now);
    expect(r.totalMatches).toBe(1);
    expect(r.championStats).toHaveLength(0);
  });
});

describe('buildOptionKeys', () => {
  it('monta a chave da página de runas com secundárias ordenadas', () => {
    const p = normalizeMatch(fakeMatch('A'), 'GOLD', null).participants[0];
    const keys = Object.fromEntries(buildOptionKeys(p!).filter(([k]) => k !== 'item'));
    expect(keys).toEqual({
      keystone: '8008',
      rune_page: '8000:8008-9111-9104-8014|8300:8304-8345|5005-5008-5011',
      spells: '4-14',
    });
  });
});

describe('todos os elos (issue #80)', () => {
  it('a partição ALL soma as partidas de todos os elos da mesma região', () => {
    const gold = match('G1', true);
    const silver = normalizeMatch(
      fakeMatch('S1', {
        participants: Array.from({ length: 10 }, (_, i) => fakeParticipant(i, { win: i < 5 })),
      }),
      'SILVER',
      fakeTimeline('S1'),
    );
    const all = aggregatePartition({ ...partition, tier: 'ALL' }, [gold, silver], now);
    expect(all.totalMatches).toBe(2);
    expect(aggregatePartition(partition, [gold, silver], now).totalMatches).toBe(1);
  });

  it('cria uma ALL por patch × região × fila, sem misturar regiões', () => {
    const parts = withAllTiers([
      { patch: '16.21', platform: 'BR1', queueId: 420, tier: 'GOLD' },
      { patch: '16.21', platform: 'BR1', queueId: 420, tier: 'SILVER' },
      { patch: '16.21', platform: 'KR', queueId: 420, tier: 'GOLD' },
    ]);
    expect(parts.filter((p) => p.tier === 'ALL')).toEqual([
      { patch: '16.21', platform: 'BR1', queueId: 420, tier: 'ALL' },
      { patch: '16.21', platform: 'KR', queueId: 420, tier: 'ALL' },
    ]);
    expect(parts).toHaveLength(5);
  });
});
