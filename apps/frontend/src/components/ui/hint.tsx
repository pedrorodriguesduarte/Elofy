'use client';

import * as Tooltip from '@radix-ui/react-tooltip';
import { type ReactNode } from 'react';

/** Balão de ajuda (Radix): abre no hover e no foco do teclado, e o texto vai ao leitor de tela. */
export function Hint({ label, children }: { label: ReactNode; children: ReactNode }) {
  return (
    <Tooltip.Root>
      <Tooltip.Trigger asChild>{children}</Tooltip.Trigger>
      <Tooltip.Portal>
        <Tooltip.Content
          side="top"
          sideOffset={6}
          className="z-50 max-w-64 border border-gold/30 bg-surface-raised px-3 py-2 text-xs leading-relaxed text-ink shadow-[0_12px_32px_rgb(0_0_0/50%)]"
        >
          {label}
          <Tooltip.Arrow className="fill-surface-raised" />
        </Tooltip.Content>
      </Tooltip.Portal>
    </Tooltip.Root>
  );
}
