import { ESPORTS_LEAGUES, esportsQuerySchema } from '@elofy/shared';
import type { Metadata } from 'next';
import { headers } from 'next/headers';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { CopyLink } from '@/components/calendar/copy-link';
import { MatchCard } from '@/components/calendar/match-card';
import { TimezoneButton } from '@/components/calendar/timezone-button';
import { ApiDown } from '@/components/ui/api-down';
import { Card } from '@/components/ui/card';
import { DataPending } from '@/components/ui/data-pending';
import { EmptyState } from '@/components/ui/empty-state';
import { PageHeader, PageShell } from '@/components/ui/page-header';
import { Link } from '@/i18n/navigation';
import { api, attempt } from '@/lib/api';
import {
  CALENDAR_VIEWS,
  type CalendarView,
  DEFAULT_REMINDER,
  dayKey,
  groupByDay,
  navigate,
  parseDayKey,
  parseReminder,
  rangeFor,
  REMINDER_OPTIONS,
  safeTimeZone,
} from '@/lib/calendar';
import { cn } from '@/lib/cn';
import { dateTime, toQuery } from '@/lib/format';
import type { SearchParams } from '@/lib/search-params';

type Props = { params: Promise<{ locale: string }>; searchParams: SearchParams };

const TIMEZONES = [
  'America/Sao_Paulo',
  'America/Manaus',
  'America/Fortaleza',
  'America/Noronha',
  'America/Rio_Branco',
  'America/New_York',
  'America/Los_Angeles',
  'Europe/Lisbon',
  'Europe/Berlin',
  'Asia/Seoul',
  'Asia/Shanghai',
  'UTC',
];

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'calendar' });
  return { title: `${t('title')} · Elofy`, description: t('subtitle') };
}

export default async function CalendarPage({ params, searchParams }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations('calendar');
  const tp = await getTranslations('pending');
  const sp = await searchParams;
  const one = (k: string) => (typeof sp[k] === 'string' ? (sp[k] as string) : undefined);

  const tz = safeTimeZone(one('tz'));
  const reminder = parseReminder(one('reminder'));
  const view: CalendarView = (CALENDAR_VIEWS as readonly string[]).includes(one('view') ?? '')
    ? (one('view') as CalendarView)
    : 'list';
  const today = dayKey(new Date(), tz);
  const anchor = parseDayKey(one('date')) ?? today;
  // Checkboxes enviam lg=CBLOL&lg=LCK; links internos usam league=CBLOL,LCK.
  const lg = sp.lg === undefined ? [] : Array.isArray(sp.lg) ? sp.lg : [sp.lg];
  const leagueRaw = [one('league'), ...lg].filter(Boolean).join(',') || undefined;
  const filters = esportsQuerySchema.safeParse({
    league: leagueRaw,
    team: one('team') || undefined,
  });
  const league = filters.success ? filters.data.league : [];
  const team = filters.success ? filters.data.team : undefined;

  const { from, to, days } = rangeFor(view, anchor);
  const result = await attempt(api.getEsportsMatches({ from, to, league: league.join(','), team }));
  if (!result.ok) return <ApiDown />;
  const byDay = groupByDay(result.data.matches, tz);
  // Fonte sem responder: nunca sincronizou e não há jogo gravado. Não é "sem jogos".
  const pending = !result.data.syncedAt && result.data.matches.length === 0;

  const reminderParam = reminder === DEFAULT_REMINDER ? undefined : reminder;
  const base = { view, tz, league: league.join(',') || undefined, team, reminder: reminderParam };
  const href = (over: Record<string, string | undefined>) =>
    `/calendar${toQuery({ ...base, date: anchor, ...over })}`;
  const icsQuery = toQuery({
    league: league.join(',') || undefined,
    team,
    reminder: reminderParam,
  });
  const h = await headers();
  const host = h.get('x-forwarded-host') ?? h.get('host') ?? 'localhost:3000';
  const proto = h.get('x-forwarded-proto') ?? (host.startsWith('localhost') ? 'http' : 'https');
  const icsUrl = `${proto}://${host}/api/calendar.ics${icsQuery}`;
  const webcal = icsUrl.replace(/^https?:/, 'webcal:');

  const dayLabel = (key: string, opts: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat(locale, { ...opts, timeZone: 'UTC' }).format(
      new Date(`${key}T12:00:00Z`),
    );
  const title =
    view === 'month'
      ? dayLabel(anchor, { month: 'long', year: 'numeric' })
      : `${dayLabel(days[0]!, { day: '2-digit', month: 'short' })} – ${dayLabel(days[days.length - 1]!, { day: '2-digit', month: 'short', year: 'numeric' })}`;

  return (
    <PageShell>
      <PageHeader title={t('title')} subtitle={t('subtitle')} />

      <form
        method="get"
        className="flex flex-wrap items-end gap-4 border border-line bg-surface-raised/50 p-4"
      >
        <input type="hidden" name="view" value={view} />
        <input type="hidden" name="date" value={anchor} />
        <fieldset className="grid gap-1">
          <legend className="mb-1 text-xs text-ink-muted">{t('leagues')}</legend>
          <div className="flex flex-wrap gap-1">
            {ESPORTS_LEAGUES.map((l) => (
              <label
                key={l.code}
                className="inline-flex min-h-11 cursor-pointer items-center gap-2 border border-line px-3 text-sm has-[:checked]:border-gold has-[:checked]:text-gold"
              >
                <input
                  type="checkbox"
                  name="lg"
                  value={l.code}
                  defaultChecked={league.includes(l.code)}
                  className="accent-[var(--color-gold)]"
                />
                {l.name}
              </label>
            ))}
          </div>
        </fieldset>
        <label className="grid gap-1 text-xs text-ink-muted">
          {t('team')}
          <input
            name="team"
            defaultValue={team ?? ''}
            maxLength={40}
            placeholder={t('teamPlaceholder')}
            className="min-h-11 border border-line bg-surface px-3 text-sm text-ink"
          />
        </label>
        <label className="grid gap-1 text-xs text-ink-muted">
          {t('timezone')}
          <select
            name="tz"
            defaultValue={tz}
            className="min-h-11 border border-line bg-surface px-3 text-sm text-ink"
          >
            {[...new Set([tz, ...TIMEZONES])].map((z) => (
              <option key={z} value={z}>
                {z.replace('_', ' ')}
              </option>
            ))}
          </select>
        </label>
        <button
          type="submit"
          className="min-h-11 bg-gold px-5 text-sm font-semibold text-background hover:bg-gold-highlight"
        >
          {t('filter')}
        </button>
        <TimezoneButton current={tz} label={t('useMine', { tz: '{tz}' })} />
      </form>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <nav aria-label={t('views.list')} className="flex border border-line">
          {CALENDAR_VIEWS.map((v) => (
            <Link
              key={v}
              href={href({ view: v })}
              aria-current={v === view ? 'page' : undefined}
              className={cn(
                'inline-flex min-h-11 items-center px-4 text-sm',
                v === view ? 'bg-gold text-background' : 'text-ink-muted hover:text-ink',
              )}
            >
              {t(`views.${v}`)}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-2">
          <Link
            href={href({ date: navigate(view, anchor, -1) })}
            className="inline-flex min-h-11 min-w-11 items-center justify-center border border-line"
            aria-label={t('prev')}
          >
            ‹
          </Link>
          <Link
            href={href({ date: today })}
            className="inline-flex min-h-11 items-center border border-line px-3 text-sm"
          >
            {t('today')}
          </Link>
          <Link
            href={href({ date: navigate(view, anchor, 1) })}
            className="inline-flex min-h-11 min-w-11 items-center justify-center border border-line"
            aria-label={t('next')}
          >
            ›
          </Link>
          <h2 className="ml-3 text-lg font-semibold capitalize">{title}</h2>
        </div>
      </div>

      {pending && (
        <DataPending
          badge={tp('badge')}
          title={tp('calendarTitle')}
          footer={`${tp('neverSynced')} ${result.data.attribution ? t('attribution', { source: result.data.attribution }) : ''}`.trim()}
        >
          {tp('calendarBody')}
        </DataPending>
      )}

      {!pending &&
        view === 'list' &&
        (result.data.matches.length === 0 ? (
          <EmptyState title={t('empty')} />
        ) : (
          <div className="grid gap-6">
            {days
              .filter((d) => byDay.has(d))
              .map((d) => (
                <section key={d} className="grid gap-2">
                  <h3
                    className={cn(
                      'text-sm font-semibold capitalize',
                      d === today ? 'text-gold' : 'text-ink-muted',
                    )}
                  >
                    {dayLabel(d, { weekday: 'long', day: '2-digit', month: 'long' })}
                  </h3>
                  {byDay.get(d)!.map((m) => (
                    <MatchCard key={m.id} match={m} timeZone={tz} locale={locale} />
                  ))}
                </section>
              ))}
          </div>
        ))}

      {!pending && view !== 'list' && (
        <div className="relative overflow-x-auto">
          <div className="grid min-w-[840px] grid-cols-7 border-t border-l border-line">
            {days.slice(0, 7).map((d) => (
              <div
                key={`h-${d}`}
                className="border-r border-b border-line bg-surface px-2 py-1 text-xs text-ink-muted capitalize"
              >
                {dayLabel(d, { weekday: 'short' })}
              </div>
            ))}
            {days.map((d) => {
              const items = byDay.get(d) ?? [];
              const outside = view === 'month' && d.slice(5, 7) !== anchor.slice(5, 7);
              const limit = view === 'month' ? 3 : 20;
              return (
                <div
                  key={d}
                  className={cn(
                    'grid min-h-28 content-start gap-1 border-r border-b border-line p-1.5',
                    view === 'week' && 'min-h-80',
                    outside && 'opacity-40',
                    d === today && 'bg-gold/5',
                  )}
                >
                  <span
                    className={cn(
                      'text-xs',
                      d === today ? 'font-bold text-gold' : 'text-ink-muted',
                    )}
                  >
                    {Number(d.slice(8))}
                  </span>
                  {items.slice(0, limit).map((m) => (
                    <MatchCard key={m.id} match={m} timeZone={tz} locale={locale} compact />
                  ))}
                  {items.length > limit && (
                    <Link href={href({ view: 'list', date: d })} className="text-[11px] text-arc">
                      {t('more', { count: items.length - limit })}
                    </Link>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      <Card title={t('export')}>
        <div className="grid gap-3">
          <div
            className="flex flex-wrap items-center gap-2"
            role="group"
            aria-label={t('reminderLabel')}
          >
            <span className="text-sm text-ink-muted">{t('reminderLabel')}:</span>
            {REMINDER_OPTIONS.map((minutes) => (
              <Link
                key={minutes}
                href={href({
                  reminder: minutes === DEFAULT_REMINDER ? undefined : String(minutes),
                })}
                aria-current={minutes === reminder ? 'true' : undefined}
                className={cn(
                  'inline-flex min-h-11 items-center border px-3 text-sm',
                  minutes === reminder
                    ? 'border-gold text-gold'
                    : 'border-line text-ink-muted hover:border-gold hover:text-ink',
                )}
              >
                {t(`reminderOptions.${minutes}`)}
              </Link>
            ))}
          </div>
          <div className="flex flex-wrap gap-2">
            <a
              href={`/api/calendar.ics${icsQuery}`}
              download
              className="inline-flex min-h-11 items-center bg-gold px-4 text-sm font-semibold text-background hover:bg-gold-highlight"
            >
              {t('download')}
            </a>
          </div>
          <CopyLink value={webcal} label={t('subscribe')} copied={t('copied')} />
          <p className="text-xs text-ink-muted">
            {t('subscribeHint', { when: t(`reminderOptions.${reminder}`) })}
          </p>
          <p className="text-xs text-ink-faint">{t('reminders')}</p>
        </div>
      </Card>

      <p className="text-xs text-ink-faint">
        {result.data.syncedAt
          ? t('syncedAt', { date: dateTime(result.data.syncedAt, locale, tz) })
          : t('noSync')}{' '}
        {result.data.attribution && t('attribution', { source: result.data.attribution })}
      </p>
    </PageShell>
  );
}
