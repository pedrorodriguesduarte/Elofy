import {
  champions,
  type Database,
  dataFreshness,
  staticAssets,
  type StaticAssetKind,
} from '@elofy/db';
import {
  type DdragonChampionsDto,
  type DdragonItemsDto,
  type DdragonRunesDto,
  type DdragonSpellsDto,
} from '@elofy/riot-client';
import { sql } from 'drizzle-orm';
import { chunk } from '../lib/mask';

export const DDRAGON_VERSION_KEY = 'ddragon:version';

export async function saveChampions(
  db: Database,
  locale: string,
  dto: DdragonChampionsDto,
): Promise<number> {
  const rows = Object.values(dto.data).map((c) => ({
    version: dto.version,
    locale,
    championId: Number(c.key),
    slug: c.id,
    name: c.name,
    title: c.title ?? null,
    tags: c.tags ?? [],
    imageFull: c.image.full,
    infoAttack: c.info?.attack ?? null,
    infoDefense: c.info?.defense ?? null,
    infoMagic: c.info?.magic ?? null,
  }));
  if (rows.length === 0) return 0;
  await db
    .insert(champions)
    .values(rows)
    .onConflictDoUpdate({
      target: [champions.version, champions.locale, champions.championId],
      set: {
        name: sql`excluded.name`,
        title: sql`excluded.title`,
        infoAttack: sql`excluded.info_attack`,
        infoDefense: sql`excluded.info_defense`,
        infoMagic: sql`excluded.info_magic`,
        syncedAt: sql`now()`,
      },
    });
  return rows.length;
}

type AssetRow = {
  kind: StaticAssetKind;
  assetId: number;
  name: string;
  description: string | null;
  imagePath: string | null;
  tags: string[];
};

/** Converte item.json, summoner.json e runesReforged.json em linhas de static_assets. */
export function toAssetRows(
  version: string,
  items: DdragonItemsDto,
  spells: DdragonSpellsDto,
  runes: DdragonRunesDto,
): AssetRow[] {
  const rows: AssetRow[] = [];
  for (const [id, item] of Object.entries(items.data)) {
    const assetId = Number(id);
    if (!Number.isInteger(assetId)) continue;
    rows.push({
      kind: 'item',
      assetId,
      name: item.name,
      description: item.plaintext ?? null,
      imagePath: `/cdn/${version}/img/item/${item.image.full}`,
      tags: item.tags ?? [],
    });
  }
  for (const spell of Object.values(spells.data)) {
    rows.push({
      kind: 'spell',
      assetId: Number(spell.key),
      name: spell.name,
      description: null,
      imagePath: `/cdn/${version}/img/spell/${spell.image.full}`,
      tags: [],
    });
  }
  for (const style of runes) {
    rows.push({
      kind: 'rune_style',
      assetId: style.id,
      name: style.name,
      description: null,
      imagePath: `/cdn/img/${style.icon}`,
      tags: [],
    });
    for (const slot of style.slots) {
      for (const rune of slot.runes) {
        rows.push({
          kind: 'rune',
          assetId: rune.id,
          name: rune.name,
          description: rune.shortDesc ? rune.shortDesc.replace(/<[^>]*>/g, '') : null,
          imagePath: `/cdn/img/${rune.icon}`,
          tags: [],
        });
      }
    }
  }
  return rows;
}

export async function saveAssets(
  db: Database,
  version: string,
  locale: string,
  rows: AssetRow[],
): Promise<number> {
  for (const batch of chunk(rows, 1000)) {
    await db
      .insert(staticAssets)
      .values(batch.map((r) => ({ ...r, version, locale })))
      .onConflictDoUpdate({
        target: [
          staticAssets.version,
          staticAssets.locale,
          staticAssets.kind,
          staticAssets.assetId,
        ],
        set: {
          name: sql`excluded.name`,
          description: sql`excluded.description`,
          tags: sql`excluded.tags`,
          syncedAt: sql`now()`,
        },
      });
  }
  return rows.length;
}

/** Marca a versão corrente do Data Dragon (a API usa para montar nomes e imagens). */
export async function markDdragonVersion(db: Database, version: string): Promise<void> {
  await db
    .insert(dataFreshness)
    .values({ key: DDRAGON_VERSION_KEY, label: version })
    .onConflictDoUpdate({
      target: dataFreshness.key,
      set: { label: version, updatedAt: sql`now()` },
    });
}
