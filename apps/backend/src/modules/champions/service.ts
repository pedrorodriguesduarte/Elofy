import { type z } from 'zod';
import { type Database } from '@elofy/db';
import {
  type AppLocale,
  type ChampionDetails,
  type championQuerySchema,
  DDRAGON_BASE_URL,
  DDRAGON_LOCALE,
  withoutChromas,
  type ChampionResponse,
  gradeTierList,
  type Role,
  roleSchema,
} from '@elofy/shared';
import { notFound } from '../../lib/errors';
import { loadCatalog } from '../stats/catalog';
import { allPartitions, pickPartition, pickPartitionForChampion } from '../stats/partition';
import {
  getBuildOptions,
  getChampionByTier,
  getChampionDetails,
  getChampionPartitions,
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
  const details = await loadDetails(db, catalog, q.locale as AppLocale, champion.id, champion.slug);

  const partitions = await allPartitions(db);
  // Modo automático (sem elo ou sem patch): usa a partição mais recente em que ESTE campeão
  // tem jogos. Sem nenhuma, cai na partição geral e a resposta vem sem amostra do campeão.
  const auto = !q.tier || !q.patch;
  const partition =
    (auto
      ? pickPartitionForChampion(partitions, await getChampionPartitions(db, champion.id), q)
      : null) ?? pickPartition(partitions, q);
  const empty: ChampionResponse = {
    partition: partition?.info ?? null,
    champion,
    details,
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
    details,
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

async function loadDetails(
  db: Database,
  catalog: Awaited<ReturnType<typeof loadCatalog>>,
  locale: AppLocale,
  championId: number,
  slug: string,
): Promise<ChampionDetails | null> {
  if (!catalog.version) return null;
  const row = await getChampionDetails(db, catalog.version, DDRAGON_LOCALE[locale], championId);
  if (!row) return null;
  const art = (kind: 'splash' | 'loading' | 'centered', num: number) =>
    `${DDRAGON_BASE_URL}/cdn/img/champion/${kind}/${slug}_${num}.jpg`;
  return {
    lore: row.lore,
    partype: row.partype,
    splash: art('splash', 0),
    centered: art('centered', 0),
    abilities: row.abilities.map((a) => ({ ...a, image: `${DDRAGON_BASE_URL}${a.image}` })),
    skins: withoutChromas(row.skins).map((s) => ({
      ...s,
      splash: art('splash', s.num),
      loading: art('loading', s.num),
    })),
    allyTips: row.allyTips,
    enemyTips: row.enemyTips,
    info: catalog.info(championId),
  };
}
