'use client';

import { ALL_TIERS, comparePatchDesc, type PartitionInfo, ROLES } from '@elofy/shared';
import { useTranslations } from 'next-intl';
import { useRef } from 'react';

type Field = 'role' | 'tier' | 'patch' | 'queue';

export type FilterValues = {
  role?: string | undefined;
  tier?: string | undefined;
  patch?: string | undefined;
  queue?: string | undefined;
};

/**
 * Filtros como formulário GET: funciona sem JavaScript e, com JS,
 * envia sozinho ao trocar um campo. A URL é a fonte da verdade.
 */
export function FilterBar({
  partitions,
  values,
  fields = ['role', 'tier', 'patch', 'queue'],
  allowAllRoles = true,
  realPatches = [],
}: {
  partitions: PartitionInfo[];
  values: FilterValues;
  fields?: Field[];
  allowAllRoles?: boolean;
  /** Patches reais do Data Dragon (mais novo primeiro). */
  realPatches?: string[];
}) {
  const t = useTranslations();
  const form = useRef<HTMLFormElement>(null);
  const queue = values.queue ?? 'RANKED_SOLO_5x5';
  const inQueue = partitions.filter((p) => p.queue === queue);
  // Todos os elos reais; os que têm dados aparecem marcados com "•".
  const withData = new Set(inQueue.map((p) => p.tier));
  const tiers = [...ALL_TIERS];
  const patches = [...new Set([...realPatches.slice(0, 20), ...inQueue.map((p) => p.patch)])].sort(
    comparePatchDesc,
  );
  const patchesWithData = new Set(inQueue.map((p) => p.patch));

  const select = (
    name: Field,
    label: string,
    options: [string, string][],
    includeAuto: boolean,
  ) => (
    <label className="grid gap-1 text-xs text-ink-muted">
      {label}
      <select
        name={name}
        defaultValue={values[name] ?? ''}
        onChange={() => form.current?.requestSubmit()}
        className="min-h-11 min-w-36 border border-line bg-surface px-3 text-sm text-ink hover:border-gold/60"
      >
        {includeAuto && (
          <option value="">{name === 'role' ? t('roles.ALL') : t('filters.auto')}</option>
        )}
        {options.map(([value, text]) => (
          <option key={value} value={value}>
            {text}
          </option>
        ))}
      </select>
    </label>
  );

  return (
    <form
      ref={form}
      method="get"
      className="no-print flex flex-wrap items-end gap-3"
      aria-label={t('filters.apply')}
    >
      {/* Função escolhida pelos ícones (RoleTabs) continua na URL ao filtrar. */}
      {!fields.includes('role') && values.role && (
        <input type="hidden" name="role" value={values.role} />
      )}
      {fields.includes('role') &&
        select(
          'role',
          t('filters.role'),
          ROLES.map((r) => [r, t(`roles.${r}`)]),
          allowAllRoles,
        )}
      {fields.includes('tier') &&
        select(
          'tier',
          t('filters.tier'),
          tiers.map((tier) => [tier, `${t(`tiers.${tier}`)}${withData.has(tier) ? ' •' : ''}`]),
          true,
        )}
      {fields.includes('patch') &&
        select(
          'patch',
          t('filters.patch'),
          patches.map((p) => [p, `${p}${patchesWithData.has(p) ? ' •' : ''}`]),
          true,
        )}
      {fields.includes('queue') &&
        select(
          'queue',
          t('filters.queue'),
          (['RANKED_SOLO_5x5', 'RANKED_FLEX_SR'] as const).map((q) => [
            q,
            t(`filters.queues.${q}`),
          ]),
          false,
        )}
      <noscript>
        <button
          type="submit"
          className="min-h-11 bg-gold px-4 text-sm font-semibold text-background"
        >
          {t('filters.apply')}
        </button>
      </noscript>
    </form>
  );
}
