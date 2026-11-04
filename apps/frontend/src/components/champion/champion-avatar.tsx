import type { ChampionRef } from '@elofy/shared';
import { Link } from '@/i18n/navigation';
import { AssetIcon } from './asset-icon';

export function ChampionLink({
  champion,
  size = 32,
  query,
}: {
  champion: ChampionRef;
  size?: number;
  query?: Record<string, string>;
}) {
  return (
    <Link
      href={{ pathname: `/champions/${champion.slug}`, query }}
      className="inline-flex min-h-11 items-center gap-3 font-medium text-ink hover:text-gold"
    >
      <AssetIcon asset={champion} size={size} />
      <span>{champion.name}</span>
    </Link>
  );
}
