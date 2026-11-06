export type RateLimit = { max: number; windowMs: number };

export type Clock = {
  now: () => number;
  sleep: (ms: number) => Promise<void>;
};

export const realClock: Clock = {
  now: () => Date.now(),
  sleep: (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
};

/**
 * Converte "20:1,100:120" (formato max:segundos) em limites.
 * TODO(riot-doc): os headers X-App-Rate-Limit / X-Method-Rate-Limit não aparecem na página
 * pública do portal; quando ausentes, valem só os limites configurados por env.
 */
export function parseRateLimitSpec(spec: string | null | undefined): RateLimit[] {
  if (!spec) return [];
  return spec
    .split(',')
    .map((part) => part.trim().split(':'))
    .map(([max, seconds]) => ({ max: Number(max), windowMs: Number(seconds) * 1000 }))
    .filter((l) => Number.isInteger(l.max) && l.max > 0 && l.windowMs > 0);
}

/** Janela deslizante com vários limites simultâneos (ex.: 20/1s e 100/120s). */
export class SlidingWindow {
  private stamps: number[] = [];
  private blockedUntil = 0;

  constructor(private limits: RateLimit[]) {}

  setLimits(limits: RateLimit[]): void {
    if (limits.length > 0) this.limits = limits;
  }

  blockUntil(timestamp: number): void {
    this.blockedUntil = Math.max(this.blockedUntil, timestamp);
  }

  /** Milissegundos até poder fazer mais uma chamada (0 = livre). */
  waitTime(now: number): number {
    const longest = Math.max(0, ...this.limits.map((l) => l.windowMs));
    this.stamps = this.stamps.filter((t) => now - t < longest);
    let wait = Math.max(0, this.blockedUntil - now);
    for (const limit of this.limits) {
      const inWindow = this.stamps.filter((t) => now - t < limit.windowMs);
      if (inWindow.length >= limit.max) {
        const oldest = inWindow[inWindow.length - limit.max] ?? now;
        wait = Math.max(wait, oldest + limit.windowMs - now);
      }
    }
    return wait;
  }

  record(now: number): void {
    this.stamps.push(now);
  }
}

/** O que o RiotHttp precisa de um limitador (em memória ou no Redis). */
export interface RiotLimiter {
  acquire(host: string, method: string): Promise<void>;
  updateFromHeaders(host: string, method: string, headers: Headers): void;
  block(host: string, method: string, scope: 'app' | 'method', ms: number): void;
}

/**
 * Limitador por host de roteamento (limite de aplicação) e por host + método (limite de método).
 * Em memória: vale para um processo. Para várias réplicas, use o RedisRiotRateLimiter.
 */
export class RiotRateLimiter implements RiotLimiter {
  private readonly app = new Map<string, SlidingWindow>();
  private readonly method = new Map<string, SlidingWindow>();

  constructor(
    private readonly appLimits: RateLimit[],
    private readonly clock: Clock = realClock,
  ) {}

  private appWindow(host: string): SlidingWindow {
    let w = this.app.get(host);
    if (!w) {
      w = new SlidingWindow(this.appLimits);
      this.app.set(host, w);
    }
    return w;
  }

  private methodWindow(host: string, method: string): SlidingWindow {
    const key = `${host}|${method}`;
    let w = this.method.get(key);
    if (!w) {
      w = new SlidingWindow([]);
      this.method.set(key, w);
    }
    return w;
  }

  async acquire(host: string, method: string): Promise<void> {
    const app = this.appWindow(host);
    const m = this.methodWindow(host, method);
    for (;;) {
      const now = this.clock.now();
      const wait = Math.max(app.waitTime(now), m.waitTime(now));
      if (wait <= 0) {
        app.record(now);
        m.record(now);
        return;
      }
      await this.clock.sleep(wait);
    }
  }

  updateFromHeaders(host: string, method: string, headers: Headers): void {
    this.appWindow(host).setLimits(parseRateLimitSpec(headers.get('x-app-rate-limit')));
    this.methodWindow(host, method).setLimits(
      parseRateLimitSpec(headers.get('x-method-rate-limit')),
    );
  }

  /** Respeita Retry-After: pausa o escopo indicado (método) ou o host inteiro. */
  block(host: string, method: string, scope: 'app' | 'method', ms: number): void {
    const until = this.clock.now() + ms;
    if (scope === 'method') this.methodWindow(host, method).blockUntil(until);
    else this.appWindow(host).blockUntil(until);
  }
}
