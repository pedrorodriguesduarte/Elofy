import { ALL_TIERS_PARTITION } from '@elofy/shared';
import {
  buildOptionStats,
  championDetails,
  championPositions,
  champions,
  championStats,
  type Database,
  dataFreshness,
  matchupStats,
  staticAssets,
} from '@elofy/db';
import { and, desc, eq, inArray, max, ne, sql } from 'drizzle-orm';

export type PartitionKey = { patch: string; platform: string; queueId: number; tier: string };

export async function listPartitions(db: Database) {
  return db
    .select({
      patch: championStats.patch,
      platform: championStats.platform,
      queueId: championStats.queueId,
      tier: championStats.tier,
      totalMatches: max(championStats.totalMatches),
      computedAt: max(championStats.computedAt),
    })
    .from(championStats)
    .groupBy(
      championStats.patch,
      championStats.platform,
      championStats.queueId,
      championStats.tier,
    );
}

export async function getDdragonVersion(db: Database): Promise<string | null> {
  const rows = await db
    .select({ label: dataFreshness.label })
    .from(dataFreshness)
    .where(eq(dataFreshness.key, 'ddragon:version'))
    .limit(1);
  return rows[0]?.label ?? null;
}

export async function getChampions(db: Database, version: string, locale: string) {
  return db
    .select()
    .from(champions)
    .where(and(eq(champions.version, version), eq(champions.locale, locale)));
}

export async function getAssets(db: Database, version: string, locale: string) {
  return db
    .select()
    .from(staticAssets)
    .where(and(eq(staticAssets.version, version), eq(staticAssets.locale, locale)));
}

const partitionWhere = <
  T extends typeof championStats | typeof buildOptionStats | typeof matchupStats,
>(
  table: T,
  p: PartitionKey,
) =>
  and(
    eq(table.patch, p.patch),
    eq(table.platform, p.platform),
    eq(table.queueId, p.queueId),
    eq(table.tier, p.tier),
  );

export async function getChampionStats(
  db: Database,
  p: PartitionKey,
  role?: string,
  championId?: number,
) {
  return db
    .select()
    .from(championStats)
    .where(
      and(
        partitionWhere(championStats, p),
        role ? eq(championStats.role, role) : undefined,
        championId !== undefined ? eq(championStats.championId, championId) : undefined,
      ),
    )
    .orderBy(desc(championStats.games));
}

/** Em quais partições (e funções) o campeão tem jogos. Usado no modo automático. */
export async function getChampionPartitions(db: Database, championId: number) {
  return db
    .select({
      patch: championStats.patch,
      platform: championStats.platform,
      queueId: championStats.queueId,
      tier: championStats.tier,
      role: championStats.role,
      games: championStats.games,
    })
    .from(championStats)
    .where(eq(championStats.championId, championId));
}

export async function getBuildOptions(
  db: Database,
  p: PartitionKey,
  role: string,
  championId: number,
) {
  return db
    .select()
    .from(buildOptionStats)
    .where(
      and(
        partitionWhere(buildOptionStats, p),
        eq(buildOptionStats.role, role),
        eq(buildOptionStats.championId, championId),
      ),
    )
    .orderBy(desc(buildOptionStats.games));
}

export async function getMatchups(db: Database, p: PartitionKey, role: string, championId: number) {
  return db
    .select()
    .from(matchupStats)
    .where(
      and(
        partitionWhere(matchupStats, p),
        eq(matchupStats.role, role),
        eq(matchupStats.championId, championId),
      ),
    )
    .orderBy(desc(matchupStats.games));
}

/** Mesmo campeão/função em todos os elos do patch (comparação entre elos). */
export async function getChampionByTier(
  db: Database,
  p: Omit<PartitionKey, 'tier'>,
  role: string,
  championId: number,
) {
  return db
    .select()
    .from(championStats)
    .where(
      and(
        eq(championStats.patch, p.patch),
        eq(championStats.platform, p.platform),
        eq(championStats.queueId, p.queueId),
        eq(championStats.role, role),
        eq(championStats.championId, championId),
        // O gráfico compara elos: a partição "todos os elos" não entra (issue #80).
        ne(championStats.tier, ALL_TIERS_PARTITION),
      ),
    );
}

export async function pingDatabase(db: Database): Promise<boolean> {
  return db.execute(sql`select 1`).then(
    () => true,
    () => false,
  );
}

export async function getAbilityTexts(
  db: Database,
  version: string,
  locale: string,
  championIds: number[],
) {
  if (championIds.length === 0) return [];
  return db
    .select({
      championId: championDetails.championId,
      abilities: championDetails.abilities,
    })
    .from(championDetails)
    .where(
      and(
        eq(championDetails.version, version),
        eq(championDetails.locale, locale),
        inArray(championDetails.championId, championIds),
      ),
    );
}

export async function getChampionDetails(
  db: Database,
  version: string,
  locale: string,
  championId: number,
) {
  const rows = await db
    .select()
    .from(championDetails)
    .where(
      and(
        eq(championDetails.version, version),
        eq(championDetails.locale, locale),
        eq(championDetails.championId, championId),
      ),
    )
    .limit(1);
  return rows[0] ?? null;
}

/**
 * Rotas reais de cada campeão: teamPosition nas partidas coletadas dos últimos 60 dias.
 * Uma rota entra se tiver pelo menos 10% dos jogos do campeão (e 2 jogos).
 */
export async function getChampionRoles(
  db: Database,
): Promise<{ roles: Map<number, string[]>; sample: number }> {
  const rows = await db.execute<{ champion_id: number; role: string; n: number }>(sql`
    select pa.champion_id, pa.role, count(*)::int as n
    from participants pa
    join matches m on m.match_id = pa.match_id
    where m.is_remake = false
      and pa.role is not null
      and m.game_started_at > now() - interval '60 days'
    group by 1, 2
  `);
  const byChamp = new Map<number, { role: string; n: number }[]>();
  let sample = 0;
  for (const r of rows) {
    sample += r.n;
    byChamp.set(r.champion_id, [...(byChamp.get(r.champion_id) ?? []), { role: r.role, n: r.n }]);
  }
  const roles = new Map<number, string[]>();
  for (const [id, list] of byChamp) {
    const total = list.reduce((s, x) => s + x.n, 0);
    roles.set(
      id,
      list
        .filter((x) => x.n >= 2 && x.n / total >= 0.1)
        .sort((a, b) => b.n - a.n)
        .map((x) => x.role),
    );
  }
  return { roles, sample };
}

export async function getCommunityPositions(db: Database): Promise<Map<number, string[]>> {
  const rows = await db.select().from(championPositions);
  return new Map(rows.map((r) => [r.championId, r.positions]));
}
