# ADR 0007 — Builds por contexto

## Status

Proposto. A medição de amostra (issue #24) ainda não rodou com partidas reais, então as faixas abaixo são hipótese, não regra de produto.

## Contexto

O draft reordena itens pelo perfil do time inimigo (`apps/backend/src/modules/draft/scoring.ts`). Hoje entram:

- dano físico/mágico: média de `info.attack` e `info.magic` do Data Dragon
- tanques e assassinos: tags do Data Dragon
- cura e controle duro: texto da habilidade no Data Dragon, no idioma da consulta (`utility.ts`). Desaceleração não conta. Não há nota oficial desses dois eixos
- feridas graves e tenacidade: texto do item no Data Dragon, porque não há tag estável

Os bônus (0,02 a 0,05 na build por partidas; 1 a 1,5 na build por atributos) são pesos de produto. O próprio código já os trata como ajuste, não como taxa de vitória.

A ideia de cortar também por dificuldade do confronto na rota e pela posição do item divide a amostra. O selo atual (`packages/shared/src/confidence/wilson.ts`) marca baixa confiança com menos de 30 partidas ou intervalo de Wilson mais largo que 0,15.

## Decisão

Enquanto a issue #24 não medir um banco real:

1. Faixas de composição, se forem usadas, ficam em três: mágico (fração mágica ≥ 0,6), físico (fração física ≥ 0,6) e equilibrado. É a mesma régua de `HEAVY_SHARE`.
2. Dificuldade do confronto, se for usada, sai da taxa de vitória do matchup com o intervalo de Wilson já existente: favorável se o limite inferior ficar acima de 0,5, difícil se o limite superior ficar abaixo de 0,5, parelho no resto. Isso é hipótese.
3. Amostra mínima para uma recomendação por posição de item: a mesma do selo alto (n ≥ 200 e largura ≤ 0,06). Abaixo disso, a tela mostra a regra mais geral (campeão × rota × patch, sem faixa) e o selo correspondente. Não se publica número de uma faixa pequena como se fosse estável.
4. O “Por quê?” só cita um eixo quando o bônus correspondente entrou na pontuação (`vsHeal`, `vsCrowdControl`, e os que já existiam).
5. Builds de profissionais ficam de fora. A Leaguepedia traz o item final, sem ordem de compra, e ligar conta de solo queue a jogador profissional pede revisão de privacidade.

Se a medição mostrar que quase nenhuma faixa chega a 200 partidas, as faixas não entram na interface. O draft continua na regra geral.

## Consequências

Nada disso troca o cálculo atual além da cura e do controle, que já leem texto do Data Dragon. Posição de item e dificuldade de rota esperam a medição. Números de amostra não foram inventados aqui.
