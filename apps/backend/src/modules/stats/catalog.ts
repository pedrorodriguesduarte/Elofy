import { type Database } from '@elofy/db';
import {
  type AppLocale,
  type Asset,
  type ChampionRef,
  DDRAGON_BASE_URL,
  DDRAGON_LOCALE,
} from '@elofy/shared';
import { getAssets, getChampions, getDdragonVersion } from './repository';

export type ChampionInfo = { attack: number; defense: number; magic: number };
type ChampionEntry = ChampionRef & { title: string | null; tags: string[] };

export type Catalog = {
  version: string | null;
  champion(id: number): ChampionEntry;
  championBySlug(slug: string): ChampionEntry | null;
  asset(kind: 'item' | 'rune' | 'rune_style' | 'spell', id: number): Asset;
  /** Perfil 0–10 do Data Dragon (null se não sincronizado). */
  info(championId: number): ChampionInfo | null;
  /** Tags do Data Dragon (itens). */
  tags(kind: 'item', id: number): string[];
  allChampions(): ChampionEntry[];
  /** Todos os assets de um tipo, com meta do Data Dragon. */
  list(
    kind: 'item' | 'rune' | 'rune_style' | 'spell',
  ): (Asset & { description: string | null; tags: string[]; meta: Record<string, unknown> })[];
};

const memo = new Map<string, { at: number; catalog: Catalog }>();
const MEMO_MS = 10 * 60_000;

/**
 * Nomes e imagens do Data Dragon para o locale. Fica em memória por 10 min
 * (é estático e muda só a cada patch).
 */
export async function loadCatalog(db: Database, locale: AppLocale): Promise<Catalog> {
  const version = await getDdragonVersion(db);
  const memoKey = `${version}:${locale}`;
  const cached = memo.get(memoKey);
  if (cached && Date.now() - cached.at < MEMO_MS) return cached.catalog;

  const dd = DDRAGON_LOCALE[locale];
  const [champs, assets] = version
    ? await Promise.all([getChampions(db, version, dd), getAssets(db, version, dd)])
    : [[], []];

  const byId = new Map<number, ChampionEntry>();
  const infoById = new Map<number, ChampionInfo>();
  const tagMap = new Map<string, string[]>();
  const bySlug = new Map<string, ChampionEntry>();
  for (const c of champs) {
    const entry: ChampionEntry = {
      id: c.championId,
      slug: c.slug,
      name: c.name,
      title: c.title,
      tags: c.tags,
      image: `${DDRAGON_BASE_URL}/cdn/${c.version}/img/champion/${c.imageFull}`,
    };
    byId.set(entry.id, entry);
    if (c.infoAttack !== null && c.infoDefense !== null && c.infoMagic !== null) {
      infoById.set(c.championId, {
        attack: c.infoAttack,
        defense: c.infoDefense,
        magic: c.infoMagic,
      });
    }
    bySlug.set(entry.slug.toLowerCase(), entry);
  }
  const assetMap = new Map<string, Asset>();
  const byKind = new Map<
    string,
    (Asset & { description: string | null; tags: string[]; meta: Record<string, unknown> })[]
  >();
  for (const a of assets) {
    if (a.tags.length) tagMap.set(`${a.kind}:${a.assetId}`, a.tags);
    const asset = {
      id: a.assetId,
      name: a.name,
      image: a.imagePath ? `${DDRAGON_BASE_URL}${a.imagePath}` : null,
    };
    assetMap.set(`${a.kind}:${a.assetId}`, asset);
    byKind.set(a.kind, [
      ...(byKind.get(a.kind) ?? []),
      { ...asset, description: a.description, tags: a.tags, meta: a.meta },
    ]);
  }

  const fallbackChampion = (id: number): ChampionEntry => ({
    id,
    slug: String(id),
    name: `Campeão ${id}`,
    title: null,
    tags: [],
    image: null,
  });

  const catalog: Catalog = {
    version,
    champion: (id) => byId.get(id) ?? fallbackChampion(id),
    championBySlug: (slug) => {
      const hit = bySlug.get(slug.toLowerCase());
      if (hit) return hit;
      // Sem catálogo sincronizado, aceita o id numérico.
      return /^\d+$/.test(slug) ? (byId.get(Number(slug)) ?? fallbackChampion(Number(slug))) : null;
    },
    asset: (kind, id) => assetMap.get(`${kind}:${id}`) ?? { id, name: `#${id}`, image: null },
    info: (id) => infoById.get(id) ?? null,
    tags: (kind, id) => tagMap.get(`${kind}:${id}`) ?? [],
    list: (kind) => byKind.get(kind) ?? [],
    allChampions: () => [...byId.values()].sort((a, b) => a.name.localeCompare(b.name, locale)),
  };
  memo.set(memoKey, { at: Date.now(), catalog });
  return catalog;
}

export function clearCatalogMemo() {
  memo.clear();
}
