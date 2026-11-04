import { type Database } from '@elofy/db';
import { MATCH_QUEUE_IDS, type Metrics } from '@elofy/shared';
import { sql } from 'drizzle-orm';
import { type Benchmark } from './summarize';

/** Mínimo de jogadores-partida para considerar a média do elo confiável. */
export const BENCHMARK_MIN_SAMPLE = 30;

/**
 * Médias observáveis por elo + função nos últimos 30 dias (Solo/Duo, sem remakes).
 * Participação em abates usa os abates do time na própria partida.
 */
export async function loadBenchmarks(
  db: Database,
  platform: string,
  tiers: string[],
  role: string,
) {
  if (tiers.length === 0) return new Map<string, Benchmark>();
  const rows = await db.execute<{
    tier: string;
    n: number;
    cs_per_min: number;
    vision_per_min: number;
    deaths: number;
    kill_participation: number;
    damage_per_min: number;
  }>(sql`
    with p as (
      select pa.role, pa.kills, pa.deaths, pa.assists, pa.cs, pa.vision_score, pa.damage_to_champions,
             m.tier, m.duration_sec,
             sum(pa.kills) over (partition by pa.match_id, pa.team_id) as team_kills
      from participants pa
      join matches m on m.match_id = pa.match_id
      where m.platform = ${platform}
        and m.queue_id = ${MATCH_QUEUE_IDS.RANKED_SOLO_5x5}
        and m.is_remake = false
        and m.duration_sec > 0
        and m.game_started_at > now() - interval '30 days'
        and m.tier in (${sql.join(
          tiers.map((t) => sql`${t}`),
          sql`, `,
        )})
    )
    select tier,
           count(*)::int as n,
           avg(cs * 60.0 / duration_sec)::float as cs_per_min,
           avg(vision_score * 60.0 / duration_sec)::float as vision_per_min,
           avg(deaths)::float as deaths,
           avg(case when team_kills > 0 then (kills + assists)::float / team_kills else 0 end)::float as kill_participation,
           avg(damage_to_champions * 60.0 / duration_sec)::float as damage_per_min
    from p
    where role = ${role}
    group by tier
  `);

  const out = new Map<string, Benchmark>();
  for (const r of rows) {
    const metrics: Metrics | null =
      r.n >= BENCHMARK_MIN_SAMPLE
        ? {
            csPerMin: r.cs_per_min,
            visionPerMin: r.vision_per_min,
            deaths: r.deaths,
            killParticipation: r.kill_participation,
            damagePerMin: r.damage_per_min,
          }
        : null;
    out.set(r.tier, { metrics, sample: r.n });
  }
  return out;
}
