import { describe, expect, it } from 'vitest';
import { fakeTimeline } from '@elofy/riot-client/fixtures';
import { buildOrder, extractTimelineFacts, skillMaxOrder } from './timeline';

describe('extractTimelineFacts', () => {
  const facts = extractTimelineFacts(fakeTimeline('BR1_1')).get(1);

  it('monta a ordem de skills', () => {
    expect(facts?.skillOrder).toBe('QEWQQRQEQEREEWWRWW');
  });

  it('pega itens iniciais do primeiro minuto, ordenados', () => {
    expect(facts?.startItems).toEqual([1055, 2003]);
  });
});

describe('buildOrder', () => {
  it('ordena itens finais pela primeira compra; sem compra vai pro fim', () => {
    const purchases = [
      { itemId: 6672, timestamp: 1 },
      { itemId: 3006, timestamp: 2 },
    ];
    expect(buildOrder([3006, 9999, 6672], purchases)).toEqual([6672, 3006, 9999]);
  });
});

describe('skillMaxOrder', () => {
  it('ordena pela skill que chega a 5 primeiro', () => {
    expect(skillMaxOrder('QEWQQRQEQEREEWWRWW')).toBe('Q>E>W');
  });

  it('sem skill no 5, ordena pela contagem', () => {
    expect(skillMaxOrder('QWEQQE')).toBe('Q>E>W');
  });

  it('retorna null com poucos níveis', () => {
    expect(skillMaxOrder('QWE')).toBeNull();
    expect(skillMaxOrder(null)).toBeNull();
  });
});
