import { parseRateLimitSpec, RiotHttp } from '@elofy/riot-client';
import { type BackendEnv } from '../config/env';

/** A API usa a Riot só sob demanda (busca de invocador). Sem chave → null (rota responde 503). */
export function createRiotHttpFromEnv(env: BackendEnv): RiotHttp | null {
  if (!env.RIOT_API_KEY) return null;
  return new RiotHttp({
    apiKey: env.RIOT_API_KEY,
    appLimits: parseRateLimitSpec(env.RIOT_APP_RATE_LIMIT),
    // Requisição do usuário: não segurar a resposta por muito tempo.
    maxRetries: 1,
    timeoutMs: 8_000,
  });
}
