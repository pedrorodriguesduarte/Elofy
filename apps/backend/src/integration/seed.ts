import {
  championDetails,
  patches,
  esportsMatches,
  matches,
  participants,
  buildOptionStats,
  champions,
  championStats,
  type Database,
  dataFreshness,
  matchupStats,
  staticAssets,
} from '@elofy/db';
import { computeConfidence } from '@elofy/shared';
import { sql } from 'drizzle-orm';

const computedAt = new Date('2026-11-04T12:00:00Z');

function stat(wins: number, games: number) {
  const c = computeConfidence(wins, games);
  return {
    games,
    wins,
    winRate: c.rate,
    winRateLow: c.interval.lower,
    winRateHigh: c.interval.upper,
    seal: c.seal,
    computedAt,
  };
}

/** Dados mínimos e previsíveis para testar a API ponta a ponta. */
export async function seedApiFixtures(db: Database) {
  const version = '16.21.1';
  await db.insert(dataFreshness).values([
    { key: 'ddragon:version', label: version },
    // Mesma forma que o worker grava ao agregar (stats.repo.ts).
    {
      key: 'stats:BR1:420:GOLD:16.21',
      label: '20 partidas',
      updatedAt: new Date('2026-11-05T12:00:00Z'),
    },
    {
      key: 'stats:BR1:420:SILVER:16.21',
      label: '5 partidas',
      updatedAt: new Date('2026-11-05T12:30:00Z'),
    },
    {
      key: 'stats:BR1:420:GOLD:16.20',
      label: '8 partidas',
      updatedAt: new Date('2026-10-22T08:00:00Z'),
    },
  ]);
  await db.insert(champions).values([
    {
      version,
      locale: 'pt_BR',
      championId: 103,
      slug: 'Ahri',
      name: 'Ahri',
      title: 'a Raposa de Nove Caudas',
      tags: ['Mage'],
      imageFull: 'Ahri.png',
      infoAttack: 3,
      infoDefense: 4,
      infoMagic: 8,
    },
    {
      version,
      locale: 'pt_BR',
      championId: 238,
      slug: 'Zed',
      name: 'Zed',
      title: 'o Mestre das Sombras',
      tags: ['Assassin'],
      imageFull: 'Zed.png',
      infoAttack: 9,
      infoDefense: 2,
      infoMagic: 1,
    },
    {
      version,
      locale: 'pt_BR',
      championId: 86,
      slug: 'Garen',
      name: 'Garen',
      title: 'o Poder de Demacia',
      tags: ['Fighter', 'Tank'],
      imageFull: 'Garen.png',
      infoAttack: 7,
      infoDefense: 7,
      infoMagic: 1,
    },
  ]);
  await db.insert(staticAssets).values([
    {
      version,
      locale: 'pt_BR',
      kind: 'rune',
      assetId: 8112,
      name: 'Eletrocutar',
      imagePath: '/cdn/img/perk-images/Electrocute.png',
    },
    {
      version,
      locale: 'pt_BR',
      kind: 'item',
      assetId: 6655,
      name: 'Tormento de Luden',
      imagePath: '/cdn/16.21.1/img/item/6655.png',
      tags: ['SpellDamage'],
    },
    {
      version,
      locale: 'pt_BR',
      kind: 'item',
      assetId: 3157,
      name: 'Ampulheta de Zhonya',
      imagePath: '/cdn/16.21.1/img/item/3157.png',
      tags: ['SpellDamage', 'Armor'],
    },
    {
      version,
      locale: 'pt_BR',
      kind: 'spell',
      assetId: 4,
      name: 'Flash',
      imagePath: '/cdn/16.21.1/img/spell/SummonerFlash.png',
    },
  ]);

  const base = { platform: 'BR1', queueId: 420, totalMatches: 1000 };
  const rows = [
    { patch: '16.21', tier: 'GOLD', role: 'MIDDLE', championId: 103, ...stat(530, 1000), bans: 50 },
    { patch: '16.21', tier: 'GOLD', role: 'MIDDLE', championId: 238, ...stat(480, 900), bans: 300 },
    { patch: '16.21', tier: 'GOLD', role: 'TOP', championId: 86, ...stat(260, 500), bans: 10 },
    { patch: '16.21', tier: 'GOLD', role: 'TOP', championId: 103, ...stat(3, 5), bans: 50 },
    {
      patch: '16.21',
      tier: 'PLATINUM',
      role: 'MIDDLE',
      championId: 103,
      ...stat(100, 200),
      bans: 5,
    },
    { patch: '16.20', tier: 'GOLD', role: 'MIDDLE', championId: 103, ...stat(40, 100), bans: 1 },
  ].map((r) => ({
    ...base,
    ...r,
    totalMatches: r.tier === 'PLATINUM' ? 400 : r.patch === '16.20' ? 100 : 1000,
    pickRate: r.games / 1000,
    banRate: r.bans / 1000,
  }));
  await db.insert(championStats).values(rows);

  const grain = {
    patch: '16.21',
    platform: 'BR1',
    queueId: 420,
    tier: 'GOLD',
    role: 'MIDDLE',
    championId: 103,
  };
  await db.insert(buildOptionStats).values([
    { ...grain, kind: 'keystone', optionKey: '8112', ...stat(500, 900), pickRate: 0.9 },
    { ...grain, kind: 'item', optionKey: '6655', ...stat(400, 700), pickRate: 0.7 },
    { ...grain, kind: 'item', optionKey: '3157', ...stat(150, 300), pickRate: 0.3 },
    { ...grain, kind: 'spells', optionKey: '4-14', ...stat(500, 950), pickRate: 0.95 },
    { ...grain, kind: 'skill_max', optionKey: 'Q>W>E', ...stat(300, 600), pickRate: 0.6 },
  ]);
  await db.insert(matchupStats).values([{ ...grain, opponentChampionId: 238, ...stat(60, 100) }]);
}

/** 20 partidas Ouro recentes (40 jogadores TOP) para as médias do gap. */
export async function seedBenchmarkMatches(db: Database) {
  const now = Date.now();
  for (let k = 0; k < 20; k++) {
    const matchId = `BR1_BENCH_${k}`;
    await db.insert(matches).values({
      matchId,
      platform: 'BR1',
      queueId: 420,
      gameVersion: '16.21.1.1',
      patch: '16.21',
      tier: 'GOLD',
      gameStartedAt: new Date(now - k * 3600_000),
      durationSec: 1800,
      isRemake: false,
    });
    await db.insert(participants).values(
      Array.from({ length: 10 }, (_, i) => ({
        matchId,
        participantId: i + 1,
        puuid: `bench-${k}-${i}`,
        teamId: i < 5 ? 100 : 200,
        championId: 100 + i,
        role: ['TOP', 'JUNGLE', 'MIDDLE', 'BOTTOM', 'UTILITY'][i % 5]!,
        win: i < 5,
        kills: 4,
        deaths: 5,
        assists: 6,
        cs: 180,
        visionScore: 18,
        goldEarned: 10000,
        damageToChampions: 18000,
        items: [],
        spells: [4, 14],
        perks: [],
        statPerks: [],
      })),
    );
  }
}

export async function seedEsports(db: Database) {
  const base = Date.now();
  const h = 3_600_000;
  await db.insert(esportsMatches).values([
    {
      id: 'lp:1',
      source: 'leaguepedia',
      league: 'CBLOL',
      tournament: 'CBLOL/2026',
      stage: 'Week 1',
      team1: 'paiN Gaming',
      team2: 'LOUD',
      startsAt: new Date(base + 24 * h),
      bestOf: 3,
    },
    {
      id: 'lp:2',
      source: 'leaguepedia',
      league: 'LCK',
      tournament: 'LCK/2026',
      stage: 'Week 1',
      team1: 'T1',
      team2: 'Gen.G',
      startsAt: new Date(base + 48 * h),
      bestOf: 3,
      team1Score: 2,
      team2Score: 0,
      winner: 1,
    },
    {
      id: 'lp:3',
      source: 'leaguepedia',
      league: 'LCK',
      tournament: 'LCK/2026',
      stage: 'Week 1',
      team1: 'DRX',
      team2: '100% Team',
      startsAt: new Date(base + 72 * h),
      bestOf: 1,
    },
    {
      id: 'lp:old',
      source: 'leaguepedia',
      league: 'LEC',
      tournament: 'LEC/2025',
      stage: null,
      team1: 'G2',
      team2: 'FNC',
      startsAt: new Date(base - 200 * 24 * h),
      bestOf: 1,
    },
  ]);
}

/** Catálogo estático no formato gravado pelo sync-ddragon. */
export async function seedStaticCatalog(db: Database) {
  const version = '16.21.1';
  await db.insert(patches).values([
    { version: '16.21.1', patch: '16.21', position: 0 },
    { version: '16.20.1', patch: '16.20', position: 1 },
    { version: '16.20.0', patch: '16.20', position: 2 },
  ]);
  await db.insert(championDetails).values({
    version,
    locale: 'pt_BR',
    championId: 103,
    lore: 'História da Ahri',
    abilities: [
      {
        key: 'P',
        name: 'Essência',
        description: 'Cura',
        image: '/cdn/16.21.1/img/passive/Ahri_P.png',
        cooldown: null,
        cost: null,
        maxRank: null,
      },
      {
        key: 'Q',
        name: 'Orbe',
        description: 'Dano',
        image: '/cdn/16.21.1/img/spell/AhriQ.png',
        cooldown: '7',
        cost: '55',
        maxRank: 5,
      },
    ],
    skins: [
      { num: 0, name: 'default' },
      { num: 1, name: 'Ahri Dinastia' },
    ],
    allyTips: ['Use o Charme'],
    enemyTips: ['Fique atrás dos minions'],
    partype: 'Mana',
  });
  await db.insert(staticAssets).values([
    {
      version,
      locale: 'pt_BR',
      kind: 'item',
      assetId: 3089,
      name: 'Capuz da Morte',
      imagePath: '/cdn/16.21.1/img/item/3089.png',
      tags: ['SpellDamage'],
      meta: {
        summonersRift: true,
        purchasable: true,
        goldTotal: 3600,
        from: [1058],
        into: [],
        depth: 3,
      },
    },
    {
      version,
      locale: 'pt_BR',
      kind: 'item',
      assetId: 9999,
      name: 'Item de ARAM',
      imagePath: null,
      tags: [],
      meta: { summonersRift: false, purchasable: true },
    },
    {
      // Variante da Arena que o Data Dragon marca como Summoner's Rift (issue #33).
      version,
      locale: 'pt_BR',
      kind: 'item',
      assetId: 663056,
      name: 'Coroa do Rei Demoníaco',
      imagePath: '/cdn/16.21.1/img/item/663056.png',
      tags: ['SpellDamage'],
      meta: { summonersRift: true, purchasable: true, inStore: true, goldTotal: 2500, depth: 1 },
    },
    {
      version,
      locale: 'pt_BR',
      kind: 'rune_style',
      assetId: 8100,
      name: 'Dominação',
      imagePath: '/cdn/img/perk-images/Styles/7200_Domination.png',
    },
    {
      version,
      locale: 'pt_BR',
      kind: 'spell',
      assetId: 14,
      name: 'Incendiar',
      imagePath: '/cdn/16.21.1/img/spell/SummonerDot.png',
      meta: { modes: ['CLASSIC'] },
    },
  ]);
  await db
    .update(staticAssets)
    .set({ meta: { styleId: 8100, row: 0, keystone: true } })
    .where(sql`kind = 'rune' and asset_id = 8112`);
}
