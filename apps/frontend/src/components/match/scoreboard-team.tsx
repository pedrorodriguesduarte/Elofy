import type { Asset, MatchPlayer } from '@elofy/shared';
import { AssetIcon } from '@/components/champion/asset-icon';
import { RoleIcon } from '@/components/ui/role-icon';
import { cn } from '@/lib/cn';
import { ITEM_SLOTS, fillSlots, splitRunes } from '@/lib/scoreboard';

export type ScoreboardLabels = {
  team: string;
  result: string;
  you: string;
  items: string;
  trinket: string;
  spells: string;
  runesPrimary: string;
  runesSecondary: string;
  emptySlot: string;
  noName: string;
  role: (role: NonNullable<MatchPlayer['role']>) => string;
  stats: (player: MatchPlayer) => string;
};

/** Slot que não veio da API: caixa tracejada, para a fileira não entortar e a falta ficar visível. */
function EmptySlot({ size, label }: { size: number; label: string }) {
  return (
    <span
      role="img"
      aria-label={label}
      title={label}
      style={{ width: size, height: size }}
      className="inline-block shrink-0 border border-dashed border-line"
    />
  );
}

function Slot({ asset, size, empty }: { asset: Asset | null; size: number; empty: string }) {
  return asset ? <AssetIcon asset={asset} size={size} /> : <EmptySlot size={size} label={empty} />;
}

/** Uma coluna do placar: um time, jogadores na ordem de função. Azul usa `arc`, vermelho usa `loss`. */
export function ScoreboardTeam({
  side,
  win,
  players,
  labels,
}: {
  side: 'blue' | 'red';
  win: boolean | undefined;
  players: MatchPlayer[];
  labels: ScoreboardLabels;
}) {
  return (
    <section
      className={cn(
        'grid content-start gap-2 border border-t-2 border-line bg-surface-raised/70 p-4 mobile:p-3',
        side === 'blue' ? 'border-t-arc' : 'border-t-loss',
      )}
    >
      <header className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className={cn('text-sm font-semibold', side === 'blue' ? 'text-arc' : 'text-loss')}>
          {labels.team}
        </h2>
        {win !== undefined && (
          <span className={cn('text-xs font-semibold', win ? 'text-win' : 'text-loss')}>
            {labels.result}
          </span>
        )}
      </header>
      <ul className="grid gap-3">
        {players.map((player, index) => {
          const { primary, secondary } = splitRunes(player.runes);
          return (
            <li
              key={`${player.teamId}-${index}`}
              className={cn(
                'grid gap-2 border-l-2 pl-3',
                player.you ? 'border-gold bg-gold/5' : 'border-transparent',
              )}
            >
              <div className="flex items-center gap-3">
                <AssetIcon asset={player.champion} size={40} />
                <div className="min-w-0 flex-1">
                  <p className="flex items-center gap-1.5 text-sm font-medium">
                    {player.role && (
                      <span className="shrink-0 text-ink-faint">
                        <RoleIcon role={player.role} size={14} title={labels.role(player.role)} />
                      </span>
                    )}
                    <span className="truncate">{player.champion.name}</span>
                    {player.you && <span className="shrink-0 text-xs text-gold">{labels.you}</span>}
                  </p>
                  <p className="truncate text-xs text-ink-muted">
                    {player.name ?? labels.noName}
                    {player.level !== null ? ` · ${player.level}` : ''}
                  </p>
                </div>
                <p className="tabular shrink-0 text-sm font-semibold">
                  {player.kills} / <span className="text-loss">{player.deaths}</span> /{' '}
                  {player.assists}
                </p>
              </div>
              <p className="tabular text-xs text-ink-muted">{labels.stats(player)}</p>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                <span className="flex gap-0.5" role="group" aria-label={labels.spells}>
                  {player.spells.map((spell, i) => (
                    <AssetIcon key={`${spell.id}-${i}`} asset={spell} size={24} />
                  ))}
                </span>
                <span className="flex gap-0.5" role="group" aria-label={labels.items}>
                  {fillSlots(player.items, ITEM_SLOTS).map((item, i) => (
                    <Slot key={i} asset={item} size={28} empty={labels.emptySlot} />
                  ))}
                </span>
                <span role="group" aria-label={labels.trinket}>
                  <Slot asset={player.trinket} size={28} empty={labels.emptySlot} />
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
                <span
                  className="flex items-center gap-1"
                  role="group"
                  aria-label={labels.runesPrimary}
                >
                  <Slot asset={player.primaryStyle} size={24} empty={labels.emptySlot} />
                  {primary.map((rune, i) => (
                    <Slot key={i} asset={rune} size={22} empty={labels.emptySlot} />
                  ))}
                </span>
                <span
                  className="flex items-center gap-1"
                  role="group"
                  aria-label={labels.runesSecondary}
                >
                  <Slot asset={player.secondaryStyle} size={24} empty={labels.emptySlot} />
                  {secondary.map((rune, i) => (
                    <Slot key={i} asset={rune} size={22} empty={labels.emptySlot} />
                  ))}
                </span>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
