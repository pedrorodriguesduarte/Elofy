import {
  type Division,
  type LeagueQueueType,
  PLATFORM_TO_REGIONAL,
  type RiotPlatform,
} from '@elofy/shared';
import { type z } from 'zod';
import { RiotApiError } from './errors';
import { platformHost, regionalHost } from './hosts';
import { type RiotHttp } from './http';
import {
  accountSchema,
  leagueEntrySchema,
  leagueListSchema,
  matchIdsSchema,
  matchSchema,
  summonerSchema,
  timelineSchema,
} from './schemas';

export type ApexTier = 'CHALLENGER' | 'GRANDMASTER' | 'MASTER';

const APEX_PATH: Record<ApexTier, string> = {
  CHALLENGER: 'challengerleagues',
  GRANDMASTER: 'grandmasterleagues',
  MASTER: 'masterleagues',
};

function parse<T extends z.ZodType>(schema: T, data: unknown, what: string): z.infer<T> {
  const result = schema.safeParse(data);
  if (!result.success) {
    throw new RiotApiError(
      `Resposta inesperada em ${what}: ${result.error.issues[0]?.message ?? ''}`,
      200,
      false,
    );
  }
  return result.data;
}

/**
 * Endpoints Riot usados pelo Elofy. Roteamento:
 * - plataforma (BR1): summoner-v4, league-v4
 * - regional (AMERICAS etc.): account-v1, match-v5
 */
export function createRiotApi(http: RiotHttp, platform: RiotPlatform) {
  const pHost = platformHost(platform);
  const rHost = regionalHost(PLATFORM_TO_REGIONAL[platform]);
  const enc = encodeURIComponent;

  return {
    platform,

    async accountByRiotId(gameName: string, tagLine: string) {
      const data = await http.get({
        host: rHost,
        method: 'account-v1.byRiotId',
        path: `/riot/account/v1/accounts/by-riot-id/${enc(gameName)}/${enc(tagLine)}`,
      });
      return data === null ? null : parse(accountSchema, data, 'account-v1');
    },

    async summonerByPuuid(puuid: string) {
      const data = await http.get({
        host: pHost,
        method: 'summoner-v4.byPuuid',
        path: `/lol/summoner/v4/summoners/by-puuid/${enc(puuid)}`,
      });
      return data === null ? null : parse(summonerSchema, data, 'summoner-v4');
    },

    async leagueEntriesByPuuid(puuid: string) {
      const data = await http.get({
        host: pHost,
        method: 'league-v4.byPuuid',
        path: `/lol/league/v4/entries/by-puuid/${enc(puuid)}`,
      });
      return data === null ? [] : parse(leagueEntrySchema.array(), data, 'league-v4 by-puuid');
    },

    /** TODO(riot-doc): tamanho de página não documentado; paginar até vir lista vazia. */
    async leagueEntries(queue: LeagueQueueType, tier: string, division: Division, page = 1) {
      const data = await http.get({
        host: pHost,
        method: 'league-v4.entries',
        path: `/lol/league/v4/entries/${queue}/${tier}/${division}`,
        query: { page },
      });
      return data === null ? [] : parse(leagueEntrySchema.array(), data, 'league-v4 entries');
    },

    async apexLeague(tier: ApexTier, queue: LeagueQueueType) {
      const data = await http.get({
        host: pHost,
        method: `league-v4.${APEX_PATH[tier]}`,
        path: `/lol/league/v4/${APEX_PATH[tier]}/by-queue/${queue}`,
      });
      return data === null ? null : parse(leagueListSchema, data, 'league-v4 apex');
    },

    async matchIdsByPuuid(
      puuid: string,
      opts: {
        queue?: number;
        type?: 'ranked';
        start?: number;
        count?: number;
        startTime?: number;
      } = {},
    ) {
      const data = await http.get({
        host: rHost,
        method: 'match-v5.idsByPuuid',
        path: `/lol/match/v5/matches/by-puuid/${enc(puuid)}/ids`,
        query: opts,
      });
      return data === null ? [] : parse(matchIdsSchema, data, 'match-v5 ids');
    },

    async match(matchId: string) {
      const data = await http.get({
        host: rHost,
        method: 'match-v5.byId',
        path: `/lol/match/v5/matches/${enc(matchId)}`,
      });
      return data === null ? null : parse(matchSchema, data, 'match-v5');
    },

    async timeline(matchId: string) {
      const data = await http.get({
        host: rHost,
        method: 'match-v5.timeline',
        path: `/lol/match/v5/matches/${enc(matchId)}/timeline`,
      });
      return data === null ? null : parse(timelineSchema, data, 'match-v5 timeline');
    },
  };
}

export type RiotApi = ReturnType<typeof createRiotApi>;
