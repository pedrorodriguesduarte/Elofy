import { z } from 'zod';

/** Plataformas documentadas em developer.riotgames.com/docs/lol (Platform Routing Values). */
export const RIOT_PLATFORMS = [
  'BR1',
  'EUN1',
  'EUW1',
  'JP1',
  'KR',
  'LA1',
  'LA2',
  'NA1',
  'OC1',
  'TR1',
  'RU',
  'PH2',
  'SG2',
  'TH2',
  'TW2',
  'VN2',
] as const;

export type RiotPlatform = (typeof RIOT_PLATFORMS)[number];

/** Clusters regionais documentados. */
export const RIOT_REGIONAL_ROUTINGS = ['AMERICAS', 'ASIA', 'EUROPE', 'SEA'] as const;

export type RiotRegionalRouting = (typeof RIOT_REGIONAL_ROUTINGS)[number];

/**
 * Mapa plataforma → cluster regional para match-v5 / account-v1.
 * TODO(fase-1): confirmar ME1 (aparece no seletor de summoner-v4, ausente da tabela de routing LoL).
 */
export const PLATFORM_TO_REGIONAL: Record<RiotPlatform, RiotRegionalRouting> = {
  BR1: 'AMERICAS',
  LA1: 'AMERICAS',
  LA2: 'AMERICAS',
  NA1: 'AMERICAS',
  OC1: 'SEA',
  PH2: 'SEA',
  SG2: 'SEA',
  TH2: 'SEA',
  TW2: 'SEA',
  VN2: 'SEA',
  EUN1: 'EUROPE',
  EUW1: 'EUROPE',
  TR1: 'EUROPE',
  RU: 'EUROPE',
  JP1: 'ASIA',
  KR: 'ASIA',
};

/** queueType documentados em league-v4. */
export const LEAGUE_QUEUE_TYPES = ['RANKED_SOLO_5x5', 'RANKED_FLEX_SR', 'RANKED_FLEX_TT'] as const;

export type LeagueQueueType = (typeof LEAGUE_QUEUE_TYPES)[number];

export const LEAGUE_TIERS_WITH_DIVISION = [
  'IRON',
  'BRONZE',
  'SILVER',
  'GOLD',
  'PLATINUM',
  'EMERALD',
  'DIAMOND',
] as const;

export const LEAGUE_APEX_TIERS = ['MASTER', 'GRANDMASTER', 'CHALLENGER'] as const;

export const LEAGUE_DIVISIONS = ['I', 'II', 'III', 'IV'] as const;

export const riotPlatformSchema = z.enum(RIOT_PLATFORMS);
export const leagueQueueTypeSchema = z.enum(LEAGUE_QUEUE_TYPES);

/**
 * Hosts permitidos para o cliente HTTP Riot (anti-SSRF).
 * Qualquer host fora desta lista é rejeitado.
 */
export const RIOT_ALLOWED_HOSTS = [
  'br1.api.riotgames.com',
  'eun1.api.riotgames.com',
  'euw1.api.riotgames.com',
  'jp1.api.riotgames.com',
  'kr.api.riotgames.com',
  'la1.api.riotgames.com',
  'la2.api.riotgames.com',
  'na1.api.riotgames.com',
  'oc1.api.riotgames.com',
  'tr1.api.riotgames.com',
  'ru.api.riotgames.com',
  'ph2.api.riotgames.com',
  'sg2.api.riotgames.com',
  'th2.api.riotgames.com',
  'tw2.api.riotgames.com',
  'vn2.api.riotgames.com',
  'americas.api.riotgames.com',
  'asia.api.riotgames.com',
  'europe.api.riotgames.com',
  'sea.api.riotgames.com',
  'ddragon.leagueoflegends.com',
] as const;

/**
 * queueId do match-v5, confirmados em static.developer.riotgames.com/docs/lol/queues.json (2026-11-04):
 * 420 = "5v5 Ranked Solo games", 440 = "5v5 Ranked Flex games".
 */
export const MATCH_QUEUE_IDS = {
  RANKED_SOLO_5x5: 420,
  RANKED_FLEX_SR: 440,
} as const;

/**
 * Valores de teamPosition usados pelo Elofy.
 * TODO(riot-doc): a referência do match-v5 tipa teamPosition só como string. Os valores abaixo
 * são os observados em payloads; valores fora da lista (inclusive "") são tratados como função desconhecida.
 */
export const ROLES = ['TOP', 'JUNGLE', 'MIDDLE', 'BOTTOM', 'UTILITY'] as const;
export type Role = (typeof ROLES)[number];
export const roleSchema = z.enum(ROLES);

export function parseRole(value: string | null | undefined): Role | null {
  const parsed = roleSchema.safeParse(value);
  return parsed.success ? parsed.data : null;
}

export const ALL_TIERS = [...LEAGUE_TIERS_WITH_DIVISION, ...LEAGUE_APEX_TIERS] as const;
export type Tier = (typeof ALL_TIERS)[number];
export const tierSchema = z.enum(ALL_TIERS);
/**
 * Partição "todos os elos" de uma região (issue #80): soma as partidas de todos os elos.
 * Só existe nas tabelas de leitura; nunca é um elo de jogador.
 */
export const ALL_TIERS_PARTITION = 'ALL' as const;
export const partitionTierSchema = z.enum([...ALL_TIERS, ALL_TIERS_PARTITION]);
export type Division = (typeof LEAGUE_DIVISIONS)[number];
