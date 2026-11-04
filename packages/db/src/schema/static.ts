import {
  integer,
  jsonb,
  pgTable,
  primaryKey,
  smallint,
  text,
  timestamp,
} from 'drizzle-orm/pg-core';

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
    /** Dados extras do Data Dragon (itens: preço, receita, mapas; runas: árvore/linha). */
    meta: jsonb('meta').$type<Record<string, unknown>>().notNull().default({}),
    syncedAt: timestamp('synced_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.version, t.locale, t.kind, t.assetId] })],
);

export const STATIC_ASSET_KINDS = ['item', 'rune', 'rune_style', 'spell'] as const;
export type StaticAssetKind = (typeof STATIC_ASSET_KINDS)[number];

/** Versões reais do Data Dragon (api/versions.json), da mais nova para a mais antiga. */
export const patches = pgTable('patches', {
  version: text('version').primaryKey(),
  patch: text('patch').notNull(),
  position: integer('position').notNull(),
  syncedAt: timestamp('synced_at', { withTimezone: true }).notNull().defaultNow(),
});

export type AbilityData = {
  key: 'P' | 'Q' | 'W' | 'E' | 'R';
  name: string;
  description: string;
  image: string;
  cooldown: string | null;
  cost: string | null;
  maxRank: number | null;
};
export type SkinData = { num: number; name: string };

/** Detalhes de cada campeão (champion/{Id}.json): habilidades, skins, lore e dicas. */
export const championDetails = pgTable(
  'champion_details',
  {
    version: text('version').notNull(),
    locale: text('locale').notNull(),
    championId: integer('champion_id').notNull(),
    lore: text('lore'),
    abilities: jsonb('abilities').$type<AbilityData[]>().notNull(),
    skins: jsonb('skins').$type<SkinData[]>().notNull(),
    allyTips: text('ally_tips').array().notNull(),
    enemyTips: text('enemy_tips').array().notNull(),
    partype: text('partype'),
    syncedAt: timestamp('synced_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.version, t.locale, t.championId] })],
);

/**
 * Rotas de cada campeão vindas de fonte comunitária (Meraki Analytics), usadas
 * só como reserva enquanto não há partidas coletadas da API da Riot.
 */
export const championPositions = pgTable('champion_positions', {
  championId: integer('champion_id').primaryKey(),
  source: text('source').notNull(),
  positions: text('positions').array().notNull(),
  syncedAt: timestamp('synced_at', { withTimezone: true }).notNull().defaultNow(),
});
