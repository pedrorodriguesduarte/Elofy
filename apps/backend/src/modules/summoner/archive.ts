import { type Database, matches, participants, players } from '@elofy/db';
import { type MatchDetail, parseRole } from '@elofy/shared';
import { and, eq, inArray, sql } from 'drizzle-orm';
import { type Catalog } from '../stats/catalog';

type MatchRow = typeof matches.$inferSelect;
type ParticipantRow = typeof participants.$inferSelect;

/**
 * Partida já coletada pelo worker, lida do banco (issue #106). Serve quando a Riot recusa
 * (chave expirada, limite) ou não há chave: as ~4.800 partidas de 14 regiões continuam abrindo.
 */
export async function loadArchivedMatch(db: Database, matchId: string) {
  const [match] = await db.select().from(matches).where(eq(matches.matchId, matchId)).limit(1);
  if (!match) return null;
  const rows = await db.select().from(participants).where(eq(participants.matchId, matchId));
  const known = await db
    .select({ puuid: players.puuid, gameName: players.gameName, tagLine: players.tagLine })
    .from(players)
    .where(
      inArray(
        players.puuid,
        rows.map((r) => r.puuid),
      ),
    );
  const names = new Map(
    known
      .filter((p) => p.gameName && p.tagLine)
      .map((p) => [p.puuid, `${p.gameName}#${p.tagLine}`]),
  );
  return { match, participants: rows, names };
}

/** PUUID de um Riot ID já visto pelo worker (para marcar "você" sem chamar a Riot). */
export async function archivedPuuid(
  db: Database,
  riotId: { gameName: string; tagLine: string },
): Promise<string | null> {
  const [row] = await db
    .select({ puuid: players.puuid })
    .from(players)
    .where(
      and(
        sql`lower(${players.gameName}) = ${riotId.gameName.toLowerCase()}`,
        sql`lower(${players.tagLine}) = ${riotId.tagLine.toLowerCase()}`,
      ),
    )
    .limit(1);
  return row?.puuid ?? null;
}

/**
 * Mesmo formato do detalhe vindo da Riot, com o que o banco guarda. O banco não tem o nível
 * do campeão nem a posição de cada item: os itens vêm na ordem guardada, com os slots vazios
 * no fim, e a tela avisa (`source: 'archive'`). O PUUID não volta na resposta.
 */
export function presentArchivedMatch(
  data: { match: MatchRow; participants: ParticipantRow[]; names: Map<string, string> },
  youPuuid: string | null,
  catalog: Catalog,
): MatchDetail {
  const { match } = data;
  const players = [...data.participants].sort((a, b) => a.participantId - b.participantId);
  return {
    matchId: match.matchId,
    queueId: match.queueId,
    startedAt: new Date(match.gameStartedAt).toISOString(),
    durationSec: match.durationSec,
    platform: match.platform,
    source: 'archive',
    players: players.map((p) => {
      const champion = catalog.champion(p.championId);
      const items = p.items.filter((id) => id > 0).slice(0, 6);
      return {
        teamId: p.teamId,
        you: youPuuid !== null && p.puuid === youPuuid,
        name: data.names.get(p.puuid) ?? null,
        champion: {
          id: champion.id,
          slug: champion.slug,
          name: champion.name,
          image: champion.image,
        },
        role: parseRole(p.role),
        win: p.win,
        kills: p.kills,
        deaths: p.deaths,
        assists: p.assists,
        cs: p.cs,
        visionScore: p.visionScore,
        goldEarned: p.goldEarned,
        damageToChampions: p.damageToChampions,
        level: null,
        items: [
          ...items.map((id) => catalog.asset('item', id)),
          ...Array.from({ length: 6 - items.length }, () => null),
        ],
        trinket: p.trinket ? catalog.asset('item', p.trinket) : null,
        spells: p.spells.map((id) => catalog.asset('spell', id)),
        keystone: p.keystone ? catalog.asset('rune', p.keystone) : null,
        primaryStyle: p.primaryStyle ? catalog.asset('rune_style', p.primaryStyle) : null,
        secondaryStyle: p.subStyle ? catalog.asset('rune_style', p.subStyle) : null,
        runes: p.perks.map((id) => catalog.asset('rune', id)),
      };
    }),
  };
}
