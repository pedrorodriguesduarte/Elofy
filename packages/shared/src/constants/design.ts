/** Tokens extraídos da logo oficial (amostragem 2026-11-04). */
export const BRAND_COLORS = {
  background: '#01010C',
  gold: '#F0C048',
  goldHighlight: '#F7BE4F',
  goldDeep: '#D89030',
  arc: '#48AEEE',
  arcDeep: '#2877C9',
  ink: '#F7F7FA',
} as const;

export const LOCALES = ['pt-BR', 'en', 'es'] as const;
export type AppLocale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: AppLocale = 'pt-BR';
export const DEFAULT_TIMEZONE = 'America/Sao_Paulo';
