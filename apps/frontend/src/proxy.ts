import createIntlMiddleware from 'next-intl/middleware';
import { type NextRequest, NextResponse } from 'next/server';
import { buildCsp } from './lib/csp';
import { routing } from './i18n/routing';
import { isPlatform, REGION_COOKIE } from './lib/region';

const handleI18nRouting = createIntlMiddleware(routing);

/**
 * 1. Roteamento de idioma (next-intl).
 * 2. CSP com nonce novo por requisição (padrão da doc do Next 16).
 *    O nonce vai no header da requisição para o Next aplicar nos próprios scripts.
 */
export function proxy(request: NextRequest) {
  const nonce = Buffer.from(crypto.randomUUID()).toString('base64');
  const csp = buildCsp(nonce, process.env.NODE_ENV === 'development');

  const response = handleI18nRouting(request);

  const requestHeaders = new Headers(request.headers);
  requestHeaders.set('x-nonce', nonce);
  requestHeaders.set('Content-Security-Policy', csp);
  // Copia os headers "x-middleware-request-*" que repassam o nonce ao renderizador.
  const carrier = NextResponse.next({ request: { headers: requestHeaders } });
  carrier.headers.forEach((value, key) => {
    if (key === 'x-middleware-override-headers' || key.startsWith('x-middleware-request-')) {
      response.headers.set(key, value);
    }
  });

  response.headers.set('Content-Security-Policy', csp);

  // Região escolhida num filtro ou na busca vira a região padrão do site (issue #48).
  const platform = request.nextUrl.searchParams.get('platform');
  if (isPlatform(platform) && request.cookies.get(REGION_COOKIE)?.value !== platform) {
    response.cookies.set(REGION_COOKIE, platform, {
      path: '/',
      maxAge: 365 * 24 * 3600,
      sameSite: 'lax',
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
    });
  }
  return response;
}

export const config = {
  matcher: [
    {
      source: '/((?!api|_next/static|_next/image|brand|favicon.ico|robots.txt|sitemap.xml).*)',
      missing: [
        { type: 'header', key: 'next-router-prefetch' },
        { type: 'header', key: 'purpose', value: 'prefetch' },
      ],
    },
  ],
};
