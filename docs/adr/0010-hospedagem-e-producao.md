# ADR 0010 — Hospedagem e produção

## Status

Proposto (2026-11-13). A decisão é do time. Responde ao critério da #55.

## Contexto

Não existe produção: o CI testa e faz o build, mas nada é publicado. Precisamos de lugar para web (Next), API (Fastify), worker (BullMQ), PostgreSQL e Redis, com:

- servidor perto do Brasil (o público é BR; a ingestão da Riot sai de qualquer lugar, ver `docs/adr/0005-riot-routing.md`);
- backup diário do Postgres **com teste de restauração**;
- HTTPS e domínio (CSP e CORS ainda "a validar em produção", `docs/security.md`);
- deploy contínuo a partir da `main`;
- segredos fora do repositório (`RIOT_API_KEY` nunca no frontend, no log nem no repo).

O que já existe: quatro imagens Docker multi-stage, usuário não-root (`infra/docker/*.Dockerfile`) e um `docker-compose.yml` com as cinco peças (web, api, worker, postgres:17, redis:7-alpine). O compose publica as portas só em `127.0.0.1` e diz que em servidor a publicação deve ser por proxy reverso. O worker aplica migrations com `RUN_MIGRATIONS=true`. A #55 bloqueia a #32 (a Riot pede o site no ar) e a #53.

Cargas relevantes: a API só lê tabelas já agregadas; o worker é limitado pela cota da chave Riot, não por CPU. O tamanho do banco depende da #57 (ver ADR 0011). Não há medição de CPU/RAM em produção: o dimensionamento abaixo é **hipótese**.

## Opções

Preços consultados em 2026-11-13. Valores em moeda original, sem impostos, salvo nota.

### A. Uma VPS em São Paulo com Docker Compose (reaproveita o compose atual)

- Onde: Vultr, região São Paulo. Plano 2 vCPU / 4 GB / 80 GB: cerca de **US$ 30/mês**. Fonte: agregadores de terceiros (Cloud Mercato e Valebyte listam US$ 30 em São Paulo), https://pcr.cloud-mercato.com/providers/vultr/flavors/vc2-2c-4gb/pricing e https://valebyte.com/en/vps/brazil/?city=S%C3%A3o+Paulo, consultados em 2026-11-13. **Página oficial da Vultr não verificada** (403 na leitura automática). Preço dos backups da Vultr: **não verificado**. Se o plano ainda existe com esse nome: **não verificado**.
- Prós: menor mudança (o compose já existe), tudo na mesma máquina (rede interna), custo previsível, servidor no Brasil.
- Contras: ponto único de falha; patches de SO, Docker e Postgres são nossos; backup e restauração são nossos.
- Backup: `pg_dump` diário por cron para armazenamento de objetos **fora da máquina**, e um teste de restauração agendado (restaurar em um Postgres descartável e conferir a contagem de `matches`). Custo do armazenamento externo: **não verificado**.
- HTTPS: proxy reverso (Caddy ou Traefik) com certificado automático. Não verificado nesta pesquisa; confirmar na documentação da ferramenta escolhida.
- Deploy: GitHub Actions constrói e publica as imagens em um registro e a VPS faz pull e `docker compose up -d`. Não verificado em detalhe.
- Segredos: `.env` só no servidor (modo 600) e Actions Secrets para o deploy. Nada no repo.

### B. Fly.io, região `gru` (São Paulo)

- Preços (https://docs.fly.io/about/pricing, 2026-11-13): shared-cpu-1x 1 GB **US$ 6,70/mês** nas regiões mais baratas (Ashburn/Secaucus); outras regiões custam mais (Frankfurt US$ 7,73, Singapura US$ 8,50). O preço em `gru`: **não verificado**. Volume US$ 0,15/GB/mês; snapshot de volume US$ 0,08/GB/mês (10 GB grátis por mês). Postgres gerenciado a partir de **US$ 38/mês** (Basic), armazenamento US$ 0,28/GB/mês. Redis (Upstash): **não verificado** (a página não lista). Tráfego de saída na América do Sul: US$ 0,04/GB.
- Região: `gru` existe e pode hospedar Postgres gerenciado (https://docs.fly.io/reference/regions/, 2026-11-13).
- Estimativa **hipótese** para 3 máquinas pequenas (web, API, worker) + Postgres gerenciado Basic + Redis: pelo menos US$ 60 a 80/mês, a confirmar no cotador da Fly.
- Prós: deploy por `fly deploy` no GitHub Actions, secrets nativos, Postgres gerenciado. HTTPS/domínio embutidos e backup do Postgres gerenciado (retenção e teste de restauração): **não verificado**.
- Contras: custo maior que a opção A; modelo de operação novo para o time; o worker precisa de ajuste (sem porta pública).

### C. Railway

- Preços (https://railway.com/pricing, 2026-11-13): Hobby US$ 5/mês com US$ 5 de crédito; Pro US$ 20/mês com US$ 20 de crédito. Uso: ~US$ 20 por vCPU/mês, ~US$ 10 por GB de RAM/mês, ~US$ 0,15 por GB de volume/mês.
- Regiões: US Oeste (Califórnia), US Leste (Virgínia), UE Oeste (Amsterdã) e Sudeste Asiático (Singapura). **Sem região no Brasil** (https://docs.railway.com/reference/regions, 2026-11-13).
- Prós: deploy a partir do GitHub simples, Postgres e Redis prontos. Backups e teste de restauração: **não verificado**.
- Contras: sem região BR; custo por uso difícil de prever com worker 24 h.

### Descartada por região: Hetzner

Cloud CX23 (2 vCPU / 4 GB) a cerca de EUR 5,49/mês sem IVA, segundo blogs de terceiros (ex.: https://www.bitdoze.com/hetzner-cloud-cost-optimized-plans/); os valores divergem entre fontes e a página oficial de preços não foi lida: **não verificado**. Localizações: Falkenstein, Nuremberg, Helsinque, Ashburn, Hillsboro e Singapura; **nenhuma na América do Sul** (https://docs.hetzner.com/cloud/general/locations/, 2026-11-13). É a mais barata, mas fica a pelo menos Ashburn do público. Pode servir se o time priorizar custo sobre latência.

## Decisão (proposta)

Adotar a **opção A**: uma VPS em São Paulo com o `docker-compose.yml` atual atrás de um proxy reverso com HTTPS, deploy por GitHub Actions a partir da `main`, segredos em `.env` no servidor e Actions Secrets, backup diário de `pg_dump` para armazenamento externo e teste de restauração agendado.

Motivo: servidor no Brasil, menor esforço (reaproveita o compose), custo menor que a B entre as opções com região BR, e a carga atual cabe em uma máquina (hipótese). Migrar para B ou separar o banco é possível depois, porque o compose já isola os serviços.

## Antes de construir (não verificado)

1. Preço e disponibilidade do plano na página oficial do provedor, e o custo do backup e do armazenamento externo.
2. Latência real do BR até São Paulo versus Virgínia (medir, não presumir).
3. Dimensionamento: RAM do Postgres e do Next sob carga; só medindo em staging.
4. Proxy reverso: emissão de certificado, HSTS, e CSP/CORS no domínio real (`apps/frontend/src/proxy.ts`).
5. Registro de domínio e preço (`.com.br` pede CPF/CNPJ): não verificado.
6. Política de privacidade: onde os dados ficam e por quanto tempo (precisa de revisão humana; ver #57 e #54).

## Consequências

- A operação passa a ser nossa (atualizações, monitoramento, restauração). Exige runbook (`docs/runbook.md`) e alerta de coleta parada (#47).
- Um único servidor: queda derruba tudo. Aceito no início; o backup externo é a rede de segurança.
- Ao publicar, atualizar `docs/security.md` (CSP, CORS e cookie `Secure` validados no domínio real).
- Revisitar quando o banco ocupar parte relevante do disco (ver ADR 0011) ou quando houver login (Fase 3).
