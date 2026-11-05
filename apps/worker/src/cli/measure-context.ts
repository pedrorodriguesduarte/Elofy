/**
 * Mede amostra para builds por contexto. Só lê. Não apaga nada.
 * Uso: pnpm --filter @elofy/worker measure:context
 *
 * O grão fino (composição inimiga × confronto × posição do item) não é calculado:
 * as faixas ainda são hipótese no ADR 0007. O script mostra o grão que já existe
 * no banco: campeão × rota × patch, e quantos têm ordem de compra.
 */
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { createDb } from '@elofy/db';
import { sql } from 'drizzle-orm';

function loadDotEnv() {
  const file = path.resolve(process.cwd(), '../../.env');
  if (!existsSync(file)) return;
  for (const line of readFileSync(file, 'utf8').split('\n')) {
    const m = /^([A-Z0-9_]+)=(.*)$/.exec(line.trim());
    if (m && process.env[m[1]!] === undefined) process.env[m[1]!] = m[2]!.replace(/^"|"$/g, '');
  }
}

async function main() {
  loadDotEnv();
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error('DATABASE_URL não definido (.env). Sem banco, a medição não roda.');
  const db = createDb(url, { max: 1 });
  try {
    const [totals] = await db.execute<{ matches: number; with_order: number }>(sql`
      select
        (select count(*)::int from matches where not is_remake) as matches,
        (select count(*)::int from participants where build_order is not null) as with_order
    `);
    const buckets = await db.execute<{ faixa: string; buckets: number; jogos: number }>(sql`
      with ctx as (
        select m.patch, p.champion_id, p.role, count(*)::int as n
        from participants p
        join matches m on m.match_id = p.match_id
        where not m.is_remake and p.role is not null
        group by m.patch, p.champion_id, p.role
      )
      select
        case
          when n >= 200 then 'alta (n >= 200)'
          when n >= 30 then 'media (30 <= n < 200)'
          else 'baixa (n < 30)'
        end as faixa,
        count(*)::int as buckets,
        coalesce(sum(n), 0)::int as jogos
      from ctx
      group by 1
      order by 1
    `);
    console.log(
      JSON.stringify(
        {
          // Com 0 partidas não há distribuição: a resposta é "não medido", nunca um número estimado.
          result: (totals?.matches ?? 0) === 0 ? 'não medido: banco vazio' : 'medido',
          grain: 'campeão × rota × patch',
          finerGrain:
            'composição × confronto × posição do item não calculado: faixas ainda são hipótese (ADR 0007)',
          matches: totals?.matches ?? 0,
          participantsWithBuildOrder: totals?.with_order ?? 0,
          buckets,
        },
        null,
        2,
      ),
    );
  } finally {
    await db.close();
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
