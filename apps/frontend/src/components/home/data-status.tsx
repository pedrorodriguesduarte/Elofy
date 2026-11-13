import { ArrowRight } from 'lucide-react';
import type { StatusResponse } from '@elofy/shared';
import { useLocale, useTranslations } from 'next-intl';
import { cn } from '@/lib/cn';
import { integer, timeAgo } from '@/lib/format';

const GUIDE_URL = 'https://github.com/pedrorodriguesduarte/Elofy/blob/main/docs/riot-api-key.md';

/** Mostra o que está funcionando e o que falta configurar (sem jargão). */
export function DataStatus({ status }: { status: StatusResponse }) {
  const t = useTranslations('dash.status');
  const locale = useLocale();
  const items: [string, boolean, string][] = [
    [
      t('ddragon'),
      status.champions > 0,
      status.ddragonVersion ? `${status.champions} · ${status.ddragonVersion}` : '—',
    ],
    [
      t('matches'),
      status.matches > 0,
      status.lastMatchAt
        ? `${integer(status.matches, locale)} · ${timeAgo(status.lastMatchAt, locale)}`
        : '0',
    ],
    [
      t('esports'),
      status.esportsMatches > 0,
      status.esportsSyncedAt
        ? `${status.esportsMatches} · ${timeAgo(status.esportsSyncedAt, locale)}`
        : '0',
    ],
  ];
  const message = !status.riotKeyConfigured
    ? t('keyMissing')
    : status.matches === 0
      ? t('waiting')
      : t('keyOk');

  return (
    <section className="grid gap-4 border border-line bg-surface-raised/70 p-5">
      <h2 className="text-sm font-semibold tracking-[0.12em] uppercase">{t('title')}</h2>
      <ul className="grid gap-2">
        {items.map(([label, ok, detail]) => (
          <li key={label} className="flex items-center justify-between gap-3 text-sm">
            <span className="flex items-center gap-2">
              <span
                aria-hidden
                className={cn('h-2.5 w-2.5 rounded-full', ok ? 'bg-win' : 'bg-loss')}
              />
              {label}
            </span>
            <span className={cn('tabular text-xs', ok ? 'text-ink-muted' : 'text-loss')}>
              {ok ? detail : t('missing')}
            </span>
          </li>
        ))}
      </ul>
      <p
        className={cn(
          'border-l-2 px-3 py-2 text-xs',
          status.riotKeyConfigured
            ? 'border-win/60 bg-win/5 text-ink-muted'
            : 'border-gold bg-gold/10 text-gold',
        )}
      >
        {message}
      </p>
      {!status.riotKeyConfigured && (
        <a
          href={GUIDE_URL}
          target="_blank"
          rel="noreferrer"
          className="inline-flex min-h-11 w-fit items-center bg-gold px-4 text-sm font-semibold text-background hover:bg-gold-highlight"
        >
          {t('howTo')} <ArrowRight aria-hidden size={14} className="inline" />
        </a>
      )}
    </section>
  );
}
