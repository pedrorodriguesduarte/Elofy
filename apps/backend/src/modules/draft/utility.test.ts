import { describe, expect, it } from 'vitest';
import { itemAnswers, utilityFromText } from './utility';

// Frases copiadas do Data Dragon (en_US) do patch sincronizado em 2026-11-05.
describe('utilityFromText', () => {
  it('reconhece cura nas formas que o Data Dragon usa', () => {
    expect(utilityFromText('Passively, Aatrox heals when damaging enemy champions.').heal).toBe(
      true,
    );
    expect(
      utilityFromText('Morgana drains spirit from her enemies, healing as she deals damage.').heal,
    ).toBe(true);
    expect(
      utilityFromText('When fully charged he heals himself all nearby allied champions.'),
    ).toMatchObject({ heal: true });
  });

  it('não conta cura de outra pessoa nem redução de cura', () => {
    expect(
      utilityFromText(
        'When Lucian is healed or shielded by an ally, his next 2 basic attacks deal bonus damage.',
      ).heal,
    ).toBe(false);
    expect(
      utilityFromText('Desecrated ground slows enemies and reduces their self healing.').heal,
    ).toBe(false);
  });

  it('reconhece controle duro e deslocamento, e ignora desaceleração', () => {
    expect(utilityFromText('dealing bonus magic damage and stunning the target.').cc).toBe(true);
    expect(utilityFromText('Flame Chompers will bite enemy champions, rooting them.').cc).toBe(
      true,
    );
    expect(utilityFromText('damaging enemies and knocking them into the air.').cc).toBe(true);
    expect(utilityFromText('causing nearby enemies to flee in terror.').cc).toBe(true);
    expect(utilityFromText("Ashe's attacks slow their target.").cc).toBe(false);
  });

  it('campeão sem cura nem controle no texto fica falso', () => {
    expect(utilityFromText('Zed throws his shuriken, dealing physical damage.')).toEqual({
      heal: false,
      cc: false,
    });
  });
});

describe('itemAnswers', () => {
  it('feridas graves pelo texto completo e tenacidade pela tag', () => {
    expect(
      itemAnswers({
        tags: ['SpellDamage', 'Health'],
        details:
          'Grievous Wounds Dealing magic damage to champions applies 40% Wounds for 3 seconds.',
      }),
    ).toEqual({ grievous: true, tenacity: false });
    expect(
      itemAnswers({
        tags: ['Armor'],
        details: 'Thorns When struck by an Attack, apply 40% Wounds for 3 seconds.',
      }).grievous,
    ).toBe(true);
    expect(itemAnswers({ tags: ['Boots', 'SpellBlock', 'Tenacity'], details: '' })).toEqual({
      grievous: false,
      tenacity: true,
    });
    expect(itemAnswers({ tags: [], details: '' })).toEqual({ grievous: false, tenacity: false });
  });
});
