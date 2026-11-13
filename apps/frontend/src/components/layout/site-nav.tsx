'use client';

import { useTranslations } from 'next-intl';
import { Link, usePathname } from '@/i18n/navigation';
import { cn } from '@/lib/cn';

export const NAV = [
  ['/', 'home'],
  ['/tier-list', 'tierList'],
  ['/champions', 'champions'],
  ['/items', 'items'],
  ['/runes', 'runes'],
  ['/summoner', 'summoner'],
  ['/draft', 'draft'],
  ['/calendar', 'calendar'],
] as const;

/** Links do topo. A página atual fica em dourado. */
export function SiteNav({ variant }: { variant: 'bar' | 'menu' }) {
  const t = useTranslations('nav');
  const pathname = usePathname();
  const bar = variant === 'bar';

  return (
    <>
      {NAV.map(([href, key]) => {
        const active =
          href === '/' ? pathname === '/' : pathname === href || pathname.startsWith(`${href}/`);
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? 'page' : undefined}
            className={cn(
              bar
                ? 'relative inline-flex min-h-11 shrink-0 items-center px-2 text-sm'
                : 'flex min-h-11 items-center px-4 text-sm hover:bg-white/5',
              active ? 'text-gold' : 'text-ink-muted hover:text-ink',
              bar &&
                active &&
                'after:absolute after:inset-x-2 after:bottom-1.5 after:h-0.5 after:bg-gold',
            )}
          >
            {t(key)}
          </Link>
        );
      })}
    </>
  );
}
