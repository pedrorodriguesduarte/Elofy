/**
 * API contra Postgres real com dados semeados. Roda só com TEST_DATABASE_URL.
 */
import path from 'node:path';
import { createDb, type Database, migrateDatabase } from '@elofy/db';
import { sql } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { buildApp } from '../app';
import { loadBackendEnv } from '../config/env';
import { noopCache } from '../lib/cache';
import { clearCatalogMemo } from '../modules/stats/catalog';
import { loadBenchmarks } from '../modules/summoner/benchmarks';
import { seedApiFixtures, seedBenchmarkMatches, seedEsports, seedStaticCatalog } from './seed';

const url = process.env.TEST_DATABASE_URL;

describe.skipIf(!url)('API com Postgres', () => {
  let db: Database;
  let app: Awaited<ReturnType<typeof buildApp>>;

  beforeAll(async () => {
    const admin = createDb(url!, { max: 1 });
    await admin.execute(sql`drop schema if exists public cascade`);
    await admin.execute(sql`drop schema if exists drizzle cascade`);
    await admin.execute(sql`create schema public`);
    await admin.close();
    await migrateDatabase(url!, path.resolve(__dirname, '../../../../packages/db/drizzle'));
    db = createDb(url!);
    await seedApiFixtures(db);
    await seedBenchmarkMatches(db);
    await seedEsports(db);
    await seedStaticCatalog(db);
    clearCatalogMemo();
    app = await buildApp(loadBackendEnv({ NODE_ENV: 'test', LOG_LEVEL: 'silent' }), {
      db,
      cache: noopCache,
      riotHttp: null,
    });
  });

  afterAll(async () => {
    await app?.close();
    await db?.close();
  });

  it('/v1/meta/filters lista partições, patch mais recente e versão do Data Dragon', async () => {
    const res = await app.inject('/v1/meta/filters');
    expect(res.statusCode).toBe(200);
    const body = res.json();
    expect(body.latestPatch).toBe('16.21');
    expect(body.ddragonVersion).toBe('16.21.1');
    expect(body.partitions[0]).toMatchObject({
      platform: 'BR1',
      queue: 'RANKED_SOLO_5x5',
      tier: 'GOLD',
      patch: '16.21',
      totalMatches: 1000,
    });
    expect(body.partitions[0].updatedAt).toBe('2026-11-04T12:00:00.000Z');
  });

  it('/v1/tier-list escolhe patch recente + elo com mais dados e inclui nome/imagem', async () => {
    const res = await app.inject('/v1/tier-list?role=MIDDLE');
    expect(res.statusCode).toBe(200);
    const body = res.json();
    expect(body.partition).toMatchObject({ tier: 'GOLD', patch: '16.21' });
    expect(body.rows).toHaveLength(2);
    const ahri = body.rows.find((r: { champion: { slug: string } }) => r.champion.slug === 'Ahri');
    expect(ahri.champion.image).toBe(
      'https://ddragon.leagueoflegends.com/cdn/16.21.1/img/champion/Ahri.png',
    );
    expect(ahri.stats).toMatchObject({ games: 1000, wins: 530, seal: 'media' });
    expect(ahri.pickRate).toBe(1);
    expect(['S', 'A', 'B', 'C', 'D']).toContain(ahri.grade);
  });

  it('/v1/tier-list respeita elo e patch pedidos', async () => {
    const res = await app.inject('/v1/tier-list?tier=GOLD&patch=16.20');
    expect(res.json().rows).toHaveLength(1);
    expect(res.json().partition.patch).toBe('16.20');
  });

  it('/v1/tier-list sem dados devolve partição null', async () => {
    const res = await app.inject('/v1/tier-list?platform=KR');
    expect(res.json()).toEqual({ partition: null, rows: [] });
  });

  it('/v1/champions/:slug traz builds com nomes, matchups e comparação entre elos', async () => {
    const res = await app.inject('/v1/champions/ahri');
    expect(res.statusCode).toBe(200);
    const body = res.json();
    expect(body.champion).toMatchObject({
      id: 103,
      name: 'Ahri',
      title: 'a Raposa de Nove Caudas',
    });
    expect(body.role).toBe('MIDDLE');
    expect(body.roles.map((r: { role: string }) => r.role)).toEqual(['MIDDLE', 'TOP']);
    expect(body.summary.stats.games).toBe(1000);
    expect(body.builds.keystone[0].parts[0]).toEqual({
      id: 8112,
      name: 'Eletrocutar',
      image: 'https://ddragon.leagueoflegends.com/cdn/img/perk-images/Electrocute.png',
    });
    expect(body.builds.spells[0].parts.map((p: { name: string }) => p.name)).toEqual([
      'Flash',
      'Incendiar',
    ]);
    expect(body.builds.skillMax[0].key).toBe('Q>W>E');
    expect(body.matchups[0]).toMatchObject({
      opponent: { slug: 'Zed' },
      stats: { games: 100, wins: 60 },
    });
    expect(body.byTier.map((t: { tier: string }) => t.tier).sort()).toEqual(['GOLD', 'PLATINUM']);
  });

  it('/v1/champions/:slug com função pouco jogada', async () => {
    const body = (await app.inject('/v1/champions/Ahri?role=TOP')).json();
    expect(body.role).toBe('TOP');
    expect(body.summary.grade).toBe('?');
    expect(body.builds.keystone).toEqual([]);
  });

  it('/v1/champions lista em ordem alfabética', async () => {
    const body = (await app.inject('/v1/champions')).json();
    expect(body.ddragonVersion).toBe('16.21.1');
    expect(body.champions.map((c: { name: string }) => c.name)).toEqual(['Ahri', 'Garen', 'Zed']);
  });

  it('médias por elo/função para o gap (SQL com participação em abates)', async () => {
    const bench = await loadBenchmarks(db, 'BR1', ['GOLD', 'PLATINUM'], 'TOP');
    const gold = bench.get('GOLD')!;
    expect(gold.sample).toBe(40);
    expect(gold.metrics).toMatchObject({ csPerMin: 6, deaths: 5, damagePerMin: 600 });
    expect(gold.metrics?.visionPerMin).toBeCloseTo(0.6);
    // (4 + 6) / (5 × 4 abates do time)
    expect(gold.metrics?.killParticipation).toBeCloseTo(0.5);
    expect(bench.has('PLATINUM')).toBe(false);
  });

  it('/v1/esports/matches filtra por liga e time no intervalo padrão', async () => {
    const all = (await app.inject('/v1/esports/matches')).json();
    expect(all.matches.map((m: { id: string }) => m.id)).toEqual(['lp:1', 'lp:2', 'lp:3']);
    const lck = (await app.inject('/v1/esports/matches?league=lck')).json();
    expect(lck.matches).toHaveLength(2);
    expect(lck.matches[0]).toMatchObject({ team1: 'T1', winner: 1, team1Score: 2 });
    const team = (await app.inject('/v1/esports/matches?team=loud')).json();
    expect(team.matches.map((m: { id: string }) => m.id)).toEqual(['lp:1']);
  });

  it('/v1/esports/matches: curingas de LIKE são rejeitados na validação', async () => {
    expect(
      (await app.inject(`/v1/esports/matches?team=${encodeURIComponent('100%')}`)).statusCode,
    ).toBe(400);
    const res = (await app.inject('/v1/esports/matches?team=100')).json();
    expect(res.matches.map((m: { id: string }) => m.id)).toEqual(['lp:3']);
  });

  it('/v1/esports/matches valida liga e intervalo', async () => {
    expect((await app.inject('/v1/esports/matches?league=XYZ')).statusCode).toBe(400);
    expect(
      (await app.inject('/v1/esports/matches?from=2026-01-01T00:00:00Z&to=2026-12-31T00:00:00Z'))
        .statusCode,
    ).toBe(400);
    expect(
      (await app.inject(`/v1/esports/matches?team=${encodeURIComponent('<script>')}`)).statusCode,
    ).toBe(400);
  });

  it('/v1/esports/calendar.ics gera calendário com lembrete', async () => {
    const res = await app.inject('/v1/esports/calendar.ics?league=CBLOL&reminder=15');
    expect(res.statusCode).toBe(200);
    expect(res.headers['content-type']).toContain('text/calendar');
    expect(res.body).toContain('SUMMARY:[CBLOL] paiN Gaming vs LOUD');
    expect(res.body).toContain('TRIGGER:-PT15M');
    expect(res.body).not.toContain('T1 vs');
  });

  it('/v1/esports/calendar.ics filtra por time e usa o lembrete pedido', async () => {
    const res = await app.inject('/v1/esports/calendar.ics?team=t1&reminder=60');
    expect(res.statusCode).toBe(200);
    expect(res.body).toContain('SUMMARY:[LCK] T1 vs Gen.G');
    expect(res.body).not.toContain('LOUD');
    expect(res.body).not.toContain('DRX');
    expect(res.body.match(/BEGIN:VALARM/g)).toHaveLength(1);
    expect(res.body).toContain('TRIGGER:-PT60M');
    expect((await app.inject('/v1/esports/calendar.ics?reminder=5000')).statusCode).toBe(400);
  });

  it('/v1/draft reordena itens contra time físico', async () => {
    const neutral = (await app.inject('/v1/draft?champion=Ahri&role=MIDDLE')).json();
    expect(neutral.items.map((i: { item: { id: number } }) => i.item.id)).toEqual([6655, 3157]);
    const vsAd = (await app.inject('/v1/draft?champion=Ahri&role=MIDDLE&enemies=Zed,Garen')).json();
    expect(vsAd.enemyProfile.physical).toBeGreaterThan(0.6);
    expect(vsAd.enemyProfile).toMatchObject({ tanks: 1, assassins: 1, known: 2 });
    const zhonya = vsAd.items.find((i: { item: { id: number } }) => i.item.id === 3157);
    expect(zhonya.reasons).toContain('vsPhysical');
  });

  it('/v1/draft valida campeão repetido e inexistente', async () => {
    expect((await app.inject('/v1/draft?champion=Ahri&role=MIDDLE&enemies=Ahri')).statusCode).toBe(
      400,
    );
    expect(
      (await app.inject('/v1/draft?champion=Ahri&role=MIDDLE&enemies=Ninguem')).statusCode,
    ).toBe(404);
    expect(
      (await app.inject('/v1/draft?champion=Ahri&role=MIDDLE&enemies=a,b,c,d,e,f')).statusCode,
    ).toBe(400);
  });

  it('/v1/meta/filters traz patches reais do Data Dragon', async () => {
    const body = (await app.inject('/v1/meta/filters')).json();
    expect(body.patches).toEqual(['16.21', '16.20']);
    expect(body.currentPatch).toBe('16.21');
  });

  it('/v1/champions/:slug traz habilidades, skins e splash', async () => {
    const body = (await app.inject('/v1/champions/Ahri')).json();
    expect(body.details.splash).toBe(
      'https://ddragon.leagueoflegends.com/cdn/img/champion/splash/Ahri_0.jpg',
    );
    expect(body.details.abilities[1]).toMatchObject({
      key: 'Q',
      image: 'https://ddragon.leagueoflegends.com/cdn/16.21.1/img/spell/AhriQ.png',
    });
    expect(body.details.skins[1]).toMatchObject({
      name: 'Ahri Dinastia',
      loading: 'https://ddragon.leagueoflegends.com/cdn/img/champion/loading/Ahri_1.jpg',
    });
    expect(body.details.info).toEqual({ attack: 3, defense: 4, magic: 8 });
  });

  it("/v1/items só itens compráveis do Summoner's Rift (sem variantes de 6 dígitos)", async () => {
    const body = (await app.inject('/v1/items')).json();
    expect(body.items.map((i: { id: number }) => i.id)).toEqual([3089]);
    expect(body.items[0]).toMatchObject({ goldTotal: 3600, from: [1058], depth: 3 });
  });

  it('/v1/runes agrupa por árvore e linha; /v1/spells só modo clássico', async () => {
    const runes = (await app.inject('/v1/runes')).json();
    const dom = runes.trees.find((t: { id: number }) => t.id === 8100);
    expect(dom.rows[0].map((r: { name: string }) => r.name)).toEqual(['Eletrocutar']);
    const spells = (await app.inject('/v1/spells')).json();
    expect(spells.spells.map((s: { id: number }) => s.id)).toEqual([14]);
  });

  it('/v1/champions traz as rotas reais vindas das partidas', async () => {
    const body = (await app.inject('/v1/champions')).json();
    expect(body.rolesSample).toBeGreaterThan(0);
    // Nas partidas semeadas, o campeão 103 (Ahri) jogou sempre de BOTTOM; Zed (238) não jogou.
    expect(body.champions.find((c: { id: number }) => c.id === 103).roles).toEqual(['BOTTOM']);
    expect(body.champions.find((c: { id: number }) => c.id === 238).roles).toEqual([]);
  });

  it('/v1/draft sem partidas usa atributos do Data Dragon (Garen no topo)', async () => {
    const body = (await app.inject('/v1/draft?champion=Garen&role=TOP&enemies=Ahri')).json();
    expect(body.source).toBe('attributes');
    expect(body.items.every((i: { stats: unknown }) => i.stats === null)).toBe(true);
  });

  it('/v1/meta/overview: mais fortes, banidos, escolhidos e subiu/caiu vs patch anterior', async () => {
    const body = (await app.inject('/v1/meta/overview')).json();
    expect(body.partition).toMatchObject({ patch: '16.21', tier: 'GOLD' });
    expect(body.previousPatch).toBe('16.20');
    expect(body.mostBanned[0]).toMatchObject({ champion: { slug: 'Zed' }, role: null });
    expect(body.strongest[0].champion.slug).toBe('Zed');
    expect(body.risers[0]).toMatchObject({ champion: { slug: 'Ahri' }, role: 'MIDDLE' });
    expect(body.risers[0].delta).toBeCloseTo(0.53 - 0.4);
  });

  it('/v1/meta/status resume a situação dos dados', async () => {
    const body = (await app.inject('/v1/meta/status')).json();
    expect(body).toMatchObject({
      riotKeyConfigured: false,
      ddragonVersion: '16.21.1',
      currentPatch: '16.21',
      champions: 1,
    });
    expect(body.matches).toBeGreaterThan(0);
    expect(body.esportsMatches).toBe(4);
    // Página "Como calculamos": última agregação de cada patch, a mais recente entre os elos.
    expect(body.aggregationsByPatch).toEqual([
      { patch: '16.21', updatedAt: '2026-11-05T12:30:00.000Z' },
      { patch: '16.20', updatedAt: '2026-10-22T08:00:00.000Z' },
    ]);
    expect(body.lastAggregationAt).toBe('2026-11-05T12:30:00.000Z');
    // Por região (issue #47): o seed só tem partidas do BR1. Sem chave, nunca "parada".
    expect(body.byPlatform.map((r: { platform: string }) => r.platform)).toEqual(['BR1']);
    expect(body.byPlatform[0].matches).toBe(body.matches);
    expect(body.ingestStale).toBe(false);
  });

  it('/v1/champions/:slug inexistente → 404', async () => {
    const res = await app.inject('/v1/champions/NaoExiste');
    expect(res.statusCode).toBe(404);
  });

  it('todos os elos (issue #80): tier=ALL é aceito, o automático prefere ALL e o gráfico por elo não mostra ALL', async () => {
    const copy = sql`insert into champion_stats
      select patch, platform, queue_id, 'ALL', role, champion_id, games, wins, win_rate,
             win_rate_low, win_rate_high, seal, computed_at, bans, 1500, pick_rate, ban_rate
      from champion_stats where patch = '16.21' and tier = 'GOLD'`;
    const cols = await db.execute(sql`select column_name from information_schema.columns
      where table_name = 'champion_stats' order by ordinal_position`);
    // A cópia depende da ordem das colunas: o teste avisa se o schema mudar.
    expect((cols as unknown as { column_name: string }[]).map((c) => c.column_name)).toEqual([
      'patch',
      'platform',
      'queue_id',
      'tier',
      'role',
      'champion_id',
      'games',
      'wins',
      'win_rate',
      'win_rate_low',
      'win_rate_high',
      'seal',
      'computed_at',
      'bans',
      'total_matches',
      'pick_rate',
      'ban_rate',
    ]);
    await db.execute(copy);
    try {
      expect((await app.inject('/v1/tier-list?tier=ALL')).statusCode).toBe(200);
      const auto = (await app.inject('/v1/tier-list')).json();
      expect(auto.partition.tier).toBe('ALL');
      const champ = (
        await app.inject('/v1/champions/Ahri?role=MIDDLE&tier=GOLD&patch=16.21')
      ).json();
      expect(champ.byTier.map((t: { tier: string }) => t.tier)).not.toContain('ALL');
    } finally {
      await db.execute(sql`delete from champion_stats where tier = 'ALL'`);
    }
  });

  it('partida já coletada abre pelo banco sem chave da Riot (issue #106)', async () => {
    const id = 'BR1_9000000001';
    await db.execute(sql`insert into matches (match_id, platform, queue_id, game_version, patch,
      tier, game_started_at, duration_sec, is_remake)
      values (${id}, 'BR1', 420, '16.21.1.1', '16.21', 'GOLD', now(), 1800, false)`);
    await db.execute(sql`insert into players (puuid, platform, game_name, tag_line)
      values ('arquivo-1', 'BR1', 'Jogador', 'BR1') on conflict do nothing`);
    for (const [n, puuid, team] of [
      [1, 'arquivo-1', 100],
      [6, 'arquivo-2', 200],
    ] as const) {
      await db.execute(sql`insert into participants (match_id, participant_id, puuid, team_id,
        champion_id, role, win, kills, deaths, assists, cs, vision_score, gold_earned,
        damage_to_champions, items, trinket, spells, perks, stat_perks)
        values (${id}, ${n}, ${puuid}, ${team}, 103, 'MIDDLE', ${team === 100}, 5, 2, 7, 200,
        20, 11000, 21000, ARRAY[6655, 3157]::int[], 3340, ARRAY[4, 14]::int[],
        ARRAY[]::int[], ARRAY[]::int[])`);
    }
    try {
      const res = await app.inject(`/v1/matches/${id}?riotId=${encodeURIComponent('jogador#br1')}`);
      expect(res.statusCode).toBe(200);
      const body = res.json();
      expect(body.source).toBe('archive');
      expect(body.players).toHaveLength(2);
      const me = body.players.find((p: { you: boolean }) => p.you);
      expect(me).toMatchObject({ name: 'Jogador#BR1', level: null, kills: 5 });
      expect(me.items).toHaveLength(6);
      expect(me.items.filter(Boolean).map((i: { id: number }) => i.id)).toEqual([6655, 3157]);
      expect(JSON.stringify(body)).not.toContain('arquivo-1');
      // Partida que nunca foi coletada continua dizendo que a Riot não está disponível.
      expect((await app.inject('/v1/matches/BR1_9000000002')).statusCode).toBe(503);
    } finally {
      await db.execute(sql`delete from matches where match_id = ${id}`);
      await db.execute(sql`delete from players where puuid = 'arquivo-1'`);
    }
  });
});
