'use client';

import Image, { type ImageProps } from 'next/image';
import { useState } from 'react';
import { cn } from '@/lib/cn';

/**
 * Imagem do CDN da Riot (Data Dragon) com plano B (issue #81).
 * Se o CDN não responder (DNS, rede, bloqueio), mostra um gradiente com o nome
 * (o `alt`) no lugar de uma caixa preta. Pensada para imagens `fill`.
 */
export function RiotImage({ alt, className, ...props }: ImageProps) {
  const [failed, setFailed] = useState(false);
  if (failed) {
    return (
      <span
        role={alt ? 'img' : undefined}
        aria-label={alt || undefined}
        className={cn(
          'absolute inset-0 grid place-items-center bg-gradient-to-br from-surface-raised via-surface to-background p-1 text-center text-[11px] font-semibold text-ink-muted',
        )}
      >
        {alt}
      </span>
    );
  }
  return <Image alt={alt} className={className} onError={() => setFailed(true)} {...props} />;
}
