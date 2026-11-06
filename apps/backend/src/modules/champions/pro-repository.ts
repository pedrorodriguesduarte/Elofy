import { type Database, dataFreshness, proPlayerGames } from '@elofy/db';
import { and, desc, eq, inArray } from 'drizzle-orm';

const FRESHNESS_KEY = 'esports:pro-games';

export async function findProPlayerGames(
  db: Database,
  keys: string[],
  role: string | undefined,
  limit = 40,
) {
  if (keys.length === 0) return [];
  return db
    .select()
    .from(proPlayerGames)
    .where(
      and(
        inArray(proPlayerGames.championKey, keys),
        role ? eq(proPlayerGames.role, role) : undefined,
      ),
    )
    .orderBy(desc(proPlayerGames.playedAt))
    .limit(limit);
}

export async function getProGamesFreshness(db: Database) {
  const rows = await db
    .select()
    .from(dataFreshness)
    .where(eq(dataFreshness.key, FRESHNESS_KEY))
    .limit(1);
  return rows[0] ?? null;
}
