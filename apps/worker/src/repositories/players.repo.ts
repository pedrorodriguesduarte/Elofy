import { type Database, leagueSnapshots, players } from '@elofy/db';
import { type LeagueEntryDto } from '@elofy/riot-client';
import { sql } from 'drizzle-orm';

export async function saveLeagueEntries(
  db: Database,
  platform: string,
  entries: LeagueEntryDto[],
): Promise<void> {
  if (entries.length === 0) return;
  await db
    .insert(players)
    .values(entries.map((e) => ({ puuid: e.puuid, platform })))
    .onConflictDoUpdate({ target: players.puuid, set: { updatedAt: sql`now()` } });
  await db.insert(leagueSnapshots).values(
    entries.map((e) => ({
      puuid: e.puuid,
      platform,
      queueType: e.queueType,
      tier: e.tier ?? 'UNKNOWN',
      division: e.rank ?? null,
      leaguePoints: e.leaguePoints,
      wins: e.wins,
      losses: e.losses,
    })),
  );
}
