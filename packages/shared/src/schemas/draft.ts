import { z } from 'zod';
import { roleSchema } from '../constants/riot';
import {
  assetSchema,
  championRefSchema,
  partitionQuerySchema,
  partitionSchema,
  statSchema,
} from './api';

const slug = z.string().regex(/^[A-Za-z0-9]{1,40}$/, 'slug inválido');
const slugList = (max: number) =>
  z
    .string()
    .max(400)
    .optional()
    .transform((v) =>
      v
        ? v
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean)
        : [],
    )
    .pipe(z.array(slug).max(max));

export const draftQuerySchema = partitionQuerySchema.extend({
  champion: slug,
  role: roleSchema,
  allies: slugList(4),
  enemies: slugList(5),
});
export type DraftQuery = z.input<typeof draftQuerySchema>;

export const DRAFT_REASONS = [
  'popular',
  'strong',
  'vsMagic',
  'vsPhysical',
  'vsTanks',
  'vsBurst',
  'vsHeal',
  'vsCrowdControl',
  'lowSample',
  'fitsChampion',
] as const;
export type DraftReason = (typeof DRAFT_REASONS)[number];

export const damageProfileSchema = z.object({
  /** Fração estimada de dano físico/mágico (0–1), pela média de info.attack/info.magic do Data Dragon. */
  physical: z.number(),
  magic: z.number(),
  tanks: z.number().int(),
  assassins: z.number().int(),
  /** Campeões com cura no texto da habilidade (Data Dragon, locale da consulta). */
  healers: z.number().int(),
  /** Campeões com controle duro no texto da habilidade. Desaceleração não conta. */
  crowdControl: z.number().int(),
  known: z.number().int(),
});
export type DamageProfile = z.infer<typeof damageProfileSchema>;

export const draftResponseSchema = z.object({
  partition: partitionSchema.nullable(),
  champion: championRefSchema,
  role: roleSchema,
  allies: z.array(championRefSchema),
  enemies: z.array(championRefSchema),
  enemyProfile: damageProfileSchema,
  allyProfile: damageProfileSchema,
  /** stats = partidas reais do elo; attributes = atributos do Data Dragon (sem partidas ainda). */
  source: z.enum(['stats', 'attributes']),
  boots: assetSchema.nullable(),
  items: z.array(
    z.object({
      item: assetSchema,
      stats: statSchema.nullable(),
      pickRate: z.number().nullable(),
      score: z.number(),
      reasons: z.array(z.enum(DRAFT_REASONS)),
    }),
  ),
});
export type DraftResponse = z.infer<typeof draftResponseSchema>;
