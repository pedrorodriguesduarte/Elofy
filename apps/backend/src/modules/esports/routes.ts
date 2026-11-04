import { buildIcs, type EsportsMatch } from '@elofy/esports';
import {
  type EsportsLeagueCode,
  esportsQuerySchema,
  esportsResponseSchema,
  icsQuerySchema,
} from '@elofy/shared';
import { type FastifyPluginAsyncZod } from 'fastify-type-provider-zod';
import { z } from 'zod';
import { type AppDeps, requireDb } from '../../lib/deps';
import { findEsportsMatches, getEsportsFreshness } from './repository';

const DAY = 86_400_000;

type Row = Awaited<ReturnType<typeof findEsportsMatches>>[number];
const toDomain = (r: Row): EsportsMatch => ({
  ...r,
  league: r.league as EsportsLeagueCode,
  winner: r.winner === 1 || r.winner === 2 ? r.winner : null,
});

export const esportsRoutes =
  (deps: AppDeps, ttl: number): FastifyPluginAsyncZod =>
  async (app) => {
    app.get(
      '/v1/esports/matches',
      {
        schema: {
          tags: ['esports'],
          summary: 'Partidas de campeonatos no intervalo (padrão: 7 dias atrás a 45 à frente)',
          querystring: esportsQuerySchema,
          response: { 200: esportsResponseSchema },
        },
      },
      async (request) =>
        deps.cache.wrap(
          `esports:${JSON.stringify(request.query)}`,
          Math.min(ttl, 300),
          async () => {
            const db = requireDb(deps);
            const now = Date.now();
            const from = request.query.from
              ? new Date(request.query.from)
              : new Date(now - 7 * DAY);
            const to = request.query.to ? new Date(request.query.to) : new Date(now + 45 * DAY);
            const [rows, fresh] = await Promise.all([
              findEsportsMatches(db, {
                from,
                to,
                leagues: request.query.league,
                team: request.query.team,
              }),
              getEsportsFreshness(db),
            ]);
            return {
              matches: rows.map((r) => ({ ...toDomain(r), startsAt: r.startsAt.toISOString() })),
              from: from.toISOString(),
              to: to.toISOString(),
              syncedAt: fresh ? fresh.updatedAt.toISOString() : null,
              attribution: fresh?.label ?? null,
            };
          },
        ),
    );

    app.get(
      '/v1/esports/calendar.ics',
      {
        schema: {
          tags: ['esports'],
          summary: 'Calendário .ics assinável (webcal) com lembrete antes de cada partida',
          querystring: icsQuerySchema,
          response: { 200: z.string() },
        },
      },
      async (request, reply) => {
        const db = requireDb(deps);
        const now = Date.now();
        const [rows, fresh] = await Promise.all([
          findEsportsMatches(db, {
            from: new Date(now - 14 * DAY),
            to: new Date(now + 90 * DAY),
            leagues: request.query.league,
            team: request.query.team,
          }),
          getEsportsFreshness(db),
        ]);
        const leagues = request.query.league.length ? request.query.league.join(', ') : 'LoL';
        const body = buildIcs(rows.map(toDomain), {
          name: `Elofy · ${leagues}${request.query.team ? ` · ${request.query.team}` : ''}`,
          attribution: fresh?.label ?? 'Leaguepedia (CC BY-SA 3.0)',
          reminderMinutes: request.query.reminder,
        });
        reply
          .header('content-type', 'text/calendar; charset=utf-8')
          .header('content-disposition', 'inline; filename="elofy-esports.ics"')
          .header('cache-control', 'public, max-age=1800');
        return body;
      },
    );
  };
