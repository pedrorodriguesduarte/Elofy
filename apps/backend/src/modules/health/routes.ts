import { healthResponseSchema, readyResponseSchema } from '@elofy/shared';
import { type FastifyPluginAsyncZod } from 'fastify-type-provider-zod';
import { type AppDeps } from '../../lib/deps';
import { pingDatabase } from '../stats/repository';

export const healthRoutes =
  (deps: AppDeps): FastifyPluginAsyncZod =>
  async (app) => {
    app.get(
      '/health',
      {
        schema: { tags: ['ops'], response: { 200: healthResponseSchema } },
        config: { rateLimit: false },
      },
      async () => ({
        status: 'ok' as const,
        service: 'elofy-backend',
        timestamp: new Date().toISOString(),
      }),
    );

    app.get(
      '/ready',
      {
        schema: { tags: ['ops'], response: { 200: readyResponseSchema, 503: readyResponseSchema } },
        config: { rateLimit: false },
      },
      async (_request, reply) => {
        const checks: Record<string, boolean> = { process: true };
        if (deps.db) checks.database = await pingDatabase(deps.db);
        if (deps.pingRedis) checks.redis = await deps.pingRedis().catch(() => false);
        const ok = Object.values(checks).every(Boolean);
        reply.status(ok ? 200 : 503);
        return {
          status: ok ? ('ready' as const) : ('not_ready' as const),
          service: 'elofy-backend',
          checks,
          timestamp: new Date().toISOString(),
        };
      },
    );
  };
