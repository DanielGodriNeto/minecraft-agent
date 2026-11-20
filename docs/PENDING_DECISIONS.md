# Pendências para o dono (atualizado durante o trabalho autônomo)

- Resolvido (20/11/2026): dificuldade alvo = normal (decisão do dono, F0.1).
- Fase 2c: parseChat/auth ligados em bot.js atrás de `CHAT_V2=1` (F0.3, commits `4771287` e `ba6436d`). `expand.js` fica sem ligação até a F2 (F0.4 decidido e fechado).
- Resolvido (F0.5): whitelist confirmada em `server/server.properties` e `server/diamonds.properties` (`white-list=true`, `enforce-whitelist=true`). Ordens dependem dela mais a guarda de UUID offline do CHAT_V2.
- Resolvido (F0.2, commit `d918690`): `!get` tem teto `MAX_COUNT = 2304` em `commands.js`. Resposta ao dono ao recusar o teto: commit `6639ab4`.
- Nenhum push foi feito; todos os commits são locais.
