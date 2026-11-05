'use client';

import { type Role, ROLES } from '@elofy/shared';
import { useSearchParams } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { RoleIcon } from '@/components/ui/role-icon';
import { Link, usePathname } from '@/i18n/navigation';
import { cn } from '@/lib/cn';

/** Seleção de função pelos ícones (mantém os outros filtros da URL). */
export function RoleTabs({
  current,
  allowAll = true,
}: {
  current?: string | null | undefined;
  allowAll?: boolean;
}) {
  const t = useTranslations('roles');
  const pathname = usePathname();
  const params = useSearchParams();
  const options: (Role | 'ALL')[] = allowAll ? ['ALL', ...ROLES] : [...ROLES];

  return (
    <nav aria-label={t('ALL')} className="flex flex-wrap gap-1">
      {options.map((role) => {
        const query = Object.fromEntries(params.entries());
        if (role === 'ALL') delete query.role;
        else query.role = role;
        const active = (current ?? 'ALL') === role;
        return (
          <Link
            key={role}
            href={{ pathname, query }}
            aria-current={active ? 'page' : undefined}
            title={t(role)}
            className={cn(
              'group inline-flex min-h-11 items-center gap-2 border px-3 text-sm transition',
              active
                ? 'border-gold bg-gold/10 text-gold'
                : 'border-line text-ink-muted hover:border-gold/50 hover:text-ink',
            )}
          >
            <RoleIcon role={role} size={20} />
            <span className="tablet:sr-only">{t(role)}</span>
          </Link>
        );
      })}
    </nav>
  );
}
