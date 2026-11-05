import type { Ability } from '@elofy/shared';
import { useTranslations } from 'next-intl';
import { AssetIcon } from './asset-icon';

export function AbilityList({ abilities }: { abilities: Ability[] }) {
  const t = useTranslations('abilities');
  return (
    <ul className="grid gap-4">
      {abilities.map((a) => (
        <li key={a.key} className="grid grid-cols-[56px_1fr] gap-4">
          <div className="relative">
            <AssetIcon
              asset={{ name: a.name, image: a.image }}
              size={56}
              className="border border-gold/30"
            />
            <span className="absolute -right-1 -bottom-1 bg-background px-1 text-xs font-bold text-gold">
              {a.key}
            </span>
          </div>
          <div className="grid gap-1">
            <h3 className="text-sm font-semibold">
              {a.name}{' '}
              {a.key === 'P' && (
                <span className="text-xs font-normal text-ink-muted">· {t('passive')}</span>
              )}
            </h3>
            <p className="text-xs leading-relaxed text-ink-muted">{a.description}</p>
            <p className="flex gap-3 text-[11px] text-ink-faint">
              {a.cooldown && <span>{t('cooldown', { value: a.cooldown })}</span>}
              {a.cost && <span>{t('cost', { value: a.cost })}</span>}
            </p>
          </div>
        </li>
      ))}
    </ul>
  );
}
