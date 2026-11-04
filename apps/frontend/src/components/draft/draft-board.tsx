'use client';

import { type ChampionListResponse, type Role, ROLES } from '@elofy/shared';
import Image from 'next/image';
import { useTranslations } from 'next-intl';
import { useMemo, useState } from 'react';
import { RoleIcon } from '@/components/ui/role-icon';
import { cn } from '@/lib/cn';
import { normalizeName } from '@/lib/text';

type Champ = ChampionListResponse['champions'][number];
type Slot = { side: 'you' | 'ally' | 'enemy'; index: number };
const slotKey = (s: Slot) => `${s.side}-${s.index}`;

/**
 * Seleção de campeões por retrato (como na seleção do jogo) e função por ícone.
 * Envia um formulário GET com os slugs: o servidor calcula a build.
 */
export function DraftBoard({
  champions,
  initial,
}: {
  champions: Champ[];
  initial: {
    champion: string | null;
    role: Role;
    allies: (string | null)[];
    enemies: (string | null)[];
  };
}) {
  const t = useTranslations();
  const bySlug = useMemo(() => new Map(champions.map((c) => [c.slug, c])), [champions]);
  const [picks, setPicks] = useState<Record<string, string | null>>(() => {
    const p: Record<string, string | null> = { 'you-0': initial.champion };
    initial.allies.forEach((s, i) => (p[`ally-${i}`] = s));
    initial.enemies.forEach((s, i) => (p[`enemy-${i}`] = s));
    return p;
  });
  const [active, setActive] = useState<Slot>({
    side: initial.champion ? 'enemy' : 'you',
    index: 0,
  });
  const [role, setRole] = useState<Role>(initial.role);
  const [query, setQuery] = useState('');
  const [tag, setTag] = useState<string | null>(null);

  const used = new Set(Object.values(picks).filter(Boolean));
  const tags = useMemo(() => [...new Set(champions.flatMap((c) => c.tags))].sort(), [champions]);
  const visible = useMemo(() => {
    const q = normalizeName(query);
    return champions.filter(
      (c) => (!q || normalizeName(c.name).includes(q)) && (!tag || c.tags.includes(tag)),
    );
  }, [champions, query, tag]);

  const order: Slot[] = [
    { side: 'you', index: 0 },
    ...[0, 1, 2, 3].map((index) => ({ side: 'ally' as const, index })),
    ...[0, 1, 2, 3, 4].map((index) => ({ side: 'enemy' as const, index })),
  ];

  const pick = (slug: string) => {
    if (used.has(slug)) return;
    setPicks((p) => ({ ...p, [slotKey(active)]: slug }));
    // Avança para o próximo espaço vazio.
    const next = order.find((s) => slotKey(s) !== slotKey(active) && !picks[slotKey(s)]);
    if (next) setActive(next);
    setQuery('');
  };

  const slot = (s: Slot) => {
    const slug = picks[slotKey(s)];
    const c = slug ? bySlug.get(slug) : null;
    const isActive = slotKey(s) === slotKey(active);
    const label =
      s.side === 'you'
        ? t('draftBoard.you')
        : `${t(s.side === 'ally' ? 'draftBoard.ally' : 'draftBoard.enemy')} ${s.index + 1}`;
    return (
      <button
        key={slotKey(s)}
        type="button"
        onClick={() =>
          c && isActive ? setPicks((p) => ({ ...p, [slotKey(s)]: null })) : setActive(s)
        }
        aria-pressed={isActive}
        title={c ? `${label}: ${c.name}` : label}
        className={cn(
          'relative grid aspect-square w-full place-items-center overflow-hidden border-2 bg-surface transition',
          isActive
            ? 'border-gold shadow-[0_0_18px_rgb(240_192_72/35%)]'
            : s.side === 'enemy'
              ? 'border-loss/40'
              : 'border-arc/40',
          s.side === 'you' && 'border-gold/70',
        )}
      >
        {c?.image ? (
          <Image
            src={c.image}
            alt={c.name}
            fill
            unoptimized
            sizes="96px"
            className="object-cover"
          />
        ) : (
          <span className="text-[10px] text-ink-faint">{label}</span>
        )}
        {c && (
          <span className="absolute inset-x-0 bottom-0 truncate bg-background/80 px-1 text-[10px]">
            {c.name}
          </span>
        )}
      </button>
    );
  };

  const complete = Boolean(picks['you-0']);

  return (
    <form method="get" className="grid gap-6">
      {/* Campos enviados ao servidor */}
      <input type="hidden" name="champion" value={picks['you-0'] ?? ''} />
      <input type="hidden" name="role" value={role} />
      {[0, 1, 2, 3].map(
        (i) =>
          picks[`ally-${i}`] && (
            <input key={`a${i}`} type="hidden" name="ally" value={picks[`ally-${i}`]!} />
          ),
      )}
      {[0, 1, 2, 3, 4].map(
        (i) =>
          picks[`enemy-${i}`] && (
            <input key={`e${i}`} type="hidden" name="enemy" value={picks[`enemy-${i}`]!} />
          ),
      )}

      <div className="grid grid-cols-[1fr_auto_1fr] items-start gap-6 tablet:grid-cols-1">
        <section className="grid gap-3">
          <h2 className="text-sm font-semibold tracking-wider text-arc uppercase">
            {t('draft.allies')}
          </h2>
          <div className="grid grid-cols-5 gap-2">{order.slice(0, 5).map(slot)}</div>
          <div className="grid gap-2">
            <span className="text-xs text-ink-muted">{t('draftBoard.yourRole')}</span>
            <div className="flex flex-wrap gap-1">
              {ROLES.map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setRole(r)}
                  aria-pressed={role === r}
                  title={t(`roles.${r}`)}
                  className={cn(
                    'inline-flex min-h-11 min-w-11 items-center justify-center border transition',
                    role === r
                      ? 'border-gold bg-gold/10 text-gold'
                      : 'border-line text-ink-muted hover:text-ink',
                  )}
                >
                  <RoleIcon role={r} size={22} title={t(`roles.${r}`)} />
                </button>
              ))}
            </div>
          </div>
        </section>
        <div className="grid place-items-center self-center text-3xl font-bold text-ink-faint tablet:hidden">
          VS
        </div>
        <section className="grid gap-3">
          <h2 className="text-sm font-semibold tracking-wider text-loss uppercase">
            {t('draft.enemies')}
          </h2>
          <div className="grid grid-cols-5 gap-2">{order.slice(5).map(slot)}</div>
        </section>
      </div>

      <div className="grid gap-3 border border-line bg-surface-raised/50 p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-ink-muted">{t('draftBoard.pickSlot')}</p>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setPicks({})}
              className="min-h-11 border border-line px-4 text-sm text-ink-muted hover:text-ink"
            >
              {t('draftBoard.clear')}
            </button>
            <button
              type="submit"
              disabled={!complete}
              className="min-h-11 bg-gold px-6 text-sm font-semibold text-background hover:bg-gold-highlight disabled:opacity-40"
            >
              {t('draftBoard.calculate')}
            </button>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t('draftBoard.search')}
            aria-label={t('draftBoard.search')}
            className="min-h-11 w-64 border border-line bg-surface px-3 text-sm text-ink placeholder:text-ink-faint mobile:w-full"
          />
          {[null, ...tags].map((tg) => (
            <button
              key={tg ?? 'all'}
              type="button"
              onClick={() => setTag(tg)}
              aria-pressed={tag === tg}
              className={cn(
                'min-h-9 border px-3 text-xs',
                tag === tg ? 'border-gold text-gold' : 'border-line text-ink-muted hover:text-ink',
              )}
            >
              {tg ?? t('items.all')}
            </button>
          ))}
        </div>
        <ul className="grid max-h-[420px] grid-cols-[repeat(auto-fill,minmax(64px,1fr))] gap-2 overflow-y-auto pr-1">
          {visible.map((c) => {
            const taken = used.has(c.slug);
            return (
              <li key={c.id}>
                <button
                  type="button"
                  onClick={() => pick(c.slug)}
                  disabled={taken}
                  title={c.name}
                  className="group grid w-full justify-items-center gap-1 disabled:opacity-25"
                >
                  <span className="relative block aspect-square w-full overflow-hidden border border-line transition group-hover:border-gold group-enabled:group-hover:scale-105">
                    {c.image && (
                      <Image
                        src={c.image}
                        alt={c.name}
                        fill
                        unoptimized
                        sizes="64px"
                        className="object-cover"
                      />
                    )}
                  </span>
                  <span className="w-full truncate text-center text-[10px] text-ink-muted">
                    {c.name}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </form>
  );
}
