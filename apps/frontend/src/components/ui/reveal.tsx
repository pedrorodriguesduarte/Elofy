'use client';

import { motion } from 'motion/react';
import { type ReactNode } from 'react';

/**
 * Entrada suave ao rolar até a seção (sobe 8 px e aparece), uma vez só.
 * Sem animação para quem pede menos movimento (MotionConfig em UiProviders).
 */
export function Reveal({
  children,
  delay = 0,
  className,
}: {
  children: ReactNode;
  delay?: number;
  className?: string;
}) {
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: 8 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-40px' }}
      transition={{ duration: 0.35, ease: 'easeOut', delay }}
    >
      {children}
    </motion.div>
  );
}
