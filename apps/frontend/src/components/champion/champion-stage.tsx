'use client';

import type { ChampionDetails } from '@elofy/shared';
import { type ReactNode, useState } from 'react';
import { AssetIcon } from '@/components/champion/asset-icon';
import { cn } from '@/lib/cn';
import { RiotImage } from '@/components/ui/riot-image';

/**
 * Topo da página do campeão: a splash escolhida à esquerda, os detalhes ao lado,
 * e a faixa de skins no topo dessa arte. Trocar a miniatura troca a splash.
 */
export function ChampionStage({
  championName,
  portrait,
  skins,
  fallbackSplash,
  children,
}: {
  championName: string;
  portrait: { name: string; image: string | null };
  skins: ChampionDetails['skins'];
  fallbackSplash: string | null;
  children: ReactNode;
}) {
  const [index, setIndex] = useState(0);
  const current = skins[index];
  const splash = current?.splash ?? fallbackSplash;
  const label = (name: string) => (name === 'default' ? championName : name);

  return (
    <section className="border-b border-line">
      <div className="mx-auto grid w-full max-w-[1440px] grid-cols-[minmax(280px,520px)_minmax(0,1fr)] items-start gap-8 px-8 py-8 tablet:grid-cols-1 tablet:px-5 mobile:gap-4 mobile:px-4 mobile:py-6">
        <div className="grid gap-3">
          <div className="relative aspect-[1215/717] overflow-hidden border border-gold/30 bg-black">
            {splash ? (
              <RiotImage
                src={splash}
                alt={current ? label(current.name) : championName}
                fill
                priority
                unoptimized
                sizes="(max-width: 1279px) 100vw, 520px"
                className="object-cover object-[50%_20%]"
              />
            ) : (
              <div className="grid h-full place-items-center">
                <AssetIcon asset={portrait} size={112} className="border-2 border-gold/60" />
              </div>
            )}
            {current && (
              <span className="absolute bottom-0 left-0 bg-background/80 px-3 py-1.5 text-sm font-semibold">
                {label(current.name)}
              </span>
            )}
          </div>
          {skins.length > 0 && (
            <ul aria-label={championName} className="flex gap-2 overflow-x-auto pb-1">
              {skins.map((skin, i) => (
                <li key={skin.num} className="shrink-0">
                  <button
                    type="button"
                    onClick={() => setIndex(i)}
                    aria-pressed={i === index}
                    title={label(skin.name)}
                    className={cn(
                      'relative block h-20 w-11 overflow-hidden border transition',
                      i === index ? 'border-gold' : 'border-line opacity-70 hover:opacity-100',
                    )}
                  >
                    <RiotImage
                      src={skin.loading}
                      alt={label(skin.name)}
                      fill
                      unoptimized
                      sizes="44px"
                      className="object-cover"
                    />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
        <div className="grid content-start gap-4">{children}</div>
      </div>
    </section>
  );
}
