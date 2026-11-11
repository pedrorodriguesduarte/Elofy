import { champions, dataFreshness, esportsMatches, matches, patches } from '@elofy/db';
import {
  type AppLocale,
  comparePatchDesc,
  metaFiltersResponseSchema,
  overviewQuerySchema,
  overviewResponseSchema,
  statusResponseSchema,
} from '@elofy/shared';
import { asc, count, eq, max } from 'drizzle-orm';
import { type FastifyPluginAsyncZod } from 'fastify-type-provider-zod';
import { type AppDeps, requireDb } from '../../lib/deps';
import { loadCatalog } from '../stats/catalog';
import { allPartitions, pickPartition } from '../stats/partition';
import { getChampionStats } from '../stats/repository';
import { buildOverview, previousPatchOf } from './overview';
import { getMetaFilters } from './service';
import { isIngestStale } from './status';

export const metaRoutes =
  (deps: AppDeps, ttl: number, staleMinutes = 180): FastifyPluginAsyncZod =>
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

    app.get(
      '/v1/meta/overview',
      {
        schema: {
          tags: ['meta'],
          summary: 'Painel do meta: mais fortes, mais escolhidos, mais banidos, quem subiu e caiu',
          querystring: overviewQuerySchema,
          response: { 200: overviewResponseSchema },
        },
      },
      async (request) =>
        deps.cache.wrap(`meta:overview:${JSON.stringify(request.query)}`, ttl, async () => {
          const db = requireDb(deps);
          const q = request.query;
          const partitions = await allPartitions(db);
          const current = pickPartition(partitions, q);
          const empty = {
            partition: null,
            previousPatch: null,
            strongest: [],
            mostPicked: [],
            mostBanned: [],
            byRole: [],
            risers: [],
            fallers: [],
          };
          if (!current) return empty;
          const prevPatch = previousPatchOf(
            current.info.patch,
            partitions
              .filter(
                (p) =>
                  p.platform === current.info.platform &&
                  p.queue === current.info.queue &&
                  p.tier === current.info.tier,
              )
              .map((p) => p.patch),
          );
          const [rows, prevRows, catalog] = await Promise.all([
            getChampionStats(db, current.key),
            prevPatch
              ? getChampionStats(db, { ...current.key, patch: prevPatch })
              : Promise.resolve([]),
            loadCatalog(db, q.locale as AppLocale),
          ]);
          return {
            partition: current.info,
            previousPatch: prevPatch,
            ...buildOverview(rows, prevRows, (id) => catalog.champion(id)),
          };
        }),
    );

    app.get(
      '/v1/meta/status',
      {
        schema: {
          tags: ['meta'],
          summary: 'Situação dos dados: chave Riot, Data Dragon, partidas coletadas, calendário',
          response: { 200: statusResponseSchema },
        },
      },
      async () => {
        const db = requireDb(deps);
        const iso = (d: Date | string | null | undefined) => (d ? new Date(d).toISOString() : null);
        const [fresh, patchRow, champs, matchAgg, esportsAgg, perPlatform] = await Promise.all([
          db.select().from(dataFreshness),
          db.select({ patch: patches.patch }).from(patches).orderBy(asc(patches.position)).limit(1),
          db.select({ n: count() }).from(champions).where(eq(champions.locale, 'pt_BR')),
          db.select({ n: count(), last: max(matches.ingestedAt) }).from(matches),
          db.select({ n: count() }).from(esportsMatches),
          db
            .select({ platform: matches.platform, n: count(), last: max(matches.ingestedAt) })
            .from(matches)
            .groupBy(matches.platform),
        ]);
        const byKey = new Map(fresh.map((f) => [f.key, f]));
        const ddragon = byKey.get('ddragon:version')?.label ?? null;
        // Chave gravada pelo worker: stats:{plataforma}:{fila}:{elo}:{patch}.
        const stats = fresh.filter((f) => f.key.startsWith('stats:'));
        const aggregations = stats.map((f) => f.updatedAt.getTime());
        const byPatch = new Map<string, number>();
        for (const f of stats) {
          const patch = f.key.split(':').at(-1) ?? '';
          byPatch.set(patch, Math.max(byPatch.get(patch) ?? 0, f.updatedAt.getTime()));
        }
        const champCount = ddragon
          ? (await db
              .select({ n: count() })
              .from(champions)
              .where(eq(champions.version, ddragon))
              .then((r) => r[0]?.n ?? 0)) / 3
          : (champs[0]?.n ?? 0);
        return {
          riotKeyConfigured: deps.riotHttp !== null,
          ddragonVersion: ddragon,
          currentPatch: patchRow[0]?.patch ?? null,
          champions: Math.round(champCount),
          matches: matchAgg[0]?.n ?? 0,
          lastMatchAt: iso(matchAgg[0]?.last),
          ingestStale: isIngestStale(
            matchAgg[0]?.last ? new Date(matchAgg[0].last) : null,
            new Date(),
            staleMinutes,
            deps.riotHttp !== null,
          ),
          byPlatform: perPlatform
            .map((r) => ({ platform: r.platform, matches: r.n, lastMatchAt: iso(r.last) }))
            .sort((a, b) => b.matches - a.matches),
          lastAggregationAt: aggregations.length
            ? new Date(Math.max(...aggregations)).toISOString()
            : null,
          aggregationsByPatch: [...byPatch]
            .sort(([a], [b]) => comparePatchDesc(a, b))
            .map(([patch, at]) => ({ patch, updatedAt: new Date(at).toISOString() })),
          esportsMatches: esportsAgg[0]?.n ?? 0,
          esportsSyncedAt: iso(byKey.get('esports:sync')?.updatedAt),
        };
      },
    );
  };
