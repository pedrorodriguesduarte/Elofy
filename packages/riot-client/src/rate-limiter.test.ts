import { describe, expect, it } from 'vitest';
import { parseRateLimitSpec, RiotRateLimiter, SlidingWindow } from './rate-limiter';
import { fakeClock } from './test-utils';

describe('parseRateLimitSpec', () => {
  it('lê o formato max:segundos', () => {
    expect(parseRateLimitSpec('20:1,100:120')).toEqual([
      { max: 20, windowMs: 1000 },
      { max: 100, windowMs: 120_000 },
    ]);
  });

  it('ignora valores vazios ou inválidos', () => {
    expect(parseRateLimitSpec(null)).toEqual([]);
    expect(parseRateLimitSpec('abc:1,0:5')).toEqual([]);
  });
});

describe('SlidingWindow', () => {
  it('libera até o máximo e depois manda esperar o fim da janela', () => {
    const w = new SlidingWindow([{ max: 2, windowMs: 1000 }]);
    expect(w.waitTime(0)).toBe(0);
    w.record(0);
    w.record(100);
    expect(w.waitTime(200)).toBe(800);
    expect(w.waitTime(1000)).toBe(0);
  });

  it('respeita o limite mais restritivo entre vários', () => {
    const w = new SlidingWindow([
      { max: 10, windowMs: 1000 },
      { max: 3, windowMs: 10_000 },
    ]);
    [0, 1, 2].forEach((t) => w.record(t));
    expect(w.waitTime(5)).toBe(9995);
  });
});

describe('RiotRateLimiter', () => {
  it('espera quando o host estoura o limite de aplicação', async () => {
    const clock = fakeClock();
    const limiter = new RiotRateLimiter([{ max: 2, windowMs: 1000 }], clock);
    await limiter.acquire('br1.api.riotgames.com', 'a');
    await limiter.acquire('br1.api.riotgames.com', 'b');
    await limiter.acquire('br1.api.riotgames.com', 'c');
    expect(clock.time()).toBe(1000);
  });

  it('cada região tem a sua cota de aplicação (a Riot limita por região, #105)', async () => {
    const clock = fakeClock();
    const limiter = new RiotRateLimiter([{ max: 1, windowMs: 1000 }], clock);
    await limiter.acquire('br1.api.riotgames.com', 'a');
    await limiter.acquire('euw1.api.riotgames.com', 'a');
    await limiter.acquire('europe.api.riotgames.com', 'a');
    expect(clock.time()).toBe(0);
    await limiter.acquire('br1.api.riotgames.com', 'a');
    expect(clock.time()).toBe(1000);
  });

  it('o limite de método de uma região não segura a outra', async () => {
    const clock = fakeClock();
    const limiter = new RiotRateLimiter([{ max: 100, windowMs: 1000 }], clock);
    const headers = new Headers({ 'x-method-rate-limit': '1:1' });
    limiter.updateFromHeaders('br1.api.riotgames.com', 'league', headers);
    limiter.updateFromHeaders('na1.api.riotgames.com', 'league', headers);
    await limiter.acquire('br1.api.riotgames.com', 'league');
    await limiter.acquire('na1.api.riotgames.com', 'league');
    expect(clock.time()).toBe(0);
    await limiter.acquire('br1.api.riotgames.com', 'league');
    expect(clock.time()).toBe(1000);
  });

  it('block pausa até o fim do Retry-After', async () => {
    const clock = fakeClock();
    const limiter = new RiotRateLimiter([{ max: 100, windowMs: 1000 }], clock);
    limiter.block('br1.api.riotgames.com', 'a', 'app', 3000);
    await limiter.acquire('br1.api.riotgames.com', 'a');
    expect(clock.time()).toBe(3000);
  });

  it('com prazo, desiste e lança 429 em vez de esperar (requisição de usuário)', async () => {
    const clock = fakeClock();
    const limiter = new RiotRateLimiter([{ max: 1, windowMs: 120_000 }], clock);
    await limiter.acquire('br1.api.riotgames.com', 'a', 2000);
    await expect(limiter.acquire('br1.api.riotgames.com', 'a', 2000)).rejects.toMatchObject({
      status: 429,
      retryable: true,
    });
    expect(clock.time()).toBe(0);
  });
});
