/**
 * Cura e controle duro a partir do texto das habilidades no Data Dragon.
 * Não existe nota oficial desses eixos, então lemos o texto.
 *
 * O texto lido é sempre o inglês (en_US), qualquer que seja o idioma da página:
 * assim o mesmo draft dá a mesma build em pt-BR, en e es.
 * Desaceleração fica de fora: quase todo campeão desacelera, e a contagem
 * deixaria de separar os drafts. Limitação: é leitura de texto, não de números.
 */
export const UTILITY_TEXT_LOCALE = 'en_US';

const HEAL = /\b(heal(s|ed|ing)?|restores?\s+(\w+\s+)?health|life\s?steal|omnivamp)\b/i;

// Controle duro e deslocamento forçado (arremessar, puxar, empurrar). Desaceleração não entra.
const CROWD_CONTROL = new RegExp(
  [
    'stun(s|ned|ning)?',
    'root(s|ed|ing)?',
    'immobiliz\\w*',
    'knock(s|ed|ing)?(\\s+\\w+){0,2}\\s+(up|back|away|aside|into the air)',
    'into the air',
    'airborne',
    'charm(s|ed|ing)?',
    'fear(s|ed|ing)?',
    'flee',
    'taunt(s|ed|ing)?',
    'suppress\\w*',
    'silenc\\w*',
    'polymorph\\w*',
    'asleep',
    'snare(s|d)?',
    'bind(s|ing)?',
    'pull(s|ed|ing)?',
    'launch(es|ing)?(\\s+\\w+){0,2}\\s+(enem\\w*|targets?|them)',
  ]
    .map((term) => `\\b${term}\\b`)
    .join('|'),
  'i',
);

// Frases que falam de cura sem que o campeão cure: reduzir cura (feridas graves)
// ou ser curado por um aliado (Lucian).
const NOT_HEAL = /reduc\w*[^.]*heal|heal\w*[^.]*reduc|grievous|(is|are) healed or shielded/i;

export function utilityFromText(text: string): { heal: boolean; cc: boolean } {
  const sentences = text.split(/(?<=\.)\s+/);
  return {
    heal: sentences.some((line) => HEAL.test(line) && !NOT_HEAL.test(line)),
    cc: CROWD_CONTROL.test(text),
  };
}

/**
 * Itens que respondem a cura e a controle, pelo Data Dragon em inglês:
 * feridas graves aparecem como "Wounds" no texto completo do item (meta.details),
 * e tenacidade é uma tag oficial ("Tenacity").
 */
export function itemAnswers(item: { tags: string[]; details: string }): {
  grievous: boolean;
  tenacity: boolean;
} {
  return {
    grievous: /\bwounds\b/i.test(item.details),
    tenacity: item.tags.includes('Tenacity'),
  };
}
