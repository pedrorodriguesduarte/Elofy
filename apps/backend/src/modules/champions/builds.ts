import { type Asset, type BuildOption, type ChampionBuilds, type Stat } from '@elofy/shared';
import { type Catalog } from '../stats/catalog';

export type OptionRow = {
  kind: string;
  optionKey: string;
  games: number;
  wins: number;
  winRate: number;
  winRateLow: number;
  winRateHigh: number;
  seal: string;
  pickRate: number;
};

export function toStat(r: Omit<OptionRow, 'kind' | 'optionKey' | 'pickRate'>): Stat {
  return {
    games: r.games,
    wins: r.wins,
    winRate: r.winRate,
    winRateLow: r.winRateLow,
    winRateHigh: r.winRateHigh,
    seal: r.seal as Stat['seal'],
  };
}

const ids = (text: string, sep: string) => text.split(sep).map(Number).filter(Number.isInteger);

/** Converte option_key em peças com nome/imagem. Formatos em docs/data-model.md. */
export function optionParts(kind: string, key: string, catalog: Catalog): Asset[] {
  switch (kind) {
    case 'keystone':
      return [catalog.asset('rune', Number(key))];
    case 'rune_page': {
      // "8000:8008-9111-9104-8014|8300:8304-8345|5005-5008-5011" (fragmentos ficam de fora)
      const [primary = '', secondary = ''] = key.split('|');
      const [pStyle = '', pPerks = ''] = primary.split(':');
      const [sStyle = '', sPerks = ''] = secondary.split(':');
      return [
        catalog.asset('rune_style', Number(pStyle)),
        ...ids(pPerks, '-').map((id) => catalog.asset('rune', id)),
        catalog.asset('rune_style', Number(sStyle)),
        ...ids(sPerks, '-').map((id) => catalog.asset('rune', id)),
      ];
    }
    case 'spells':
      return ids(key, '-').map((id) => catalog.asset('spell', id));
    case 'item':
      return [catalog.asset('item', Number(key))];
    case 'start_items':
      return ids(key, '-').map((id) => catalog.asset('item', id));
    case 'core_build':
      return ids(key, '>').map((id) => catalog.asset('item', id));
    default:
      return [];
  }
}

const KIND_TO_FIELD: Record<string, keyof ChampionBuilds> = {
  keystone: 'keystone',
  rune_page: 'runePage',
  spells: 'spells',
  item: 'items',
  start_items: 'startItems',
  core_build: 'coreBuild',
  skill_max: 'skillMax',
  skill_start: 'skillStart',
};

const LIMITS: Partial<Record<keyof ChampionBuilds, number>> = { items: 12 };

/** Agrupa por tipo, ordena por jogos e corta no top N. */
export function groupBuilds(rows: OptionRow[], catalog: Catalog, defaultLimit = 5): ChampionBuilds {
  const builds: ChampionBuilds = {
    keystone: [],
    runePage: [],
    spells: [],
    items: [],
    startItems: [],
    coreBuild: [],
    skillMax: [],
    skillStart: [],
  };
  for (const r of [...rows].sort((a, b) => b.games - a.games)) {
    const field = KIND_TO_FIELD[r.kind];
    if (!field) continue;
    if (builds[field].length >= (LIMITS[field] ?? defaultLimit)) continue;
    const option: BuildOption = {
      key: r.optionKey,
      stats: toStat(r),
      pickRate: r.pickRate,
      parts: optionParts(r.kind, r.optionKey, catalog),
    };
    builds[field].push(option);
  }
  return builds;
}
