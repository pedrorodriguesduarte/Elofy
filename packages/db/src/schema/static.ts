import { integer, pgTable, primaryKey, smallint, text, timestamp } from 'drizzle-orm/pg-core';

/** Catálogo Data Dragon versionado (campeões por versão + locale). */
export const champions = pgTable(
  'champions',
  {
    version: text('version').notNull(),
    locale: text('locale').notNull(),
    championId: integer('champion_id').notNull(),
    slug: text('slug').notNull(),
    name: text('name').notNull(),
    title: text('title'),
    tags: text('tags').array().notNull(),
    imageFull: text('image_full').notNull(),
    /** Notas 0–10 do Data Dragon (info.attack/defense/magic): perfil de dano/resistência. */
    infoAttack: smallint('info_attack'),
    infoDefense: smallint('info_defense'),
    infoMagic: smallint('info_magic'),
    syncedAt: timestamp('synced_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.version, t.locale, t.championId] })],
);

/**
 * Itens, runas, árvores de runas e feitiços do Data Dragon.
 * imagePath é relativo a ddragon.leagueoflegends.com (ex.: "/cdn/16.21.1/img/item/1055.png").
 */
export const staticAssets = pgTable(
  'static_assets',
  {
    version: text('version').notNull(),
    locale: text('locale').notNull(),
    kind: text('kind').notNull(),
    assetId: integer('asset_id').notNull(),
    name: text('name').notNull(),
    description: text('description'),
    imagePath: text('image_path'),
    /** Tags do Data Dragon (itens: Armor, SpellBlock, ArmorPenetration...). */
    tags: text('tags').array().notNull().default([]),
    syncedAt: timestamp('synced_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.version, t.locale, t.kind, t.assetId] })],
);

export const STATIC_ASSET_KINDS = ['item', 'rune', 'rune_style', 'spell'] as const;
export type StaticAssetKind = (typeof STATIC_ASSET_KINDS)[number];
