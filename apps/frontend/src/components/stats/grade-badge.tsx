import { useTranslations } from 'next-intl';
import { cn } from '@/lib/cn';

const STYLE: Record<string, string> = {
  S: 'bg-gold text-background',
  A: 'bg-gold-deep/80 text-background',
  B: 'bg-arc/70 text-background',
  C: 'bg-white/15 text-ink',
  D: 'bg-loss/30 text-ink',
  '?': 'bg-transparent border border-line text-ink-muted',
};

export function GradeBadge({ grade, size = 'md' }: { grade: string; size?: 'md' | 'lg' }) {
  const t = useTranslations('stats');
  return (
    <span
      title={grade === '?' ? t('gradeUnknown') : `${t('grade')} ${grade}`}
      className={cn(
        'inline-flex items-center justify-center font-bold',
        size === 'lg' ? 'h-12 w-12 text-2xl' : 'h-7 w-7 text-sm',
        STYLE[grade] ?? STYLE['?'],
      )}
    >
      {grade}
    </span>
  );
}
