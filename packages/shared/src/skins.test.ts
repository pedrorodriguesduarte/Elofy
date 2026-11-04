import { describe, expect, it } from 'vitest';
import { withoutChromas } from './skins';

describe('withoutChromas', () => {
  it('remove cromas e mantém skins com parênteses no próprio nome', () => {
    const skins = [
      { num: 0, name: 'default' },
      { num: 4, name: 'Ahri Estrela do Pop' },
      { num: 8, name: 'Ahri Estrela do Pop (Ametista)' },
      { num: 18, name: 'Ahri Desafiante (Dourado)' },
      { num: 5, name: 'Ahri Desafiante' },
      { num: 50, name: 'Skin (Edição Especial)' },
      { num: 60, name: 'Outra', parentSkin: 4 },
    ];
    expect(withoutChromas(skins).map((s) => s.num)).toEqual([0, 4, 5, 50]);
  });
});
