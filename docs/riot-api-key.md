# Como pegar a chave da API da Riot

A chave é o que permite ao Elofy coletar **partidas reais**: tier list, builds, matchups, filtro por rota, "gap para o próximo elo" e busca de invocador. Sem ela, só funcionam os dados estáticos (campeões, itens, runas e patches) e o calendário.

## 1. Chave de desenvolvimento (5 minutos)

1. Acesse **https://developer.riotgames.com** e clique em **Login**. Use a **mesma conta Riot** do seu League of Legends.
2. Aceite os termos da API, se o site pedir.
3. No painel (**Dashboard**) aparece a seção **Development API Key**.
   - Se estiver escrito _expired_, clique em **Regenerate API Key** (e confirme o captcha).
4. Copie a chave. Ela começa com `RGAPI-`.

Características:

|          | Chave de desenvolvimento                                    |
| -------- | ----------------------------------------------------------- |
| Validade | **24 horas**: depois é preciso gerar outra                  |
| Limite   | 20 requisições/segundo e 100 a cada 2 minutos               |
| Uso      | Só para você testar. **Não pode** ser usada em site público |

## 2. Colocar a chave no Elofy

1. Abra o arquivo `.env` na raiz do projeto (o mesmo que você copiou do `.env.example`).
2. Preencha a linha:
   ```bash
   RIOT_API_KEY=RGAPI-sua-chave-aqui
   ```
3. Reinicie o `pnpm dev` (Ctrl + C e rode de novo).
4. Abra **http://localhost:3000**: o card **Status dos dados** mostra "Chave da Riot configurada".

Em **10 a 30 minutos** o worker coleta as primeiras partidas e agrega as estatísticas (a cada 30 min). Aí aparecem o painel do meta, a tier list, as builds e o filtro de rotas com dados da Riot.

> A chave fica **só** no `.env`, que o git ignora. Nunca envie a chave para o GitHub, Discord ou print. Se vazar, clique em **Regenerate API Key** no portal: a antiga deixa de funcionar na hora.

## 3. Quando a chave expira (todo dia)

Sintoma: o worker mostra erros `HTTP 401` ou `HTTP 403`, e a busca de invocador diz que a chave é inválida.

Solução: gere outra no portal, troque no `.env` e reinicie o `pnpm dev`.

## 4. Chave pessoal (não expira)

Para uso próprio contínuo, sem publicar o site:

1. No portal, clique em **Register Product** → **Personal API Key**.
2. Descreva o projeto, por exemplo: "Ferramenta pessoal de estatísticas de LoL para o servidor BR (Elofy)".
3. Aguarde a aprovação da Riot. A chave pessoal **não expira**, mas tem limites parecidos com os da chave de desenvolvimento.

## 5. Chave de produção (para publicar o site)

Obrigatória para colocar o Elofy na internet:

1. Tenha o site funcionando (local ou em um endereço de testes) e uma **política de privacidade**. O Elofy já tem `/legal/privacy`.
2. No portal: **Register Product** → **Production API Key**.
3. Preencha:
   - nome e descrição do produto;
   - URL do site;
   - quais APIs usa: account-v1, summoner-v4, league-v4 e match-v5;
   - como respeita os limites. Use este texto: "fila com limitador por região/método, Retry-After e cache".
4. A Riot analisa e pode pedir ajustes. A aprovação leva de dias a semanas.

Com a chave de produção, ajuste o limite no `.env`:

```bash
RIOT_APP_RATE_LIMIT=500:10,30000:600
```

## Regras que o Elofy já segue

- Aviso legal "not endorsed by Riot Games" no rodapé.
- A chave nunca vai para o navegador.
- Não mostramos MMR oculto, porque a Riot não expõe esse valor.
- Os limites de requisição e o `Retry-After` são respeitados automaticamente.
