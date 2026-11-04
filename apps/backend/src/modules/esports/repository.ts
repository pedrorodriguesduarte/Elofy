import { type Database, dataFreshness, esportsMatches } from '@elofy/db';
import { and, asc, eq, gte, ilike, inArray, lte, or } from 'drizzle-orm';

export async function findEsportsMatches(
  db: Database,
  q: { from: Date; to: Date; leagues: string[]; team?: string | undefined },
) {
  // ilike com parâmetro (Drizzle parametriza); % e _ do usuário são escapados.
  const pattern = q.team ? `%${q.team.replace(/[\\%_]/g, (c) => `\\${c}`)}%` : null;
  return db
    .select()
    .from(esportsMatches)
    .where(
      and(
        gte(esportsMatches.startsAt, q.from),
        lte(esportsMatches.startsAt, q.to),
        q.leagues.length ? inArray(esportsMatches.league, q.leagues) : undefined,
        pattern
          ? or(ilike(esportsMatches.team1, pattern), ilike(esportsMatches.team2, pattern))
          : undefined,
      ),
    )
    .orderBy(asc(esportsMatches.startsAt))
    .limit(2000);
}

export async function getEsportsFreshness(db: Database) {
  const rows = await db
    .select()
    .from(dataFreshness)
    .where(eq(dataFreshness.key, 'esports:sync'))
    .limit(1);
  return rows[0] ?? null;
}
