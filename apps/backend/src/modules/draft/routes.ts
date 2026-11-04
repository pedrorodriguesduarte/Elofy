import { draftQuerySchema, draftResponseSchema } from '@elofy/shared';
import { type FastifyPluginAsyncZod } from 'fastify-type-provider-zod';
import { type AppDeps, requireDb } from '../../lib/deps';
import { getDraft } from './service';

export const draftRoutes =
  (deps: AppDeps, ttl: number): FastifyPluginAsyncZod =>
  async (app) => {
    app.get(
      '/v1/draft',
      {
        schema: {
          tags: ['stats'],
          summary: 'Build adaptativa: itens do campeão reordenados pelo draft inimigo',
          querystring: draftQuerySchema,
          response: { 200: draftResponseSchema },
        },
      },
      async (request) =>
        deps.cache.wrap(`draft:${JSON.stringify(request.query)}`, ttl, () =>
          getDraft(requireDb(deps), request.query),
        ),
    );
  };
