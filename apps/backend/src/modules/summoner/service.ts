import { type Database } from '@elofy/db';
import { createRiotApi, type MatchDto, RiotApiError, type RiotHttp } from '@elofy/riot-client';
import {
  type AppLocale,
  DDRAGON_BASE_URL,
  type MatchDetail,
  type RiotPlatform,
  type SummonerResponse,
} from '@elofy/shared';
import { type Cache } from '../../lib/cache';
import { HttpError, notFound, unavailable } from '../../lib/errors';
import { type Catalog, loadCatalog } from '../stats/catalog';
import { archivedPuuid, loadArchivedMatch, presentArchivedMatch } from './archive';
import { loadBenchmarks } from './benchmarks';
import {
  averageMetrics,
  buildGap,
  mainRole,
  nextTier,
  presentMatch,
  summarizeMatch,
  toRankEntries,
} from './summarize';

type Input = {
  platform: RiotPlatform;
  riotId: { gameName: string; tagLine: string };
  count: number;
  start: number;
  locale: AppLocale;
};

/** Partidas terminadas não mudam: cache longo por matchId. */
const MATCH_TTL = 7 * 24 * 3600;

function mapRiotError(error: unknown): never {
  if (error instanceof RiotApiError) {
    if (error.status === 429)
      throw new HttpError(
        503,
        'riot_rate_limited',
        'A Riot limitou as requisições. Tente em instantes.',
      );
    if (error.status === 401 || error.status === 403)
      throw unavailable('Chave da Riot inválida ou expirada.');
    throw new HttpError(502, 'riot_error', 'A API da Riot não respondeu como esperado.');
  }
  throw error;
}

/** Detalhe de uma partida já encerrada. O cache é o mesmo da busca de invocador. */
export async function getMatchDetail(
  deps: { db: Database | null; cache: Cache; riotHttp: RiotHttp | null },
  input: {
    platform: RiotPlatform;
    matchId: string;
    riotId?: { gameName: string; tagLine: string } | undefined;
    locale: AppLocale;
  },
): Promise<MatchDetail> {
  // Sem chave ou com a Riot recusando, a partida já coletada abre pelo banco (issue #106).
  const fromArchive = async (cause: unknown): Promise<MatchDetail> => {
    const archived = deps.db ? await loadArchivedMatch(deps.db, input.matchId) : null;
    if (!archived || !deps.db) throw cause;
    const you = input.riotId ? await archivedPuuid(deps.db, input.riotId) : null;
    return presentArchivedMatch(archived, you, await loadCatalog(deps.db, input.locale));
  };
  if (!deps.riotHttp)
    return fromArchive(
      unavailable('Detalhe de partida indisponível: RIOT_API_KEY não configurada.'),
    );
  const riot = createRiotApi(deps.riotHttp, input.platform);
  try {
    const account = input.riotId
      ? await riot.accountByRiotId(input.riotId.gameName, input.riotId.tagLine)
      : null;
    const match = await deps.cache.wrap(`match:${input.matchId}`, MATCH_TTL, () =>
      riot.match(input.matchId),
    );
    if (!match) throw notFound('Partida não encontrada.');
    const catalog = deps.db ? await loadCatalog(deps.db, input.locale) : null;
    const fallback: Catalog = {
      version: null,
      champion: (id: number) => ({
        id,
        slug: String(id),
        name: `#${id}`,
        title: null,
        tags: [],
        image: null,
      }),
      championBySlug: () => null,
      asset: (_k, id) => ({ id, name: `#${id}`, image: null }),
      info: () => null,
      list: () => [],
      tags: () => [],
      allChampions: () => [],
    };
    return presentMatch(match, account?.puuid ?? null, catalog ?? fallback);
  } catch (error) {
    if (error instanceof HttpError && error.statusCode === 404) throw error;
    try {
      return mapRiotError(error);
    } catch (mapped) {
      // Riot fora (chave, limite, 5xx): tenta o arquivo antes de devolver o erro.
      return fromArchive(mapped);
    }
  }
}

/**
 * Busca de invocador sob demanda (Fase 3): account-v1 → summoner-v4 →
 * league-v4 (by-puuid) → match-v5. Dados não são gravados: só cache temporário.
 */
export async function getSummoner(
  deps: { db: Database | null; cache: Cache; riotHttp: RiotHttp | null },
  input: Input,
): Promise<SummonerResponse> {
  if (!deps.riotHttp)
    throw unavailable('Busca de invocador indisponível: RIOT_API_KEY não configurada.');
  const riot = createRiotApi(deps.riotHttp, input.platform);

  try {
    const account = await riot.accountByRiotId(input.riotId.gameName, input.riotId.tagLine);
    if (!account) throw notFound('Riot ID não encontrado nessa região.');

    const [summoner, entries, ids] = await Promise.all([
      riot.summonerByPuuid(account.puuid),
      riot.leagueEntriesByPuuid(account.puuid),
      riot.matchIdsByPuuid(account.puuid, { start: input.start, count: input.count }),
    ]);
    if (!summoner) throw notFound('Conta sem invocador de LoL nessa região.');

    const matches = (
      await Promise.all(
        ids.map((id) => deps.cache.wrap(`match:${id}`, MATCH_TTL, () => riot.match(id))),
      )
    ).filter((m): m is MatchDto => m !== null);

    const catalog = deps.db ? await loadCatalog(deps.db, input.locale) : null;
    const fallbackCatalog: Catalog = {
      version: null,
      champion: (id: number) => ({
        id,
        slug: String(id),
        name: `#${id}`,
        title: null,
        tags: [],
        image: null,
      }),
      championBySlug: () => null,
      asset: (_k, id) => ({ id, name: `#${id}`, image: null }),
      info: () => null,
      list: () => [],
      tags: () => [],
      allChampions: () => [],
    };
    const cat = catalog ?? fallbackCatalog;
    const summaries = matches
      .map((m) => summarizeMatch(m, account.puuid, cat))
      .filter((m): m is NonNullable<typeof m> => m !== null)
      .sort((a, b) => b.startedAt.localeCompare(a.startedAt));
    const ranks = toRankEntries(entries);

    // Gap para o próximo elo (diferencial 4): compara com a amostra do banco.
    const solo = ranks.find((r) => r.queue === 'RANKED_SOLO_5x5');
    const role = mainRole(summaries);
    // Médias e gap descrevem o jogador agora: só na primeira página (partidas mais recentes).
    const firstPage = input.start === 0;
    let gap: SummonerResponse['gap'] = null;
    if (firstPage && deps.db && solo && role) {
      const tiers = [solo.tier, nextTier(solo.tier)].filter((t): t is string => t !== null);
      const bench = await loadBenchmarks(deps.db, input.platform, tiers, role);
      gap = buildGap(summaries, ranks, (tier) => bench.get(tier) ?? { metrics: null, sample: 0 });
    }

    return {
      account: {
        gameName: account.gameName ?? input.riotId.gameName,
        tagLine: account.tagLine ?? input.riotId.tagLine,
        platform: input.platform,
      },
      profile: {
        level: summoner.summonerLevel,
        profileIconId: summoner.profileIconId,
        icon: cat.version
          ? `${DDRAGON_BASE_URL}/cdn/${cat.version}/img/profileicon/${summoner.profileIconId}.png`
          : null,
      },
      ranks,
      matches: summaries,
      averages: firstPage ? averageMetrics(summaries) : null,
      gap,
      // A Riot devolve até `count` ids; página cheia indica que pode haver mais.
      page: { start: input.start, count: input.count, hasMore: ids.length === input.count },
      fetchedAt: new Date().toISOString(),
    };
  } catch (error) {
    if (error instanceof HttpError) throw error;
    return mapRiotError(error);
  }
}
