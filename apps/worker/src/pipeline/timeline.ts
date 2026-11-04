import { type TimelineDto } from '@elofy/riot-client';

const SKILL_LETTER: Record<number, string> = { 1: 'Q', 2: 'W', 3: 'E', 4: 'R' };

/** Janela para considerar itens "iniciais" (compra na base no começo da partida). */
export const START_ITEMS_WINDOW_MS = 60_000;

export type TimelineFacts = {
  skillOrder: string | null;
  startItems: number[];
  purchases: { itemId: number; timestamp: number }[];
};

/**
 * Extrai ordem de skills e compras por participante.
 * TODO(riot-doc): ITEM_UNDO / ITEM_SOLD ainda não descontam compras; validar com payload real.
 */
export function extractTimelineFacts(timeline: TimelineDto): Map<number, TimelineFacts> {
  const facts = new Map<number, TimelineFacts>();
  const get = (id: number) => {
    let f = facts.get(id);
    if (!f) {
      f = { skillOrder: '', startItems: [], purchases: [] };
      facts.set(id, f);
    }
    return f;
  };

  for (const frame of timeline.info.frames) {
    for (const event of frame.events) {
      if (event.participantId === undefined) continue;
      if (event.type === 'SKILL_LEVEL_UP' && event.skillSlot !== undefined) {
        if (event.levelUpType && event.levelUpType !== 'NORMAL') continue;
        const letter = SKILL_LETTER[event.skillSlot];
        if (letter) get(event.participantId).skillOrder += letter;
      }
      if (event.type === 'ITEM_PURCHASED' && event.itemId !== undefined) {
        const f = get(event.participantId);
        f.purchases.push({ itemId: event.itemId, timestamp: event.timestamp });
        if (event.timestamp <= START_ITEMS_WINDOW_MS) f.startItems.push(event.itemId);
      }
    }
  }

  for (const f of facts.values()) {
    f.skillOrder = f.skillOrder ? f.skillOrder.slice(0, 18) : null;
    f.startItems.sort((a, b) => a - b);
  }
  return facts;
}

/** Ordena os itens finais pela primeira compra na timeline. */
export function buildOrder(finalItems: number[], purchases: TimelineFacts['purchases']): number[] {
  const firstBuy = new Map<number, number>();
  for (const p of purchases) {
    if (!firstBuy.has(p.itemId)) firstBuy.set(p.itemId, p.timestamp);
  }
  return [...finalItems].sort(
    (a, b) =>
      (firstBuy.get(a) ?? Number.MAX_SAFE_INTEGER) - (firstBuy.get(b) ?? Number.MAX_SAFE_INTEGER),
  );
}

/** "QWEQQRQ..." → "Q>E>W" (ordem em que cada skill básica chega ao nível 5). */
export function skillMaxOrder(skillOrder: string | null): string | null {
  if (!skillOrder || skillOrder.length < 6) return null;
  const counts: Record<string, number> = { Q: 0, W: 0, E: 0 };
  const maxed: string[] = [];
  for (const letter of skillOrder) {
    if (!(letter in counts)) continue;
    counts[letter] = (counts[letter] ?? 0) + 1;
    if (counts[letter] === 5) maxed.push(letter);
  }
  const rest = ['Q', 'W', 'E']
    .filter((l) => !maxed.includes(l))
    .sort((a, b) => (counts[b] ?? 0) - (counts[a] ?? 0));
  return [...maxed, ...rest].join('>');
}
