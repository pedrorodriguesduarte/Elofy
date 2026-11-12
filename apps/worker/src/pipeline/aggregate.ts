import { ALL_TIERS_PARTITION, computeConfidence } from '@elofy/shared';
import { skillMaxOrder } from './timeline';
import { type NormalizedMatch, type NormalizedParticipant } from './types';

export type Partition = { patch: string; platform: string; queueId: number; tier: string };

export type WinStats = {
  games: number;
  wins: number;
  winRate: number;
  winRateLow: number;
  winRateHigh: number;
  seal: string;
  computedAt: Date;
};

type Grain = Partition & { role: string; championId: number };

export type ChampionStatRow = Grain &
  WinStats & { bans: number; totalMatches: number; pickRate: number; banRate: number };
export type BuildOptionRow = Grain &
  WinStats & { kind: BuildOptionKind; optionKey: string; pickRate: number };
export type MatchupRow = Grain & WinStats & { opponentChampionId: number };

export type BuildOptionKind =
  | 'keystone'
  | 'rune_page'
  | 'spells'
  | 'item'
  | 'start_items'
  | 'core_build'
  | 'skill_max'
  | 'skill_start';

export type AggregateResult = {
  totalMatches: number;
  championStats: ChampionStatRow[];
  buildOptions: BuildOptionRow[];
  matchups: MatchupRow[];
};

type Counter = { games: number; wins: number };

function bump(map: Map<string, Counter>, key: string, win: boolean) {
  const c = map.get(key) ?? { games: 0, wins: 0 };
  c.games += 1;
  if (win) c.wins += 1;
  map.set(key, c);
}

function winStats(c: Counter, computedAt: Date): WinStats {
  const conf = computeConfidence(c.wins, c.games);
  return {
    games: c.games,
    wins: c.wins,
    winRate: conf.rate,
    winRateLow: conf.interval.lower,
    winRateHigh: conf.interval.upper,
    seal: conf.seal,
    computedAt,
  };
}

/** Chaves de opção de build de um participante (cada uma vira uma linha em build_option_stats). */
export function buildOptionKeys(p: NormalizedParticipant): [BuildOptionKind, string][] {
  const keys: [BuildOptionKind, string][] = [];
  if (p.keystone !== null) keys.push(['keystone', String(p.keystone)]);
  if (p.primaryStyle !== null && p.subStyle !== null && p.perks.length >= 6) {
    const primary = p.perks.slice(0, 4).join('-');
    const sub = [...p.perks.slice(4, 6)].sort((a, b) => a - b).join('-');
    keys.push([
      'rune_page',
      `${p.primaryStyle}:${primary}|${p.subStyle}:${sub}|${p.statPerks.join('-')}`,
    ]);
  }
  if (p.spells.length === 2) keys.push(['spells', p.spells.join('-')]);
  for (const item of new Set(p.items)) keys.push(['item', String(item)]);
  if (p.startItems && p.startItems.length > 0) keys.push(['start_items', p.startItems.join('-')]);
  if (p.buildOrder && p.buildOrder.length >= 3)
    keys.push(['core_build', p.buildOrder.slice(0, 3).join('>')]);
  const max = skillMaxOrder(p.skillOrder);
  if (max) keys.push(['skill_max', max]);
  if (p.skillOrder && p.skillOrder.length >= 3)
    keys.push(['skill_start', p.skillOrder.slice(0, 3)]);
  return keys;
}

/**
 * Agrega uma partição (patch + plataforma + fila + elo).
 * Remakes ficam de fora. Participantes sem função definida não entram nas linhas por função.
 */
export function aggregatePartition(
  partition: Partition,
  matches: NormalizedMatch[],
  computedAt: Date,
): AggregateResult {
  const valid = matches.filter(
    (m) =>
      !m.isRemake &&
      m.patch === partition.patch &&
      m.platform === partition.platform &&
      m.queueId === partition.queueId &&
      (partition.tier === ALL_TIERS_PARTITION || m.tier === partition.tier),
  );
  const totalMatches = valid.length;

  const champ = new Map<string, Counter>();
  const bans = new Map<number, number>();
  const options = new Map<string, Counter>();
  const matchups = new Map<string, Counter>();

  for (const match of valid) {
    for (const championId of new Set(match.bans.map((b) => b.championId))) {
      bans.set(championId, (bans.get(championId) ?? 0) + 1);
    }

    for (const p of match.participants) {
      if (!p.role) continue;
      const base = `${p.role}|${p.championId}`;
      bump(champ, base, p.win);

      for (const [kind, key] of buildOptionKeys(p)) bump(options, `${base}|${kind}|${key}`, p.win);

      const opponents = match.participants.filter(
        (o) => o.teamId !== p.teamId && o.role === p.role,
      );
      if (opponents.length === 1 && opponents[0]) {
        bump(matchups, `${base}|${opponents[0].championId}`, p.win);
      }
    }
  }

  const grainOf = (role: string, championId: string): Grain => ({
    ...partition,
    role,
    championId: Number(championId),
  });
  const rate = (n: number, d: number) => (d > 0 ? n / d : 0);

  const championStats: ChampionStatRow[] = [...champ].map(([key, c]) => {
    const [role = '', championId = '0'] = key.split('|');
    const banCount = bans.get(Number(championId)) ?? 0;
    return {
      ...grainOf(role, championId),
      ...winStats(c, computedAt),
      bans: banCount,
      totalMatches,
      pickRate: rate(c.games, totalMatches),
      banRate: rate(banCount, totalMatches),
    };
  });

  const buildOptions: BuildOptionRow[] = [...options].map(([key, c]) => {
    const [role = '', championId = '0', kind, ...rest] = key.split('|');
    const champGames = champ.get(`${role}|${championId}`)?.games ?? 0;
    return {
      ...grainOf(role, championId),
      kind: kind as BuildOptionKind,
      optionKey: rest.join('|'),
      ...winStats(c, computedAt),
      pickRate: rate(c.games, champGames),
    };
  });

  const matchupRows: MatchupRow[] = [...matchups].map(([key, c]) => {
    const [role = '', championId = '0', opponent = '0'] = key.split('|');
    return {
      ...grainOf(role, championId),
      opponentChampionId: Number(opponent),
      ...winStats(c, computedAt),
    };
  });

  return { totalMatches, championStats, buildOptions, matchups: matchupRows };
}

/**
 * Junta às partições por elo uma partição "todos os elos" por patch × região × fila
 * (issue #80). Nunca mistura regiões nem filas.
 */
export function withAllTiers(partitions: Partition[]): Partition[] {
  const all = new Map<string, Partition>();
  for (const p of partitions) {
    if (p.tier === ALL_TIERS_PARTITION) continue;
    const key = `${p.patch}|${p.platform}|${p.queueId}`;
    if (!all.has(key)) all.set(key, { ...p, tier: ALL_TIERS_PARTITION });
  }
  return [...partitions.filter((p) => p.tier !== ALL_TIERS_PARTITION), ...all.values()];
}
