import type { BuildOption, Stat } from '@elofy/shared';
import { describe, expect, it } from 'vitest';
import { explainOption } from './explain';

const t = (key: string, values?: Record<string, string | number>) =>
  `${key}${values ? JSON.stringify(values) : ''}`;
const stat = (winRate: number, seal: Stat['seal'] = 'media', games = 500): Stat => ({
  games,
  wins: Math.round(games * winRate),
  winRate,
  winRateLow: winRate - 0.03,
  winRateHigh: winRate + 0.03,
  seal,
});
const opt = (winRate: number, pickRate: number, seal: Stat['seal'] = 'media'): BuildOption => ({
  key: 'x',
  stats: stat(winRate, seal),
  pickRate,
  parts: [],
});

describe('explainOption', () => {
  const base = stat(0.5);

  it('popular e acima da média', () => {
    const text = explainOption(t, 'keystone', opt(0.53, 0.8), base, 'pt-BR');
    expect(text).toContain('why.popular');
    expect(text).toContain('why.above{"diff":"3.0"');
    expect(text).toContain('why.kind.keystone');
  });

  it('nicho e abaixo da média', () => {
    const text = explainOption(t, 'item', opt(0.46, 0.02), base, 'pt-BR');
    expect(text).toContain('why.niche');
    expect(text).toContain('why.below');
  });

  it('amostra baixa não afirma acima/abaixo', () => {
    const text = explainOption(t, 'spells', opt(0.7, 0.2, 'baixa'), base, 'pt-BR')!;
    expect(text).not.toContain('why.above');
    expect(text).toContain('why.lowSample');
  });
});
