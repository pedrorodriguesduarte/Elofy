import cors from '@fastify/cors';
import helmet from '@fastify/helmet';
import rateLimit from '@fastify/rate-limit';
import Fastify from 'fastify';
import {
  serializerCompiler,
  validatorCompiler,
  type ZodTypeProvider,
} from 'fastify-type-provider-zod';
import { type BackendEnv } from './config/env';
import { noopCache } from './lib/cache';
import { type AppDeps } from './lib/deps';
import { championRoutes } from './modules/champions/routes';
import { draftRoutes } from './modules/draft/routes';
import { esportsRoutes } from './modules/esports/routes';
import { healthRoutes } from './modules/health/routes';
import { metaRoutes } from './modules/meta/routes';
import { staticRoutes } from './modules/static/routes';
import { summonerRoutes } from './modules/summoner/routes';
import { tierListRoutes } from './modules/tier-list/routes';
import { registerErrorHandler } from './plugins/errors';
import { registerSwagger } from './plugins/swagger';

const defaultDeps: AppDeps = { db: null, cache: noopCache, riotHttp: null };

export async function buildApp(env: BackendEnv, deps: AppDeps = defaultDeps) {
  const app = Fastify({
    logger: {
      level: env.LOG_LEVEL,
      redact: {
        paths: [
          'req.headers.authorization',
          'req.headers.cookie',
          'apiKey',
          'RIOT_API_KEY',
          'puuid',
          '*.puuid',
        ],
        censor: '[Redacted]',
      },
    },
    bodyLimit: env.BODY_LIMIT_BYTES,
    requestTimeout: 15_000,
    connectionTimeout: 10_000,
    trustProxy: env.NODE_ENV === 'production',
  }).withTypeProvider<ZodTypeProvider>();

  app.setValidatorCompiler(validatorCompiler);
  app.setSerializerCompiler(serializerCompiler);
  registerErrorHandler(app);

  // API só devolve JSON: CSP fechada. O /docs define a própria CSP (staticCSP).
  await app.register(helmet, {
    global: true,
    contentSecurityPolicy: { directives: { defaultSrc: ["'none'"], frameAncestors: ["'none'"] } },
    strictTransportSecurity: { maxAge: 31_536_000, includeSubDomains: true },
    referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
  });
  await app.register(cors, { origin: env.CORS_ORIGINS, methods: ['GET', 'HEAD', 'OPTIONS'] });
  await app.register(rateLimit, { max: env.RATE_LIMIT_PER_MINUTE, timeWindow: '1 minute' });

  const docs = env.ENABLE_DOCS ?? env.NODE_ENV !== 'production';
  if (docs) await registerSwagger(app);

  const ttl = env.CACHE_TTL_SECONDS;
  await app.register(healthRoutes(deps));
  await app.register(metaRoutes(deps, ttl, env.INGEST_STALE_MINUTES));
  await app.register(tierListRoutes(deps, ttl));
  await app.register(championRoutes(deps, ttl));
  await app.register(summonerRoutes(deps));
  await app.register(esportsRoutes(deps, ttl));
  await app.register(draftRoutes(deps, ttl));
  await app.register(staticRoutes(deps));

  return app;
}
