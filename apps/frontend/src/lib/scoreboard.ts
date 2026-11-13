import { type Role, ROLES } from '@elofy/shared';

/** Quantidade fixa de slots de item no placar (a Riot manda seis mais o trinket). */
export const ITEM_SLOTS = 6;
/** Runas da árvore primária (keystone + três) e da secundária (duas). */
export const PRIMARY_RUNE_SLOTS = 4;
export const SECONDARY_RUNE_SLOTS = 2;

/** Posição da função na ordem do placar (topo, selva, meio, atirador, suporte). Sem função vai por último. */
export function roleOrder(role: Role | null): number {
  const index = role ? ROLES.indexOf(role) : -1;
  return index === -1 ? ROLES.length : index;
}

/** Jogadores de um time na ordem de função. A ordenação é estável: empate mantém a ordem original. */
export function orderTeam<T extends { teamId: number; role: Role | null }>(
  players: readonly T[],
  teamId: number,
): T[] {
  return players
    .filter((player) => player.teamId === teamId)
    .map((player, index) => ({ player, index }))
    .sort((a, b) => roleOrder(a.player.role) - roleOrder(b.player.role) || a.index - b.index)
    .map(({ player }) => player);
}

/** Completa (ou corta) a lista para `size` slots; o que falta vira null para o slot vazio continuar visível. */
export function fillSlots<T>(list: readonly (T | null)[], size: number): (T | null)[] {
  return Array.from({ length: size }, (_, index) => list[index] ?? null);
}

/** Separa as runas em primárias (4) e secundárias (2), sempre com o tamanho fixo. */
export function splitRunes<T>(runes: readonly T[]): {
  primary: (T | null)[];
  secondary: (T | null)[];
} {
  return {
    primary: fillSlots(runes.slice(0, PRIMARY_RUNE_SLOTS), PRIMARY_RUNE_SLOTS),
    secondary: fillSlots(runes.slice(PRIMARY_RUNE_SLOTS), SECONDARY_RUNE_SLOTS),
  };
}
