import { icsQuerySchema } from '@elofy/shared';
import { api } from '@/lib/api';

/**
 * Proxy do .ics da API: o link de assinatura fica no mesmo domínio do site
 * e a API pode ficar fora da internet pública.
 */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const parsed = icsQuerySchema.safeParse(Object.fromEntries(url.searchParams));
  if (!parsed.success) return new Response('parâmetros inválidos', { status: 400 });
  const { league, team, reminder } = parsed.data;
  const upstream = await fetch(api.esportsIcsUrl({ league: league.join(','), team, reminder }), {
    signal: AbortSignal.timeout(10_000),
    next: { revalidate: 1800 },
  }).catch(() => null);
  if (!upstream?.ok) return new Response('calendário indisponível', { status: 502 });
  return new Response(await upstream.text(), {
    headers: {
      'content-type': 'text/calendar; charset=utf-8',
      'content-disposition': 'attachment; filename="elofy-esports.ics"',
      'cache-control': 'public, max-age=1800',
    },
  });
}
