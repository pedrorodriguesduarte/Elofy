import {
  parseRateLimitSpec,
  type RedisEval,
  RedisRiotRateLimiter,
  RiotHttp,
} from '@elofy/riot-client';
import { type BackendEnv } from '../config/env';

/** A API usa a Riot só sob demanda (busca de invocador). Sem chave → null (rota responde 503). */
export function createRiotHttpFromEnv(env: BackendEnv, redis?: RedisEval | null): RiotHttp | null {
  if (!env.RIOT_API_KEY) return null;
  const appLimits = parseRateLimitSpec(env.RIOT_APP_RATE_LIMIT);
  return new RiotHttp({
    apiKey: env.RIOT_API_KEY,
    appLimits,
    // Com Redis, a API divide a cota única da chave com o worker (vale para todas as regiões).
    ...(redis ? { limiter: new RedisRiotRateLimiter(redis, appLimits) } : {}),
    // Requisição do usuário: não segurar a resposta por muito tempo.
    maxRetries: 1,
    // Busca de pessoa: se a cota estiver tomada pela coleta, responde "limite" em 2 s, sem travar.
    maxWaitMs: 2_000,
    timeoutMs: 8_000,
  });
}
