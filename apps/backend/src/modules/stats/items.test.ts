import { describe, expect, it } from 'vitest';
import { isRiftShopItem } from './items';

const rift = { summonersRift: true, purchasable: true, inStore: true };

describe('isRiftShopItem', () => {
  it('aceita item da loja do Summoner’s Rift', () => {
    expect(isRiftShopItem(3089, rift)).toBe(true);
  });

  it('descarta variantes de outros modos com id de 6 dígitos', () => {
    expect(isRiftShopItem(663056, rift)).toBe(false); // Demon King's Crown (Arena)
    expect(isRiftShopItem(323075, rift)).toBe(false); // Thornmail de outro modo
  });

  it('descarta item fora da loja, de campeão ou de outro mapa', () => {
    expect(isRiftShopItem(3089, { ...rift, inStore: false })).toBe(false);
    expect(isRiftShopItem(3600, { ...rift, requiredChampion: 'Kalista' })).toBe(false);
    expect(isRiftShopItem(9999, { ...rift, summonersRift: false })).toBe(false);
  });
});
