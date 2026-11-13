'use client';

import { useTranslations } from 'next-intl';
import { Link } from '@/i18n/navigation';
import { Hint } from '@/components/ui/hint';
import { cn } from '@/lib/cn';

const STYLE = {
  alta: 'border-win/40 text-win',
  media: 'border-gold/40 text-gold',
  baixa: 'border-loss/40 text-loss',
} as const;

/** Selo de confiança com balão de ajuda (Radix Tooltip) e texto para leitor de tela. */
export function ConfidenceBadge({
  seal,
  games,
}: {
  seal: 'alta' | 'media' | 'baixa';
  games?: number;
}) {
  const t = useTranslations('stats');
  const help = `${t(`sealHelp.${seal}`)}${games !== undefined ? ` (n = ${games})` : ''}`;
  return (
    <Hint label={help}>
      <Link
        href="/method"
        className={cn(
          'inline-flex min-h-6 items-center gap-1 border px-1.5 py-0.5 text-[11px] leading-none font-semibold uppercase hover:border-gold',
          STYLE[seal],
        )}
      >
        <span aria-hidden>●</span>
        {t(`seal.${seal}`)}
        <span className="sr-only">{help}</span>
      </Link>
    </Hint>
  );
}
