import { leagueFromOverviewPage, type Role } from '@elofy/shared';
import { z } from 'zod';
import { LeaguepediaError, parseUtc } from './leaguepedia';
import { type ProPlayerGame } from './types';

const HOST = 'lol.fandom.com';
const PAGE_SIZE = 500;

/**
 * Campos conferidos em 2026-11-06 com `action=cargofields&table=ScoreboardPlayers`
 * e com Module:CargoDeclare/ScoreboardGames (Gamelength). Items é lista separada por ";".
 * Runes (texto livre) fica de fora: o formato da Leaguepedia não está fechado.
 */
const FIELDS = [
  'SP.Link=Link',
  'SP.Champion=Champion',
  'SP.Kills=Kills',
  'SP.Deaths=Deaths',
  'SP.Assists=Assists',
  'SP.Items=Items',
  'SP.Trinket=Trinket',
  'SP.KeystoneRune=KeystoneRune',
  'SP.Team=Team',
  'SP.TeamVs=TeamVs',
  'SP.Role=Role',
  'SP.PlayerWin=PlayerWin',
  'SP.GameId=GameId',
  'SP.OverviewPage=OverviewPage',
  'SG.DateTime_UTC=DateTimeUTC',
  'SG.Gamelength=Gamelength',
].join(',');

const ROLES: Record<string, Role> = {
  top: 'TOP',
  jungle: 'JUNGLE',
  mid: 'MIDDLE',
  bot: 'BOTTOM',
  support: 'UTILITY',
};

const nullableText = z
  .string()
  .nullish()
  .transform((v) => (v === undefined || v === null || v.trim() === '' ? null : v.trim()));

const rowSchema = z.object({
  title: z.object({
    Link: z.string(),
    Champion: z.string(),
    Kills: nullableText,
    Deaths: nullableText,
    Assists: nullableText,
    Items: nullableText,
    Trinket: nullableText,
    KeystoneRune: nullableText,
    Team: nullableText,
    TeamVs: nullableText,
    Role: nullableText,
    PlayerWin: nullableText,
    GameId: z.string(),
    OverviewPage: nullableText,
    DateTimeUTC: z.string(),
    Gamelength: nullableText,
  }),
});

const responseSchema = z.union([
  z.object({ cargoquery: z.array(rowSchema) }),
  z.object({ error: z.object({ code: z.string(), info: z.string() }) }),
]);

/** Chave para casar "Kai'Sa" com o slug KaiSa, sem inventar apelido. */
export function lookupKey(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]/g, '');
}

/** "TitaN (player)" → "TitaN". O nome sem o sufixo da wiki. */
export function proPlayerLabel(link: string): string {
  const stripped = link.replace(/\s+\([^)]*\)\s*$/, '').trim();
  return stripped || link.trim();
}

const toInt = (value: string | null): number | null => {
  if (value === null) return null;
  const n = Number(value);
  return Number.isInteger(n) && n >= 0 && n <= 999 ? n : null;
};

function parseWin(value: string | null): boolean | null {
  if (value === null) return null;
  const v = value.toLowerCase();
  if (v === 'yes' || v === '1' || v === 'true') return true;
  if (v === 'no' || v === '0' || v === 'false') return false;
  return null;
}

/** "32:14" ou "1:02:03" → segundos. */
export function parseGameLength(value: string | null): number | null {
  if (value === null) return null;
  const parts = value.split(':').map((p) => Number(p));
  if (parts.some((n) => !Number.isInteger(n) || n < 0)) return null;
  if (parts.length === 2) return parts[0]! * 60 + parts[1]!;
  if (parts.length === 3) return parts[0]! * 3600 + parts[1]! * 60 + parts[2]!;
  return null;
}

function splitList(value: string | null): string[] {
  if (value === null) return [];
  return value
    .split(';')
    .map((part) => part.trim())
    .filter(Boolean);
}

type Row = z.infer<typeof rowSchema>['title'];

function toGame(row: Row): ProPlayerGame | null {
  const role = row.Role ? ROLES[row.Role.toLowerCase()] : undefined;
  const playedAt = parseUtc(row.DateTimeUTC);
  const kills = toInt(row.Kills);
  const deaths = toInt(row.Deaths);
  const assists = toInt(row.Assists);
  const player = row.Link.trim();
  const champion = row.Champion.trim();
  const gameId = row.GameId.trim();
  if (!role || !playedAt || kills === null || deaths === null || assists === null) return null;
  if (!player || !champion || !gameId) return null;
  return {
    id: `leaguepedia:${gameId}:${player}`,
    gameId,
    player,
    champion,
    championKey: lookupKey(champion),
    role,
    team: row.Team ?? '',
    opponentTeam: row.TeamVs,
    opponentChampion: null,
    kills,
    deaths,
    assists,
    win: parseWin(row.PlayerWin),
    items: splitList(row.Items),
    trinket: row.Trinket,
    keystone: row.KeystoneRune,
    playedAt,
    lengthSeconds: parseGameLength(row.Gamelength),
    league: row.OverviewPage ? leagueFromOverviewPage(row.OverviewPage) : null,
    tournament: row.OverviewPage ?? '',
  };
}

/**
 * O adversário da rota é o outro jogador do mesmo jogo e da mesma função.
 * Se não houver exatamente dois, o campo fica vazio: não se escolhe um campeão no chute.
 */
export function pairOpponents(games: ProPlayerGame[]): ProPlayerGame[] {
  const groups = new Map<string, ProPlayerGame[]>();
  for (const game of games) {
    const key = `${game.gameId}\0${game.role}`;
    groups.set(key, [...(groups.get(key) ?? []), game]);
  }
  const opponent = new Map<string, string>();
  for (const group of groups.values()) {
    if (group.length !== 2) continue;
    opponent.set(group[0]!.id, group[1]!.champion);
    opponent.set(group[1]!.id, group[0]!.champion);
  }
  return games.map((game) => ({ ...game, opponentChampion: opponent.get(game.id) ?? null }));
}

const sqlDate = (d: Date) => d.toISOString().slice(0, 19).replace('T', ' ');

export async function fetchLeaguepediaProGames(
  range: { from: Date; to: Date },
  opts: {
    userAgent: string;
    fetchImpl?: typeof fetch;
    sleep?: (ms: number) => Promise<void>;
    pageDelayMs?: number;
    maxPages?: number;
  },
): Promise<ProPlayerGame[]> {
  const fetchImpl = opts.fetchImpl ?? fetch;
  const sleep = opts.sleep ?? ((ms) => new Promise((r) => setTimeout(r, ms)));
  const pageDelay = opts.pageDelayMs ?? 3_000;
  const maxPages = opts.maxPages ?? 3;
  const where = `SG.DateTime_UTC >= "${sqlDate(range.from)}" AND SG.DateTime_UTC <= "${sqlDate(range.to)}"`;
  const games: ProPlayerGame[] = [];

  for (let i = 0; i < maxPages; i++) {
    if (i > 0) await sleep(pageDelay);
    const url = new URL(`https://${HOST}/api.php`);
    url.search = new URLSearchParams({
      action: 'cargoquery',
      format: 'json',
      tables: 'ScoreboardPlayers=SP,ScoreboardGames=SG',
      join_on: 'SP.GameId=SG.GameId',
      fields: FIELDS,
      where,
      order_by: 'SG.DateTime_UTC DESC',
      limit: String(PAGE_SIZE),
      offset: String(i * PAGE_SIZE),
    }).toString();
    if (url.host !== HOST) throw new LeaguepediaError('host inesperado', false);

    const response = await fetchImpl(url, {
      headers: { 'User-Agent': opts.userAgent, Accept: 'application/json' },
      signal: AbortSignal.timeout(20_000),
    });
    if (!response.ok)
      throw new LeaguepediaError(
        `HTTP ${response.status}`,
        response.status >= 500 || response.status === 429,
      );
    const parsed = responseSchema.safeParse(await response.json());
    if (!parsed.success)
      throw new LeaguepediaError(`schema inesperado: ${parsed.error.issues[0]?.message}`, false);
    if ('error' in parsed.data) {
      throw new LeaguepediaError(
        `Leaguepedia: ${parsed.data.error.code}`,
        parsed.data.error.code === 'ratelimited',
      );
    }
    for (const row of parsed.data.cargoquery) {
      const game = toGame(row.title);
      if (game) games.push(game);
    }
    if (parsed.data.cargoquery.length < PAGE_SIZE) break;
  }

  return pairOpponents(games);
}
