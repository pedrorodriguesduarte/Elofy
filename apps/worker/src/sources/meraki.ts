import { championPositions, type Database } from '@elofy/db';
import { parseRole, type Role } from '@elofy/shared';
import { sql } from 'drizzle-orm';
import { z } from 'zod';

/** Dados abertos da Meraki Analytics (comunidade): rotas recomendadas de cada campeão. */
export const MERAKI_CHAMPIONS_URL =
  'https://cdn.merakianalytics.com/riot/lol/resources/latest/en-US/champions.json';
export const MERAKI_SOURCE = 'Meraki Analytics (comunidade)';

const schema = z.record(
  z.string(),
  z.looseObject({
    id: z.number().int(),
    key: z.string(),
    positions: z.array(z.string()).optional(),
  }),
);

/** "SUPPORT" da Meraki = "UTILITY" da Riot (teamPosition). */
export function toRiotRoles(positions: string[]): Role[] {
  return positions
    .map((p) => (p === 'SUPPORT' ? 'UTILITY' : p))
    .map((p) => parseRole(p))
    .filter((r): r is Role => r !== null);
}

export async function fetchMerakiPositions(fetchImpl: typeof fetch = fetch) {
  const res = await fetchImpl(MERAKI_CHAMPIONS_URL, { signal: AbortSignal.timeout(60_000) });
  if (!res.ok) throw new Error(`Meraki HTTP ${res.status}`);
  const data = schema.parse(await res.json());
  return Object.values(data).map((c) => ({
    championId: c.id,
    positions: toRiotRoles(c.positions ?? []),
  }));
}

export async function saveChampionPositions(
  db: Database,
  rows: { championId: number; positions: Role[] }[],
) {
  if (rows.length === 0) return 0;
  await db
    .insert(championPositions)
    .values(rows.map((r) => ({ ...r, source: MERAKI_SOURCE })))
    .onConflictDoUpdate({
      target: championPositions.championId,
      set: {
        positions: sql`excluded.positions`,
        source: sql`excluded.source`,
        syncedAt: sql`now()`,
      },
    });
  return rows.length;
}
