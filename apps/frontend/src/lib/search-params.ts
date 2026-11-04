import { type z } from 'zod';

export type SearchParams = Promise<Record<string, string | string[] | undefined>>;

/**
 * Lê filtros da URL com o schema Zod do contrato. Parâmetro inválido é
 * descartado (em vez de quebrar a página) e o padrão da API vale.
 */
export function parseFilters<S extends z.ZodObject>(
  schema: S,
  raw: Record<string, string | string[] | undefined>,
) {
  const flat: Record<string, string> = {};
  for (const [k, v] of Object.entries(raw)) {
    const value = Array.isArray(v) ? v[0] : v;
    if (value && k in schema.shape) flat[k] = value;
  }
  for (;;) {
    const parsed = schema.safeParse(flat);
    if (parsed.success) return parsed.data as z.infer<S>;
    const bad = new Set(parsed.error.issues.map((i) => String(i.path[0])));
    if (bad.size === 0 || [...bad].every((k) => !(k in flat)))
      return schema.parse({}) as z.infer<S>;
    for (const k of bad) delete flat[k];
  }
}
