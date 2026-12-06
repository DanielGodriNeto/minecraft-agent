# Roadmap: ordens por chat, servidor real, escala e RAM

Status: rascunho de 20/11/2026. Base: master, HEAD `b95dfd2` (atualizado em 21/11/2026; antes citava `66f4238`). Nada deste plano foi executado ainda.
Objetivos do dono registrados em `docs/MEMORY.md`. Pendências em `docs/PENDING_DECISIONS.md`.

## Resumo

O bot já minera diamantes em servidor Paper local, com planejador e testes. Faltam quatro coisas:
1. Ordens por chat em linguagem natural (ex.: "colete madeira") só de jogadores autorizados.
2. Itens novos: madeira, pedra, ferro, diamante.
3. Login e reconexão para um servidor real, com conta secundária.
4. Medir quantos bots cabem por máquina, e só então decidir sobre Horizon, Folia ou Pumpkin.

A IA aprendida (PLAN.md, fases 3 e 4) fica por último, quando comandos e servidor real estiverem estáveis.

## Estado real do código (contradições com as premissas)

- `bot/bot.js` liga `commands.js` (linha 5: `parseCommand`, `isOwner`, `MAX_COUNT`) e, atrás de `CHAT_V2=1` (`wireChatV2`, linha ~143), também `bot/chat/parse.js` (`parseChat`, `createRateLimiter`, linha 6) e `bot/chat/auth.js` (`createAuth`, `isOfflineUuid`, linha 7). Sem `CHAT_V2=1` vale o comportamento legado. `bot/goals/expand.js` continua sem nenhuma ligação (verificado por grep no HEAD).
- `commands.js` aceita só a sintaxe exata com `!` (`!get diamond N|max`, `!store`, `!status`, `!come`, `!stop`). Não tem limite de taxa nem whisper.
- O pendente "!get diamond 1e20 é ilimitado" está impreciso: `POS_INT = /^[1-9]\d*$/` rejeita "1e20". O risco real é uma string longa de dígitos (ex.: 21 dígitos), que vira um número enorme. O teto precisa ser aplicado a essa string.
- `bot.js` trata `kicked` só com `console.error`. Não há reconexão, backoff nem login Microsoft: o bot entra como `DiamondBot` em offline-mode.
- Dois parsers conflitam: `commands.js` exige `!` e sintaxe fixa; `parse.js` não usa `!`, exige o nome do bot e aceita frases livres. Falta decidir qual vale.
- `goals/goals.json` já tem aliases em PT/EN (madeira, pedregulho, ferro, diamante etc.), mas o aviso "v1 só aceita diamond" vale só para `commands.js`.
- Espécies de madeira: `skills.js` e `planner.js` têm 9 (sem `crimson_stem` e `warped_stem`). `docs/MEMORY.md` cita 11. Decidir.
- Versão: o bot é `1.21.11` (`goals.json`, `bot.js`). O `horizon-turbo` descrito em `PLANO-HORIZON.md` (mc-perf) reescreve Minecraft 26.3. Não são compatíveis com o bot atual sem trabalho de protocolo.
- `server.js` é um executor local de Paper para eval (Aikar, `whitelist` sincronizada). Não serve de cliente para servidor real.

## Princípios

- Uma mudança por commit; comportamento novo atrás de variável de ambiente ou flag, desligado por padrão.
- Autorização por UUID, nunca por nome. Em offline-mode o UUID é forjável; a whitelist é obrigatória nesse caso.
- Nada de tokens, caches de login ou senhas no git. Cache da conta fica fora do repositório.
- Não rodar servidor ou bot de teste enquanto um eval estiver em andamento (CLAUDE.md).
- Servidor real só com permissão escrita do dono e conta Microsoft secundária.
- Subagentes Haiku trabalham em tarefas pequenas com lista explícita de arquivos. Dois subagentes não editam o mesmo arquivo ao mesmo tempo.

## Fases

### F0. Fechar pendências (sequencial, primeiro)

Objetivo: decidir o que está pendente antes de mudar comportamento.

- [x] F0.1 Decidir dificuldade alvo: normal (dono, 20/11/2026).
- [x] F0.2 Aplicar teto ao número de `!get` em `commands.js` (mesmo `MAX_COUNT = 2304` de `parse.js`). Rejeitar strings longas de dígitos. Commit `d918690`.
- [x] F0.3 Ligar `parseChat` e `createAuth` em `bot.js` atrás de `CHAT_V2=1`, desligado por padrão. Commits `4771287` e `ba6436d`. Sem teste em servidor real.
- [x] F0.4 Decidir o destino de `goals/expand.js`: fica no repo, sem ligação e sem alteração, até a F2 precisar dele. Não apagado. `expand.js` é puro e nenhum outro arquivo o referencia (grep). Decidido em 20/11/2026.
- [x] F0.5 Confirmar whitelist (`white-list=true`, `enforce-whitelist=true`) para offline-mode. Confirmado em `server/server.properties` e `server/diamonds.properties`. Com `online-mode=false`, as ordens dependem da whitelist mais a guarda de UUID offline do CHAT_V2. Fase F0 fechada.

Arquivos: `bot/commands.js`, `bot/bot.js`, `tests/commands.test.js`, `docs/PENDING_DECISIONS.md`.
Aceite: `npm test` verde; `!get diamond` com 21 dígitos é rejeitado; com `CHAT_V2` desligado o comportamento é idêntico ao atual.
Testes a criar: caso de string longa em `tests/commands.test.js`.
Riscos: a baseline de eval pode estar usando o código. Esperar o fim de qualquer eval antes de editar `bot.js`.

### F1. Comandos em PT/EN com um parser só

Objetivo: aceitar "colete madeira", "colete diamante", "colete ferro", "pare", "estado", "venha", e também `!get`, `!stop`, `!status`, `!come`.

- [x] F1.1 [P] Extrair `normalize` (sem acento, minúsculas) de `parse.js` para `bot/chat/normalize.js`. Commit `1535f61`.
- [x] F1.2 [P] Criar `bot/chat/verbs.json` com os verbos e comandos (colete, pegue, pare, estado, venha) e os sinônimos. Aliases de itens continuam em `goals.json`. Commit `1535f61`.
- [x] F1.3 Parser único: ancorar no token do comando (ignorar prefixo de plugin como `<Nome>` ou `[Rank]`), remetente vindo do evento `chat`/`whisper`, não do texto. Commit `982da62`.
- [x] F1.4 Prefixo `!` opcional. Sem `!`, exigir o nome do bot ou whisper (decisão assumida; ver abaixo). Commit `982da62`.
- [x] F1.5 Ligar o parser único em `bot.js`, com `commands.js` como fallback atrás da flag `CHAT_V2`. Commit `982da62`.
- [x] F1.6 Testes: tabela de frases válidas e inválidas, incluindo prefixo de plugin e acento. Commit `cb94033`. `npm test` 467 passando; `smoke_chat_v2.js` 17/17.

Pendências abertas de F1 (não bloqueiam F1, entram antes de F3/F4):
- Teto de tokens em `parseChat` (~40). Fuzzy com ~3000 palavras repetidas custa ~1,9 s (só dono; chat de 256 caracteres impede).
- Resposta para ordem natural acima do teto (ex.: "colete diamante 99999"): hoje ignorada sem resposta.
- DoS no pareamento: trava global de 15 min (F3 deve tratar).
- Expiração do código de pareamento (10 min, sem regeneração).
- Há trabalho não commitado do usuário em `bot/chat` (`allowlist.js`, `pairing_guard.js`, `queue.js`, e alterações em `auth.js`/`parse.js`) que cobre partes de F3 e F4. A rotina não mexe nesses arquivos até decisão do dono (pergunta 8 em `docs/MEMORY.md`).

Arquivos: `bot/chat/parse.js`, `bot/chat/normalize.js` (novo), `bot/chat/verbs.json` (novo), `bot/commands.js`, `bot/bot.js`, `tests/chat_parse.test.js`, `tests/commands.test.js`.
Aceite: 100% dos casos de `tests/chat_commands.test.js` passam; 0 ordens disparadas em 50 frases neutras do tipo "eu colhi madeira ontem".
Testes a criar: `tests/chat_commands.test.js` (novo).
Riscos: fuzzy match pode disparar ordem por engano (limitar a distância por tamanho, já existe em `maxTypos`); dois parsers coexistindo por um tempo.

### F2. Itens novos: madeira, pedra, ferro, diamante

Objetivo: cada item pedido por chat mapeia para uma fonte que o planejador já sabe minerar ou coletar.

- [x] F2.1 Madeira = qualquer tronco das 9 espécies overworld de `planner.js` (`*_log`). `crimson_stem`/`warped_stem` ficam de fora. Sem `stripped_*`, `*_wood`, `*_planks`. Feito em `6a1a45b`.
- [x] F2.2 Pedra: alias "pedra" para `cobblestone` em `goals.json`. Ferramenta mínima: `wooden_pickaxe`. Feito em `6a1a45b`.
- [x] F2.3 Ferro: "ferro" = `raw_iron` (padrão), ferramenta mínima `stone_pickaxe`. "lingote" = `iron_ingot`, alias no `goals.json`. Feito em `6a1a45b`/`7dcb224`.
- [x] F2.4 Diamante: `diamond_ore` e `deepslate_diamond_ore`. Ferramenta mínima: `iron_pickaxe`. Lava já é checada por `nearLava`. Feito em `6a1a45b`/`7dcb224`.
- [ ] F2.5 Parcial. Feito: `itemGoal(item,count)` em `bot/items.js` (blocos, toolMin, smelt) . A resposta "entendi X (precisa de T), mas por enquanto só consigo diamante" ainda NÃO existe no código (nem no HEAD nem no working tree); será criada em F2.5. Falta: o planejador só executa diamante. `nextAction` termina em `gather(s,'diamond')`; `wantsReturn`, `returnTrip` e `objectiveDone` contam só diamantes (`s.deposited`); `iron_ingot` precisa de objetivo de fundir; `goals/expand.js` não está ligado; Fortune/Silk Touch e lava perto de minério não tratados.
- [ ] F2.6 generalizar objetivo do planner (A/B). Tornar o item-objetivo um parâmetro separado, atrás de um param, com o baseline de diamante (71/100 no gate) idêntico. Depois ligar `get` para os novos itens. Gate de eval obrigatório.

Arquivos: `bot/goals/goals.json`, `bot/planner.js` (SOURCES, GROUPS), `bot/chat/parse.js` (aliases), `tests/planner.test.js`.
Aceite: no teste unitário, cada item do chat gera um objetivo válido com a ferramenta mínima correta. No teste live (depois, fora de eval), "colete madeira 10" termina com 10 troncos.
Testes a criar: `tests/items_chat.test.js`.
Riscos: troncos de nether não crescem em overworld; lava perto de minério; Fortune e Silk Touch mudam o drop de diamante (não tratados).

### F3. Autorização multiusuário

Objetivo: vários jogadores autorizados, com papéis diferentes, e nenhuma ordem de quem não está na lista.

- [ ] F3.1 `allowlist.json` por UUID, com papéis `owner`, `operator`, `player`. Fora do git (entrar no `.gitignore`), com exemplo versionado `allowlist.example.json`.
- [ ] F3.2 Ordens só por whisper (preferido) ou chat com nome do bot. Chat público sem nome é ignorado.
- [ ] F3.3 Validar remetente em `bot.players` e checar UUID. Nome sozinho nunca basta.
- [ ] F3.4 Bloquear ordens em offline-mode, exceto `ALLOW_OFFLINE_OWNER=1` com host `127.0.0.1` e whitelist ativa.
- [ ] F3.5 Papel `operator` pode `!pare`; `player` só dá ordens próprias. Decisão a confirmar.
- [ ] F3.6 Log jsonl de ordens aceitas e recusadas (sem tokens), em `logs/`.

Arquivos: `bot/commands.js`, `bot/chat/auth.js`, `bot/bot.js`, `.gitignore`, `allowlist.example.json` (novo), `tests/chat_auth.test.js`.
Aceite: UUID forjado com nome do dono é recusado em offline-mode; jogador fora da lista não recebe resposta; operador consegue `!pare`.
Testes a criar: casos de spoof e papel em `tests/chat_auth.test.js`.
Riscos: `isOwner` atual compara `username` em offline-mode; migrar sem quebrar o gate de F0.

### F4. Fila e limites de chat

Objetivo: várias ordens sem travar, sem spam, com motivo quando recusa.

- [ ] F4.1 Limite de taxa por UUID: 1 ordem a cada 5 s (padrão; `createRateLimiter` hoje é 2 s).
- [ ] F4.2 Máximo de 3 ordens pendentes por UUID. A quarta recebe "fila cheia".
- [ ] F4.3 Fila FIFO, uma ordem ativa por bot. Hoje `startObjective` interrompe a anterior: a mudança é de comportamento, fica atrás de flag.
- [ ] F4.4 Saída global de chat: 1 mensagem a cada 2 s, sem repetir texto, ignorando as próprias mensagens.
- [ ] F4.5 `!pare` aborta a ordem ativa e limpa a fila, responde com motivo.

Arquivos: `bot/bot.js` (`startObjective`, `stopObjective`), `bot/chat/queue.js` (novo), `bot/chat/parse.js`, `tests/queue.test.js` (novo).
Aceite: 10 ordens em 1 s: 3 aceitas e 7 recusadas com motivo; intervalo mínimo de 2 s entre mensagens de saída, medido em teste.
Riscos: fila cresce sem limite se a ordem ativa travar (timeout por ordem).

### F5. Servidor real

Objetivo: o bot entra num servidor de terceiros autorizado, reconecta sozinho e roda 3 horas sem intervenção.

- [ ] F5.1 Configuração por variáveis: `MC_HOST`, `MC_PORT`, `MC_AUTH=microsoft|offline`, `MC_CACHE_DIR` (fora do repositório). Validar e recusar valor vazio.
- [ ] F5.2 Login Microsoft por código de dispositivo: o código aparece só no terminal, nunca no chat nem no log do arquivo.
- [ ] F5.3 Reconexão com backoff (5 s, 10 s, ... até 5 min). Registrar motivo do `kicked`.
- [ ] F5.4 Tratar kick por chat fora de ordem (chat assinado, 1.19+) com retentativa, sem loop.
- [ ] F5.5 Teste de longa duração de 3 h, reaproveitando `bot/longrun.js`, só em servidor autorizado.
- [ ] F5.6 Verificação de segredo: `git grep` por tokens e caches no repositório antes de cada commit.

Arquivos: `bot/bot.js`, `bot/connect.js` (novo), `bot/longrun.js`, `.gitignore`, `tests/longrun.test.js`.
Aceite: após reinício do servidor, o bot volta em até 2 min; 3 h sem intervenção; nenhum segredo no git.
Riscos: a conta pode ser suspensa; servidores como Hypixel proíbem automação. Só servidor próprio, de amigos ou com permissão escrita. Conta secundária.

### F6. Escala de bots e RAM do servidor

Objetivo: medir, não estimar. Decidir Horizon, Folia ou Pumpkin com números.

- [ ] F6.1 Medir 1, 2, 5 e 10 bots, um processo Node por bot. Métricas: TPS, MSPT, CPU, RAM, rede.
- [ ] F6.2 Testar `view-distance` e `simulation-distance` menores.
- [ ] F6.3 Reaproveitar o protocolo do `mc-perf` (Lithium e G1 com `MaxGCPauseMillis=50`, referência MSPT 49,4 para 21,7 ms em ATM10).
- [ ] F6.4 Servidor dos bots em máquina separada, se houver (pergunta ao dono).
- [ ] F6.5 Folia: só se houver 16 ou mais núcleos físicos e plugins compatíveis. Conferir núcleos antes.
- [ ] F6.6 Horizon: definir o que é (fake players do Horizon-Documentation, ou o `horizon-turbo` em Rust com 26.3). Só medir depois de resolver a versão.

Arquivos: `bot/bench.js`, `bot/metrics.js`, `bot/telemetry.js`, `scripts/` (novo script de medição).
Aceite: tabela com as quatro contagens e as cinco métricas; decisão escrita em `docs/MEMORY.md`.
Testes a criar: `tests/bench.test.js` (já existe; ampliar).
Riscos: números do plano do Horizon são estimativas (50 bots a 20 TPS, 100 bots a ~10 TPS), não medições. Medição com CPU compartilhada engana.

### F7. Trilha paralela: Pumpkin (experimental)

Objetivo: verificar se o bot entra num servidor Pumpkin e mede a RAM. Não bloqueia nada.

- [ ] F7.1 Pesquisar estado e versão do Pumpkin. A fonte do "-100 MB" ainda não foi localizada.
- [ ] F7.2 Teste de conexão de um bot mineflayer sem API Bukkit (sem plugins).
- [ ] F7.3 Relatório curto em `docs/research/`, com números medidos.

Riscos: projeto experimental, sem versão estável, sem API Bukkit; números são auto-declarados.

### F8. IA aprendida (depois de F1 a F5 estáveis)

Objetivo: behavior cloning do planejador (PLAN.md, fase 3), depois PPO (fase 4).

- [ ] F8.1 Coletar dados de planejador com F1 a F5 em uso.
- [ ] F8.2 Treinar BC contra o planejador, no `agent/` (requirements.txt já existe; não há checkpoint).
- [ ] F8.3 PPO com KL para o modelo clonado (fase 4 do PLAN.md).

Riscos: poucos dados; sem gate aprovado a IA não entra no jogo.

## Decisões assumidas (padrão) vs a confirmar

Assumidas (padrão, a confirmar com o dono):
- Comandos antes da IA.
- "madeira" = qualquer tronco das 9 espécies de `planner.js` (sem stems de nether por enquanto).
- "ferro" = `raw_iron`; "lingote" = `iron_ingot`.
- Fila FIFO, uma ordem ativa por bot.
- Saída de chat 1 mensagem a cada 2 s; 1 ordem a cada 5 s por UUID; máximo de 3 pendentes.
- Whisper preferido; chat público só com o nome do bot.
- Servidor alvo: local ou de amigos até haver permissão escrita.
- Servidor dos bots em máquina separada (se houver).

Já decididas no repositório: alvo Paper 1.21.11, offline-mode só com whitelist, conta secundária.

A confirmar: se `!` é obrigatório; se `operator` pode parar ordem de outro jogador.

## Perguntas ao dono

1. Qual servidor real (endereço e tipo) e há permissão escrita?
2. Há uma máquina separada para os bots, e quantos núcleos e RAM ela tem?
3. "Horizon" é o servidor com fake players (Horizon-Documentation, Leaves 1.21.1) ou o `horizon-turbo` em Rust (26.3)? Eles não são compatíveis com o bot em 1.21.11.
4. De onde veio a notícia do "-100 MB"? Ela cita Pumpkin ou outro servidor?
5. Operadores podem parar a ordem de outro jogador?
6. Comandos sem "!" também valem, ou só com "!" e o nome do bot?
7. Madeira inclui troncos de nether (`crimson_stem`, `warped_stem`)?

## Ordem de execução e paralelismo

Sequência obrigatória: F0, depois F1 e F2 em paralelo, depois F3 e F4 (F3 depende de F1; F4 depende de F1), depois F5, depois F6. F7 pode rodar a qualquer momento, fora do repositório principal. F8 só depois de F5.

Pode rodar em paralelo, com arquivos separados:
- F1.1 e F1.2 (`normalize.js`, `verbs.json`).
- F2.1 a F2.4 (`goals.json` e `planner.js`) com F1.3 (`parse.js`). Cuidado: ambos mexem em aliases; combinar antes.
- F6.1 e F6.3 (`bench.js`, `metrics.js`), separados do código de chat.
- F7 (pesquisa) com qualquer outra fase.

Não paralelizar: qualquer edição de `bot/bot.js`, que é o ponto de conexão de F1, F3, F4 e F5. Uma fase por vez nesse arquivo.

Antes de cada commit: `git status --short`, `git add` só com caminhos explícitos, nunca `git add .`. Não fazer push.
