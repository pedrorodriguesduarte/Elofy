/**
 * Item da loja do Summoner's Rift, pelo Data Dragon.
 *
 * O Data Dragon marca como "Summoner's Rift" variantes de outros modos com id de 6 dígitos
 * (32xxxx de ARAM/eventos e 66xxxx da Arena, como Demon King's Crown). Os itens da loja
 * do Summoner's Rift têm id menor que 10000. Ver issue #33.
 */
export const MAX_RIFT_ITEM_ID = 10_000;

export function isRiftShopItem(id: number, meta: Record<string, unknown>): boolean {
  return (
    id < MAX_RIFT_ITEM_ID &&
    meta.summonersRift === true &&
    meta.purchasable === true &&
    meta.inStore !== false &&
    !meta.requiredChampion
  );
}
