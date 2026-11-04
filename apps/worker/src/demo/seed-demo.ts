/**
 * DEMONSTRAÇÃO LOCAL: preenche o banco com dados GERADOS (não reais) para ver o
 * site funcionando sem chave da Riot. Marca data_freshness "demo" e a interface
 * mostra o aviso. Recusa rodar em produção.
 *
 *   pnpm demo:seed            (usa DATABASE_URL)
 *   pnpm demo:seed --reset    (apaga o schema antes)
 */
import path from 'node:path';
import {
  champions,
  createDb,
  dataFreshness,
  esportsMatches,
  migrateDatabase,
  staticAssets,
} from '@elofy/db';
import { sql } from 'drizzle-orm';
import { aggregatePartition } from '../pipeline/aggregate';
import { loadPartition, saveMatch } from '../repositories/matches.repo';
import { DDRAGON_VERSION_KEY } from '../repositories/champions.repo';
import { replacePartitionStats } from '../repositories/stats.repo';
import {
  DEMO_CHAMPIONS,
  DEMO_DDRAGON_VERSION,
  DEMO_ITEMS,
  DEMO_RUNE_STYLES,
  DEMO_RUNES,
  DEMO_SPELLS,
} from './catalog';
import { generateMatch, rng } from './generate';

const TIERS = ['SILVER', 'GOLD', 'PLATINUM', 'EMERALD'];
const PATCH = '16.21';
const MATCHES_PER_TIER = Number(process.env.DEMO_MATCHES_PER_TIER ?? 900);

async function main() {
  if (process.env.NODE_ENV === 'production') throw new Error('demo:seed não roda em produção');
  const url =
    process.env.DATABASE_URL ?? 'postgresql://elofy:elofy_dev_change_me@localhost:5432/elofy';
  const db = createDb(url, { max: 4 });

  if (process.argv.includes('--reset')) {
    await db.execute(sql`drop schema if exists public cascade`);
    await db.execute(sql`drop schema if exists drizzle cascade`);
    await db.execute(sql`create schema public`);
  }
  await migrateDatabase(
    url,
    path.resolve(process.env.MIGRATIONS_DIR ?? '../../packages/db/drizzle'),
  );

  console.log('catálogo…');
  const version = DEMO_DDRAGON_VERSION;
  for (const locale of ['pt_BR', 'en_US', 'es_ES']) {
    await db
      .insert(champions)
      .values(
        DEMO_CHAMPIONS.map(
          ([championId, slug, name, tags, infoAttack, infoDefense, infoMagic]) => ({
            version,
            locale,
            championId,
            slug,
            name,
            tags,
            imageFull: `${slug}.png`,
            infoAttack,
            infoDefense,
            infoMagic,
            title: null,
          }),
        ),
      )
      .onConflictDoNothing();
    await db
      .insert(staticAssets)
      .values([
        ...DEMO_ITEMS.map(([assetId, name, tags]) => ({
          version,
          locale,
          kind: 'item',
          assetId,
          name,
          tags,
          imagePath: `/cdn/${version}/img/item/${assetId}.png`,
        })),
        ...DEMO_SPELLS.map(([assetId, name, file]) => ({
          version,
          locale,
          kind: 'spell',
          assetId,
          name,
          tags: [],
          imagePath: `/cdn/${version}/img/spell/${file}.png`,
        })),
        ...DEMO_RUNE_STYLES.map(([assetId, name]) => ({
          version,
          locale,
          kind: 'rune_style',
          assetId,
          name,
          tags: [],
          imagePath: null,
        })),
        ...DEMO_RUNES.map(([assetId, name]) => ({
          version,
          locale,
          kind: 'rune',
          assetId,
          name,
          tags: [],
          imagePath: null,
        })),
      ])
      .onConflictDoNothing();
  }
  await db
    .insert(dataFreshness)
    .values({ key: DDRAGON_VERSION_KEY, label: version })
    .onConflictDoUpdate({ target: dataFreshness.key, set: { label: version } });

  const start = Date.now() - 3600_000;
  for (const [ti, tier] of TIERS.entries()) {
    const r = rng(1000 + ti);
    process.stdout.write(`partidas ${tier}… `);
    for (let k = 0; k < MATCHES_PER_TIER; k++)
      await saveMatch(db, generateMatch(r, k, tier, ti, PATCH, start));
    const partition = { patch: PATCH, platform: 'BR1', queueId: 420, tier };
    const result = aggregatePartition(partition, await loadPartition(db, partition), new Date());
    await replacePartitionStats(db, partition, result);
    console.log(`${result.totalMatches} agregadas`);
  }

  console.log('calendário…');
  const day = 86_400_000;
  const base = new Date();
  base.setUTCHours(0, 0, 0, 0);
  const games: [string, string, string, number, number][] = [
    ['CBLOL', 'paiN Gaming', 'LOUD', 0, 20],
    ['CBLOL', 'FURIA', 'RED Canids', 1, 20],
    ['CBLOL', 'Vivo Keyd Stars', 'Fluxo W7M', 2, 22],
    ['LCK', 'T1', 'Gen.G', 1, 8],
    ['LCK', 'Hanwha Life Esports', 'Dplus KIA', 3, 10],
    ['LCK', 'KT Rolster', 'DRX', 5, 8],
    ['LPL', 'Bilibili Gaming', 'Top Esports', 2, 9],
    ['LPL', 'JD Gaming', 'Weibo Gaming', 4, 11],
    ['LEC', 'G2 Esports', 'Fnatic', 3, 17],
    ['LEC', 'Team Vitality', 'Movistar KOI', 6, 17],
    ['LCS', 'FlyQuest', 'Cloud9', 4, 22],
    ['LCS', 'Team Liquid', '100 Thieves', 7, 21],
    ['CBLOL', 'LOUD', 'FURIA', -2, 20],
    ['LCK', 'Gen.G', 'Hanwha Life Esports', -1, 8],
  ];
  await db.delete(esportsMatches).where(sql`${esportsMatches.source} = 'demo'`);
  await db.insert(esportsMatches).values(
    games.flatMap(([league, team1, team2, d, hour], i) =>
      [0, 7, 14].map((week) => {
        const startsAt = new Date(base.getTime() + (d + week) * day + hour * 3600_000);
        const past = startsAt.getTime() < Date.now();
        return {
          id: `demo:${i}:${week}`,
          source: 'demo',
          league,
          tournament: `${league}/2026 Season/Demo`,
          stage: `Week ${week / 7 + 1}`,
          team1,
          team2,
          startsAt,
          bestOf: league === 'CBLOL' || league === 'LCK' ? 3 : 1,
          team1Score: past ? 2 : null,
          team2Score: past ? 1 : null,
          winner: past ? 1 : null,
        };
      }),
    ),
  );
  await db
    .insert(dataFreshness)
    .values({ key: 'esports:sync', label: 'Demonstração (dados fictícios)' })
    .onConflictDoUpdate({
      target: dataFreshness.key,
      set: { label: 'Demonstração (dados fictícios)', updatedAt: new Date() },
    });
  await db
    .insert(dataFreshness)
    .values({ key: 'demo', label: 'Dados de demonstração gerados localmente' })
    .onConflictDoNothing();

  await db.close();
  console.log('pronto: dados de demonstração gravados.');
}

main().catch((error: unknown) => {
  console.error(error);
  process.exit(1);
});
