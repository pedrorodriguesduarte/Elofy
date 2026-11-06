import {
  type AppLocale,
  type Role,
  roleSchema,
  championListQuerySchema,
  championListResponseSchema,
  championQuerySchema,
  championResponseSchema,
  proGamesQuerySchema,
  proGamesResponseSchema,
} from '@elofy/shared';
import { type FastifyPluginAsyncZod } from 'fastify-type-provider-zod';
import { z } from 'zod';
import { type AppDeps, requireDb } from '../../lib/deps';
import { loadCatalog } from '../stats/catalog';
import { getChampionRoles, getCommunityPositions } from '../stats/repository';
import { getProGames } from './pro';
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
        const db = requireDb(deps);
        const [catalog, roles] = await Promise.all([
          loadCatalog(db, request.query.locale as AppLocale),
          deps.cache.wrap('champion-roles', 600, async () => {
            const [fromMatches, community] = await Promise.all([
              getChampionRoles(db),
              getCommunityPositions(db),
            ]);
            // Partidas reais da Riot têm prioridade; a fonte comunitária cobre quem não tem partidas.
            const merged: Record<number, string[]> = Object.fromEntries(community);
            for (const [id, list] of fromMatches.roles) if (list.length) merged[id] = list;
            const source =
              fromMatches.sample > 0 ? 'matches' : community.size > 0 ? 'community' : 'none';
            return { sample: fromMatches.sample, source, roles: merged };
          }),
        ]);
        return {
          ddragonVersion: catalog.version,
          rolesSample: roles.sample,
          rolesSource: roles.source as 'matches' | 'community' | 'none',
          champions: catalog.allChampions().map(({ id, slug, name, image, tags }) => ({
            id,
            slug,
            name,
            image,
            tags,
            roles: (roles.roles[id] ?? []).filter(
              (r): r is Role => roleSchema.safeParse(r).success,
            ),
          })),
        };
      },
    );

    app.get(
      '/v1/champions/:slug/pro-games',
      {
        schema: {
          tags: ['esports'],
          summary: 'Jogos públicos recentes de profissionais com este campeão',
          params: paramsSchema,
          querystring: proGamesQuerySchema,
          response: { 200: proGamesResponseSchema },
        },
      },
      async (request) =>
        deps.cache.wrap(
          `pro:${request.params.slug.toLowerCase()}:${JSON.stringify(request.query)}`,
          Math.min(ttl, 300),
          () =>
            getProGames(
              requireDb(deps),
              request.params.slug,
              request.query.locale as AppLocale,
              request.query.role as Role | undefined,
            ),
        ),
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
