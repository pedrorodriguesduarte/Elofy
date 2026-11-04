/**
 * CSP restritiva do frontend.
 * - scripts: só com nonce ('strict-dynamic'); 'unsafe-eval' apenas em dev (exigência do React).
 * - estilos: 'unsafe-inline' porque React/Recharts usam atributos style; não executa código.
 * - imagens: próprio site + Data Dragon (ícones de campeão/item/runa).
 * - connect: só o próprio site; o navegador nunca fala direto com a Riot.
 */
export function buildCsp(nonce: string, isDev: boolean): string {
  const directives = [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${isDev ? " 'unsafe-eval'" : ''}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' blob: data: https://ddragon.leagueoflegends.com",
    "font-src 'self'",
    `connect-src 'self'${isDev ? ' ws:' : ''}`,
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ];
  if (!isDev) directives.push('upgrade-insecure-requests');
  return directives.join('; ');
}
