import { metaFiltersResponseSchema } from '@elofy/shared';
import { type FastifyPluginAsyncZod } from 'fastify-type-provider-zod';
import { type AppDeps, requireDb } from '../../lib/deps';
import { getMetaFilters } from './service';

export const metaRoutes =
  (deps: AppDeps, ttl: number): FastifyPluginAsyncZod =>
  async (app) => {
    app.get(
      '/v1/meta/filters',
      {
        schema: {
          tags: ['meta'],
          summary: 'Partições com dados (plataforma, fila, elo, patch) e data de atualização',
          response: { 200: metaFiltersResponseSchema },
        },
      },
      async () => deps.cache.wrap('meta:filters', ttl, () => getMetaFilters(requireDb(deps))),
    );
  };
