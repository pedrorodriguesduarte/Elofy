import { RiotApiError } from './errors';
import { assertAllowedRiotHost } from './hosts';
import {
  realClock,
  RiotRateLimiter,
  type Clock,
  type RateLimit,
  type RiotLimiter,
} from './rate-limiter';

export type RiotHttpOptions = {
  apiKey: string;
  appLimits: RateLimit[];
  fetchImpl?: typeof fetch;
  clock?: Clock;
  random?: () => number;
  maxRetries?: number;
  /** Espera máxima por vaga no limitador; sem isto, espera o quanto precisar (worker). */
  maxWaitMs?: number;
  timeoutMs?: number;
  onEvent?: (event: RiotHttpEvent) => void;
  /** Limitador compartilhado (ex.: RedisRiotRateLimiter). Sem ele, um em memória. */
  limiter?: RiotLimiter;
};

export type RiotHttpEvent =
  | {
      type: 'rate_limited';
      host: string;
      method: string;
      retryAfterMs: number;
      limitType: string | null;
    }
  | {
      type: 'retry';
      host: string;
      method: string;
      attempt: number;
      delayMs: number;
      reason: string;
    };

export type RiotRequest = {
  host: string;
  path: string;
  /** Chave estável do método (ex.: "match-v5.byId") para o limite de método. */
  method: string;
  query?: Record<string, string | number | undefined>;
};

export class RiotHttp {
  private readonly limiter: RiotLimiter;
  private readonly fetchImpl: typeof fetch;
  private readonly clock: Clock;
  private readonly random: () => number;
  private readonly maxRetries: number;
  private readonly timeoutMs: number;

  constructor(private readonly options: RiotHttpOptions) {
    if (!options.apiKey) throw new Error('RIOT_API_KEY ausente');
    this.clock = options.clock ?? realClock;
    this.limiter = options.limiter ?? new RiotRateLimiter(options.appLimits, this.clock);
    this.fetchImpl = options.fetchImpl ?? fetch;
    this.random = options.random ?? Math.random;
    this.maxRetries = options.maxRetries ?? 4;
    this.timeoutMs = options.timeoutMs ?? 10_000;
  }

  /** GET JSON. Retorna null em 404. Lança RiotApiError nos demais erros. */
  async get(req: RiotRequest): Promise<unknown> {
    assertAllowedRiotHost(req.host);
    const url = new URL(`https://${req.host}${req.path}`);
    for (const [k, v] of Object.entries(req.query ?? {})) {
      if (v !== undefined) url.searchParams.set(k, String(v));
    }

    for (let attempt = 0; ; attempt++) {
      await this.limiter.acquire(req.host, req.method, this.options.maxWaitMs);
      let response: Response;
      try {
        response = await this.fetchImpl(url, {
          headers: { 'X-Riot-Token': this.options.apiKey, Accept: 'application/json' },
          signal: AbortSignal.timeout(this.timeoutMs),
        });
      } catch (error) {
        if (attempt >= this.maxRetries) {
          throw new RiotApiError(`Falha de rede: ${(error as Error).message}`, 0, true);
        }
        await this.backoff(req, attempt, 'network');
        continue;
      }

      this.limiter.updateFromHeaders(req.host, req.method, response.headers);

      if (response.ok) return response.json();
      if (response.status === 404) return null;

      if (response.status === 429) {
        const limitType = response.headers.get('x-rate-limit-type');
        const retryAfterSec = Number(response.headers.get('retry-after'));
        // Sem Retry-After (429 de serviço): backoff exponencial.
        const retryAfterMs =
          Number.isFinite(retryAfterSec) && retryAfterSec > 0
            ? retryAfterSec * 1000
            : this.backoffDelay(attempt);
        this.limiter.block(
          req.host,
          req.method,
          limitType === 'method' ? 'method' : 'app',
          retryAfterMs,
        );
        this.options.onEvent?.({
          type: 'rate_limited',
          host: req.host,
          method: req.method,
          retryAfterMs,
          limitType,
        });
        if (attempt >= this.maxRetries) throw new RiotApiError('Rate limit persistente', 429, true);
        continue;
      }

      if (response.status >= 500) {
        if (attempt >= this.maxRetries)
          throw new RiotApiError(`HTTP ${response.status}`, response.status, true);
        await this.backoff(req, attempt, `http_${response.status}`);
        continue;
      }

      // 400/401/403 etc.: erro de uso ou chave inválida/expirada. Não repetir.
      throw new RiotApiError(`HTTP ${response.status} em ${req.method}`, response.status, false);
    }
  }

  private backoffDelay(attempt: number): number {
    const base = 500 * 2 ** attempt;
    return Math.min(30_000, base + Math.floor(this.random() * base));
  }

  private async backoff(req: RiotRequest, attempt: number, reason: string): Promise<void> {
    const delayMs = this.backoffDelay(attempt);
    this.options.onEvent?.({
      type: 'retry',
      host: req.host,
      method: req.method,
      attempt,
      delayMs,
      reason,
    });
    await this.clock.sleep(delayMs);
  }
}
