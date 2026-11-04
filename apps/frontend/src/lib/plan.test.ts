import type { Gap, MatchSummary } from '@elofy/shared';
import { describe, expect, it } from 'vitest';
import { createPlan, evaluatePlan, meetsTarget, shortfall } from './plan';

const metrics = {
  csPerMin: 7,
  visionPerMin: 1,
  deaths: 4,
  killParticipation: 0.55,
  damagePerMin: 700,
};
const gap: Gap = {
  role: 'TOP',
  currentTier: 'GOLD',
  nextTier: 'PLATINUM',
  you: { csPerMin: 5, visionPerMin: 1.2, deaths: 6, killParticipation: 0.5, damagePerMin: 690 },
  youGames: 10,
  current: { ...metrics, csPerMin: 6 },
  currentSample: 100,
  next: metrics,
  nextSample: 100,
};

const match = (startedAt: string, cs: number, deaths: number): MatchSummary => ({
  matchId: startedAt,
  queueId: 420,
  startedAt,
  durationSec: 1800,
  remake: false,
  win: true,
  champion: { id: 1, slug: 'a', name: 'A', image: null },
  role: 'TOP',
  kills: 5,
  deaths,
  assists: 5,
  cs,
  visionScore: 30,
  goldEarned: 0,
  damageToChampions: 21000,
  killParticipation: 0.5,
  items: [],
  spells: [],
  keystone: null,
});

describe('plano semanal', () => {
  it('escolhe as 3 maiores distâncias e mira na metade do caminho', () => {
    const plan = createPlan(gap, new Date('2026-11-01T00:00:00Z'))!;
    expect(plan.goals.map((g) => g.metric)).toEqual(['deaths', 'csPerMin', 'killParticipation']);
    expect(plan.goals.find((g) => g.metric === 'csPerMin')?.target).toBe(6);
    expect(plan.goals.find((g) => g.metric === 'deaths')?.target).toBe(5);
  });

  it('sem distância, sem plano', () => {
    expect(createPlan({ ...gap, you: metrics })).toBeNull();
  });

  it('mede só partidas depois do plano', () => {
    const plan = createPlan(gap, new Date('2026-11-01T00:00:00Z'))!;
    const result = evaluatePlan(plan, [
      match('2026-10-30T00:00:00Z', 300, 0),
      match('2026-11-02T00:00:00Z', 180, 4),
      match('2026-11-03T00:00:00Z', 150, 7),
    ]);
    expect(result.games).toBe(2);
    expect(result.goals.find((g) => g.metric === 'csPerMin')?.done).toBe(1);
    expect(result.goals.find((g) => g.metric === 'deaths')?.done).toBe(1);
  });

  it('mortes: menor é melhor', () => {
    expect(meetsTarget('deaths', 3, 4)).toBe(true);
    expect(shortfall('deaths', 6, 4)).toBeCloseTo(0.5);
    expect(shortfall('csPerMin', 8, 7)).toBe(0);
  });
});
