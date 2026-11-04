import { describe, expect, it } from 'vitest';
import { toAssetRows } from './champions.repo';

describe('toAssetRows', () => {
  const rows = toAssetRows(
    '16.21.1',
    {
      version: '16.21.1',
      data: {
        '1055': {
          name: 'Lâmina de Doran',
          plaintext: 'Bom começo',
          tags: ['Damage', 'LifeSteal'],
          image: { full: '1055.png' },
        },
      },
    },
    {
      version: '16.21.1',
      data: { SummonerFlash: { key: '4', name: 'Flash', image: { full: 'SummonerFlash.png' } } },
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
              },
            ],
          },
        ],
      },
    ],
  );

  it('monta itens, feitiços, árvores e runas com caminho de imagem', () => {
    expect(rows).toEqual([
      {
        kind: 'item',
        assetId: 1055,
        name: 'Lâmina de Doran',
        description: 'Bom começo',
        imagePath: '/cdn/16.21.1/img/item/1055.png',
        tags: ['Damage', 'LifeSteal'],
      },
      {
        kind: 'spell',
        assetId: 4,
        name: 'Flash',
        description: null,
        imagePath: '/cdn/16.21.1/img/spell/SummonerFlash.png',
        tags: [],
      },
      {
        kind: 'rune_style',
        assetId: 8000,
        name: 'Precisão',
        description: null,
        imagePath: '/cdn/img/perk-images/Styles/7201_Precision.png',
        tags: [],
      },
      {
        kind: 'rune',
        assetId: 8008,
        name: 'Ritmo Fatal',
        description: 'Ganha velocidade',
        imagePath: '/cdn/img/perk-images/x.png',
        tags: [],
      },
    ]);
  });
});
