import { type Database } from '@elofy/db';
import { lookupKey, proPlayerLabel } from '@elofy/esports';
import {
  type AppLocale,
  computeConfidence,
  ESPORTS_LEAGUES,
  type ProGamesResponse,
  type Role,
  roleSchema,
} from '@elofy/shared';
import { notFound } from '../../lib/errors';
import { type Catalog, loadCatalog } from '../stats/catalog';
import { findProPlayerGames, getProGamesFreshness } from './pro-repository';

type Icon = { name: string; image: string | null };
type Stored = Awaited<ReturnType<typeof findProPlayerGames>>[number];

const ATTRIBUTION = 'Leaguepedia (lol.fandom.com), CC BY-SA 3.0';

function regionOf(league: string | null): string | null {
  if (!league) return null;
  return ESPORTS_LEAGUES.find((entry) => entry.code === league)?.region ?? null;
}

function mostCommon(names: string[]): string | null {
  const counts = new Map<string, number>();
  for (const name of names) counts.set(name, (counts.get(name) ?? 0) + 1);
  let best: string | null = null;
  let n = 0;
  for (const [name, count] of counts) {
    if (count > n) {
      best = name;
      n = count;
    }
  }
  return best;
}

/** Monta a resposta a partir das linhas já filtradas. `resolve` casa o nome inglês da fonte com o catálogo. */
export function presentProGames(
  rows: Stored[],
  updatedAt: Date | null,
  resolve: (kind: 'item' | 'rune' | 'champion', name: string) => Icon & { slug?: string | null },
): ProGamesResponse {
  const known = rows.filter((row) => row.win !== null);
  const wins = known.filter((row) => row.win).length;
  const confidence = computeConfidence(wins, known.length);
  const kills = rows.reduce((sum, row) => sum + row.kills, 0);
  const deaths = rows.reduce((sum, row) => sum + row.deaths, 0);
  const assists = rows.reduce((sum, row) => sum + row.assists, 0);
  const itemNames = rows.flatMap((row) =>
    row.items
      .split(';')
      .map((part) => part.trim())
      .filter(Boolean),
  );
  const keystoneName = mostCommon(rows.map((row) => row.keystone).filter((name) => name !== null));
  const commonNames = [...new Map(itemNames.map((name) => [name, 0])).keys()];
  const ranked = commonNames
    .map((name) => ({ name, count: itemNames.filter((item) => item === name).length }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name))
    .slice(0, 6);

  const icon = (kind: 'item' | 'rune', name: string): { name: string; image: string | null } => {
    const resolved = resolve(kind, name);
    return { name: resolved.name, image: resolved.image };
  };

  return {
    sample: rows.length,
    stats: {
      games: known.length,
      wins,
      winRate: confidence.rate,
      winRateLow: confidence.interval.lower,
      winRateHigh: confidence.interval.upper,
      seal: confidence.seal,
    },
    kda: deaths === 0 ? kills + assists : (kills + assists) / deaths,
    keystone: keystoneName ? icon('rune', keystoneName) : null,
    commonItems: ranked.map((item) => icon('item', item.name)),
    games: rows.flatMap((row) => {
      const role = roleSchema.safeParse(row.role);
      if (!role.success) return [];
      const opponent = row.opponentChampion ? resolve('champion', row.opponentChampion) : null;
      const itemNames = row.items
        .split(';')
        .map((part) => part.trim())
        .filter(Boolean);
      const shownItems = itemNames.map((name) => icon('item', name));
      if (row.trinket) shownItems.push(icon('item', row.trinket));
      return [
        {
          id: row.id,
          player: proPlayerLabel(row.player),
          team: row.team,
          opponentTeam: row.opponentTeam,
          league: row.league,
          region: regionOf(row.league),
          role: role.data,
          playedAt: row.playedAt.toISOString(),
          lengthSeconds: row.lengthSeconds,
          kills: row.kills,
          deaths: row.deaths,
          assists: row.assists,
          win: row.win,
          keystone: row.keystone ? icon('rune', row.keystone) : null,
          items: shownItems,
          opponent: opponent
            ? { name: opponent.name, image: opponent.image, slug: opponent.slug ?? null }
            : null,
        },
      ];
    }),
    updatedAt: updatedAt ? updatedAt.toISOString() : null,
    attribution: ATTRIBUTION,
  };
}

function indexCatalog(catalog: Catalog) {
  const items = new Map<string, { id: number; name: string }>();
  const runes = new Map<string, { id: number; name: string }>();
  const champions = new Map<string, { slug: string; name: string; image: string | null }>();
  for (const item of catalog.list('item')) {
    const key = lookupKey(item.name);
    if (!items.has(key)) items.set(key, item);
  }
  for (const rune of catalog.list('rune')) {
    const key = lookupKey(rune.name);
    if (!runes.has(key)) runes.set(key, rune);
  }
  for (const champion of catalog.allChampions()) {
    champions.set(lookupKey(champion.name), champion);
    champions.set(lookupKey(champion.slug), champion);
  }
  return { items, runes, champions };
}

export async function getProGames(
  db: Database,
  slug: string,
  locale: AppLocale,
  role: Role | undefined,
): Promise<ProGamesResponse> {
  const [local, english] = await Promise.all([
    loadCatalog(db, locale),
    locale === 'en' ? Promise.resolve(null) : loadCatalog(db, 'en'),
  ]);
  const champion = local.championBySlug(slug);
  if (!champion) throw notFound(`Campeão não encontrado: ${slug}`);
  const names = english ?? local;
  const index = indexCatalog(names);
  const shown = indexCatalog(local);
  const keys = [...new Set([lookupKey(champion.name), lookupKey(champion.slug)])];
  const [rows, fresh] = await Promise.all([
    findProPlayerGames(db, keys, role),
    getProGamesFreshness(db),
  ]);

  const resolve = (kind: 'item' | 'rune' | 'champion', name: string) => {
    if (kind === 'champion') {
      const hit = shown.champions.get(lookupKey(name)) ?? index.champions.get(lookupKey(name));
      return hit
        ? { name: hit.name, image: hit.image, slug: hit.slug }
        : { name, image: null, slug: null };
    }
    const table = kind === 'item' ? index.items : index.runes;
    const hit = table.get(lookupKey(name));
    if (!hit) return { name, image: null, slug: null };
    const asset = local.asset(kind, hit.id);
    return {
      name: asset.image || !asset.name.startsWith('#') ? asset.name : name,
      image: asset.image,
      slug: null,
    };
  };

  return presentProGames(rows, fresh?.updatedAt ?? null, resolve);
}
