import { type Database, dataFreshness, matches } from '@elofy/db';
import { gte, like, max, sql } from 'drizzle-orm';

export type MatchesPerHour = { platform: string; hour: Date; count: number };

/** Partidas gravadas por região e hora cheia (UTC) desde `since`. Só contagem, sem PUUID. */
export async function matchesCollectedPerHour(
  db: Database,
  since: Date,
): Promise<MatchesPerHour[]> {
  const hour = sql<Date>`date_trunc('hour', ${matches.ingestedAt})`;
  const rows = await db
    .select({ platform: matches.platform, hour, count: sql<number>`count(*)::int` })
    .from(matches)
    .where(gte(matches.ingestedAt, since))
    .groupBy(matches.platform, hour)
    .orderBy(hour, matches.platform);
  return rows.map((r) => ({
    platform: r.platform,
    hour: new Date(r.hour),
    count: Number(r.count),
  }));
}

/** Quando a última partida foi gravada (qualquer região). */
export async function lastMatchIngestedAt(db: Database): Promise<Date | null> {
  const [row] = await db.select({ at: max(matches.ingestedAt) }).from(matches);
  return row?.at ? new Date(row.at) : null;
}

/** Quando a agregação gravou pela última vez (`data_freshness` das chaves `stats:*`). */
export async function lastAggregatedAt(db: Database): Promise<Date | null> {
  const [row] = await db
    .select({ at: max(dataFreshness.updatedAt) })
    .from(dataFreshness)
    .where(like(dataFreshness.key, 'stats:%'));
  return row?.at ? new Date(row.at) : null;
}
