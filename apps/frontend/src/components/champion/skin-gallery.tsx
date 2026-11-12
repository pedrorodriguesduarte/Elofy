'use client';

import type { ChampionDetails } from '@elofy/shared';
import { useState } from 'react';
import { cn } from '@/lib/cn';
import { RiotImage } from '@/components/ui/riot-image';

export function SkinGallery({
  skins,
  championName,
}: {
  skins: ChampionDetails['skins'];
  championName: string;
}) {
  const [index, setIndex] = useState(0);
  const current = skins[index];
  if (!current) return null;
  const label = (name: string) => (name === 'default' ? championName : name);
  return (
    <div className="grid gap-3">
      <div className="relative aspect-[1215/717] w-full overflow-hidden border border-line bg-black">
        <RiotImage
          src={current.splash}
          alt={label(current.name)}
          fill
          unoptimized
          sizes="(max-width: 1279px) 100vw, 900px"
          className="object-cover"
        />
        <span className="absolute bottom-0 left-0 bg-background/80 px-3 py-1.5 text-sm font-semibold">
          {label(current.name)}
        </span>
      </div>
      <ul className="relative flex gap-2 overflow-x-auto pb-1">
        {skins.map((s, i) => (
          <li key={s.num} className="shrink-0">
            <button
              type="button"
              onClick={() => setIndex(i)}
              aria-pressed={i === index}
              title={label(s.name)}
              className={cn(
                'relative block h-28 w-[62px] overflow-hidden border transition',
                i === index ? 'border-gold' : 'border-line opacity-70 hover:opacity-100',
              )}
            >
              <RiotImage
                src={s.loading}
                alt={label(s.name)}
                fill
                unoptimized
                sizes="62px"
                className="object-cover"
              />
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
