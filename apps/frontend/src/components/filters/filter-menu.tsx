'use client';

import { ChevronDown } from 'lucide-react';
import { useSearchParams } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { useEffect, useRef } from 'react';
import { Link, usePathname } from '@/i18n/navigation';
import { cn } from '@/lib/cn';

export type MenuOption = {
  value: string;
  label: string;
  /** Texto completo (ex.: nome da região) quando o rótulo é uma sigla. */
  title?: string;
  /** false = ainda sem amostra: a opção fica apagada, mas continua clicável. */
  hasData?: boolean;
};

/**
 * Filtro compacto: um botão "Rótulo: valor ▾" que abre a lista de opções (issue #74).
 * Cada opção é um link que mantém o resto da URL, então funciona sem JavaScript
 * (<details> abre e fecha nativamente). Com JS, fecha ao clicar fora ou com Esc.
 */
export function FilterMenu({
  name,
  label,
  options,
  current,
  autoLabel,
  extra,
  columns = 1,
}: {
  name: string;
  label: string;
  options: MenuOption[];
  current?: string | undefined;
  autoLabel?: string;
  extra?: Record<string, string> | undefined;
  /** Colunas da lista aberta (ex.: 2 para as 16 regiões). */
  columns?: 1 | 2;
}) {
  const t = useTranslations('filters');
  const pathname = usePathname();
  const params = useSearchParams();
  const root = useRef<HTMLDetailsElement>(null);

  useEffect(() => {
    const close = (event: Event) => {
      const el = root.current;
      if (!el?.open) return;
      if (
        event instanceof KeyboardEvent ? event.key === 'Escape' : !el.contains(event.target as Node)
      )
        el.open = false;
    };
    document.addEventListener('mousedown', close);
    document.addEventListener('keydown', close);
    return () => {
      document.removeEventListener('mousedown', close);
      document.removeEventListener('keydown', close);
    };
  }, []);

  const href = (value: string | null) => {
    const query: Record<string, string> = { ...extra, ...Object.fromEntries(params.entries()) };
    if (value === null) delete query[name];
    else query[name] = value;
    return { pathname, query };
  };
  const selected = options.find((o) => o.value === current);
  const withData = options.filter((o) => o.hasData !== false);
  const withoutData = options.filter((o) => o.hasData === false);
  const heading = (text: string) => (
    <li
      key={`h-${text}`}
      role="presentation"
      className="col-span-full px-3 pt-2 pb-1 text-[11px] tracking-[0.12em] text-ink-faint uppercase"
    >
      {text}
    </li>
  );
  const shown = selected?.title ?? selected?.label ?? autoLabel ?? '—';

  const item = (key: string, value: string | null, text: string, opt?: MenuOption) => {
    const active = value === null ? !current : current === value;
    const empty = opt?.hasData === false;
    return (
      <li key={key}>
        <Link
          href={href(value)}
          scroll={false}
          aria-current={active ? 'true' : undefined}
          onClick={() => root.current?.removeAttribute('open')}
          className={cn(
            'flex min-h-10 items-center justify-between tablet:min-h-11 gap-3 px-3 text-sm whitespace-nowrap',
            active
              ? 'bg-gold/15 font-semibold text-gold'
              : empty
                ? 'text-ink-faint hover:bg-white/5 hover:text-ink-muted'
                : 'text-ink hover:bg-white/5',
          )}
        >
          <span>{text}</span>
        </Link>
      </li>
    );
  };

  return (
    <details ref={root} className="group relative">
      <summary
        className={cn(
          'flex min-h-11 cursor-pointer list-none items-center gap-2 border px-3 text-sm whitespace-nowrap select-none',
          'border-line bg-surface text-ink hover:border-gold/60 group-open:border-gold',
          '[&::-webkit-details-marker]:hidden',
        )}
      >
        <span className="text-ink-muted">{label}</span>
        <span className="font-semibold">{shown}</span>
        <span aria-hidden className="text-xs text-ink-muted transition group-open:rotate-180">
          <ChevronDown size={14} />
        </span>
      </summary>
      <ul
        role="list"
        aria-label={label}
        className={cn(
          'absolute top-full left-0 z-30 mt-1 grid max-h-[min(24rem,70vh)] w-max min-w-full max-w-[calc(100vw-2rem)] overflow-y-auto border border-line bg-surface-raised py-1 shadow-[0_12px_40px_rgb(0_0_0/45%)]',
          columns === 2 &&
            'w-[30rem] grid-cols-2 mobile:w-[min(18rem,calc(100vw-2rem))] mobile:grid-cols-1',
        )}
      >
        {autoLabel !== undefined && item('__auto', null, autoLabel)}
        {/* Sem amostra: um título só para o grupo, em vez de um aviso por opção. */}
        {withData.length > 0 && withoutData.length > 0 && heading(t('withSample'))}
        {withData.map((opt) => item(opt.value, opt.value, opt.title ?? opt.label, opt))}
        {withoutData.length > 0 && withData.length > 0 && heading(t('withoutSample'))}
        {withoutData.map((opt) => item(opt.value, opt.value, opt.title ?? opt.label, opt))}
      </ul>
    </details>
  );
}
