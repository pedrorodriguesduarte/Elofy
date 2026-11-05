---
name: elofy-responder
description: Orquestra os agentes do Elofy para responder uma pergunta que a pessoa não sabe responder sozinha (mercado, fontes de dados, termos, viabilidade, priorização). Escolhe os especialistas, roda em paralelo, verifica as conclusões e devolve uma resposta com o nível de evidência. Use quando o Luiz ou o Pedro perguntarem "será que existe...", "dá para usar...", "vale a pena...", "o que falta...". Não use para pedir mudança de código nem para pergunta simples que dá para responder direto.
---

# Responder uma pergunta com os agentes do Elofy

Este roteiro é seguido por **quem está na conversa principal**. Agentes não chamam outros agentes: só a conversa principal coordena. Responda em português do Brasil.

A pessoa que pergunta nem sempre sabe de tudo: **traduza** a pergunta em perguntas verificáveis, e só devolva a ela as **decisões que são dela** (conta, dinheiro, segredo, risco, prioridade).

## 1. Entenda e delimite

- Reescreva a pergunta em 1 a 3 perguntas verificáveis. Se faltar algo que **só a pessoa sabe**, pergunte antes de gastar agentes.
- Se for simples e der para responder lendo 1 ou 2 arquivos, **responda direto**. Agentes custam tokens e tempo.

## 2. Veja o que já se sabe (não repita pesquisa)

Procure antes: `CLAUDE.md`, `docs/plan.md`, `docs/adr/`, `docs/runbook.md`, `docs/kanban.md` e as issues relacionadas (`gh issue list` e `gh issue view`, só leitura). Se a resposta já está lá, cite e pare.

## 3. Escolha os especialistas (poucos)

| A pergunta é sobre...                                                          | Agente                                                              |
| ------------------------------------------------------------------------------ | ------------------------------------------------------------------- |
| Concorrentes, preços, "isso já existe?"                                        | `elofy-pesquisador-mercado`                                         |
| Fonte de dados, API, limite, licença, termos, privacidade                      | `elofy-pesquisador-dados`                                           |
| Como algo funciona hoje no código                                              | `elofy-frontend`, `elofy-backend` ou `elofy-dados`, **só para ler** |
| Transformar achados em hipóteses, perguntas para jogadores e rascunho de issue | `elofy-produto`                                                     |
| Conferir afirmações de outros agentes                                          | `elofy-verificador`                                                 |
| Revisar uma mudança pronta                                                     | `elofy-revisor`                                                     |

Padrão: **no máximo 3 agentes em paralelo**. Mais que isso só se a pessoa pedir.

## 4. Dê um briefing de verdade a cada agente

O agente só sabe o que você escrever. Em cada briefing:

- o **objetivo** e a pergunta exata;
- o que **já foi descartado** ou já se sabe (com as issues e ADRs);
- **onde olhar** (arquivos, issues, URLs);
- os **limites**: só leitura, sem criar issue, sem comentar, sem executar sync, sem a `RIOT_API_KEY`;
- o **formato de saída** e o limite de palavras;
- a exigência: **"não verificado" em vez de responder de memória**.
  Não entregue a sua hipótese como se fosse fato: ela vira a conclusão de volta ("confirmação").

## 5. Verifique antes de acreditar

Quando a decisão depender de uma afirmação central, rode o `elofy-verificador` com a **lista de afirmações** (não com a conclusão do outro agente). Já vimos relatório dizer "falta teste" quando o teste existia. Se a afirmação for sobre código, você mesmo pode conferir com `grep` em vez de chamar outro agente.

## 6. Sintetize, sem esconder a incerteza

Devolva, nesta ordem:

1. **Resposta curta** em 1 ou 2 frases.
2. **O que foi verificado** (com URL ou `arquivo:linha`) e **o que não foi**.
3. **Confiabilidade:** quantas fontes foram lidas de verdade contra quantas falharam. Fonte que um concorrente escreveu sobre outro é indício.
4. **Precisa de humano**, com a ação concreta: abrir uma página no navegador (sites que dão 403), criar uma conta ou segredo, uma revisão jurídica (LGPD, termos de uso), uma chave da Riot.
5. **Próximos passos** e quais são **decisões da pessoa**.

## 7. Nada sai do computador sem ok

Rascunhos de issue (pode usar o `elofy-produto`) ficam **na conversa**. Só crie issue, comente, abra PR ou envie algo **depois do ok explícito**. Ao registrar numa issue, use o relato do quadro: o que mudou, o que ficou de fora, como foi verificado (ver `docs/kanban.md`).

## Limites que valem sempre

- Nunca use nem peça a `RIOT_API_KEY` ao agente; nunca rode o worker nem o sync por conta de uma pergunta.
- Consultas à Leaguepedia: só `action=cargofields`, uma de cada vez. `cargoquery` anônimo devolve `ratelimited` (ver `docs/runbook.md`).
- Não decida por parecer jurídico: marque "precisa de revisão humana".
