import { MATCH_QUEUE_IDS } from '@elofy/shared';
import { UnrecoverableError } from 'bullmq';
import { maskPuuid } from '../lib/mask';
import { aggregatePartition } from '../pipeline/aggregate';
import { normalizeMatch } from '../pipeline/normalize';
import { mapPool } from '../lib/pool';
import { fetchMerakiPositions, saveChampionPositions } from '../sources/meraki';
import {
  markDdragonVersion,
  saveAssets,
  saveChampionDetails,
  saveChampions,
  savePatches,
  toAssetRows,
  toChampionDetail,
} from '../repositories/champions.repo';
import {
  listRecentPartitions,
  loadPartition,
  matchExists,
  saveMatch,
} from '../repositories/matches.repo';
import { saveEsportsMatches } from '../repositories/esports.repo';
import { saveLeagueEntries } from '../repositories/players.repo';
import { replacePartitionStats } from '../repositories/stats.repo';
import { type JobContext } from './context';
import { type JobMap, type JobName } from './definitions';

const DDRAGON_LOCALES = ['pt_BR', 'en_US', 'es_ES'];

function requireRiot(ctx: JobContext) {
  if (!ctx.riot) throw new UnrecoverableError('RIOT_API_KEY não configurada');
  return ctx.riot;
}

export const handlers: { [N in JobName]: (ctx: JobContext, data: JobMap[N]) => Promise<unknown> } =
  {
    /**
     * Catálogo estático real (Data Dragon): versões/patches, todos os campeões
     * com habilidades e skins, todos os itens, runas e feitiços, em pt_BR/en_US/es_ES.
     */
    async 'sync-ddragon'(ctx) {
      const versions = await ctx.ddragon.versions();
      const version = versions[0]!;
      const patchCount = await savePatches(ctx.db, versions);
      let championCount = 0;
      let detailCount = 0;
      let assets = 0;
      for (const locale of DDRAGON_LOCALES) {
        const list = await ctx.ddragon.champions(version, locale);
        championCount += await saveChampions(ctx.db, locale, list);
        const details = await mapPool(Object.values(list.data), 8, async (c) =>
          toChampionDetail(
            version,
            locale,
            await ctx.ddragon.championDetail(version, locale, c.id),
          ),
        );
        detailCount += await saveChampionDetails(
          ctx.db,
          details.filter((d) => d !== null),
        );
        const rows = toAssetRows(
          version,
          await ctx.ddragon.items(version, locale),
          await ctx.ddragon.summonerSpells(version, locale),
          await ctx.ddragon.runes(version, locale),
        );
        assets += await saveAssets(ctx.db, version, locale, rows);
        ctx.logger.info(
          { locale, champions: list && Object.keys(list.data).length },
          'Data Dragon: idioma sincronizado',
        );
      }
      // Só marca a versão depois de tudo gravado: a API nunca lê catálogo pela metade.
      await markDdragonVersion(ctx.db, version);
      // Rotas de reserva (comunidade); falha aqui não invalida o Data Dragon.
      let positions = 0;
      try {
        positions = await saveChampionPositions(ctx.db, await fetchMerakiPositions());
      } catch (error) {
        ctx.logger.warn(
          { err: (error as Error).message },
          'rotas de reserva (Meraki) indisponíveis',
        );
      }
      return {
        version,
        patches: patchCount,
        champions: championCount,
        details: detailCount,
        assets,
        positions,
      };
    },

    /** 1. Jogadores do elo/divisão (league-v4 em BR1). */
    async 'seed-players'(ctx, data) {
      const riot = requireRiot(ctx);
      const entries = (await riot.leagueEntries(data.queue, data.tier, data.division, 1)).slice(
        0,
        data.playerCap,
      );
      await saveLeagueEntries(ctx.db, riot.platform, entries);
      const queueId = MATCH_QUEUE_IDS[data.queue as keyof typeof MATCH_QUEUE_IDS];
      if (queueId === undefined)
        throw new UnrecoverableError(`Fila sem queueId mapeado: ${data.queue}`);
      const hour = new Date().toISOString().slice(0, 13);
      for (const e of entries) {
        await ctx.enqueue(
          'player-matches',
          { puuid: e.puuid, tier: data.tier, queueId, count: ctx.env.INGEST_MATCHES_PER_PLAYER },
          `pm:${e.puuid}:${hour}`,
        );
      }
      return { players: entries.length };
    },

    /** 2a. IDs de partidas ranqueadas do jogador (match-v5 em AMERICAS). */
    async 'player-matches'(ctx, data) {
      const riot = requireRiot(ctx);
      const ids = await riot.matchIdsByPuuid(data.puuid, {
        queue: data.queueId,
        type: 'ranked',
        start: 0,
        count: data.count,
      });
      let queued = 0;
      for (const matchId of ids) {
        if (await matchExists(ctx.db, matchId)) continue;
        await ctx.enqueue(
          'ingest-match',
          {
            matchId,
            tier: data.tier,
            queueId: data.queueId,
            withTimeline: ctx.env.INGEST_FETCH_TIMELINE,
          },
          `match:${matchId}`,
        );
        queued++;
      }
      ctx.logger.debug(
        { player: maskPuuid(data.puuid), found: ids.length, queued },
        'partidas do jogador',
      );
      return { found: ids.length, queued };
    },

    /** 2b. Detalhe (+ timeline opcional) → normaliza → grava de forma idempotente. */
    async 'ingest-match'(ctx, data) {
      const riot = requireRiot(ctx);
      if (await matchExists(ctx.db, data.matchId)) return { skipped: 'exists' };
      const match = await riot.match(data.matchId);
      if (!match) return { skipped: 'not_found' };
      if (match.info.queueId !== data.queueId) return { skipped: 'queue' };
      const timeline = data.withTimeline ? await riot.timeline(data.matchId) : null;
      const saved = await saveMatch(ctx.db, normalizeMatch(match, data.tier, timeline));
      return { saved };
    },

    /**
     * Calendário de campeonatos. Se a fonte falhar, nada é apagado:
     * a API continua servindo a última agenda salva (fallback).
     */
    async 'sync-esports'(ctx, data) {
      const day = 86_400_000;
      const now = Date.now();
      const range = {
        from: new Date(now - (data.daysBack ?? 30) * day),
        to: new Date(now + (data.daysAhead ?? 60) * day),
      };
      let matches;
      try {
        matches = await ctx.esports.fetchMatches(range);
      } catch (error) {
        const retryable = (error as { retryable?: boolean }).retryable === true;
        ctx.logger.warn(
          { source: ctx.esports.name, err: (error as Error).message },
          'calendário: fonte indisponível, mantendo última agenda',
        );
        if (!retryable) throw new UnrecoverableError((error as Error).message);
        throw error;
      }
      const saved = await saveEsportsMatches(ctx.db, matches, ctx.esports.attribution);
      return { source: ctx.esports.name, saved };
    },

    /** 3 + 4. Agrega e grava as tabelas de leitura. */
    async aggregate(ctx, data) {
      const partitions = data.partition ? [data.partition] : await listRecentPartitions(ctx.db);
      const summary = [];
      for (const partition of partitions) {
        const matches = await loadPartition(ctx.db, partition);
        const result = aggregatePartition(partition, matches, new Date());
        await replacePartitionStats(ctx.db, partition, result);
        summary.push({
          ...partition,
          matches: result.totalMatches,
          champions: result.championStats.length,
        });
      }
      ctx.logger.info({ partitions: summary }, 'agregação concluída');
      return summary;
    },
  };
