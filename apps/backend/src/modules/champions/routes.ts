import {
  type AppLocale,
  championListQuerySchema,
  championListResponseSchema,
  championQuerySchema,
  championResponseSchema,
} from '@elofy/shared';
import { type FastifyPluginAsyncZod } from 'fastify-type-provider-zod';
import { z } from 'zod';
import { type AppDeps, requireDb } from '../../lib/deps';
import { loadCatalog } from '../stats/catalog';
import { getChampion } from './service';

const paramsSchema = z.object({ slug: z.string().regex(/^[A-Za-z0-9]{1,40}$/, 'slug inválido') });

export const championRoutes =
  (deps: AppDeps, ttl: number): FastifyPluginAsyncZod =>
  async (app) => {
    app.get(
      '/v1/champions',
      {
        schema: {
          tags: ['stats'],
          summary: 'Lista de campeões (Data Dragon) no idioma pedido',
          querystring: championListQuerySchema,
          response: { 200: championListResponseSchema },
        },
      },
      async (request) => {
        const catalog = await loadCatalog(requireDb(deps), request.query.locale as AppLocale);
        return {
          ddragonVersion: catalog.version,
          champions: catalog
            .allChampions()
            .map(({ id, slug, name, image, tags }) => ({ id, slug, name, image, tags })),
        };
      },
    );

    app.get(
      '/v1/champions/:slug',
      {
        schema: {
          tags: ['stats'],
          summary: 'Campeão: resumo, builds, runas, matchups e comparação entre elos',
          params: paramsSchema,
          querystring: championQuerySchema,
          response: { 200: championResponseSchema },
        },
      },
      async (request) =>
        deps.cache.wrap(
          `champion:${request.params.slug.toLowerCase()}:${JSON.stringify(request.query)}`,
          ttl,
          () => getChampion(requireDb(deps), request.params.slug, request.query),
        ),
    );
  };
