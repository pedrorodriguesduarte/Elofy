import { describe, expect, it } from 'vitest';
import { homeFilterHref } from './home-links';

describe('homeFilterHref', () => {
  it('troca o elo sem perder a região', () => {
    expect(homeFilterHref({ platform: 'KR' }, { tier: 'GOLD' })).toEqual({
      pathname: '/',
      query: { platform: 'KR', tier: 'GOLD' },
    });
  });
  it('troca função e patch mantendo região e elo', () => {
    const base = { platform: 'EUW1', tier: 'GOLD' };
    expect(homeFilterHref(base, { role: 'TOP' }).query).toEqual({
      platform: 'EUW1',
      tier: 'GOLD',
      role: 'TOP',
    });
    expect(homeFilterHref(base, { patch: '16.22' }).query).toEqual({
      platform: 'EUW1',
      tier: 'GOLD',
      patch: '16.22',
    });
  });
  it('valor vazio limpa só aquele filtro', () => {
    expect(homeFilterHref({ platform: 'KR', tier: 'GOLD' }, { tier: undefined }).query).toEqual({
      platform: 'KR',
    });
  });
  it('descarta parâmetros que a home não conhece', () => {
    const current = { platform: 'KR', evil: 'x' } as Record<string, string>;
    expect(homeFilterHref(current, { tier: 'GOLD' }).query).toEqual({
      platform: 'KR',
      tier: 'GOLD',
    });
  });
});
