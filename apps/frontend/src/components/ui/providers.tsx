'use client';

import * as Tooltip from '@radix-ui/react-tooltip';
import { MotionConfig } from 'motion/react';
import { type ReactNode } from 'react';
import { Toaster } from 'sonner';

/**
 * Provedores de interface do site inteiro:
 * - Radix Tooltip (balões de ajuda acessíveis por teclado e leitor de tela);
 * - Motion com `reducedMotion="user"`: quem pede menos movimento no sistema não vê animação;
 * - Sonner para avisos curtos ("link copiado").
 */
export function UiProviders({ children }: { children: ReactNode }) {
  return (
    <MotionConfig reducedMotion="user">
      <Tooltip.Provider delayDuration={150} skipDelayDuration={300}>
        {children}
        <Toaster
          theme="dark"
          position="bottom-right"
          toastOptions={{
            className: '!rounded-none !border !border-gold/40 !bg-surface-raised !text-ink',
          }}
        />
      </Tooltip.Provider>
    </MotionConfig>
  );
}
