import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/cn';

/**
 * Variantes de botão e de link com cara de botão (padrão do shadcn/ui com cva).
 * Dourado da marca para a ação principal; contorno para as secundárias.
 */
export const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 font-semibold whitespace-nowrap transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold disabled:pointer-events-none disabled:opacity-50',
  {
    variants: {
      variant: {
        primary: 'bg-gold text-background hover:bg-gold-highlight',
        outline: 'border border-line bg-surface/60 text-ink hover:border-gold hover:text-gold',
        ghost: 'text-ink-muted hover:bg-white/5 hover:text-ink',
      },
      size: {
        sm: 'min-h-9 px-3 text-xs',
        md: 'min-h-11 px-4 text-sm',
        lg: 'min-h-14 px-6 text-base',
      },
    },
    defaultVariants: { variant: 'primary', size: 'md' },
  },
);

export type ButtonVariants = VariantProps<typeof buttonVariants>;

export function buttonClass(v: ButtonVariants & { className?: string }) {
  return cn(buttonVariants({ variant: v.variant, size: v.size }), v.className);
}
