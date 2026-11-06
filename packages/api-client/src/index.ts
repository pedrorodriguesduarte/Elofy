import {
  apiErrorSchema,
  type ChampionListResponse,
  championListResponseSchema,
  type ChampionQuery,
  type ChampionResponse,
  championResponseSchema,
  type EsportsResponse,
  esportsResponseSchema,
  type DraftResponse,
  draftResponseSchema,
  type HealthResponse,
  type OverviewResponse,
  overviewResponseSchema,
  type StatusResponse,
  statusResponseSchema,
  type ItemsResponse,
  itemsResponseSchema,
  type RunesResponse,
  runesResponseSchema,
  type SpellsResponse,
  spellsResponseSchema,
  type MatchDetail,
  matchDetailSchema,
  type SummonerResponse,
  summonerResponseSchema,
  healthResponseSchema,
  type MetaFiltersResponse,
  metaFiltersResponseSchema,
  type ProGamesResponse,
  proGamesResponseSchema,
  type TierListQuery,
  type TierListResponse,
  tierListResponseSchema,
} from '@elofy/shared';
import { type z } from 'zod';

/** RequestInit + opções de cache do Next (revalidate/tags), repassadas ao fetch. */
export type RequestOptions = RequestInit & {
  next?: { revalidate?: number | false; tags?: string[] };
};

export type ElofyApiClientOptions = {
  baseUrl: string;
  fetchImpl?: typeof fetch;
  defaultInit?: RequestOptions;
  timeoutMs?: number;
};

export class ElofyApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = 'ElofyApiError';
  }
}

type Query = Record<string, string | number | undefined | null>;

export function toQueryString(query: Query = {}): string {
  const params = new URLSearchParams();
  for (const [k, v] of Object.entries(query)) {
    if (v !== undefined && v !== null && v !== '') params.set(k, String(v));
  }
  const s = params.toString();
  return s ? `?${s}` : '';
}

export function createElofyApiClient(options: ElofyApiClientOptions) {
  const fetchImpl = options.fetchImpl ?? fetch;
  const baseUrl = options.baseUrl.replace(/\/$/, '');
  const timeoutMs = options.timeoutMs ?? 10_000;

  async function get<S extends z.ZodType>(
    path: string,
    schema: S,
    query?: Query,
    init?: RequestOptions,
  ): Promise<z.infer<S>> {
    const response = await fetchImpl(`${baseUrl}${path}${toQueryString(query)}`, {
      ...options.defaultInit,
      ...init,
      method: 'GET',
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(timeoutMs),
    } as RequestInit);
    const json: unknown = await response.json().catch(() => null);
    if (!response.ok) {
      const err = apiErrorSchema.safeParse(json);
      throw new ElofyApiError(
        response.status,
        err.success ? err.data.error : 'http_error',
        err.success ? err.data.message : `HTTP ${response.status}`,
      );
    }
    return schema.parse(json);
  }

  return {
    getHealth: (init?: RequestOptions): Promise<HealthResponse> =>
      get('/health', healthResponseSchema, undefined, init),

    getMetaFilters: (init?: RequestOptions): Promise<MetaFiltersResponse> =>
      get('/v1/meta/filters', metaFiltersResponseSchema, undefined, init),

    getTierList: (query: TierListQuery = {}, init?: RequestOptions): Promise<TierListResponse> =>
      get('/v1/tier-list', tierListResponseSchema, query, init),

    /** riotId no formato "Nome#TAG". */
    getSummoner: (
      query: { riotId: string; platform?: string; count?: number; start?: number; locale?: string },
      init?: RequestOptions,
    ): Promise<SummonerResponse> => get('/v1/summoner', summonerResponseSchema, query, init),

    getMatch: (
      matchId: string,
      query: { platform?: string; riotId?: string; locale?: string } = {},
      init?: RequestOptions,
    ): Promise<MatchDetail> =>
      get(`/v1/matches/${encodeURIComponent(matchId)}`, matchDetailSchema, query, init),

    getEsportsMatches: (
      query: { from?: string; to?: string; league?: string; team?: string } = {},
      init?: RequestOptions,
    ): Promise<EsportsResponse> => get('/v1/esports/matches', esportsResponseSchema, query, init),

    /** URL do .ics (para proxy/assinatura). */
    esportsIcsUrl: (query: { league?: string; team?: string; reminder?: number } = {}) =>
      `${baseUrl}/v1/esports/calendar.ics${toQueryString(query)}`,

    getDraft: (
      query: {
        champion: string;
        role: string;
        allies?: string;
        enemies?: string;
        locale?: string;
        tier?: string;
        patch?: string;
      },
      init?: RequestOptions,
    ): Promise<DraftResponse> => get('/v1/draft', draftResponseSchema, query, init),

    getOverview: (query: TierListQuery = {}, init?: RequestOptions): Promise<OverviewResponse> =>
      get('/v1/meta/overview', overviewResponseSchema, query, init),

    getStatus: (init?: RequestOptions): Promise<StatusResponse> =>
      get('/v1/meta/status', statusResponseSchema, undefined, init),

    getProGames: (
      slug: string,
      query: { role?: string; locale?: string } = {},
      init?: RequestOptions,
    ): Promise<ProGamesResponse> =>
      get(
        `/v1/champions/${encodeURIComponent(slug)}/pro-games`,
        proGamesResponseSchema,
        query,
        init,
      ),

    getItems: (locale?: string, init?: RequestOptions): Promise<ItemsResponse> =>
      get('/v1/items', itemsResponseSchema, { locale }, init),

    getRunes: (locale?: string, init?: RequestOptions): Promise<RunesResponse> =>
      get('/v1/runes', runesResponseSchema, { locale }, init),

    getSpells: (locale?: string, init?: RequestOptions): Promise<SpellsResponse> =>
      get('/v1/spells', spellsResponseSchema, { locale }, init),

    getChampions: (locale?: string, init?: RequestOptions): Promise<ChampionListResponse> =>
      get('/v1/champions', championListResponseSchema, { locale }, init),

    getChampion: (
      slug: string,
      query: ChampionQuery = {},
      init?: RequestOptions,
    ): Promise<ChampionResponse> =>
      get(`/v1/champions/${encodeURIComponent(slug)}`, championResponseSchema, query, init),
  };
}

export type ElofyApiClient = ReturnType<typeof createElofyApiClient>;
