'use client';

import { useSearchParams } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { type ReactNode } from 'react';
import { Link, usePathname } from '@/i18n/navigation';
import { cn } from '@/lib/cn';

export type RailOption = {
  value: string;
  label: string;
  /** Texto completo no hover/leitor de tela (ex.: nome da região). */
  title?: string;
  icon?: ReactNode;
  /** false = ainda sem amostra: a opção fica apagada (sem ponto, sem ruído; issue #74). */
  hasData?: boolean;
};

/**
 * Trilho horizontal de opções (mesmo padrão da função na página de campeão):
 * a escolhida em dourado, o resto discreto. Cada opção é um link que mantém os outros
 * filtros da URL, então funciona sem JavaScript.
 */
export function FilterRail({
  name,
  label,
  options,
  current,
  autoLabel,
  extra,
}: {
  name: string;
  label: string;
  options: RailOption[];
  current?: string | undefined;
  /** Opção "automático" (remove o parâmetro). Sem isto, não há opção vazia. */
  autoLabel?: string;
  /** Parâmetros fixos que acompanham a página (ex.: view=broadcast). */
  extra?: Record<string, string> | undefined;
}) {
  const t = useTranslations('filters');
  const pathname = usePathname();
  const params = useSearchParams();

  const href = (value: string | null) => {
    const query: Record<string, string> = { ...extra, ...Object.fromEntries(params.entries()) };
    if (value === null) delete query[name];
    else query[name] = value;
    return { pathname, query };
  };

  const chip = (key: string, value: string | null, content: ReactNode, opt?: RailOption) => {
    const active = value === null ? !current : current === value;
    return (
      <Link
        key={key}
        href={href(value)}
        scroll={false}
        aria-current={active ? 'true' : undefined}
        title={
          opt?.hasData === false
            ? `${opt.title ?? opt.label} · ${t('noSampleShort')}`
            : (opt?.title ?? opt?.label)
        }
        className={cn(
          'inline-flex min-h-11 shrink-0 items-center gap-2 border px-3 text-sm whitespace-nowrap transition',
          active
            ? 'border-gold bg-gold/10 text-gold'
            : opt?.hasData === false
              ? 'border-line/60 text-ink-faint hover:border-gold/40 hover:text-ink-muted'
              : 'border-line text-ink-muted hover:border-gold/50 hover:text-ink',
        )}
      >
        {content}
      </Link>
    );
  };

  return (
    <div className="grid min-w-0 gap-1">
      <span className="text-xs text-ink-muted">{label}</span>
      <div
        role="group"
        aria-label={label}
        className="relative flex min-w-0 gap-1 overflow-x-auto pb-1"
      >
        {autoLabel !== undefined && chip('__auto', null, autoLabel)}
        {options.map((opt) =>
          chip(
            opt.value,
            opt.value,
            <>
              {opt.icon}
              <span>{opt.label}</span>
            </>,
            opt,
          ),
        )}
      </div>
    </div>
  );
}
