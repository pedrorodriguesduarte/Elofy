import { describe, expect, it } from 'vitest';
import { mapPool } from '../lib/pool';
import { stripHtml, toAssetRows, toChampionDetail } from './champions.repo';

describe('stripHtml', () => {
  it('remove tags e mantém quebras', () => {
    expect(
      stripHtml(
        '<mainText><stats><attention>40</attention> Dano</stats><br><br>Ganha &amp; usa</mainText>',
      ),
    ).toBe('40 Dano\n\nGanha & usa');
    expect(stripHtml('')).toBeNull();
  });
});

describe('toAssetRows', () => {
  const rows = toAssetRows(
    '16.21.1',
    {
      version: '16.21.1',
      data: {
        '1055': {
          name: 'Lâmina de Doran',
          plaintext: 'Bom começo',
          description: '<mainText><stats>8 Dano</stats></mainText>',
          tags: ['Damage'],
          image: { full: '1055.png' },
          gold: { base: 450, total: 450, sell: 180, purchasable: true },
          maps: { '11': true, '12': false },
          into: ['3071'],
        },
      },
    },
    {
      version: '16.21.1',
      data: {
        SummonerFlash: {
          key: '4',
          name: 'Flash',
          description: 'Teleporta',
          modes: ['CLASSIC'],
          image: { full: 'SummonerFlash.png' },
        },
      },
    },
    [
      {
        id: 8000,
        key: 'Precision',
        icon: 'perk-images/Styles/7201_Precision.png',
        name: 'Precisão',
        slots: [
          {
            runes: [
              {
                id: 8008,
                key: 'LethalTempo',
                icon: 'perk-images/x.png',
                name: 'Ritmo Fatal',
                shortDesc: '<b>Ganha</b> velocidade',
                longDesc: 'Longo',
              },
            ],
          },
        ],
      },
    ],
  );

  it('item com preço, mapa, receita e descrição', () => {
    expect(rows[0]).toMatchObject({
      kind: 'item',
      assetId: 1055,
      imagePath: '/cdn/16.21.1/img/item/1055.png',
      meta: {
        goldTotal: 450,
        purchasable: true,
        summonersRift: true,
        into: [3071],
        from: [],
        details: '8 Dano',
      },
    });
  });

  it('feitiço, árvore e runa (keystone na linha 0)', () => {
    expect(rows[1]).toMatchObject({
      kind: 'spell',
      assetId: 4,
      description: 'Teleporta',
      meta: { modes: ['CLASSIC'] },
    });
    expect(rows[2]).toMatchObject({
      kind: 'rune_style',
      assetId: 8000,
      imagePath: '/cdn/img/perk-images/Styles/7201_Precision.png',
    });
    expect(rows[3]).toMatchObject({
      kind: 'rune',
      assetId: 8008,
      description: 'Ganha velocidade',
      meta: { styleId: 8000, row: 0, keystone: true, details: 'Longo' },
    });
  });
});

describe('toChampionDetail', () => {
  it('habilidades P/Q/W/E/R com imagem, skins e dicas', () => {
    const spell = (id: string) => ({
      id,
      name: id,
      description: `<b>${id}</b>`,
      maxrank: 5,
      cooldownBurn: '7',
      costBurn: '0',
      image: { full: `${id}.png` },
    });
    const d = toChampionDetail('16.21.1', 'pt_BR', {
      version: '16.21.1',
      data: {
        Ahri: {
          id: 'Ahri',
          key: '103',
          name: 'Ahri',
          lore: 'História',
          allytips: ['a'],
          enemytips: ['b'],
          skins: [
            { num: 0, name: 'default' },
            { num: 1, name: 'Ahri Dinastia' },
          ],
          passive: { name: 'Essência', description: 'Cura', image: { full: 'Ahri_P.png' } },
          spells: [spell('AhriQ'), spell('AhriW'), spell('AhriE'), spell('AhriR')],
        },
      },
    })!;
    expect(d.championId).toBe(103);
    expect(d.abilities.map((a) => a.key)).toEqual(['P', 'Q', 'W', 'E', 'R']);
    expect(d.abilities[0]?.image).toBe('/cdn/16.21.1/img/passive/Ahri_P.png');
    expect(d.abilities[1]).toMatchObject({
      image: '/cdn/16.21.1/img/spell/AhriQ.png',
      description: 'AhriQ',
      cooldown: '7',
      cost: null,
    });
    expect(d.skins).toHaveLength(2);
  });
});

describe('mapPool', () => {
  it('limita o paralelismo e mantém a ordem', async () => {
    let running = 0;
    let peak = 0;
    const out = await mapPool([1, 2, 3, 4, 5, 6], 2, async (n) => {
      running++;
      peak = Math.max(peak, running);
      await new Promise((r) => setTimeout(r, 5));
      running--;
      return n * 10;
    });
    expect(out).toEqual([10, 20, 30, 40, 50, 60]);
    expect(peak).toBe(2);
  });
});
