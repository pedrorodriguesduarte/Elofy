import Image from 'next/image';
import type { Asset } from '@elofy/shared';
import { cn } from '@/lib/cn';

function initials(name: string): string {
  const words = name
    .replace(/[^\p{L}\p{N} ]/gu, '')
    .split(' ')
    .filter(Boolean);
  return (
    words.length > 1 ? words[0]![0]! + words[1]![0]! : (words[0] ?? '?').slice(0, 2)
  ).toUpperCase();
}

/** Ícone do Data Dragon (item, runa, feitiço, campeão) com nome acessível. */
export function AssetIcon({
  asset,
  size = 32,
  className,
}: {
  asset: Asset | { name: string; image: string | null };
  size?: number;
  className?: string;
}) {
  if (!asset.image) {
    return (
      <span
        title={asset.name}
        style={{ width: size, height: size }}
        className={cn(
          'inline-flex shrink-0 items-center justify-center border border-line bg-white/5 text-[10px] font-semibold text-ink-muted',
          className,
        )}
      >
        {initials(asset.name)}
      </span>
    );
  }
  return (
    <Image
      src={asset.image}
      alt={asset.name}
      title={asset.name}
      width={size}
      height={size}
      unoptimized
      className={cn('inline-block bg-black/40', className)}
    />
  );
}
