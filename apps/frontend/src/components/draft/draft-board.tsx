'use client';

import { type ChampionListResponse, type Role, ROLES } from '@elofy/shared';
import { useTranslations } from 'next-intl';
import { useMemo, useState } from 'react';
import { RoleIcon } from '@/components/ui/role-icon';
import { cn } from '@/lib/cn';
import { visibleChampions } from '@/lib/draft-filter';
import { RiotImage } from '@/components/ui/riot-image';

type Champ = ChampionListResponse['champions'][number];
type Side = 'ally' | 'enemy';
type Slot = { side: Side; role: Role };
const slotKey = (s: Slot) => `${s.side}-${s.role}`;

export type DraftInitial = {
  me: Role;
  ally: Partial<Record<Role, string>>;
  enemy: Partial<Record<Role, string>>;
};

/**
 * Seleção de campeões por retrato (como na seleção do jogo). Cada espaço é uma
 * rota: Top, Selva, Meio, Atirador e Suporte, do seu time e do inimigo.
 * Envia um formulário GET com os slugs: o servidor calcula a build.
 */
export function DraftBoard({
  champions,
  rolesSource,
  initial,
}: {
  champions: Champ[];
  rolesSource: 'matches' | 'community' | 'none';
  initial: DraftInitial;
}) {
  const t = useTranslations();
  const bySlug = useMemo(() => new Map(champions.map((c) => [c.slug, c])), [champions]);
  const [picks, setPicks] = useState<Record<string, string | null>>(() => {
    const p: Record<string, string | null> = {};
    for (const r of ROLES) {
      p[`ally-${r}`] = initial.ally[r] ?? null;
      p[`enemy-${r}`] = initial.enemy[r] ?? null;
    }
    return p;
  });
  const [role, setRole] = useState<Role>(initial.me);
  const [active, setActive] = useState<Slot>({
    side: initial.ally[initial.me] ? 'enemy' : 'ally',
    role: initial.me,
  });
  const hasRoles = rolesSource !== 'none';
  const [roleFilter, setRoleFilter] = useState<Role | null>(hasRoles ? initial.me : null);
  const [query, setQuery] = useState('');

  const used = new Set(Object.values(picks).filter(Boolean));
  const visible = useMemo(
    () => visibleChampions(champions, query, roleFilter),
    [champions, query, roleFilter],
  );

  // Ordem de preenchimento: você, seu oponente de rota, os outros inimigos e por fim os aliados.
  const order: Slot[] = [
    { side: 'ally', role },
    { side: 'enemy', role },
    ...ROLES.filter((r) => r !== role).map((r) => ({ side: 'enemy' as const, role: r })),
    ...ROLES.filter((r) => r !== role).map((r) => ({ side: 'ally' as const, role: r })),
  ];
  const [missingMe, setMissingMe] = useState(false);

  const activate = (s: Slot) => {
    setActive(s);
    if (hasRoles) setRoleFilter(s.role);
  };

  const pick = (slug: string) => {
    if (used.has(slug)) return;
    setPicks((p) => ({ ...p, [slotKey(active)]: slug }));
    setMissingMe(false);
    // Avança para o próximo espaço vazio.
    const next = order.find((s) => slotKey(s) !== slotKey(active) && !picks[slotKey(s)]);
    if (next) activate(next);
    setQuery('');
  };

  const label = (s: Slot) =>
    s.side === 'ally' && s.role === role
      ? t('draftBoard.you')
      : t(s.side === 'ally' ? 'draftBoard.allyRole' : 'draftBoard.enemyRole', {
          role: t(`roles.${s.role}`),
        });

  const slot = (s: Slot) => {
    const slug = picks[slotKey(s)];
    const c = slug ? bySlug.get(slug) : null;
    const isActive = slotKey(s) === slotKey(active);
    const isMe = s.side === 'ally' && s.role === role;
    return (
      <div key={slotKey(s)} className="grid gap-1">
        <button
          type="button"
          onClick={() =>
            c && isActive ? setPicks((p) => ({ ...p, [slotKey(s)]: null })) : activate(s)
          }
          aria-pressed={isActive}
          title={c ? `${label(s)}: ${c.name}` : label(s)}
          className={cn(
            'relative grid aspect-square w-full place-items-center overflow-hidden border-2 bg-surface transition',
            isActive
              ? 'border-gold shadow-[0_0_18px_rgb(240_192_72/35%)]'
              : s.side === 'enemy'
                ? 'border-loss/40'
                : 'border-arc/40',
            isMe && !isActive && 'border-gold/70',
          )}
        >
          {c?.image ? (
            <RiotImage
              src={c.image}
              alt={c.name}
              fill
              unoptimized
              sizes="96px"
              className="object-cover"
            />
          ) : (
            <RoleIcon role={s.role} size={28} className="text-ink-faint" />
          )}
          {c && (
            <span className="absolute inset-x-0 bottom-0 truncate bg-background/80 px-1 text-[10px]">
              {c.name}
            </span>
          )}
          {c && (
            <span className="absolute top-0.5 left-0.5 bg-background/80 p-0.5 text-ink">
              <RoleIcon role={s.role} size={12} />
            </span>
          )}
        </button>
        <span
          className={cn(
            'truncate text-center text-[10px]',
            isMe ? 'font-bold text-gold' : 'text-ink-muted',
          )}
        >
          {label(s)}
        </span>
      </div>
    );
  };

  const complete = Boolean(picks[`ally-${role}`]);

  return (
    <form
      method="get"
      // Depois de calcular, a página abre direto no resultado.
      action="#resultado"
      className="grid gap-6"
      onSubmit={(e) => {
        if (!complete) {
          e.preventDefault();
          setMissingMe(true);
          activate({ side: 'ally', role });
        }
      }}
    >
      {/* Campos enviados ao servidor */}
      <input type="hidden" name="me" value={role} />
      {ROLES.map(
        (r) =>
          picks[`ally-${r}`] && (
            <input key={`a${r}`} type="hidden" name={`ally_${r}`} value={picks[`ally-${r}`]!} />
          ),
      )}
      {ROLES.map(
        (r) =>
          picks[`enemy-${r}`] && (
            <input key={`e${r}`} type="hidden" name={`enemy_${r}`} value={picks[`enemy-${r}`]!} />
          ),
      )}

      <div className="grid grid-cols-[1fr_auto_1fr] items-start gap-6 tablet:grid-cols-1">
        <section className="grid gap-3">
          <h2 className="text-sm font-semibold tracking-wider text-arc uppercase">
            {t('draft.allies')}
          </h2>
          <div className="grid grid-cols-5 gap-2">
            {ROLES.map((r) => slot({ side: 'ally', role: r }))}
          </div>
          <div className="grid gap-2">
            <span className="text-xs text-ink-muted">{t('draftBoard.yourRole')}</span>
            <div className="flex flex-wrap gap-1">
              {ROLES.map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => {
                    setRole(r);
                    activate({ side: 'ally', role: r });
                  }}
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
          <div className="grid grid-cols-5 gap-2">
            {ROLES.map((r) => slot({ side: 'enemy', role: r }))}
          </div>
        </section>
      </div>

      <div className="grid gap-3 border border-line bg-surface-raised/50 p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-ink-muted">
            {t('draftBoard.pickSlot')} ·{' '}
            <span className={active.side === 'enemy' ? 'text-loss' : 'text-gold'}>
              {label(active)}
            </span>
          </p>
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
              className="min-h-11 bg-gold px-6 text-sm font-semibold text-background hover:bg-gold-highlight"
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
          {([null, ...ROLES] as (Role | null)[]).map((r) => (
            <button
              key={r ?? 'all'}
              type="button"
              onClick={() => setRoleFilter(r)}
              aria-pressed={roleFilter === r}
              disabled={r !== null && !hasRoles}
              title={r ? t(`roles.${r}`) : t('draftBoard.allRoles')}
              className={cn(
                'inline-flex min-h-9 items-center gap-1.5 border px-3 text-xs disabled:opacity-30',
                roleFilter === r
                  ? 'border-gold text-gold'
                  : 'border-line text-ink-muted hover:text-ink',
              )}
            >
              {r && <RoleIcon role={r} size={16} />}
              {r ? t(`roles.${r}`) : t('draftBoard.allRoles')}
            </button>
          ))}
        </div>
        {missingMe && (
          <p role="alert" className="border-l-2 border-gold bg-gold/10 px-3 py-2 text-sm text-gold">
            {t('draftBoard.missingMe')}
          </p>
        )}
        <p className="text-xs text-ink-faint">{t(`draftBoard.rolesSource.${rolesSource}`)}</p>
        <ul className="grid max-h-[420px] grid-cols-[repeat(auto-fill,minmax(64px,1fr))] gap-2 overflow-y-auto pr-1">
          {visible.map((c) => {
            const taken = used.has(c.slug);
            const unknownRole = roleFilter !== null && c.roles.length === 0;
            return (
              <li key={c.id}>
                <button
                  type="button"
                  onClick={() => pick(c.slug)}
                  disabled={taken}
                  title={unknownRole ? `${c.name} · ${t('draftBoard.unknownRole')}` : c.name}
                  className="group grid w-full justify-items-center gap-1 disabled:opacity-25"
                >
                  <span className="relative block aspect-square w-full overflow-hidden border border-line transition group-hover:border-gold group-enabled:group-hover:scale-105">
                    {c.image && (
                      <RiotImage
                        src={c.image}
                        alt={c.name}
                        fill
                        unoptimized
                        sizes="64px"
                        className="object-cover"
                      />
                    )}
                    {unknownRole && (
                      <span className="absolute top-0 right-0 bg-surface px-1 text-[10px] font-semibold text-gold">
                        ?<span className="sr-only">{t('draftBoard.unknownRole')}</span>
                      </span>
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
