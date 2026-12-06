# Memória de longo prazo do projeto

Mantida pelo orquestrador (Claude principal). Atualizar ao fim de cada sessão ou marco e commitar.
Padrões assumidos e perguntas em aberto ficam marcados abaixo; confirmar com o usuário quando possível.

## Estado atual

- Bot Mineflayer que minera diamantes (comando `!get diamond max`). Planejador escrito à mão em `bot/planner.js` e `bot/skills.js`.
- Servidor Paper 1.21.11.
- Testes: `npm test` = 489 verdes em 21/11/2026 (HEAD 89257d5). Os números 364 e 467 citados abaixo são de datas anteriores.
- Resultados: gate 71/100 (IC 62–80%, ~5,5 diamantes/h); dev 77/100; 424 diamantes depositados.
- Testes A/B noturnos. O último: `veinScan=true` reduziu ~156 s até o 1º diamante (p=0,000).
- ML (Fases 3 e 4 do `PLAN.md`) NÃO iniciado. `agent/` tem só `requirements.txt` e um `.venv` com torch, gymnasium e numpy.
- Não existe nenhum checkpoint (`.pt`/`.onnx`) em lugar nenhum.
- Pendências em `docs/PENDING_DECISIONS.md`: nenhuma de F0. `expand.js` fica sem ligação até a F2 (F0.4).
- Fase F0 do `docs/ROADMAP.md`: fechada (F0.1 a F0.5). F0.4: `expand.js` fica sem ligação até a F2. F0.5: whitelist confirmada.

## Objetivos do usuário

Registrados em 20/11/2026:
1. Rodar o bot em um servidor real de Minecraft.
2. Dar ordens pelo chat do jogo, só por jogadores na whitelist, com comandos como "colete madeira" e "colete diamante".
3. Aumentar o número de agentes (investigar Horizon).
4. Investigar a tecnologia que reduz ~100 MB de RAM do servidor.
5. Trabalhar sempre com subagentes Haiku em paralelo, com o orquestrador cuidando da memória de longo prazo.

## Descobertas de pesquisa (com links)

**Redução de ~100 MB de RAM ("-100 MB")**
- Provável candidato: Pumpkin, servidor em Rust, ~100 MB ocioso segundo https://botmonster.com/self-hosting/pumpkin-minecraft-server-in-rust-status/ e https://snowiiii.github.io/Pumpkin-Website/about/benchmarks.html.
- Ressalvas: é experimental, sem versão estável, sem API Bukkit/Paper, números auto-declarados e sem teste com mineflayer. A notícia original não foi localizada.
- Forks do Paper (Purpur, Folia, Leaf) não economizam memória: https://mineguard.pro/en/blog/minecraft-server-performance-benchmarks-2026
- ZGC usa 10–20% mais memória que G1: https://mineguard.pro/en/blog/zgc-vs-g1gc-minecraft-java-21-benchmark
- Recomendação: Paper + G1 (flags Aikar) + heap fixa + view distance reduzida.
- Dado do projeto `mc-perf` (servidor ATM10, NeoForge 1.21.1): Lithium + G1 com `MaxGCPauseMillis=50` levou o MSPT de 49,4 para ~21,7 ms. Heap de 8 GB = 10 GB de uso. Nada foi medido com bots.

**Horizon (escala de agentes)**
- Documentação: https://gideonwhite1029.github.io/Horizon-Documentation/fake-player.html descreve um servidor com fake players (`/bot`), baseado em Leaves, com docs de 2024 para 1.21.1.
- No `mc-perf` há `PLANO-HORIZON.md` e o projeto Rust `~\horizon-turbo`. A interpretação ainda não está resolvida.
- Esse plano cita 50 bots a 20 TPS e 100 bots a ~10 TPS. São estimativas do plano, não medições.
- Folia exige ≥16 núcleos reais e plugins compatíveis: https://docs.papermc.io/folia/faq/
- Não há números publicados por bot. O estudo da Okanagan recomenda um processo Node por bot: https://www.okanagan.bc.ca/sites/default/files/2024-03/utilizing_minecraft_bots_to_optimize_game_server_performance_and_deployment.pdf
- Plano de medição: 1, 2, 5 e 10 bots.

**Chat e autorização**
- Eventos do mineflayer: `whisper`, `chat`, `messagestr`.
- Autorizar por UUID via `bot.players`, nunca por nome. Em `online-mode=false` o UUID é forjável.
- Whisper como canal preferido.
- Plugins (EssentialsX, LuckPerms) alteram o formato das mensagens: o parser deve ancorar no token do comando e usar o remetente do evento.
- Rate-limit de saída de 1–2 s, sem repetir, ignorar as próprias mensagens, reconexão com backoff.
- Chat assinado (1.19+) pode causar kick por "out-of-order".

**Riscos e conta**
- Hypixel e redes grandes proíbem automação: https://support.hypixel.net/hc/en-us/articles/6472550754962/
- O EULA da Mojang não cita bots, mas a conta pode ser suspensa.
- Usar conta Microsoft secundária, só em servidor próprio, de amigos ou com permissão escrita.
- O cache do prismarine-auth é credencial: nunca versionar.

**Itens do jogo**
- "madeira" = 9 tipos de `*_log` (WOODS em `bot/planner.js` e `bot/skills.js`): oak, spruce, birch, jungle, acacia, dark_oak, mangrove, cherry, pale_oak. `crimson_stem` e `warped_stem` não estão na lista (são `*_stem`, não `*_log`). Usar o nome exato; evitar `stripped_*`, `*_wood` e `*_planks`.
- Contradição resolvida (21/11/2026, 2ª execução): o código tem 9 `*_log` (verificado com grep em `bot/planner.js` e `bot/skills.js`) e o ROADMAP (F2.1) também registra 9. A lista antiga de 11 estava errada e foi corrigida acima.
- "diamante" = `diamond_ore` e `deepslate_diamond_ore`. Exige picareta de ferro e y ≤ 15 (melhor -58).
- "ferro" é ambíguo: `raw_iron` (minério) vs `iron_ingot` (lingote).
- Cuidado com lava, Silk Touch e Fortune.

## Decisões tomadas e padrões assumidos

Decisões do dono:
- 20/11/2026: dificuldade alvo = normal (F0.1).

Fatos de código (F0):
- `!get` tem teto `MAX_COUNT = 2304` em `bot/commands.js` (F0.2, `d918690`). A mesma constante existe em `bot/chat/parse.js` e pode divergir. Resposta ao dono quando o teto recusa: feita (`6639ab4`, `parseOrCap` em `bot.js`).
- `CHAT_V2=1` liga `parseChat` e `createAuth` em `bot/bot.js` (F0.3, `4771287`, `ba6436d`). Desligado por padrão. Pareamento por whisper `pair <código>`; código só no terminal; env `CHAT_AUTH=pairing` e `CHAT_OWNER_STORE` (`logs/owner.json`, no gitignore). UUID v3 derivado de conta offline é recusado, salvo `ALLOW_OFFLINE_OWNER=1`. `npm test` com 364 passando. Não testado em servidor real.
- Pendências baixas de F0.3: qualquer jogador pode travar o pareamento por 15 min após 5 erros; código expira em 10 min e não é regenerado; testes `chat_auth`/`chat_parse` fora do script `npm test`; ordens que não são de diamante respondem "só posso pegar diamante" no modo `CHAT_V2`. Próximo passo: teste de fumaça ao vivo com `CHAT_V2=1`, sem eval rodando.

Fatos de código (F1, atrás de `CHAT_V2`):
- Parser único: `bot/chat/parse.js` (`classify`, `stripPluginPrefixes`, opção `whisper`), `bot/chat/normalize.js`, `bot/chat/verbs.json`. Testes: `tests/chat_commands.test.js`. `npm test` inclui `chat_auth`, `chat_parse`, `chat_dispatch`, `chat_commands` (commits `1535f61`, `982da62`, `cb94033`).
- "pare" só dispara como primeira palavra depois do nome do bot ou de enchimento; no meio da frase não dispara.
- `commands.js` só responde como fallback quando o parser devolve `unknown` e a mensagem começa com `!` (`!store`, `!get` acima do teto).
- Ordem natural acima do teto ("colete diamante 99999") é ignorada sem resposta. Metas que não são diamante respondem "só posso pegar diamante" até a F2.
- Revisão de segurança independente: sem problema médio ou maior.
- Verificação: `npm test` 467 passando; `smoke_chat_v2.js` 17/17.
- Pendências abertas de F1: teto de tokens (~40) em `parseChat`; resposta para over-cap em linguagem natural; DoS do pareamento (trava de 15 min); expiração do código de pareamento.

Histórico do git:
- O histórico foi reescrito uma vez para remover um trailer `Co-Authored-By`. Backup local: branch `backup/pre-reword`.

Padrões assumidos (confirmar com o usuário):
- Bot com comandos antes da IA (padrão assumido, confirmar com o usuário).
- "madeira" = qualquer tronco (padrão assumido, confirmar com o usuário).
- Ordens simultâneas em fila FIFO (padrão assumido, confirmar com o usuário).
- Servidor alvo local ou de amigos até haver permissão (padrão assumido, confirmar com o usuário).
- Servidor dos bots idealmente em máquina separada do PC (padrão assumido, confirmar com o usuário).
- Commits sem atribuição de IA, por regra original do CLAUDE.md (confirmar com o usuário).
- Rotinas agendadas (21/11/2026): qualquer alteração não commitada em arquivos é tratada como do usuário; a rotina prefere não avançar a sobrepor. Sem `docs/NOTIFY.md`, o aviso fica registrado aqui e o PushNotification da rotina é o canal (confirmar com o usuário).
- Não remover `.git/index.lock` sem permissão do usuário (21/11/2026).

## Perguntas em aberto

1. Prioridade: comandos antes da IA?
2. Qual tipo de madeira: qualquer tronco ou algum específico?
3. Ordens simultâneas: fila ou recusar?
4. Qual servidor-alvo e quem dá a permissão por escrito?
5. A máquina dos bots será separada do PC?
6. O que é exatamente o "Horizon" do usuário? É o `horizon-turbo`?
7. De onde veio a notícia do "-100 MB"?
8. (21/11/2026) O que fazer com o trabalho não commitado de F3/F4/F1 em `bot/chat`? Commitar (e então ligar `bot.js`/`commands.js`, incluir os 3 testes no script `test` e rodar a atualização do grafo) ou descartar/ajustar?
9. (21/11/2026) Autorizar a rotina a rodar o gate de eval/`test:live` para F2.5/F2.6 (generalizar o objetivo do planner)?
10. (21/11/2026) Confirmar o padrão F3.5: operador pode `!pare`; jogador só as próprias ordens.
11. (21/11/2026, atualizada em 22/11/2026) Três arquivos de lock órfãos em `.git/` bloqueiam todo git add/commit/checkout: `index.lock` (142061 bytes, 21/11 19:20 UTC), `next-index-11.lock` (142017 bytes, 21/11 19:20 UTC) e `HEAD.lock` (0 bytes, 21/11 18:16 UTC). Os dois últimos não estavam registrados antes. Usuário: confirmar que nenhum git está rodando no Windows (IDE, terminal) e apagar os três à mão, na pasta do repo: `del .git\index.lock .git\next-index-11.lock .git\HEAD.lock`; ou conceder permissão de remoção à rotina. Enquanto isso a rotina não commita nada.
12. (rotina 23/11) Posso remover `.git/index.lock` e `.git/next-index-11.lock` (confirmar no Windows que não há git.exe rodando) e commitar/ignorar o trabalho em `bot/chat`? Padrão assumido: a rotina não mexe até o usuário resolver; assim que o lock sumir e o trabalho em `bot/chat` for commitado pelo usuário, a rotina retoma de F2.5/F2.6, F3 e F4.
Aviso pendente: `docs/NOTIFY.md` não existe. Até existir, os avisos da rotina ficam registrados aqui e o PushNotification é o canal.
Notificação de 22/11/2026: foi enviada UMA notificação push consolidada (locks + perguntas 8, 9 e 11). `docs/NOTIFY.md` e `.ntfy-topic` não existem, então o canal usado foi a notificação push da ferramenta da rotina, não o ntfy. Não repetir.

## Onde estão as coisas

- Repositório local: `~\Documents\Github\minecraft-agent`. É o mais recente, HEAD `66f4238` (22/10/2026).
- GitHub: `DanielGodriNeto/minecraft-agent` (público). Está atrás do local; último push em 11/10/2026, commit `c33ee9c`.
- `~\minecraft-agent` é uma cópia antiga, só com `PLAN.md`.
- `mc-perf` e `horizon-turbo` são projetos separados.
- O histórico de sessões do Claude Code provavelmente está em `~\.claude\projects`. Pasta protegida, não lida.
- `docs/ROADMAP.md` e `docs/GRAPH.md` existem (verificado em 21/11/2026).

## Histórico de sessões

- 20/11/2026: sessão de organização. Criados `docs/MEMORY.md` e a seção "Como trabalhar neste projeto" no `CLAUDE.md`. Registrados os objetivos do usuário e a pesquisa sobre servidor leve, Horizon, chat e itens. Nenhum código do bot foi alterado.
- 20/11/2026: registrados F0.1 (dificuldade normal), F0.2 (`d918690`) e F0.3 (`4771287`, `ba6436d`) em ROADMAP, MEMORY e PENDING_DECISIONS.
- 20/11/2026: F2 parcial. Feitos aliases e objetivos (`6a1a45b`, `7dcb224`): madeira, pedra, ferro, lingote, diamante, com ferramenta mínima. O planejador ainda só executa diamante. Próximo: F2.6, generalizar o objetivo do planner atrás de um param, com A/B e baseline de diamante 71/100 idêntico.
- 21/11/2026: rotina agendada (orquestrador). Nenhum commit de código foi feito. Motivos: (a) o working tree tem alterações NÃO commitadas que implementam parcialmente F3/F4 e pendências de F1: `bot/chat/auth.js`, `bot/chat/parse.js`, `tests/chat_auth.test.js`, `tests/chat_parse.test.js` e `.gitignore` modificados; novos `bot/chat/allowlist.js`, `bot/chat/pairing_guard.js`, `bot/chat/queue.js`, `allowlist.example.json`, `tests/chat_allowlist.test.js`, `tests/chat_pairing_guard.test.js` e `tests/queue.test.js`. A rotina não toca nesses arquivos por regra do usuário, e F3/F4 dependem deles. (b) `tests/items_chat.test.js` (F2, 16 testes) já estava commitado em `7dcb224`; nada a criar. (c) F2.5/F2.6 mexem em `bot/planner.js` e exigem gate de eval (baseline diamante 71/100) com servidor, o que a rotina não roda sozinha. HEAD no momento: 89257d5 (pai 4af07cc). Observações: `tests/items_chat.test.js` importa `bot/chat/parse.js`, que tem alteração não commitada. Os 3 testes novos do usuário (`queue`, `chat_allowlist`, `chat_pairing_guard`; 33 testes passando à parte) NÃO estão no script `test` do `package.json`, então não entram no `npm test`. A mensagem "entendi X (precisa de T), mas por enquanto só consigo diamante" citada no ROADMAP (F2.5) não existe no código (divergência ROADMAP/código). `itemGoal` não valida contagem: a validação fica em `parse.js` (<1 ou não inteiro → null; >2304 → OVERCAP). Faltam em `items_chat`: `diamond_ore`/`deepslate_diamond_ore` literais e contagens 0, negativa e com 21 dígitos. `pairing_guard.js` duplica a lógica de pareamento que `auth.js` já tem. `docs/GRAPH.md` não deve ser regenerado enquanto os módulos não commitados existirem (poluiria o grafo). `docs/.wtest` e `.wtest` na raiz são arquivos vazios de teste de escrita, não versionados; a rotina não consegue apagá-los (o usuário pode apagar à mão). As alterações do usuário em `docs/night-log.md` (CRLF) e `docs/night-queue.md` foram mantidas intactas.
- 21/11/2026 (2ª execução da rotina agendada, ~18h UTC): estado inalterado desde a execução anterior. HEAD atual `336f3be`. As alterações não commitadas do usuário em F1/F3/F4 continuam no working tree; F2.5/F2.6 continuam dependendo do gate de eval com servidor. Nenhuma tarefa de código foi disparada: não há tarefa independente segura em F0–F4 (F3/F4 dependem dos arquivos não commitados do usuário; F2.5/F2.6 exigem gate de eval com servidor). PushNotification enviado uma vez para a decisão pendente (perguntas em aberto 8, 9 e 10). As próximas execuções NÃO devem notificar de novo sobre esse assunto; apenas confirmar o estado e encerrar.
- 21/11/2026 (terceira execução da rotina, ~20:10 UTC): estado verificado. HEAD `b95dfd2`. Existe `.git/index.lock` (142061 bytes, mtime 19:20 UTC, ~50 min de idade, assinatura DIRC); sem processo git visível na VM, mas processos do Windows hospedeiro não são visíveis, então não é comprovadamente órfão. Enquanto o lock existir, nenhum git add/commit funciona. Nenhuma tarefa de F0–F4 foi disparada: (a) F2.5/F2.6 dependem de gate de eval com servidor, aguardando a resposta à pergunta 9; (b) F3 e F4 têm arquivos em `bot/chat/*` já presentes como trabalho não commitado do usuário (pergunta 8 em aberto); (c) o lock bloqueia qualquer commit. Padrão assumido: não remover o lock sem permissão do usuário. Notificação sobre as perguntas 8, 9 e 10 já enviada na segunda execução; esta execução enviou UMA notificação nova, apenas sobre o bloqueio do index.lock. Nenhum código alterado.
- Divergências de docs a corrigir quando o working tree for resolvido: HEAD citado como `89257d5` (MEMORY) e `66f4238` (ROADMAP), real `336f3be`; contagem de testes 489 vs 467; `docs/GRAPH.md` desatualizado (diz que `auth.js`/`parse.js` não estão ligados ao `bot.js`, mas estão; seção (g) diz que ordens PT/EN não existem); `night.sh` usa MAX_INSTANCES=8 vs CLAUDE.md máximo 4; madeira: 9 espécies de `*_log` (a lista de 11 estava errada, corrigida em 21/11/2026).
- 21/11/2026 (quarta execução da rotina, ~22:10 UTC): estado verificado. HEAD `b95dfd2`; nenhum código alterado. Mesmos bloqueios da execução anterior: (a) alterações não commitadas do usuário em `bot/chat/` (`auth.js`, `parse.js`, `allowlist.js`, `pairing_guard.js`, `queue.js`) e testes, das quais F3/F4 dependem (perguntas 8 e 10); (b) F2.5/F2.6 exigem gate de eval com servidor (pergunta 9); (c) `.git/index.lock` de 19:20 UTC (142061 bytes, ~2h50 de idade, sem processo git visível na VM) continua presente e bloqueia `git add`/`commit`. Não foi removido: a rotina não tem permissão de remoção e não há prova de que o lock seja órfão; o usuário deve confirmar que nenhum git está rodando e apagar o arquivo. Padrão assumido: nada a fazer enquanto as perguntas 8–11 não forem respondidas; próximas execuções só confirmam o estado e encerram. Nenhuma notificação nova enviada; `docs/NOTIFY.md` e `.ntfy-topic` continuam inexistentes.
- 22/11/2026 (quinta execução da rotina agendada, ~01:10 UTC): não havia outra execução ativa (`index.lock` tem ~6 h). Nenhum commit feito; nenhum arquivo de código alterado. Estado verificado: HEAD `b95dfd2`; trabalho não commitado do usuário em `bot/chat` (`auth.js`, `parse.js`, `allowlist.js`, `pairing_guard.js`, `queue.js` e testes `chat_auth`/`chat_parse`/`chat_allowlist`/`chat_pairing_guard`/`queue`) preservado intacto; `docs/ROADMAP.md` está staged no índice mas não commitado. Bloqueios que impedem qualquer avanço autônomo: (a) git totalmente bloqueado por TRÊS arquivos de lock órfãos em `.git/`: `index.lock` (142061 bytes, 21/11 19:20 UTC), `next-index-11.lock` (142017 bytes, 19:20 UTC) e `HEAD.lock` (0 bytes, 21/11 18:16 UTC); os dois últimos não estavam registrados antes; sem permissão de remoção a rotina não consegue commitar nada; (b) F2.5/F2.6 exigem gate de eval com servidor (pergunta 9 sem resposta); (c) F3 e F4 sobrepõem o trabalho não commitado do usuário em `bot/chat` (pergunta 8 sem resposta), então todo o restante de F0–F4 depende de decisão do usuário. Padrão assumido: nesta situação as próximas execuções apenas confirmam o estado (git status/locks) e encerram sem mexer em nada, e NÃO repetem notificação.
- 22/11/2026 (sexta execução da rotina agendada, ~05:10 UTC): sem outra execução ativa. Nenhum código alterado e nenhum commit. Estado idêntico ao da quinta execução: HEAD `b95dfd2`; os três locks órfãos em `.git/` (`index.lock`, `next-index-11.lock`, `HEAD.lock`) agora têm ~10 h de idade e continuam bloqueando todo git add/commit; trabalho não commitado do usuário em `bot/chat` e testes preservado intacto; `docs/ROADMAP.md` staged. Padrão assumido mantido: sem permissão de remoção a rotina não apaga os locks; F2.5/F2.6 aguardam a pergunta 9, F3/F4 aguardam a pergunta 8. Nenhuma notificação nova (a consolidada de 22/11 continua valendo). Próximas execuções só confirmam o estado e encerram.
- 22/11/2026 (sétima execução da rotina agendada, ~17:10 UTC): sem outra execução ativa. Nenhum código alterado e nenhum commit. Estado idêntico ao da sexta execução: HEAD `b95dfd2`; os três locks (`index.lock`, `next-index-11.lock`, `HEAD.lock`, ~22-23 h de idade, sem processo git na VM) continuam bloqueando git add/commit; observação nova: o `HEAD.lock` (18:16:26 UTC) coincide com o horário do commit `b95dfd2` feito pela própria rotina na VM, onde remoção de arquivos está desativada, então os locks são muito provavelmente resíduo dos commits da rotina (não de git do Windows). A rotina não pediu permissão de remoção em execução sem acompanhamento. Trabalho do usuário em `bot/chat` preservado; perguntas 8, 9, 10 e 11 seguem em aberto. Nenhuma notificação nova (a consolidada de 22/11 continua valendo).
- 22/11/2026 (~18:10 UTC): Execução agendada: nada executado. Motivos: (1) .git/index.lock (de 21/11 19:20) continua bloqueando add/commit e a remoção não foi pedida porque (2) há trabalho não commitado em bot/chat (allowlist.js, pairing_guard.js, queue.js, auth.js, parse.js e testes correspondentes = F3/F4 parcial) que se sobrepõe às tarefas restantes de F0–F4; subagentes que alterassem esses arquivos arriscariam sobrescrever trabalho do usuário (pergunta 8 sem resposta); (3) F2.5/F2.6 mexem no planner e exigem gate de eval, não autorizado (pergunta 9). docs/NOTIFY.md e .ntfy-topic não existem, então o ntfy não foi usado; aviso feito por notificação push. Estado: F0 e F1 concluídas; F2 4/6; F3 0/6 e F4 0/5 marcadas no ROADMAP. Para destravar: responder às perguntas 8, 9 e 11 (commitar/descartar o trabalho de bot/chat e remover os locks órfãos).
- 22/11/2026 (oitava execução, ~20:10 UTC): execução agendada sem ação de código. Estado idêntico à anterior: .git/index.lock, next-index-11.lock e HEAD.lock órfãos (25–26 h, nenhum git ativo na VM) impedem commits; trabalho do usuário não commitado em bot/chat (F1 pendências, F3, F4) e docs/GRAPH.md; npm test no working tree: 489/489 passando; F2.5/F2.6 dependem do gate de eval (pergunta 9). Nada commitado, nenhum arquivo removido, nenhuma notificação nova (assuntos já avisados; perguntas 8, 9 e 11 seguem em aberto).
- 23/11/2026 (execução agendada das 15:12 UTC): rotina encerrada sem executar tarefas. Motivos: (a) git bloqueado: `.git/index.lock` continua presente (144941 bytes, de 23/11 02:26 UTC, criado ~1 min após o commit `f63c5f9`; não é recente, mas não foi comprovado órfão, e a regra proíbe removê-lo sem permissão) e `.git/next-index-11.lock` (de 21/11 19:20 UTC) também permanece; `.git/HEAD.lock` não existe mais. (b) Há trabalho do usuário não commitado/staged em `bot/chat` (`understood.js` staged; `auth.js`, `parse.js`, `allowlist.js`, `pairing_guard.js`, `queue.js` e testes correspondentes), que cobre pendências de F1, F2.5, F3 e F4; delegar essas tarefas a subagentes causaria conflito. (c) Docs desatualizados: o HEAD real é `f63c5f9` (7 commits do usuário em 22/11 após `b95dfd2`: `docs(research)` e `perf(physicsfix)`), não `b95dfd2`. (d) `docs/NOTIFY.md` e `.ntfy-topic` não existem, então o aviso foi enviado só por notificação push da rotina. (e) F2.5 no `ROADMAP` (staged) diz que a frase "entendi X, mas por enquanto só consigo coletar diamante" não existe no código, mas `bot/chat/understood.js` (staged) já a implementa. (f) `.probe_w`, `.wtest` e `docs/.wtest` são arquivos vazios de teste de escrita da rotina; podem ser apagados à mão. Nenhum commit feito; `npm test` não foi reexecutado.
- 24/11/2026 (execução agendada, ~05:15 UTC): sem mudanças de código. `.git/index.lock` e `.git/next-index-11.lock` continuam presentes e bloqueiam commits; não foram removidos (sem permissão de remoção). Trabalho do usuário em `bot/chat` e testes intocado. `npm test` 489/489 verde (relatado nesta execução). F2.5/F2.6/F3/F4 aguardam o usuário: commit do trabalho pendente, remoção dos locks e respostas às perguntas em aberto 8 a 12. Nenhuma notificação enviada nesta execução.

## Pendente (2026-11-20)
- Teste de viabilidade do horizon-rust para triagem rapida de evals: (1) Mineflayer conecta? (2) geracao de diamante igual ao vanilla? (3) poucos slots iguais ao Paper? Rodar so depois do A/B noToolFix (nada de java em paralelo). Paper continua baseline; todo vencedor e confirmado no Paper. Ver docs/research/horizon-server.md.

## A/B noToolFix dev 100-123 (21/11/2026)
- Arm B: `ARM=noToolFix=1 node eval.js 100 123 12 60 1` (commit 3a4a1d3). Arm A: commit 3a4a1d3, sem arm. Pares: 23 slots (111 sem A).
- Sucesso (depositou >0): A 17/23 (74%), B 16/23 (70%). Discordantes: 4 só A, 3 só B.
- Mortes: A 17 (13 slots), B 37 (18 slots). Stuck: A 8, B 5. Diamantes/h: A 6.4, B 4.3. Depositados: A 126, B 76.
- Só slots com B >30 min (18 pares): sucesso A 78%, B 89%. Mortes A 14, B 32. Diamantes/h A 7.4, B 4.8.
- Veredito: sem ganho claro em sucesso. Mais mortes e menos diamantes/h no B. Não é conclusivo: 23 pares só detectam ~25 pts. Não trocar o padrão.
- 22/11/2026 (nona execução, ~21:10 UTC): execução agendada sem ação de código. Estado idêntico à oitava: `.git/index.lock`, `next-index-11.lock` e `HEAD.lock` continuam presentes e bloqueiam commits; trabalho não commitado do usuário em `bot/chat` preservado; F2.5/F2.6 aguardam a pergunta 9, F3/F4 aguardam a pergunta 8. Nada commitado, nada removido, nenhuma notificação nova (já avisado em 22/11).
- 22/11/2026 (décima execução, ~22:10 UTC): execução agendada sem ação de código. Estado idêntico à nona: HEAD `b95dfd2`; `.git/index.lock` (142061 bytes), `next-index-11.lock` e `HEAD.lock` de 21/11 (~27 h, sem processo git na VM) continuam bloqueando add/commit; o shell da VM monta o projeto em `$HOME/mnt/minecraft-agent` (não em `mnt/Mancato/Documents/Github/...`); trabalho não commitado em `bot/chat` (F1 pendências, F3 parcial, F4 parcial) preservado; F2.5/F2.6 aguardam a pergunta 9, F3/F4 aguardam a pergunta 8, locks aguardam a pergunta 11. Nada commitado, nada removido, nenhuma notificação nova (já avisado em 22/11).
- 23/11/2026 (décima primeira execução, ~00:10 UTC): execução agendada sem ação de código. Estado idêntico à décima: HEAD `b95dfd2`; `.git/index.lock`, `next-index-11.lock` e `HEAD.lock` de 21/11 (~29 h, sem processo git na VM) continuam bloqueando add/commit; trabalho não commitado do usuário em `bot/chat` preservado; F2.5/F2.6 aguardam a pergunta 9, F3/F4 aguardam a pergunta 8, locks aguardam a pergunta 11. Nada commitado, nada removido, nenhuma notificação nova (já avisado em 22/11). Este registro ficou sem commit por causa dos locks.
- 23/11/2026 (oitava execução da rotina agendada, ~19:10 UTC): sem outra execução ativa (`index.lock` tem ~17 h). Nenhum código alterado e nenhum commit. Estado verificado: HEAD agora `f63c5f9` (commits do usuário DanielGodriNeto em 22/11, ex.: perf(physicsfix)); `.git/index.lock` (144941 bytes, 23/11 02:26 UTC) e `.git/next-index-11.lock` (142017 bytes, 21/11 19:20 UTC) continuam presentes e bloqueiam git add/commit pela VM; o `HEAD.lock` sumiu (alguém o removeu), o que indica que o usuário está ativo no Windows, então não há prova de que os locks restantes sejam órfãos e a rotina não os removeu nem pediu permissão. Trabalho não commitado do usuário preservado intacto: bot/chat (`auth.js`, `parse.js`, `allowlist.js`, `pairing_guard.js`, `queue.js`, e novo `understood.js` staged), testes correspondentes (incluindo `tests/understood.test.js` staged), `docs/ROADMAP.md` staged, além de `.gitignore`, `docs/GRAPH.md`, `docs/night-log.md`, `docs/night-queue.md` e `server/ops.json` modificados. Observação: esta execução criou por engano um arquivo vazio de teste de escrita `.probe_w` na raiz do repositório que não pôde ser removido (remoção desativada); é lixo inofensivo, o usuário pode apagar (`del .probe_w`; junto com `.wtest` e `docs/.wtest`, resíduos de testes de escrita anteriores). Bloqueios inalterados: F2.5/F2.6 aguardam a pergunta 9; F3/F4 se sobrepõem ao trabalho não commitado do usuário em bot/chat (pergunta 8); locks (pergunta 11). Padrão assumido mantido: nenhuma tarefa disparada; nenhuma notificação nova (a consolidada de 22/11 continua valendo; `docs/NOTIFY.md` e `.ntfy-topic` não existem). Para destravar: o usuário commita ou descarta o trabalho de bot/chat e remove os locks `.git/index.lock` e `.git/next-index-11.lock` (ou concede permissão de remoção).
- 23/11/2026 (execução agendada ~22:10 UTC): rotina encerrada sem executar tarefas, mesmo bloqueio da execução das 15:12 UTC. .git/index.lock (mtime 23/11 02:26 UTC, ~20 h de idade, sem processo git visível, portanto órfão provável) e .git/next-index-11.lock (21/11 19:20) continuam impedindo git add/commit. O trabalho não commitado em bot/chat (auth, parse, allowlist, queue, pairing_guard, understood e testes) é do usuário e cobre F2.5, F3 e F4; despachar subagentes para essas tarefas colidiria com ele. Nenhuma notificação nova (aviso já enviado na execução anterior, regra de uma por assunto). Para destravar: apagar os dois locks à mão ou conceder permissão de remoção, e responder às perguntas 8, 9 e 10 de "Perguntas em aberto". Observação: as entradas de 22/11 e 23/11 por volta das linhas 150-153 estão soltas dentro da seção "A/B noToolFix", fora do Histórico de sessões; vale reorganizar quando o usuário liberar o git.
- 24/11/2026 (~03h UTC, execução agendada): sem ação de código, mesmos bloqueios de 22–23/11. (a) `.git/index.lock` (23/11 02:26) e `.git/next-index-11.lock` (21/11 19:20) continuam presentes, com mais de 24 h; HEAD.lock ausente; não removi (regra: só com permissão do usuário; não dá para provar a partir da VM que nenhum git do Windows os usa). (b) Working tree com trabalho não commitado do usuário em bot/chat (allowlist, queue, pairing_guard, understood, auth, parse) e testes, que corresponde a F1 pendências, F3 e F4; as próximas tarefas de F0–F4 escolhidas pelo ROADMAP colidiriam com esses arquivos, então nenhum subagente de implementação foi disparado. (c) F2.5/F2.6 dependem de gate de eval com servidor (pergunta 9). Sem novo aviso push (já enviado em 22/11 sobre locks e perguntas 8, 9, 11, 12; não repetir). Desbloqueio depende das respostas às perguntas 8, 11 e 12. Esta entrada ficou sem commit porque o index.lock impede git add/commit.
