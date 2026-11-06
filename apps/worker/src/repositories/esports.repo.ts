import { type Database, dataFreshness, esportsMatches, proPlayerGames } from '@elofy/db';
import { type EsportsMatch, type ProPlayerGame } from '@elofy/esports';
import { sql } from 'drizzle-orm';
import { chunk } from '../lib/mask';

export const ESPORTS_FRESHNESS_KEY = 'esports:sync';
export const PRO_GAMES_FRESHNESS_KEY = 'esports:pro-games';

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

/** Upsert do placar. Uma falha da fonte não apaga o que já foi salvo. */
export async function saveProPlayerGames(
  db: Database,
  games: ProPlayerGame[],
  attribution: string,
): Promise<number> {
  await db.transaction(async (tx) => {
    for (const batch of chunk(games, 500)) {
      await tx
        .insert(proPlayerGames)
        .values(
          batch.map((game) => ({
            id: game.id,
            gameId: game.gameId,
            player: game.player,
            champion: game.champion,
            championKey: game.championKey,
            role: game.role,
            team: game.team,
            opponentTeam: game.opponentTeam,
            opponentChampion: game.opponentChampion,
            kills: game.kills,
            deaths: game.deaths,
            assists: game.assists,
            win: game.win,
            items: game.items.join(';'),
            trinket: game.trinket,
            keystone: game.keystone,
            playedAt: game.playedAt,
            lengthSeconds: game.lengthSeconds,
            league: game.league,
            tournament: game.tournament,
          })),
        )
        .onConflictDoUpdate({
          target: proPlayerGames.id,
          set: {
            opponentChampion: sql`excluded.opponent_champion`,
            opponentTeam: sql`excluded.opponent_team`,
            kills: sql`excluded.kills`,
            deaths: sql`excluded.deaths`,
            assists: sql`excluded.assists`,
            win: sql`excluded.win`,
            items: sql`excluded.items`,
            trinket: sql`excluded.trinket`,
            keystone: sql`excluded.keystone`,
            playedAt: sql`excluded.played_at`,
            lengthSeconds: sql`excluded.length_seconds`,
            league: sql`excluded.league`,
            syncedAt: sql`now()`,
          },
        });
    }
    await tx
      .insert(dataFreshness)
      .values({ key: PRO_GAMES_FRESHNESS_KEY, label: attribution })
      .onConflictDoUpdate({
        target: dataFreshness.key,
        set: { label: attribution, updatedAt: sql`now()` },
      });
  });
  return games.length;
}
