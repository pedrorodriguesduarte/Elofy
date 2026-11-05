# Lembretes do calendário

O `.ics` (`GET /v1/esports/calendar.ics` e `/api/calendar.ics`) inclui `VALARM`. Na página `/calendar` a pessoa escolhe a antecedência; o padrão da interface fica na URL só quando muda. Liga e time entram na query, então o Google Calendar e o iOS recebem só os jogos filtrados.

E-mail e notificação push não existem. Dependem de conta de usuário, e o Elofy ainda não tem contas (`docs/plan.md`).
