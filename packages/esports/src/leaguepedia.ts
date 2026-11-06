import { leagueFromOverviewPage } from '@elofy/shared';
import { z } from 'zod';
import { fetchLeaguepediaProGames } from './pro-games';
import { type EsportsCalendarSource, type EsportsMatch } from './types';

const HOST = 'lol.fandom.com';
const PAGE_SIZE = 500;

/**
 * Campos lidos da tabela Cargo "MatchSchedule".
 * Nomes e tipos conferidos em 2026-11-05 com `action=cargofields&table=MatchSchedule` (a tabela tem 73
 * campos; os 10 abaixo existem, com os tipos que o código espera: texto, `Datetime` e inteiros que a API
 * devolve como texto). Se algum mudar, a validação falha e o worker mantém a última agenda salva.
 * O que continua sem confirmação, por exigir dados reais: os padrões de OverviewPage por liga (ver
 * TODO(leaguepedia-schema) em packages/shared/src/constants/esports.ts).
 */
export const LEAGUEPEDIA_FIELDS = [
  'MatchId',
  'Team1',
  'Team2',
  'DateTime_UTC=DateTimeUTC',
  'OverviewPage',
  'Tab',
  'BestOf',
  'Team1Score',
  'Team2Score',
  'Winner',
] as const;

const nullableText = z
  .string()
  .nullish()
  .transform((v) => (v === undefined || v === null || v === '' ? null : v));

const rowSchema = z.object({
  title: z.object({
    MatchId: z.string().min(1),
    Team1: z.string(),
    Team2: z.string(),
    DateTimeUTC: z.string().min(1),
    OverviewPage: z.string(),
    Tab: nullableText,
    BestOf: nullableText,
    Team1Score: nullableText,
    Team2Score: nullableText,
    Winner: nullableText,
  }),
});

const responseSchema = z.union([
  z.object({ cargoquery: z.array(rowSchema) }),
  z.object({ error: z.object({ code: z.string(), info: z.string() }) }),
]);

export class LeaguepediaError extends Error {
  constructor(
    message: string,
    readonly retryable: boolean,
  ) {
    super(message);
  }
}

const toInt = (v: string | null) => {
  const n = v === null || v.trim() === '' ? NaN : Number(v);
  return Number.isInteger(n) ? n : null;
};

/** "2026-11-04 08:00:00" (UTC, sem fuso) → Date. */
export function parseUtc(value: string): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})(?::(\d{2}))?/.exec(value);
  if (!m) return null;
  const [, y, mo, d, h, mi, s] = m;
  return new Date(
    Date.UTC(Number(y), Number(mo) - 1, Number(d), Number(h), Number(mi), Number(s ?? 0)),
  );
}

export function toMatch(row: z.infer<typeof rowSchema>['title']): EsportsMatch | null {
  const league = leagueFromOverviewPage(row.OverviewPage);
  const startsAt = parseUtc(row.DateTimeUTC);
  if (!league || !startsAt) return null;
  const winner = toInt(row.Winner);
  return {
    id: `leaguepedia:${row.MatchId}`,
    source: 'leaguepedia',
    league,
    tournament: row.OverviewPage,
    stage: row.Tab,
    team1: row.Team1 || 'TBD',
    team2: row.Team2 || 'TBD',
    startsAt,
    bestOf: toInt(row.BestOf),
    team1Score: toInt(row.Team1Score),
    team2Score: toInt(row.Team2Score),
    winner: winner === 1 || winner === 2 ? winner : null,
  };
}

const sqlDate = (d: Date) => d.toISOString().slice(0, 19).replace('T', ' ');

/**
 * Adapter Leaguepedia (Cargo API, conteúdo CC BY-SA 3.0).
 * Consultas espaçadas: a API anônima limita forte (erro "ratelimited").
 */
export function createLeaguepediaSource(opts: {
  userAgent: string;
  fetchImpl?: typeof fetch;
  sleep?: (ms: number) => Promise<void>;
  pageDelayMs?: number;
  maxPages?: number;
}): EsportsCalendarSource {
  const fetchImpl = opts.fetchImpl ?? fetch;
  const sleep = opts.sleep ?? ((ms) => new Promise((r) => setTimeout(r, ms)));
  const pageDelay = opts.pageDelayMs ?? 3_000;
  const maxPages = opts.maxPages ?? 10;

  async function page(range: { from: Date; to: Date }, offset: number) {
    const url = new URL(`https://${HOST}/api.php`);
    url.search = new URLSearchParams({
      action: 'cargoquery',
      format: 'json',
      tables: 'MatchSchedule',
      fields: LEAGUEPEDIA_FIELDS.join(','),
      where: `DateTime_UTC >= "${sqlDate(range.from)}" AND DateTime_UTC <= "${sqlDate(range.to)}"`,
      order_by: 'DateTime_UTC',
      limit: String(PAGE_SIZE),
      offset: String(offset),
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
    return parsed.data.cargoquery.map((r) => r.title);
  }

  return {
    name: 'leaguepedia',
    attribution: 'Leaguepedia (lol.fandom.com), CC BY-SA 3.0',
    fetchProGames: (range) =>
      fetchLeaguepediaProGames(range, {
        userAgent: opts.userAgent,
        fetchImpl,
        sleep,
        pageDelayMs: pageDelay,
        maxPages: Math.min(maxPages, 3),
      }),
    async fetchMatches(range) {
      // Datas vêm só de Date (não do usuário): o where não recebe texto externo.
      const out: EsportsMatch[] = [];
      for (let i = 0; i < maxPages; i++) {
        if (i > 0) await sleep(pageDelay);
        const rows = await page(range, i * PAGE_SIZE);
        for (const row of rows) {
          const m = toMatch(row);
          if (m) out.push(m);
        }
        if (rows.length < PAGE_SIZE) break;
      }
      return out;
    },
  };
}
