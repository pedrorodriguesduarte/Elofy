import {
  type AppLocale,
  matchDetailQuerySchema,
  matchDetailSchema,
  summonerQuerySchema,
  summonerResponseSchema,
} from '@elofy/shared';
import { type FastifyPluginAsyncZod } from 'fastify-type-provider-zod';
import { z } from 'zod';
import { type AppDeps } from '../../lib/deps';
import { getMatchDetail, getSummoner } from './service';

const matchParamsSchema = z.object({
  matchId: z.string().regex(/^[A-Z0-9]{2,6}_\d{1,20}$/, 'partida inválida'),
});

/** TTL curto: o histórico muda a cada partida. */
const SUMMONER_TTL = 120;

export const summonerRoutes =
  (deps: AppDeps): FastifyPluginAsyncZod =>
  async (app) => {
    app.get(
      '/v1/summoner',
      {
        schema: {
          tags: ['summoner'],
          summary: 'Busca por Riot ID: perfil, ranques, histórico, médias e gap para o próximo elo',
          querystring: summonerQuerySchema,
          response: { 200: summonerResponseSchema },
        },
        // Cada busca custa várias chamadas à Riot: limite mais rígido por IP.
        config: { rateLimit: { max: 20, timeWindow: '1 minute' } },
      },
      async (request) => {
        const q = request.query;
        const key = `summoner:${q.platform}:${q.riotId.gameName.toLowerCase()}#${q.riotId.tagLine.toLowerCase()}:${q.start}:${q.count}:${q.locale}`;
        return deps.cache.wrap(key, SUMMONER_TTL, () =>
          getSummoner(deps, {
            platform: q.platform,
            riotId: q.riotId,
            count: q.count,
            start: q.start,
            locale: q.locale as AppLocale,
          }),
        );
      },
    );

    app.get(
      '/v1/matches/:matchId',
      {
        schema: {
          tags: ['summoner'],
          summary: 'Detalhe de uma partida: os dois times, farm, dano e itens',
          params: matchParamsSchema,
          querystring: matchDetailQuerySchema,
          response: { 200: matchDetailSchema },
        },
        config: { rateLimit: { max: 30, timeWindow: '1 minute' } },
      },
      async (request) => {
        const q = request.query;
        return getMatchDetail(deps, {
          platform: q.platform,
          matchId: request.params.matchId,
          riotId: q.riotId,
          locale: q.locale as AppLocale,
        });
      },
    );
  };
