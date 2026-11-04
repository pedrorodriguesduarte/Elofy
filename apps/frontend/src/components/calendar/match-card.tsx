import type { EsportsMatchDto } from '@elofy/shared';
import { useTranslations } from 'next-intl';
import { cn } from '@/lib/cn';

export const LEAGUE_COLOR: Record<string, string> = {
  CBLOL: 'border-l-win',
  LCK: 'border-l-arc',
  LPL: 'border-l-loss',
  LEC: 'border-l-gold-deep',
  LCS: 'border-l-arc-deep',
  MSI: 'border-l-gold',
  WORLDS: 'border-l-gold',
};

export function MatchCard({
  match,
  timeZone,
  locale,
  compact = false,
}: {
  match: EsportsMatchDto;
  timeZone: string;
  locale: string;
  compact?: boolean;
}) {
  const t = useTranslations('calendar');
  const time = new Intl.DateTimeFormat(locale, {
    hour: '2-digit',
    minute: '2-digit',
    timeZone,
  }).format(new Date(match.startsAt));
  const done = match.team1Score !== null && match.team2Score !== null;
  const team = (name: string, side: 1 | 2) => (
    <span
      className={cn(
        'truncate',
        match.winner === side && 'font-semibold text-gold',
        match.winner && match.winner !== side && 'text-ink-muted',
      )}
    >
      {name === 'TBD' ? t('tbd') : name}
    </span>
  );

  if (compact) {
    return (
      <div
        className={cn(
          'grid border-l-2 bg-white/[0.03] px-1.5 py-1 text-[11px] leading-tight',
          LEAGUE_COLOR[match.league],
        )}
        title={`${match.tournament}${match.stage ? ` · ${match.stage}` : ''}`}
      >
        <span className="text-ink-muted">
          {time} · {match.league}
        </span>
        <span className="truncate">
          {match.team1} × {match.team2}
        </span>
      </div>
    );
  }

  return (
    <article
      className={cn(
        'grid grid-cols-[64px_80px_1fr_auto] items-center gap-4 border-l-4 bg-surface-raised/70 px-4 py-3 mobile:grid-cols-[56px_1fr] mobile:gap-2',
        LEAGUE_COLOR[match.league],
      )}
    >
      <time dateTime={match.startsAt} className="tabular text-lg font-semibold">
        {time}
      </time>
      <span className="text-xs font-semibold tracking-wider text-ink-muted mobile:hidden">
        {match.league}
      </span>
      <div className="grid gap-0.5 mobile:col-span-1">
        <div className="flex items-center gap-2 text-sm">
          {team(match.team1, 1)}
          <span className="tabular text-ink-faint">
            {done ? `${match.team1Score} – ${match.team2Score}` : '×'}
          </span>
          {team(match.team2, 2)}
        </div>
        <span className="truncate text-xs text-ink-faint">
          {match.tournament.replaceAll('/', ' · ')}
          {match.stage ? ` · ${match.stage}` : ''}
        </span>
      </div>
      <span className="text-xs text-ink-muted mobile:col-start-2">
        {match.bestOf ? t('bestOf', { n: match.bestOf }) : ''}
        {done ? ` · ${t('final')}` : ''}
      </span>
    </article>
  );
}
