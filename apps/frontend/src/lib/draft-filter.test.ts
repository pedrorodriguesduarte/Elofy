import { describe, expect, it } from 'vitest';
import { visibleChampions } from './draft-filter';

const champs = [
  { name: 'Ahri', roles: ['MIDDLE'] },
  { name: 'Garen', roles: ['TOP'] },
  { name: 'Zaahen', roles: [] },
  { name: 'Locke', roles: [] },
];

describe('visibleChampions', () => {
  it('campeão sem rota conhecida aparece em todas as rotas, no fim', () => {
    expect(visibleChampions(champs, '', 'MIDDLE').map((c) => c.name)).toEqual([
      'Ahri',
      'Zaahen',
      'Locke',
    ]);
    expect(visibleChampions(champs, '', 'TOP').map((c) => c.name)).toEqual([
      'Garen',
      'Zaahen',
      'Locke',
    ]);
  });

  it('sem filtro mostra todos; a busca ignora a rota', () => {
    expect(visibleChampions(champs, '', null)).toHaveLength(4);
    expect(visibleChampions(champs, 'zaa', 'TOP').map((c) => c.name)).toEqual(['Zaahen']);
  });
});
