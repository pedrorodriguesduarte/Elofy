import {
  type AbilityData,
  championDetails,
  champions,
  type Database,
  dataFreshness,
  patches,
  staticAssets,
  type StaticAssetKind,
} from '@elofy/db';
import {
  type DdragonChampionDetailDto,
  type DdragonChampionsDto,
  type DdragonItemsDto,
  type DdragonRunesDto,
  type DdragonSpellsDto,
} from '@elofy/riot-client';
import { patchFromGameVersion, withoutChromas } from '@elofy/shared';
import { sql } from 'drizzle-orm';
import { chunk } from '../lib/mask';

export const DDRAGON_VERSION_KEY = 'ddragon:version';

/** HTML do Data Dragon → texto (mantém quebras de linha). */
export function stripHtml(html: string | undefined | null): string | null {
  if (!html) return null;
  const text = html
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(li|p|stats|passive|active|rules|mainText)>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
  return text || null;
}

export async function savePatches(db: Database, versions: string[]): Promise<number> {
  // Só versões de jogo ("15.1.1"); o arquivo também traz versões antigas ("lolpatch_7.20").
  const rows = versions
    .filter((v) => /^\d+\.\d+\.\d+$/.test(v))
    .map((version, position) => ({
      version,
      patch: patchFromGameVersion(version) ?? version,
      position,
    }));
  for (const batch of chunk(rows, 500)) {
    await db
      .insert(patches)
      .values(batch)
      .onConflictDoUpdate({
        target: patches.version,
        set: { position: sql`excluded.position`, syncedAt: sql`now()` },
      });
  }
  return rows.length;
}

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
        tags: sql`excluded.tags`,
        infoAttack: sql`excluded.info_attack`,
        infoDefense: sql`excluded.info_defense`,
        infoMagic: sql`excluded.info_magic`,
        syncedAt: sql`now()`,
      },
    });
  return rows.length;
}

/** champion/{Id}.json → linha de champion_details. */
export function toChampionDetail(version: string, locale: string, dto: DdragonChampionDetailDto) {
  const c = Object.values(dto.data)[0];
  if (!c) return null;
  const keys = ['Q', 'W', 'E', 'R'] as const;
  const abilities: AbilityData[] = [
    {
      key: 'P',
      name: c.passive.name,
      description: stripHtml(c.passive.description) ?? '',
      image: `/cdn/${version}/img/passive/${c.passive.image.full}`,
      cooldown: null,
      cost: null,
      maxRank: null,
    },
    ...c.spells.slice(0, 4).map((s, i) => ({
      key: keys[i]!,
      name: s.name,
      description: stripHtml(s.description) ?? '',
      image: `/cdn/${version}/img/spell/${s.image.full}`,
      cooldown: s.cooldownBurn ?? null,
      cost: s.costBurn && s.costBurn !== '0' ? s.costBurn : null,
      maxRank: s.maxrank ?? null,
    })),
  ];
  return {
    version,
    locale,
    championId: Number(c.key),
    lore: c.lore ?? null,
    abilities,
    skins: withoutChromas(
      (c.skins ?? []).map((s) => ({
        num: s.num,
        name: s.name,
        parentSkin: typeof s.parentSkin === 'number' ? s.parentSkin : null,
      })),
    ).map(({ num, name }) => ({ num, name })),
    allyTips: c.allytips ?? [],
    enemyTips: c.enemytips ?? [],
    partype: c.partype ?? null,
  };
}

export async function saveChampionDetails(
  db: Database,
  rows: NonNullable<ReturnType<typeof toChampionDetail>>[],
): Promise<number> {
  for (const batch of chunk(rows, 50)) {
    await db
      .insert(championDetails)
      .values(batch)
      .onConflictDoUpdate({
        target: [championDetails.version, championDetails.locale, championDetails.championId],
        set: {
          lore: sql`excluded.lore`,
          abilities: sql`excluded.abilities`,
          skins: sql`excluded.skins`,
          allyTips: sql`excluded.ally_tips`,
          enemyTips: sql`excluded.enemy_tips`,
          syncedAt: sql`now()`,
        },
      });
  }
  return rows.length;
}

type AssetRow = {
  kind: StaticAssetKind;
  assetId: number;
  name: string;
  description: string | null;
  imagePath: string | null;
  tags: string[];
  meta: Record<string, unknown>;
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
      description: item.plaintext || null,
      imagePath: `/cdn/${version}/img/item/${item.image.full}`,
      tags: item.tags ?? [],
      meta: {
        details: stripHtml(item.description),
        goldTotal: item.gold?.total ?? null,
        goldBase: item.gold?.base ?? null,
        purchasable: item.gold?.purchasable ?? false,
        inStore: item.inStore ?? true,
        // Mapa 11 = Summoner's Rift.
        summonersRift: item.maps?.['11'] ?? false,
        from: (item.from ?? []).map(Number),
        into: (item.into ?? []).map(Number),
        depth: item.depth ?? 1,
        requiredChampion: item.requiredChampion ?? null,
      },
    });
  }
  for (const spell of Object.values(spells.data)) {
    rows.push({
      kind: 'spell',
      assetId: Number(spell.key),
      name: spell.name,
      description: stripHtml(spell.description),
      imagePath: `/cdn/${version}/img/spell/${spell.image.full}`,
      tags: [],
      meta: { modes: spell.modes ?? [], summonerLevel: spell.summonerLevel ?? null },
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
      meta: { key: style.key },
    });
    style.slots.forEach((slot, row) => {
      for (const rune of slot.runes) {
        rows.push({
          kind: 'rune',
          assetId: rune.id,
          name: rune.name,
          description: stripHtml(rune.shortDesc),
          imagePath: `/cdn/img/${rune.icon}`,
          tags: [],
          meta: { styleId: style.id, row, keystone: row === 0, details: stripHtml(rune.longDesc) },
        });
      }
    });
  }
  return rows;
}

export async function saveAssets(
  db: Database,
  version: string,
  locale: string,
  rows: AssetRow[],
): Promise<number> {
  for (const batch of chunk(rows, 500)) {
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
          imagePath: sql`excluded.image_path`,
          tags: sql`excluded.tags`,
          meta: sql`excluded.meta`,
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
