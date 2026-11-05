import { describe, expect, it } from 'vitest';
import { itemAnswers, utilityFromText } from './utility';

describe('utilityFromText', () => {
  it('marca cura e controle duro, e ignora desaceleração', () => {
    expect(utilityFromText('Soraka cura o aliado.', 'pt-BR')).toEqual({ heal: true, cc: false });
    expect(utilityFromText('Leona atordoa o alvo.', 'pt-BR')).toEqual({ heal: false, cc: true });
    expect(utilityFromText('Ashe desacelera o alvo.', 'pt-BR')).toEqual({
      heal: false,
      cc: false,
    });
    expect(utilityFromText('Heals an ally and stuns.', 'en')).toEqual({ heal: true, cc: true });
    expect(utilityFromText('A palavra escura não conta.', 'pt-BR').heal).toBe(false);
  });
});

describe('itemAnswers', () => {
  it('reconhece feridas graves e tenacidade nos três idiomas', () => {
    expect(itemAnswers('Inflige Grievous Wounds.')).toEqual({ grievous: true, tenacity: false });
    expect(itemAnswers('Aplica feridas graves.')).toMatchObject({ grievous: true });
    expect(itemAnswers('Concede tenacidade.')).toEqual({ grievous: false, tenacity: true });
    expect(itemAnswers(null)).toEqual({ grievous: false, tenacity: false });
  });
});
