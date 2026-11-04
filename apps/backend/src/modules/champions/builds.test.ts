import { describe, expect, it } from 'vitest';
import { type Catalog } from '../stats/catalog';
import { groupBuilds, optionParts } from './builds';

const catalog = {
  version: '16.21.1',
  asset: (kind: string, id: number) => ({ id, name: `${kind}-${id}`, image: null }),
} as unknown as Catalog;

describe('optionParts', () => {
  it('quebra a página de runas em árvores e runas (sem fragmentos)', () => {
    const parts = optionParts(
      'rune_page',
      '8000:8008-9111-9104-8014|8300:8304-8345|5005-5008-5011',
      catalog,
    );
    expect(parts.map((p) => p.name)).toEqual([
      'rune_style-8000',
      'rune-8008',
      'rune-9111',
      'rune-9104',
      'rune-8014',
      'rune_style-8300',
      'rune-8304',
      'rune-8345',
    ]);
  });

  it('itens iniciais, build e feitiços', () => {
    expect(optionParts('start_items', '1055-2003', catalog).map((p) => p.id)).toEqual([1055, 2003]);
    expect(optionParts('core_build', '6672>3006>3031', catalog).map((p) => p.id)).toEqual([
      6672, 3006, 3031,
    ]);
    expect(optionParts('spells', '4-14', catalog).map((p) => p.name)).toEqual([
      'spell-4',
      'spell-14',
    ]);
    expect(optionParts('skill_max', 'Q>E>W', catalog)).toEqual([]);
  });
});

describe('groupBuilds', () => {
  const row = (kind: string, optionKey: string, games: number) => ({
    kind,
    optionKey,
    games,
    wins: Math.floor(games / 2),
    winRate: 0.5,
    winRateLow: 0.4,
    winRateHigh: 0.6,
    seal: 'media',
    pickRate: 0.5,
  });

  it('agrupa por tipo, ordena por jogos e limita', () => {
    const rows = [
      row('keystone', '8008', 10),
      row('keystone', '8010', 30),
      ...Array.from({ length: 8 }, (_, i) => row('spells', `4-${i}`, i)),
      row('desconhecido', 'x', 99),
    ];
    const b = groupBuilds(rows, catalog);
    expect(b.keystone.map((o) => o.key)).toEqual(['8010', '8008']);
    expect(b.spells).toHaveLength(5);
    expect(b.spells[0]?.key).toBe('4-7');
  });
});
