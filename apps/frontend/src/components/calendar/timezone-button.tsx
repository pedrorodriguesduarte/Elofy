'use client';

import { useSearchParams } from 'next/navigation';
import { useSyncExternalStore } from 'react';
import { usePathname, useRouter } from '@/i18n/navigation';

const noop = () => () => {};

/** Sugere o fuso do navegador (o padrão do site é America/Sao_Paulo). */
/** label usa o marcador {tz}, trocado pelo fuso do navegador. */
export function TimezoneButton({ current, label }: { current: string; label: string }) {
  const browserTz = useSyncExternalStore(
    noop,
    () => Intl.DateTimeFormat().resolvedOptions().timeZone,
    () => null,
  );
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  if (!browserTz || browserTz === current) return null;
  return (
    <button
      type="button"
      className="min-h-11 border border-arc/50 px-3 text-sm text-ink hover:border-gold"
      onClick={() => {
        const next = new URLSearchParams(params.toString());
        next.set('tz', browserTz);
        router.push(`${pathname}?${next.toString()}`);
      }}
    >
      {label.replace('{tz}', browserTz)}
    </button>
  );
}
