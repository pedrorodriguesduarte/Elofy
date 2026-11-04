import { tierListQuerySchema, tierListResponseSchema } from '@elofy/shared';
import { type FastifyPluginAsyncZod } from 'fastify-type-provider-zod';
import { type AppDeps, requireDb } from '../../lib/deps';
import { getTierList } from './service';

export const tierListRoutes =
  (deps: AppDeps, ttl: number): FastifyPluginAsyncZod =>
  async (app) => {
    app.get(
      '/v1/tier-list',
      {
        schema: {
          tags: ['stats'],
          summary: 'Tier list por plataforma, fila, elo, função e patch',
          querystring: tierListQuerySchema,
          response: { 200: tierListResponseSchema },
        },
      },
      async (request) =>
        deps.cache.wrap(`tier-list:${JSON.stringify(request.query)}`, ttl, () =>
          getTierList(requireDb(deps), request.query),
        ),
    );
  };
