'use client';

import type { Gap, MatchSummary } from '@elofy/shared';
import { useLocale, useTranslations } from 'next-intl';
import { useSyncExternalStore } from 'react';
import { dateTime } from '@/lib/format';
import { createPlan, evaluatePlan, type WeeklyPlan } from '@/lib/plan';
import { formatMetric } from './gap-table';

const storageKey = (riotId: string) => `elofy:plan:${riotId.toLowerCase()}`;

const PLAN_EVENT = 'elofy:plan';

function subscribe(onChange: () => void) {
  window.addEventListener('storage', onChange);
  window.addEventListener(PLAN_EVENT, onChange);
  return () => {
    window.removeEventListener('storage', onChange);
    window.removeEventListener(PLAN_EVENT, onChange);
  };
}

function readRaw(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function parsePlan(raw: string | null): WeeklyPlan | null {
  try {
    return raw ? (JSON.parse(raw) as WeeklyPlan) : null;
  } catch {
    return null;
  }
}

/** Diferencial "plano semanal": guardado só no navegador (sem conta, sem dado no servidor). */
export function WeeklyPlanCard({
  riotId,
  gap,
  matches,
}: {
  riotId: string;
  gap: Gap;
  matches: MatchSummary[];
}) {
  const t = useTranslations('summoner.plan');
  const tiers = useTranslations('tiers');
  const locale = useLocale();
  const key = storageKey(riotId);
  // Lê do localStorage sem quebrar a hidratação (no servidor não há plano).
  const raw = useSyncExternalStore(
    subscribe,
    () => readRaw(key),
    () => null,
  );
  const plan = parsePlan(raw);

  const save = (next: WeeklyPlan | null) => {
    try {
      if (next) window.localStorage.setItem(key, JSON.stringify(next));
      else window.localStorage.removeItem(key);
    } catch {
      // navegador sem storage: não há onde guardar o plano
    }
    window.dispatchEvent(new Event(PLAN_EVENT));
  };

  const candidate = createPlan(gap);
  if (!plan) {
    return (
      <div className="grid gap-3">
        <p className="text-sm text-ink-muted">{t('empty')}</p>
        {candidate && (
          <button
            type="button"
            onClick={() => save(candidate)}
            className="min-h-11 w-fit bg-gold px-4 text-sm font-semibold text-background hover:bg-gold-highlight"
          >
            {t('create')}
          </button>
        )}
        <p className="text-xs text-ink-faint">{t('stored')}</p>
      </div>
    );
  }

  const progress = evaluatePlan(plan, matches);
  return (
    <div className="grid gap-3">
      <p className="text-xs text-ink-muted">
        {t('since', { date: dateTime(plan.createdAt, locale) })}
      </p>
      <ul className="grid gap-3">
        {progress.goals.map((g) => (
          <li key={g.metric} className="grid gap-1">
            <span className="text-sm">
              {t(`goal.${g.metric}`, { target: formatMetric(g.metric, g.target, locale) })}
            </span>
            {(gap.next ?? gap.current) && (
              <span className="text-xs text-ink-faint">
                {t('compared', {
                  you: formatMetric(g.metric, gap.you[g.metric], locale),
                  tier: tiers((gap.nextTier ?? gap.currentTier) as 'GOLD'),
                  ref: formatMetric(g.metric, (gap.next ?? gap.current)![g.metric], locale),
                })}
              </span>
            )}
            {progress.games > 0 ? (
              <>
                <span aria-hidden className="h-1.5 w-full bg-white/10">
                  <span
                    className="block h-1.5 bg-gold"
                    style={{ width: `${(g.done / progress.games) * 100}%` }}
                  />
                </span>
                <span className="text-xs text-ink-muted">
                  {t('progress', { done: g.done, total: progress.games })}
                </span>
              </>
            ) : (
              <span className="text-xs text-ink-faint">{t('waiting')}</span>
            )}
          </li>
        ))}
      </ul>
      <button
        type="button"
        onClick={() => save(null)}
        className="min-h-11 w-fit border border-line px-4 text-sm text-ink-muted hover:text-ink"
      >
        {t('reset')}
      </button>
    </div>
  );
}
