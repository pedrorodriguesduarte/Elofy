import {
  limitTimeout,
  parseRateLimitSpec,
  realClock,
  type Clock,
  type RateLimit,
} from './rate-limiter';

/** O mínimo do cliente Redis que o limitador usa (o `eval` do ioredis tem essa forma). */
export type RedisEval = {
  eval: (script: string, numKeys: number, ...args: (string | number)[]) => Promise<unknown>;
};

/**
 * Janela deslizante atômica, com vários limites (ex.: 20/1s e 100/120s) e bloqueios de Retry-After.
 * KEYS[1..2]: bloqueio do app e do método (valor = timestamp até quando vale).
 * KEYS[3..]: um sorted set por limite (score = momento da chamada).
 * ARGV: agora, id da chamada, quantidade de limites, e então max e janela (ms) de cada um.
 * Devolve 0 e registra a chamada quando há vaga; senão devolve quantos ms esperar, sem registrar.
 */
const ACQUIRE = `
local now = tonumber(ARGV[1])
local member = ARGV[2]
local n = tonumber(ARGV[3])
local wait = 0
for i = 1, 2 do
  local blocked = tonumber(redis.call('GET', KEYS[i]) or '0')
  if blocked - now > wait then wait = blocked - now end
end
for i = 1, n do
  local key = KEYS[2 + i]
  local max = tonumber(ARGV[2 + 2 * i])
  local win = tonumber(ARGV[3 + 2 * i])
  redis.call('ZREMRANGEBYSCORE', key, '-inf', now - win)
  local count = redis.call('ZCARD', key)
  if count >= max then
    local oldest = redis.call('ZRANGE', key, count - max, count - max, 'WITHSCORES')
    local w = tonumber(oldest[2]) + win - now
    if w > wait then wait = w end
  end
end
if wait > 0 then return wait end
for i = 1, n do
  local key = KEYS[2 + i]
  local win = tonumber(ARGV[3 + 2 * i])
  redis.call('ZADD', key, now, member)
  redis.call('PEXPIRE', key, win)
end
return 0
`;

const BLOCK = `
local current = tonumber(redis.call('GET', KEYS[1]) or '0')
local untilTs = tonumber(ARGV[1])
if untilTs > current then
  redis.call('SET', KEYS[1], untilTs, 'PX', tonumber(ARGV[2]))
end
return 0
`;

/**
 * Limitador da Riot compartilhado entre processos (réplicas do worker e a API).
 * Mesma regra do RiotRateLimiter em memória, com o estado no Redis.
 * Os limites lidos dos headers ficam no processo: cada um recebe os headers nas próprias respostas.
 */
export class RedisRiotRateLimiter {
  private readonly appLimits = new Map<string, RateLimit[]>();
  private readonly methodLimits = new Map<string, RateLimit[]>();
  private seq = 0;

  constructor(
    private readonly redis: RedisEval,
    private readonly defaultAppLimits: RateLimit[],
    private readonly clock: Clock = realClock,
    private readonly prefix = 'elofy:riot:rl',
  ) {}

  private key(host: string, ...parts: (string | number)[]): string {
    return [this.prefix, host, ...parts].join(':');
  }

  async acquire(host: string, method: string, maxWaitMs?: number): Promise<void> {
    const deadline = maxWaitMs === undefined ? Infinity : this.clock.now() + maxWaitMs;
    const methodLimits = this.methodLimits.get(`${host}|${method}`) ?? [];
    const limits = [
      ...(this.appLimits.get(host) ?? this.defaultAppLimits).map((l) => ({
        key: this.key(host, 'app', l.windowMs),
        ...l,
      })),
      ...methodLimits.map((l) => ({ key: this.key(host, 'm', method, l.windowMs), ...l })),
    ];
    const keys = [
      this.key(host, 'block', 'app'),
      this.key(host, 'block', 'm', method),
      ...limits.map((l) => l.key),
    ];
    for (;;) {
      const now = this.clock.now();
      const member = `${now}-${process.pid}-${++this.seq}-${Math.random().toString(36).slice(2, 8)}`;
      const args = [now, member, limits.length, ...limits.flatMap((l) => [l.max, l.windowMs])];
      const wait = Number(await this.redis.eval(ACQUIRE, keys.length, ...keys, ...args));
      if (!(wait > 0)) return;
      if (now + wait > deadline) throw limitTimeout(wait);
      await this.clock.sleep(wait);
    }
  }

  updateFromHeaders(host: string, method: string, headers: Headers): void {
    const app = parseRateLimitSpec(headers.get('x-app-rate-limit'));
    if (app.length > 0) this.appLimits.set(host, app);
    const m = parseRateLimitSpec(headers.get('x-method-rate-limit'));
    if (m.length > 0) this.methodLimits.set(`${host}|${method}`, m);
  }

  /** Respeita Retry-After para todos os processos. Erro do Redis aqui não derruba a chamada. */
  block(host: string, method: string, scope: 'app' | 'method', ms: number): void {
    const key =
      scope === 'method' ? this.key(host, 'block', 'm', method) : this.key(host, 'block', 'app');
    void this.redis.eval(BLOCK, 1, key, this.clock.now() + ms, Math.max(1, ms)).catch(() => {});
  }
}
