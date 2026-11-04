'use client';

import { type ChampionListResponse, type Role, ROLES } from '@elofy/shared';
import Image from 'next/image';
import { useTranslations } from 'next-intl';
import { useMemo, useState } from 'react';
import { RoleIcon } from '@/components/ui/role-icon';
import { cn } from '@/lib/cn';
import { normalizeName } from '@/lib/text';

type Champ = ChampionListResponse['champions'][number];
type Side = 'ally' | 'enemy';
type Picks = Record<Side, Partial<Record<Role, string>>>;
export type DraftInitial = {
  me: Role;
  ally: Partial<Record<Role, string>>;
  enemy: Partial<Record<Role, string>>;
};

/**
 * Seleção por rota, como no jogo: cada linha é uma rota (Top, Selva, Meio,
 * Atirador, Suporte) com o seu time à esquerda e o inimigo à direita.
 * Escolher um espaço filtra os campeões daquela rota (dados reais das partidas).
 */
export function DraftBoard({
  champions,
  rolesSample,
  initial,
}: {
  champions: Champ[];
  rolesSample: number;
  initial: DraftInitial;
}) {
  const t = useTranslations();
  const bySlug = useMemo(() => new Map(champions.map((c) => [c.slug, c])), [champions]);
  const [picks, setPicks] = useState<Picks>({ ally: initial.ally, enemy: initial.enemy });
  const [me, setMe] = useState<Role>(initial.me);
  const [active, setActive] = useState<{ side: Side; role: Role }>({
    side: 'ally',
    role: initial.me,
  });
  const [roleFilter, setRoleFilter] = useState<Role | null>(rolesSample > 0 ? initial.me : null);
  const [query, setQuery] = useState('');

  const used = new Set(
    [...Object.values(picks.ally), ...Object.values(picks.enemy)].filter(Boolean),
  );
  const hasRoles = rolesSample > 0;
  const visible = useMemo(() => {
    const q = normalizeName(query);
    return champions.filter((c) => {
      if (q) return normalizeName(c.name).includes(q); // a busca ignora o filtro de rota
      return !roleFilter || !hasRoles || c.roles.includes(roleFilter);
    });
  }, [champions, query, roleFilter, hasRoles]);

  const order: { side: Side; role: Role }[] = [
    ...ROLES.map((role) => ({ side: 'ally' as const, role })),
    ...ROLES.map((role) => ({ side: 'enemy' as const, role })),
  ];

  const selectSlot = (side: Side, role: Role) => {
    setActive({ side, role });
    if (hasRoles) setRoleFilter(role);
    setQuery('');
  };

  const pick = (slug: string) => {
    if (used.has(slug)) return;
    const next = { ...picks, [active.side]: { ...picks[active.side], [active.role]: slug } };
    setPicks(next);
    const empty = order.find((s) => !next[s.side][s.role]);
    if (empty) selectSlot(empty.side, empty.role);
    else setQuery('');
  };

  const slot = (side: Side, role: Role) => {
    const slug = picks[side][role];
    const c = slug ? bySlug.get(slug) : null;
    const isActive = active.side === side && active.role === role;
    const isMe = side === 'ally' && role === me;
    return (
      <button
        type="button"
        onClick={() =>
          isActive && c
            ? setPicks({ ...picks, [side]: { ...picks[side], [role]: undefined } })
            : selectSlot(side, role)
        }
        aria-pressed={isActive}
        title={`${t(side === 'ally' ? 'draftBoard.yourTeam' : 'draftBoard.enemyTeam')} · ${t(`roles.${role}`)}${c ? `: ${c.name}` : ''}`}
        className={cn(
          'relative flex h-16 w-full items-center gap-3 overflow-hidden border-2 bg-surface px-2 text-left transition',
          side === 'enemy' && 'flex-row-reverse text-right',
          isActive
            ? 'border-gold shadow-[0_0_18px_rgb(240_192_72/30%)]'
            : side === 'enemy'
              ? 'border-loss/30 hover:border-loss/60'
              : 'border-arc/30 hover:border-arc/60',
          isMe && !isActive && 'border-gold/60',
        )}
      >
        <span className="relative h-12 w-12 shrink-0 overflow-hidden border border-line bg-black/40">
          {c?.image ? (
            <Image
              src={c.image}
              alt={c.name}
              fill
              unoptimized
              sizes="48px"
              className="object-cover"
            />
          ) : (
            <RoleIcon role={role} size={22} className="m-auto mt-3 text-ink-faint" />
          )}
        </span>
        <span className="grid min-w-0">
          <span className="truncate text-sm font-semibold">{c?.name ?? t('draftBoard.empty')}</span>
          <span className={cn('text-[11px]', isMe ? 'font-bold text-gold' : 'text-ink-faint')}>
            {isMe ? t('draftBoard.me') : t(`roles.${role}`)}
          </span>
        </span>
      </button>
    );
  };

  return (
    <form method="get" className="grid gap-6">
      <input type="hidden" name="me" value={me} />
      {ROLES.map(
        (r) =>
          picks.ally[r] && (
            <input key={`a${r}`} type="hidden" name={`ally_${r}`} value={picks.ally[r]} />
          ),
      )}
      {ROLES.map(
        (r) =>
          picks.enemy[r] && (
            <input key={`e${r}`} type="hidden" name={`enemy_${r}`} value={picks.enemy[r]} />
          ),
      )}

      <div className="grid gap-2">
        <div className="grid grid-cols-[1fr_56px_1fr] gap-3 text-xs font-semibold tracking-wider uppercase">
          <span className="text-arc">{t('draftBoard.yourTeam')}</span>
          <span />
          <span className="text-right text-loss">{t('draftBoard.enemyTeam')}</span>
        </div>
        {ROLES.map((role) => (
          <div key={role} className="grid grid-cols-[1fr_56px_1fr] items-center gap-3">
            {slot('ally', role)}
            <button
              type="button"
              onClick={() => {
                setMe(role);
                selectSlot('ally', role);
              }}
              aria-pressed={me === role}
              title={`${t(`roles.${role}`)} · ${t('draftBoard.setMe')}`}
              className={cn(
                'grid h-14 w-14 place-items-center border transition',
                me === role
                  ? 'border-gold bg-gold/15 text-gold'
                  : 'border-line text-ink-muted hover:text-ink',
              )}
            >
              <RoleIcon role={role} size={26} title={t(`roles.${role}`)} />
            </button>
            {slot('enemy', role)}
          </div>
        ))}
      </div>

      <div className="grid gap-3 border border-line bg-surface-raised/50 p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-ink-muted">
            <span className={active.side === 'enemy' ? 'text-loss' : 'text-arc'}>
              {t(active.side === 'ally' ? 'draftBoard.yourTeam' : 'draftBoard.enemyTeam')}
            </span>
            {' · '}
            <span className="font-semibold text-ink">{t(`roles.${active.role}`)}</span>
          </p>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setPicks({ ally: {}, enemy: {} })}
              className="min-h-11 border border-line px-4 text-sm text-ink-muted hover:text-ink"
            >
              {t('draftBoard.clear')}
            </button>
            <button
              type="submit"
              disabled={!picks.ally[me]}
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
          <div
            className="flex flex-wrap gap-1"
            role="group"
            aria-label={t('draftBoard.filterRole')}
          >
            {([null, ...ROLES] as (Role | null)[]).map((r) => (
              <button
                key={r ?? 'all'}
                type="button"
                onClick={() => setRoleFilter(r)}
                aria-pressed={roleFilter === r}
                disabled={!hasRoles && r !== null}
                title={r ? t(`roles.${r}`) : t('draftBoard.allRoles')}
                className={cn(
                  'inline-flex min-h-11 items-center gap-1.5 border px-3 text-xs disabled:opacity-30',
                  roleFilter === r
                    ? 'border-gold bg-gold/10 text-gold'
                    : 'border-line text-ink-muted hover:text-ink',
                )}
              >
                {r ? <RoleIcon role={r} size={18} /> : null}
                <span className={r ? 'tablet:sr-only' : ''}>
                  {r ? t(`roles.${r}`) : t('draftBoard.allRoles')}
                </span>
              </button>
            ))}
          </div>
        </div>
        {!hasRoles && <p className="text-xs text-ink-faint">{t('draftBoard.rolesHint')}</p>}

        <ul className="grid max-h-[440px] grid-cols-[repeat(auto-fill,minmax(68px,1fr))] gap-2 overflow-y-auto pr-1">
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
                  <span className="relative block aspect-square w-full overflow-hidden border border-line transition group-enabled:group-hover:scale-105 group-enabled:group-hover:border-gold">
                    {c.image && (
                      <Image
                        src={c.image}
                        alt={c.name}
                        fill
                        unoptimized
                        sizes="68px"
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
