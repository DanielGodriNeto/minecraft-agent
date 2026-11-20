# Minecraft diamond bot

Mineflayer bot that mines and deposits diamonds. Read `docs/BOT_BEHAVIOR.md` first (what the bot values and why), then `PLAN.md`.

## Commands (run from `bot/`)
- `npm test` - unit tests, safe any time (no server).
- `npm run test:live` - flat-world skill tests; starts a server, never run while an eval is running.
- `node eval.js <firstSlot> <lastSlot> <bots> <minutes> [instances]` - eval on slots from `slots.json` (0-99 held-out gate, run once; 100-199 dev; 200-599 train). 12 bots per server max; instances = parallel servers (max 4). On this 32 GB box use `MC_HEAP_GB=3 node eval.js ... 3` (3 instances validated; 4 left only 1.7 GB free).
- Restore `server/diamonds.properties` after any server run: `git checkout -- server/diamonds.properties`.

## Workflow
- "build and review" -> use the `build-review` skill (`.claude/skills/build-review/SKILL.md`): builders implement test-first, independent reviewers score and give ranked feedback, loop until they pass.
- The main session delegates work to sub-agents (sonnet for code, haiku for log scanning) and stays lean.
- One change per commit and per eval round; put behaviour changes behind a param/env switch for A/B. Success is measured on paired slots; 24 runs alone cannot show a change smaller than ~25 points.
- Commits are local only, Conventional Commits, no AI attribution.
- Investigations: when asked for feedback, research or a better approach for an algorithm that is not working, follow the global `big-task-workflow` first: research alternatives (researcher agents, paraphrased queries), plan, have a fresh critic check the plan, and return a scored report before changing code. This takes precedence over the execute-and-measure loop.

## Como trabalhar neste projeto (regras do usuário)

- Multitasking sempre com subagentes: tarefas independentes rodam em paralelo; cada subagente recebe contexto completo e uma lista explícita dos arquivos que pode alterar, para não haver colisão.
- Papéis: o Claude principal (orquestrador) cuida da memória de longo prazo, coordena, decide o escopo e conversa com o usuário. Subagentes Haiku fazem o trabalho de curto prazo (ler, pesquisar, escrever, testar). O orquestrador não faz o trabalho braçal.
- Dúvidas: nunca travar esperando. Tomar o padrão mais razoável, registrar como "padrão assumido" em `docs/MEMORY.md` e mandar mensagem ao usuário com a pergunta.
- Commits: pequenos e frequentes, um assunto por commit, mensagem no estilo Conventional Commits, SEM linhas de atribuição ou Co-Authored-By de IA (segue a regra original deste projeto, "no AI attribution", da seção Workflow acima).
  Dar `git add` só nos próprios arquivos (nunca `git add .` ou `-A`). Push apenas se o usuário pedir.
- Grafo: depois de qualquer mudança estrutural (arquivo novo, módulo movido, função/skill nova, novo comando), rodar o script de atualização de `docs/GRAPH.md` (se o script ainda não existir, atualizar o grafo à mão) e commitar junto.
- Memória: ao fim de cada sessão ou marco, atualizar `docs/MEMORY.md` (fatos, decisões, perguntas em aberto) e commitar.
- Segurança: ordens só de UUIDs autorizados; whisper como canal preferido; nada de tokens nem caches de login no git; servidor real só com permissão escrita do dono e conta Microsoft secundária.
- No início de cada sessão, ler `docs/MEMORY.md`, `docs/ROADMAP.md` e `docs/GRAPH.md`.
