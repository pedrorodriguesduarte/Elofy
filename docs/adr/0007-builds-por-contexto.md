# ADR 0007 — Builds por contexto

## Status

Proposto. A medição de amostra (issue #24) rodou em 2026-11-05 e respondeu "não medido: banco vazio" (`pnpm --filter @elofy/worker measure:context`: 0 partidas, 0 participantes com ordem de compra). Por isso as faixas abaixo são **hipótese**, não regra de produto.

## Contexto

O draft reordena itens pelo perfil do time inimigo (`apps/backend/src/modules/draft/scoring.ts`). Hoje entram:

- dano físico/mágico: média de `info.attack` e `info.magic` do Data Dragon
- tanques e assassinos: tags do Data Dragon
- cura e controle duro: texto das habilidades no Data Dragon, **sempre em inglês** (`en_US`), para o mesmo draft dar a mesma build em qualquer idioma (`apps/backend/src/modules/draft/utility.ts`). Desaceleração não conta. Não há nota oficial desses dois eixos
- feridas graves: a palavra "Wounds" no texto completo do item em inglês (`meta.details`). Tenacidade: a tag oficial `Tenacity` do Data Dragon
- limiares: 2 ou mais campeões com cura (`HEALERS_THRESHOLD`) e 3 ou mais com controle duro (`CC_THRESHOLD`), em `scoring.ts`. São escolha de produto (**hipótese**), não saem de dado medido

Os bônus (0,02 a 0,05 na build por partidas, `STAT_BONUS` em `scoring.ts`; 1 a 1,5 na build por atributos, `ATTR_BONUS` em `attributes.ts`) são pesos de produto (**hipótese**). O próprio código já os trata como ajuste, não como taxa de vitória.

A ideia de cortar também por dificuldade do confronto na rota e pela posição do item divide a amostra. O selo atual (`packages/shared/src/confidence/wilson.ts`) marca baixa confiança com menos de 30 partidas ou intervalo de Wilson mais largo que 0,15.

## Decisão

Enquanto a issue #24 não medir um banco real:

1. **Hipótese.** Faixas de composição, se forem usadas, ficam em três: mágico (fração mágica ≥ 0,6), físico (fração física ≥ 0,6) e equilibrado. O 0,6 é o `HEAVY_SHARE` de `scoring.ts`, também escolha de produto.
2. **Hipótese.** Dificuldade do confronto, se for usada, sai da taxa de vitória do matchup com o intervalo de Wilson já existente: favorável se o limite inferior ficar acima de 0,5, difícil se o limite superior ficar abaixo de 0,5, parelho no resto. O 0,5 é a taxa de empate, não um número medido.
3. **Hipótese.** Amostra mínima para uma recomendação por posição de item: a mesma do selo alto (n ≥ 200 e largura ≤ 0,06, em `packages/shared/src/confidence/wilson.ts`). Abaixo disso, a tela mostra a regra mais geral (campeão × rota × patch, sem faixa) e o selo correspondente. Não se publica número de uma faixa pequena como se fosse estável.
4. O “Por quê?” só cita um eixo quando o bônus correspondente entrou na pontuação (`vsHeal`, `vsCrowdControl`, e os que já existiam).
5. A recomendação adaptativa não usa build de profissional. A Leaguepedia traz o item final, sem ordem de compra, e ligar conta de solo queue a jogador profissional pede revisão de privacidade. A lista na página do campeão é outro dado: o placar público (jogador, rota, adversário, runa principal e itens finais), sem conta de solo queue.

Se a medição mostrar que quase nenhuma faixa chega a 200 partidas, as faixas não entram na interface. O draft continua na regra geral.

## Consequências

Nada disso troca o cálculo atual além da cura e do controle, que já leem texto do Data Dragon. Posição de item e dificuldade de rota esperam a medição. Números de amostra não foram inventados aqui: todo número deste ADR é limiar de código (com o arquivo citado) ou hipótese marcada. Quando a issue #24 medir um banco com partidas, este ADR volta para revisão com a distribuição real.
