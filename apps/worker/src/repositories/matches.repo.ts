import { type Database, matchBans, matches, participants, players } from '@elofy/db';
import { ALL_TIERS_PARTITION, parseRole } from '@elofy/shared';
import { and, desc, eq, inArray, sql } from 'drizzle-orm';
import { type Partition } from '../pipeline/aggregate';
import { type NormalizedMatch } from '../pipeline/types';

export async function matchExists(db: Database, matchId: string): Promise<boolean> {
  const rows = await db
    .select({ id: matches.matchId })
    .from(matches)
    .where(eq(matches.matchId, matchId))
    .limit(1);
  return rows.length > 0;
}

/** Grava a partida de forma idempotente. Retorna false se ela já existia. */
export async function saveMatch(db: Database, m: NormalizedMatch): Promise<boolean> {
  return db.transaction(async (tx) => {
    const inserted = await tx
      .insert(matches)
      .values({
        matchId: m.matchId,
        platform: m.platform,
        queueId: m.queueId,
        gameVersion: m.gameVersion,
        patch: m.patch,
        tier: m.tier,
        gameStartedAt: m.gameStartedAt,
        durationSec: m.durationSec,
        isRemake: m.isRemake,
        hasTimeline: m.hasTimeline,
      })
      .onConflictDoNothing()
      .returning({ id: matches.matchId });
    if (inserted.length === 0) return false;

    await tx
      .insert(participants)
      .values(
        m.participants.map(({ gameName: _g, tagLine: _t, ...p }) => ({ ...p, matchId: m.matchId })),
      );
    if (m.bans.length > 0) {
      await tx.insert(matchBans).values(m.bans.map((b) => ({ ...b, matchId: m.matchId })));
    }
    await tx
      .insert(players)
      .values(
        m.participants.map((p) => ({
          puuid: p.puuid,
          platform: m.platform,
          gameName: p.gameName,
          tagLine: p.tagLine,
        })),
      )
      .onConflictDoUpdate({
        target: players.puuid,
        set: {
          gameName: sql`excluded.game_name`,
          tagLine: sql`excluded.tag_line`,
          updatedAt: sql`now()`,
        },
      });
    return true;
  });
}

/** Carrega todas as partidas de uma partição no formato normalizado. */
export async function loadPartition(db: Database, p: Partition): Promise<NormalizedMatch[]> {
  const matchRows = await db
    .select()
    .from(matches)
    .where(
      and(
        eq(matches.patch, p.patch),
        eq(matches.platform, p.platform),
        eq(matches.queueId, p.queueId),
        // "Todos os elos": sem filtro de elo (issue #80).
        p.tier === ALL_TIERS_PARTITION ? undefined : eq(matches.tier, p.tier),
      ),
    );
  if (matchRows.length === 0) return [];

  const ids = matchRows.map((m) => m.matchId);
  const byMatch = new Map<string, NormalizedMatch>(
    matchRows.map((m) => [m.matchId, { ...m, participants: [], bans: [] }]),
  );

  for (const batch of chunkIds(ids)) {
    const parts = await db.select().from(participants).where(inArray(participants.matchId, batch));
    for (const { matchId, ...row } of parts) {
      byMatch.get(matchId)?.participants.push({
        ...row,
        role: parseRole(row.role),
        gameName: null,
        tagLine: null,
      });
    }
    const bans = await db.select().from(matchBans).where(inArray(matchBans.matchId, batch));
    for (const { matchId, ...ban } of bans) byMatch.get(matchId)?.bans.push(ban);
  }
  return [...byMatch.values()];
}

function chunkIds(ids: string[], size = 5000): string[][] {
  const out: string[][] = [];
  for (let i = 0; i < ids.length; i += size) out.push(ids.slice(i, i + size));
  return out;
}

/** Partições com dados nos patches mais recentes. */
/** Partições dos patches pedidos (a janela) ou, sem lista, dos `patchCount` mais recentes. */
export async function listRecentPartitions(
  db: Database,
  patchCount = 2,
  onlyPatches?: string[],
): Promise<Partition[]> {
  if (onlyPatches && onlyPatches.length > 0) {
    return db
      .selectDistinct({
        patch: matches.patch,
        platform: matches.platform,
        queueId: matches.queueId,
        tier: matches.tier,
      })
      .from(matches)
      .where(inArray(matches.patch, onlyPatches));
  }
  const patches = await db
    .selectDistinct({ patch: matches.patch, startedAt: sql<Date>`max(${matches.gameStartedAt})` })
    .from(matches)
    .groupBy(matches.patch)
    .orderBy(desc(sql`max(${matches.gameStartedAt})`))
    .limit(patchCount);
  if (patches.length === 0) return [];

  return db
    .selectDistinct({
      patch: matches.patch,
      platform: matches.platform,
      queueId: matches.queueId,
      tier: matches.tier,
    })
    .from(matches)
    .where(
      inArray(
        matches.patch,
        patches.map((p) => p.patch),
      ),
    );
}
