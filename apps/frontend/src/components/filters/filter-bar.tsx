'use client';

import {
  ALL_TIERS,
  ALL_TIERS_PARTITION,
  comparePatchDesc,
  type PartitionInfo,
  RIOT_PLATFORMS,
  ROLES,
} from '@elofy/shared';
import { useTranslations } from 'next-intl';
import { RoleIcon } from '@/components/ui/role-icon';
import { REGION_SHORT } from '@/lib/regions';
import { ChampionPicker, type ChampionOption } from './champion-picker';
import { FilterMenu } from './filter-menu';
import { FilterRail } from './filter-rail';

type Field = 'platform' | 'role' | 'tier' | 'patch' | 'queue';

export type FilterValues = {
  platform?: string | undefined;
  role?: string | undefined;
  tier?: string | undefined;
  patch?: string | undefined;
  queue?: string | undefined;
  opponent?: string | undefined;
};

/** Mantido para quem já importava o tipo do seletor antigo. */
export type OpponentOption = ChampionOption;

/**
 * Filtros em trilhos (região, função, elo, patch, fila) e adversário por busca.
 * Tudo vive na URL: cada opção é um link que preserva o resto.
 * O ponto dourado só aparece onde a API já tem partição com partidas.
 */
export function FilterBar({
  partitions,
  values,
  fields = ['role', 'tier', 'patch', 'queue'],
  allowAllRoles = true,
  realPatches = [],
  opponents,
  hidden,
}: {
  partitions: PartitionInfo[];
  values: FilterValues;
  fields?: Field[];
  allowAllRoles?: boolean;
  /** Patches reais do Data Dragon (mais novo primeiro). */
  realPatches?: string[];
  /** Campeões para o seletor de adversário. */
  opponents?: ChampionOption[];
  hidden?: Record<string, string> | undefined;
}) {
  const t = useTranslations();
  const queue = values.queue ?? 'RANKED_SOLO_5x5';
  const platform = values.platform ?? 'BR1';
  const sampled = partitions.filter((p) => p.totalMatches > 0);
  const inRegion = sampled.filter((p) => p.platform === platform && p.queue === queue);
  const tiersWithData = new Set(inRegion.map((p) => p.tier));
  const patchesWithData = new Set(
    inRegion.filter((p) => !values.tier || p.tier === values.tier).map((p) => p.patch),
  );
  const platformsWithData = new Set(
    sampled.filter((p) => p.queue === queue).map((p) => p.platform),
  );
  // Patch atual do Data Dragon (mesmo antes da primeira agregação) + os que têm partição.
  // O worker só agrega a janela de patches recentes (issue #50), então a lista fica curta.
  const patches = [...new Set([...realPatches.slice(0, 1), ...inRegion.map((p) => p.patch)])].sort(
    comparePatchDesc,
  );
  // Regiões com partidas primeiro; as outras continuam escolhíveis, apagadas.
  const platforms = [...RIOT_PLATFORMS].sort(
    (a, b) => Number(platformsWithData.has(b)) - Number(platformsWithData.has(a)),
  );

  return (
    <div className="no-print grid min-w-0 gap-3">
      {fields.includes('role') && (
        <FilterRail
          name="role"
          label={t('filters.role')}
          current={values.role}
          extra={hidden}
          {...(allowAllRoles ? { autoLabel: t('roles.ALL') } : {})}
          options={ROLES.map((r) => ({
            value: r,
            label: t(`roles.${r}`),
            icon: <RoleIcon role={r} size={18} />,
          }))}
        />
      )}
      {/* Uma linha só: cada filtro é um menu compacto (issue #74). */}
      <div className="flex min-w-0 flex-wrap items-end gap-2">
        {fields.includes('platform') && (
          <FilterMenu
            name="platform"
            label={t('filters.platform')}
            current={platform}
            extra={hidden}
            columns={2}
            options={platforms.map((code) => ({
              value: code,
              label: REGION_SHORT[code],
              title: t(`filters.platforms.${code}`),
              hasData: platformsWithData.has(code),
            }))}
          />
        )}
        {fields.includes('tier') && (
          <FilterMenu
            name="tier"
            label={t('filters.tier')}
            current={values.tier}
            extra={hidden}
            autoLabel={t('filters.auto')}
            // "Todos os elos" primeiro: é a partição com mais amostra (issue #80).
            options={[ALL_TIERS_PARTITION, ...ALL_TIERS].map((tier) => ({
              value: tier,
              label: t(`tiers.${tier}`),
              hasData: tiersWithData.has(tier),
            }))}
          />
        )}
        {fields.includes('patch') && (
          <FilterMenu
            name="patch"
            label={t('filters.patch')}
            current={values.patch}
            extra={hidden}
            autoLabel={t('filters.auto')}
            options={patches.map((p) => ({ value: p, label: p, hasData: patchesWithData.has(p) }))}
          />
        )}
        {fields.includes('queue') && (
          <FilterMenu
            name="queue"
            label={t('filters.queue')}
            current={queue}
            extra={hidden}
            options={(['RANKED_SOLO_5x5', 'RANKED_FLEX_SR'] as const).map((q) => ({
              value: q,
              label: t(`filters.queues.${q}`),
            }))}
          />
        )}
        {opponents && (
          <ChampionPicker
            param="opponent"
            label={t('filters.opponent')}
            placeholder={t('filters.opponentPlaceholder')}
            options={opponents}
            value={values.opponent}
            extra={hidden}
          />
        )}
      </div>
    </div>
  );
}
