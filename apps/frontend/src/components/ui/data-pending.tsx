import { CalendarClock } from 'lucide-react';
import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

/**
 * Estado vazio de um dado que ainda não chegou (fonte limitando ou worker sem sincronizar).
 * Diferente do `EmptyState` ("não há nada"): aqui o dado existe lá fora e vai aparecer.
 * Nunca mostra jogo, jogador ou número no lugar do dado real.
 */
export function DataPending({
  badge,
  title,
  children,
  footer,
  compact = false,
  icon,
}: {
  badge: string;
  title: string;
  children: ReactNode;
  /** Linha pequena no pé: fonte e hora da última sincronização. */
  footer?: ReactNode;
  compact?: boolean;
  icon?: ReactNode;
}) {
  return (
    <section
      role="status"
      className={cn(
        'grid items-start gap-4 border border-dashed border-line bg-surface-raised/40',
        compact ? 'grid-cols-[auto_1fr] p-4' : 'grid-cols-[auto_1fr] p-8 mobile:p-5',
      )}
    >
      <span
        aria-hidden
        className="inline-flex size-11 items-center justify-center border border-line bg-surface text-arc"
      >
        {icon ?? <CalendarClock size={20} />}
      </span>
      <div className="grid min-w-0 gap-2">
        <span className="text-xs font-medium text-arc">{badge}</span>
        <h2 className={cn('font-semibold text-ink', compact ? 'text-base' : 'text-xl')}>{title}</h2>
        <div className="max-w-2xl text-sm text-ink-muted">{children}</div>
        {footer && <p className="text-xs text-ink-faint">{footer}</p>}
      </div>
    </section>
  );
}
