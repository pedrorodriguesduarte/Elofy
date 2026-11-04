'use client';

import { LOCALES } from '@elofy/shared';
import { useSearchParams } from 'next/navigation';
import { Link, usePathname } from '@/i18n/navigation';

const LABEL: Record<string, string> = { 'pt-BR': 'PT', en: 'EN', es: 'ES' };

export function LocaleSwitcher({ current, label }: { current: string; label: string }) {
  const pathname = usePathname();
  const search = useSearchParams();
  const query = Object.fromEntries(search.entries());
  return (
    <nav aria-label={label} className="flex text-xs">
      {LOCALES.map((loc) => (
        <Link
          key={loc}
          href={{ pathname, query }}
          locale={loc}
          hrefLang={loc}
          aria-current={loc === current ? 'true' : undefined}
          className={`inline-flex min-h-11 min-w-9 items-center justify-center ${loc === current ? 'text-gold' : 'text-ink-muted hover:text-ink'}`}
        >
          {LABEL[loc]}
        </Link>
      ))}
    </nav>
  );
}
