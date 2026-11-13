# ADR 0009 — Proxy de imagem no próprio domínio

## Status

Proposto (decisão do time). Nenhum código de proxy foi escrito.

## Contexto

Issue #81: quando o CDN da Riot (`ddragon.leagueoflegends.com`) não responde, a página vira um mosaico de caixas pretas.

**Fatos (verificados no repositório ou relatados na issue):**

- Em 2026-11-12, numa máquina de desenvolvimento, o DNS entregou um IP do CloudFront que deu timeout (relato da issue; não reproduzido por nós em produção).
- Hoje o navegador do visitante busca as imagens direto do Data Dragon (`img-src` da CSP em `apps/frontend/src/lib/csp.ts` libera só `'self'`, `blob:`, `data:` e esse host).
- O worker e o `@elofy/riot-client` já têm um fetch resiliente (`createResilientFetch`, em `packages/riot-client/src/resilient-fetch.ts`): se a conexão normal falhar, resolve o host por DNS-over-HTTPS (Cloudflare e Google) e tenta os outros IPs, mantendo SNI e certificado. O código diz que só deve ser usado para hosts fixos e confiáveis.
- O frontend já mostra plano B legível quando a imagem falha (`AssetIcon` com iniciais e `RiotImage` com gradiente e nome). Isso resolve a caixa preta, mas **não** devolve a imagem.
- Os caminhos do Data Dragon são versionados (`/cdn/<versão>/img/...`), então a resposta de um caminho não muda. As splashes (`/cdn/img/champion/splash/...`) não levam versão.

**Hipóteses (não medidas):**

- A falha de DNS/rota afeta uma fração relevante dos visitantes reais. Só temos um caso relatado.
- Um proxy no nosso domínio chegaria ao CDN onde o visitante não chega (o servidor tem DoH; o visitante, não).
- O custo de banda seria aceitável com cache longo.

## Opções

1. **Só plano B no cliente** (feito). Custo zero, sem imagem quando o CDN cai.
2. **Proxy de imagem** (por exemplo `/img/<caminho>`) no backend ou numa rota do Next: busca no Data Dragon com o fetch resiliente e responde com `Cache-Control: public, max-age=31536000, immutable` para caminhos versionados. Para splash sem versão, prazo menor (por exemplo 1 dia).
3. **Proxy com CDN na frente** (o nosso domínio atrás de um CDN/cache de borda): o servidor de origem recebe uma requisição por imagem só na primeira vez.
4. **Espelhar as imagens** no nosso armazenamento durante o `sync:static`. Mais controle e mais armazenamento; atualização a cada versão do jogo.

## Decisão

Proposta, sujeita ao time: manter a opção 1 agora e **não** construir o proxy até medirmos a taxa de falha de imagem em produção (por exemplo, contando eventos de `onError` do `RiotImage`/`AssetIcon`, sem dado pessoal). Se a taxa justificar, avançar pela opção 3 (proxy com cache de borda), nunca pela opção 2 sem cache, e revisar este ADR antes.

## Consequências

**Custo de banda (estimativa, a medir):** sem cache de borda, toda imagem de todo visitante passaria pelo nosso servidor, e a banda de saída cresce com visitas × imagens por página (a grade de campeões e a draft carregam dezenas de retratos). Com `immutable` e um CDN na frente, o servidor de origem serve cada caminho uma vez por região de borda. Antes de decidir, medir: tamanho médio dos retratos, splashes e skins, imagens por página e visitas por dia. Hoje o custo é zero, porque quem paga a banda é a Riot.

**Segurança (anti-SSRF):** um proxy transforma o servidor num cliente que busca URLs a pedido do visitante. Se for adotado:

- A rota **não** pode aceitar URL ou host vindos da requisição. Aceita só um caminho relativo, validado por Zod (padrões como `/cdn/<versão>/img/champion/<arquivo>.png`, sem `..`, sem `//`, sem esquema), e o host é sempre o fixo de `ddragonHost()`.
- O host continua na allowlist `RIOT_ALLOWED_HOSTS` do `@elofy/riot-client`; não ampliar a lista para atender o proxy. O IP resolvido por DoH só vale para esse host fixo (o `pinnedAgent` já mantém SNI e certificado).
- Limitar tamanho da resposta, tipo de conteúdo (`image/*`) e tempo, e aplicar rate limit por IP (um proxy aberto é vetor de abuso de banda).
- `docs/security.md` precisa ser atualizado (nova rota pública), e a CSP `img-src` poderia deixar de listar o Data Dragon.

**Outros efeitos:**

- O proxy é um ponto único de falha novo: se cair, caem todas as imagens (o plano B do cliente continua cobrindo).
- Termos de uso: servir as imagens da Riot por um domínio nosso não mudou o aviso de que o Elofy não é endossado pela Riot; confirmar com `elofy-pesquisador-dados` se republicar os arquivos é permitido antes de espelhar (opção 4). Não verificado.
- Plano B no cliente continua necessário em qualquer opção.
