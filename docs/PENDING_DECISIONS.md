# Pendências para o dono (atualizado durante o trabalho autônomo)

- Resolvido (20/11/2026): dificuldade alvo = normal (decisão do dono, F0.1).
- Fase 2c: parseChat/auth ligados em bot.js atrás de `CHAT_V2=1` (F0.3, commits `4771287` e `ba6436d`). `expand.js` ainda não ligado (F0.4 aberto).
- Offline-mode exige whitelist no servidor (white-list=true, enforce-whitelist=true); confirmar que você aceita.
- Resolvido (F0.2, commit `d918690`): `!get` tem teto `MAX_COUNT = 2304` em `commands.js`. Pendente: `bot.js` não responde ao recusar o teto.
- Nenhum push foi feito; todos os commits são locais.
