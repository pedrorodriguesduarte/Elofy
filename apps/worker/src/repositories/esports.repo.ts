import { type Database, dataFreshness, esportsMatches } from '@elofy/db';
import { type EsportsMatch } from '@elofy/esports';
import { sql } from 'drizzle-orm';
import { chunk } from '../lib/mask';

export const ESPORTS_FRESHNESS_KEY = 'esports:sync';

/** Upsert idempotente: placares e horários mudam até o fim da partida. */
export async function saveEsportsMatches(
  db: Database,
  matches: EsportsMatch[],
  attribution: string,
): Promise<number> {
  await db.transaction(async (tx) => {
    for (const batch of chunk(matches, 500)) {
      await tx
        .insert(esportsMatches)
        .values(batch)
        .onConflictDoUpdate({
          target: esportsMatches.id,
          set: {
            team1: sql`excluded.team1`,
            team2: sql`excluded.team2`,
            startsAt: sql`excluded.starts_at`,
            stage: sql`excluded.stage`,
            bestOf: sql`excluded.best_of`,
            team1Score: sql`excluded.team1_score`,
            team2Score: sql`excluded.team2_score`,
            winner: sql`excluded.winner`,
            syncedAt: sql`now()`,
          },
        });
    }
    await tx
      .insert(dataFreshness)
      .values({ key: ESPORTS_FRESHNESS_KEY, label: attribution })
      .onConflictDoUpdate({
        target: dataFreshness.key,
        set: { label: attribution, updatedAt: sql`now()` },
      });
  });
  return matches.length;
}
