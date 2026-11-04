import { type z } from 'zod';
import { type Database } from '@elofy/db';
import {
  type AppLocale,
  type championQuerySchema,
  type ChampionResponse,
  gradeTierList,
  type Role,
  roleSchema,
} from '@elofy/shared';
import { notFound } from '../../lib/errors';
import { loadCatalog } from '../stats/catalog';
import { allPartitions, pickPartition } from '../stats/partition';
import {
  getBuildOptions,
  getChampionByTier,
  getChampionStats,
  getMatchups,
} from '../stats/repository';
import { groupBuilds, toStat } from './builds';

type Query = z.infer<typeof championQuerySchema>;

const EMPTY_BUILDS = groupBuilds([], {} as never);

export async function getChampion(db: Database, slug: string, q: Query): Promise<ChampionResponse> {
  const catalog = await loadCatalog(db, q.locale as AppLocale);
  const entry = catalog.championBySlug(slug);
  if (!entry) throw notFound(`Campeão não encontrado: ${slug}`);
  const champion = { ...entry };

  const partition = pickPartition(await allPartitions(db), q);
  const empty: ChampionResponse = {
    partition: partition?.info ?? null,
    champion,
    role: q.role ?? null,
    roles: [],
    summary: null,
    builds: EMPTY_BUILDS,
    matchups: [],
    byTier: [],
  };
  if (!partition) return empty;

  const allRoles = await getChampionStats(db, partition.key, undefined, champion.id);
  const roles = allRoles
    .filter((r) => roleSchema.safeParse(r.role).success)
    .map((r) => ({ role: r.role as Role, games: r.games, pickRate: r.pickRate }));
  // Função padrão = a mais jogada.
  const role = q.role ?? roles[0]?.role ?? null;
  const own = allRoles.find((r) => r.role === role);
  if (!role || !own) return { ...empty, roles, role };

  const [roleRows, options, matchupRows, tierRows] = await Promise.all([
    getChampionStats(db, partition.key, role),
    getBuildOptions(db, partition.key, role, champion.id),
    getMatchups(db, partition.key, role, champion.id),
    getChampionByTier(db, partition.key, role, champion.id),
  ]);

  const grade =
    gradeTierList(
      roleRows.map((r) => ({
        key: String(r.championId),
        winRateLow: r.winRateLow,
        games: r.games,
        pickRate: r.pickRate,
      })),
    ).get(String(champion.id)) ?? '?';

  return {
    partition: partition.info,
    champion,
    role,
    roles,
    summary: { stats: toStat(own), pickRate: own.pickRate, banRate: own.banRate, grade },
    builds: groupBuilds(options, catalog),
    matchups: matchupRows.slice(0, 40).map((m) => {
      const o = catalog.champion(m.opponentChampionId);
      return {
        opponent: { id: o.id, slug: o.slug, name: o.name, image: o.image },
        stats: toStat(m),
      };
    }),
    byTier: tierRows.map((t) => ({
      tier: t.tier,
      stats: toStat(t),
      pickRate: t.pickRate,
      totalMatches: t.totalMatches,
    })),
  };
}
