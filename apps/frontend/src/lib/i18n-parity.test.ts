import { describe, expect, it } from 'vitest';
import en from '../../messages/en.json';
import es from '../../messages/es.json';
import pt from '../../messages/pt-BR.json';

function keys(obj: object, prefix = ''): string[] {
  return Object.entries(obj).flatMap(([k, v]) =>
    v && typeof v === 'object' ? keys(v, `${prefix}${k}.`) : [`${prefix}${k}`],
  );
}

describe('mensagens i18n', () => {
  it('en e es têm as mesmas chaves que pt-BR', () => {
    const base = keys(pt).sort();
    expect(keys(en).sort()).toEqual(base);
    expect(keys(es).sort()).toEqual(base);
  });
});
