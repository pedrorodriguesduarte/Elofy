import type { Role } from '@elofy/shared';
import { describe, expect, it } from 'vitest';
import { fillSlots, orderTeam, roleOrder, splitRunes } from './scoreboard';

const p = (id: string, teamId: number, role: Role | null) => ({ id, teamId, role });

describe('orderTeam', () => {
  it('filtra o time e ordena por função', () => {
    const players = [
      p('sup', 100, 'UTILITY'),
      p('x', 200, 'TOP'),
      p('mid', 100, 'MIDDLE'),
      p('top', 100, 'TOP'),
      p('adc', 100, 'BOTTOM'),
      p('jg', 100, 'JUNGLE'),
    ];
    expect(orderTeam(players, 100).map((x) => x.id)).toEqual(['top', 'jg', 'mid', 'adc', 'sup']);
  });

  it('põe quem não tem função no fim, mantendo a ordem original', () => {
    const players = [p('a', 100, null), p('b', 100, 'MIDDLE'), p('c', 100, null)];
    expect(orderTeam(players, 100).map((x) => x.id)).toEqual(['b', 'a', 'c']);
  });

  it('não altera a lista de entrada', () => {
    const players = [p('b', 100, 'MIDDLE'), p('a', 100, 'TOP')];
    orderTeam(players, 100);
    expect(players.map((x) => x.id)).toEqual(['b', 'a']);
  });
});

describe('roleOrder', () => {
  it('segue a ordem de ROLES', () => {
    expect(roleOrder('TOP')).toBeLessThan(roleOrder('UTILITY'));
    expect(roleOrder(null)).toBeGreaterThan(roleOrder('UTILITY'));
  });
});

describe('fillSlots', () => {
  it('completa com null para manter o slot vazio visível', () => {
    expect(fillSlots(['a', null], 4)).toEqual(['a', null, null, null]);
    expect(fillSlots([], 2)).toEqual([null, null]);
  });
  it('corta o que passar do tamanho', () => {
    expect(fillSlots([1, 2, 3], 2)).toEqual([1, 2]);
  });
});

describe('splitRunes', () => {
  it('separa 4 primárias e 2 secundárias', () => {
    expect(splitRunes([1, 2, 3, 4, 5, 6])).toEqual({ primary: [1, 2, 3, 4], secondary: [5, 6] });
  });
  it('sem runas devolve todos os slots vazios', () => {
    expect(splitRunes([])).toEqual({
      primary: [null, null, null, null],
      secondary: [null, null],
    });
  });
  it('runas parciais deixam o resto vazio', () => {
    expect(splitRunes([1, 2, 3, 4, 5]).secondary).toEqual([5, null]);
  });
});
