import { type AppLocale } from '@elofy/shared';

/**
 * Cura e controle duro a partir do texto da habilidade no Data Dragon.
 * Não existe nota oficial desses eixos. Desaceleração fica de fora: quase todo
 * campeão desacelera, e a contagem deixaria de separar os drafts.
 * "restaura" em português também pega restauração de mana; é a limitação do texto.
 */
const HEAL: Record<AppLocale, RegExp> = {
  'pt-BR': /\b(cura|curam|curar|restaura)\b/i,
  en: /\b(heals?|restores health)\b/i,
  es: /\b(cura|curan|restaura)\b/i,
};

const CROWD_CONTROL: Record<AppLocale, RegExp> = {
  'pt-BR':
    /\b(atordo\w*|enraiz\w*|charme|aterroriz\w*|provoc\w*|suprim\w*|silenci\w*)\b|para o ar/i,
  en: /\b(stuns?|roots?|rooted|knocks up|airborne|charms?|fears?|feared|taunts?|suppress\w*|silences?)\b/i,
  es: /\b(aturd\w*|inmoviliz\w*|encant\w*|aterroriz\w*|provoc\w*|suprim\w*|silenci\w*)\b|por el aire/i,
};

export function utilityFromText(text: string, locale: AppLocale): { heal: boolean; cc: boolean } {
  return { heal: HEAL[locale].test(text), cc: CROWD_CONTROL[locale].test(text) };
}

/** Itens de feridas graves e de tenacidade, pelo texto do Data Dragon (não há tag estável). */
export function itemAnswers(description: string | null): { grievous: boolean; tenacity: boolean } {
  const text = description ?? '';
  return {
    grievous: /grievous wounds|feridas graves|heridas graves/i.test(text),
    tenacity: /\b(tenacity|tenacidade|tenacidad)\b/i.test(text),
  };
}
