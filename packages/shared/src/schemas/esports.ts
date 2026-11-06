import { z } from 'zod';
import { roleSchema } from '../constants/riot';
import { ESPORTS_LEAGUE_CODES } from '../constants/esports';
import { localeSchema, statSchema } from './api';

/** "CBLOL,LCK" → ["CBLOL","LCK"]; vazio = todas as ligas. */
const leagueList = z
  .string()
  .max(100)
  .optional()
  .transform((v, ctx) => {
    if (!v) return [];
    const codes = v
      .split(',')
      .map((s) => s.trim().toUpperCase())
      .filter(Boolean);
    const invalid = codes.filter((c) => !(ESPORTS_LEAGUE_CODES as string[]).includes(c));
    if (invalid.length)
      ctx.addIssue({ code: 'custom', message: `liga inválida: ${invalid.join(', ')}` });
    return codes as (typeof ESPORTS_LEAGUE_CODES)[number][];
  });

const team = z
  .string()
  .trim()
  .max(40)
  .regex(/^[\p{L}\p{N} .'&-]*$/u, 'nome de time inválido')
  .optional();

export const esportsQuerySchema = z
  .object({
    from: z.iso.datetime({ offset: true }).optional(),
    to: z.iso.datetime({ offset: true }).optional(),
    league: leagueList,
    team,
  })
  .refine(
    (q) => !q.from || !q.to || Date.parse(q.from) <= Date.parse(q.to),
    'from deve ser antes de to',
  )
  .refine(
    (q) => !q.from || !q.to || Date.parse(q.to) - Date.parse(q.from) <= 120 * 86_400_000,
    'intervalo máximo de 120 dias',
  );
export type EsportsQuery = z.input<typeof esportsQuerySchema>;

export const icsQuerySchema = z.object({
  league: leagueList,
  team,
  reminder: z.coerce.number().int().min(0).max(1440).default(30),
});

export const esportsMatchSchema = z.object({
  id: z.string(),
  league: z.enum(ESPORTS_LEAGUE_CODES),
  tournament: z.string(),
  stage: z.string().nullable(),
  team1: z.string(),
  team2: z.string(),
  startsAt: z.string().datetime(),
  bestOf: z.number().int().nullable(),
  team1Score: z.number().int().nullable(),
  team2Score: z.number().int().nullable(),
  winner: z.union([z.literal(1), z.literal(2)]).nullable(),
});
export type EsportsMatchDto = z.infer<typeof esportsMatchSchema>;

export const esportsResponseSchema = z.object({
  matches: z.array(esportsMatchSchema),
  from: z.string().datetime(),
  to: z.string().datetime(),
  syncedAt: z.string().datetime().nullable(),
  attribution: z.string().nullable(),
});
export type EsportsResponse = z.infer<typeof esportsResponseSchema>;

const proIconSchema = z.object({
  name: z.string(),
  image: z.string().nullable(),
});

export const proGamesQuerySchema = z.object({
  role: roleSchema.optional(),
  locale: localeSchema,
});
export type ProGamesQuery = z.input<typeof proGamesQuerySchema>;

export const proGameSchema = z.object({
  id: z.string(),
  player: z.string(),
  team: z.string(),
  opponentTeam: z.string().nullable(),
  league: z.string().nullable(),
  region: z.string().nullable(),
  role: roleSchema,
  playedAt: z.string().datetime(),
  lengthSeconds: z.number().int().nullable(),
  kills: z.number().int(),
  deaths: z.number().int(),
  assists: z.number().int(),
  win: z.boolean().nullable(),
  keystone: proIconSchema.nullable(),
  items: z.array(proIconSchema),
  opponent: proIconSchema.extend({ slug: z.string().nullable() }).nullable(),
});

export const proGamesResponseSchema = z.object({
  sample: z.number().int(),
  stats: statSchema,
  kda: z.number(),
  keystone: proIconSchema.nullable(),
  commonItems: z.array(proIconSchema),
  games: z.array(proGameSchema),
  updatedAt: z.string().datetime().nullable(),
  attribution: z.string(),
});
export type ProGamesResponse = z.infer<typeof proGamesResponseSchema>;
