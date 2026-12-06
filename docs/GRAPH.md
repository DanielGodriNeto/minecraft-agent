# Grafo do programa

Mapa de navegacao do bot: quem chama quem, por onde passa um comando do chat, como funciona a avaliacao A/B e onde mexer para cada tarefa comum.

## (a) Como usar e atualizar

- Atualizar o bloco automatico: `node scripts/update-graph.js` (rodar a partir da raiz do repositorio; sem dependencias externas; roda em segundos).
- Rodar duas vezes nao muda nada: a segunda execucao imprime "ja esta atualizado".
- Atualize sempre que a estrutura mudar (arquivo novo, modulo movido, funcao exportada nova, skill nova, comando novo) e commite o `docs/GRAPH.md` junto com a mudanca, como manda o `CLAUDE.md`.
- O script so reescreve o trecho entre os marcadores AUTO-GRAPH:START e AUTO-GRAPH:END (comentarios HTML). O resto do arquivo (secoes manuais) fica como esta; se mudar um fluxo de verdade, atualize as secoes (c) e (d) a mao.
- O que o script faz: varre os `.js` do projeto (ignora `node_modules`, `.git`, `.venv`, `server/`, `logs/`, `graphify-out/`, `.claude/`), extrai `require`/`import` relativos, exports (`module.exports`, `export`) e as skills do objeto `SKILLS`. Responsabilidade vem de uma tabela de texto dentro do script; arquivo sem entrada usa o primeiro comentario do topo.

## (b) Grafo gerado

<!-- AUTO-GRAPH:START -->
Gerado por `node scripts/update-graph.js` (76 arquivos .js, 98 dependencias internas). Nao edite este bloco: ele e sobrescrito.

### Dependencias entre modulos

```mermaid
graph LR
  subgraph G_analysis_measure["analysis/measure"]
    N_analysis_measure_armor_deaths_js["armor_deaths.js"]
    N_analysis_measure_common_js["common.js"]
    N_analysis_measure_cover_js["cover.js"]
    N_analysis_measure_deaths_js["deaths.js"]
    N_analysis_measure_earlyseal_stuck_js["earlyseal_stuck.js"]
    N_analysis_measure_earlyseal_telemetry_js["earlyseal_telemetry.js"]
    N_analysis_measure_funnel_extract_js["funnel_extract.js"]
    N_analysis_measure_gift_common_js["gift_common.js"]
    N_analysis_measure_oracle_js["oracle.js"]
    N_analysis_measure_reanalysis_js["reanalysis.js"]
    N_analysis_measure_runs_js["runs.js"]
    N_analysis_measure_runs_json["runs.json"]
    N_analysis_measure_shelter_cost_js["shelter_cost.js"]
    N_analysis_measure_sparepick_paired_js["sparepick_paired.js"]
    N_analysis_measure_stats_js["stats.js"]
    N_analysis_measure_stats2_js["stats2.js"]
    N_analysis_measure_stuck_armor_js["stuck_armor.js"]
  end
  subgraph G_analysis_sim["analysis/sim"]
    N_analysis_sim_tunnels_js["tunnels.js"]
  end
  subgraph G_bot["bot"]
    N_bot_agent_js["agent.js"]
    N_bot_bench_js["bench.js"]
    N_bot_bot_js["bot.js"]
    N_bot_commands_js["commands.js"]
    N_bot_eval_js["eval.js"]
    N_bot_gift_js["gift.js"]
    N_bot_items_js["items.js"]
    N_bot_longrun_js["longrun.js"]
    N_bot_metrics_js["metrics.js"]
    N_bot_physicsfix_js["physicsfix.js"]
    N_bot_planner_js["planner.js"]
    N_bot_pregen_js["pregen.js"]
    N_bot_scenario_js["scenario.js"]
    N_bot_server_js["server.js"]
    N_bot_skills_js["skills.js"]
    N_bot_slots_json["slots.json"]
    N_bot_telemetry_js["telemetry.js"]
    N_bot_worker_js["worker.js"]
  end
  subgraph G_bot_chat["bot/chat"]
    N_bot_chat_auth_js["auth.js"]
    N_bot_chat_normalize_js["normalize.js"]
    N_bot_chat_parse_js["parse.js"]
    N_bot_chat_verbs_json["verbs.json"]
  end
  subgraph G_bot_goals["bot/goals"]
    N_bot_goals_expand_js["expand.js"]
    N_bot_goals_goals_json["goals.json"]
  end
  subgraph G_bot_tools["bot/tools"]
    N_bot_tools_ab_summary_js["ab-summary.js"]
    N_bot_tools_trace_summary_js["trace-summary.js"]
  end
  subgraph G_tests["tests"]
    N_tests_agent_test_js["agent.test.js"]
    N_tests_chat_auth_test_js["chat_auth.test.js"]
    N_tests_chat_commands_test_js["chat_commands.test.js"]
    N_tests_chat_dispatch_test_js["chat_dispatch.test.js"]
    N_tests_chat_parse_test_js["chat_parse.test.js"]
    N_tests_combat_test_js["combat.test.js"]
    N_tests_commands_test_js["commands.test.js"]
    N_tests_enchants_test_js["enchants.test.js"]
    N_tests_gift_test_js["gift.test.js"]
    N_tests_goals_expand_test_js["goals_expand.test.js"]
    N_tests_harness_js["harness.js"]
    N_tests_items_chat_test_js["items_chat.test.js"]
    N_tests_longrun_test_js["longrun.test.js"]
    N_tests_metrics_test_js["metrics.test.js"]
    N_tests_physics_test_js["physics.test.js"]
    N_tests_planner_test_js["planner.test.js"]
    N_tests_pregen_test_js["pregen.test.js"]
    N_tests_scenario_test_js["scenario.test.js"]
    N_tests_shaft_test_js["shaft.test.js"]
    N_tests_skill_log_test_js["skill_log.test.js"]
    N_tests_skills_test_js["skills.test.js"]
    N_tests_skills_units_test_js["skills_units.test.js"]
    N_tests_telemetry_test_js["telemetry.test.js"]
  end
  N_analysis_measure_armor_deaths_js --> N_analysis_measure_gift_common_js
  N_analysis_measure_cover_js --> N_analysis_measure_common_js
  N_analysis_measure_deaths_js --> N_analysis_measure_common_js
  N_analysis_measure_earlyseal_stuck_js --> N_analysis_measure_common_js
  N_analysis_measure_earlyseal_stuck_js --> N_analysis_measure_gift_common_js
  N_analysis_measure_earlyseal_telemetry_js --> N_analysis_measure_common_js
  N_analysis_measure_earlyseal_telemetry_js --> N_analysis_measure_gift_common_js
  N_analysis_measure_funnel_extract_js --> N_analysis_measure_common_js
  N_analysis_measure_gift_common_js --> N_analysis_measure_common_js
  N_analysis_measure_oracle_js --> N_bot_slots_json
  N_analysis_measure_reanalysis_js --> N_analysis_measure_common_js
  N_analysis_measure_runs_js --> N_analysis_measure_common_js
  N_analysis_measure_shelter_cost_js --> N_analysis_measure_common_js
  N_analysis_measure_shelter_cost_js --> N_analysis_measure_gift_common_js
  N_analysis_measure_sparepick_paired_js --> N_analysis_measure_common_js
  N_analysis_measure_sparepick_paired_js --> N_analysis_measure_gift_common_js
  N_analysis_measure_stats_js --> N_analysis_measure_common_js
  N_analysis_measure_stats_js --> N_analysis_measure_runs_json
  N_analysis_measure_stats2_js --> N_analysis_measure_common_js
  N_analysis_measure_stats2_js --> N_analysis_measure_runs_json
  N_analysis_measure_stuck_armor_js --> N_analysis_measure_gift_common_js
  N_analysis_sim_tunnels_js --> N_analysis_measure_oracle_js
  N_analysis_sim_tunnels_js --> N_bot_slots_json
  N_bot_agent_js --> N_bot_longrun_js
  N_bot_agent_js --> N_bot_planner_js
  N_bot_agent_js --> N_bot_skills_js
  N_bot_agent_js --> N_bot_telemetry_js
  N_bot_bench_js --> N_bot_eval_js
  N_bot_bot_js --> N_bot_agent_js
  N_bot_bot_js --> N_bot_chat_auth_js
  N_bot_bot_js --> N_bot_chat_parse_js
  N_bot_bot_js --> N_bot_commands_js
  N_bot_bot_js --> N_bot_items_js
  N_bot_bot_js --> N_bot_physicsfix_js
  N_bot_bot_js --> N_bot_skills_js
  N_bot_chat_parse_js --> N_bot_chat_normalize_js
  N_bot_chat_parse_js --> N_bot_chat_verbs_json
  N_bot_chat_parse_js --> N_bot_goals_goals_json
  N_bot_eval_js --> N_bot_agent_js
  N_bot_eval_js --> N_bot_bot_js
  N_bot_eval_js --> N_bot_gift_js
  N_bot_eval_js --> N_bot_longrun_js
  N_bot_eval_js --> N_bot_metrics_js
  N_bot_eval_js --> N_bot_scenario_js
  N_bot_eval_js --> N_bot_server_js
  N_bot_eval_js --> N_bot_worker_js
  N_bot_gift_js --> N_bot_longrun_js
  N_bot_goals_expand_js --> N_bot_goals_goals_json
  N_bot_items_js --> N_bot_goals_goals_json
  N_bot_items_js --> N_bot_planner_js
  N_bot_skills_js --> N_bot_telemetry_js
  N_bot_telemetry_js --> N_bot_physicsfix_js
  N_bot_worker_js --> N_bot_eval_js
  N_tests_agent_test_js --> N_bot_agent_js
  N_tests_agent_test_js --> N_bot_planner_js
  N_tests_chat_auth_test_js --> N_bot_chat_auth_js
  N_tests_chat_commands_test_js --> N_bot_bot_js
  N_tests_chat_commands_test_js --> N_bot_chat_auth_js
  N_tests_chat_commands_test_js --> N_bot_chat_normalize_js
  N_tests_chat_dispatch_test_js --> N_bot_bot_js
  N_tests_chat_dispatch_test_js --> N_bot_chat_auth_js
  N_tests_chat_parse_test_js --> N_bot_chat_parse_js
  N_tests_combat_test_js --> N_bot_agent_js
  N_tests_combat_test_js --> N_bot_planner_js
  N_tests_combat_test_js --> N_bot_skills_js
  N_tests_combat_test_js --> N_tests_harness_js
  N_tests_commands_test_js --> N_bot_commands_js
  N_tests_enchants_test_js --> N_bot_physicsfix_js
  N_tests_gift_test_js --> N_bot_eval_js
  N_tests_gift_test_js --> N_bot_gift_js
  N_tests_goals_expand_test_js --> N_bot_goals_expand_js
  N_tests_goals_expand_test_js --> N_bot_goals_goals_json
  N_tests_items_chat_test_js --> N_bot_chat_parse_js
  N_tests_items_chat_test_js --> N_bot_items_js
  N_tests_items_chat_test_js --> N_bot_planner_js
  N_tests_longrun_test_js --> N_bot_agent_js
  N_tests_longrun_test_js --> N_bot_longrun_js
  N_tests_longrun_test_js --> N_bot_metrics_js
  N_tests_longrun_test_js --> N_bot_planner_js
  N_tests_metrics_test_js --> N_bot_metrics_js
  N_tests_physics_test_js --> N_bot_physicsfix_js
  N_tests_planner_test_js --> N_bot_agent_js
  N_tests_planner_test_js --> N_bot_planner_js
  N_tests_planner_test_js --> N_bot_skills_js
  N_tests_pregen_test_js --> N_bot_pregen_js
  N_tests_scenario_test_js --> N_analysis_measure_oracle_js
  N_tests_scenario_test_js --> N_bot_scenario_js
  N_tests_shaft_test_js --> N_bot_skills_js
  N_tests_shaft_test_js --> N_tests_harness_js
  N_tests_skill_log_test_js --> N_bot_skills_js
  N_tests_skills_test_js --> N_bot_skills_js
  N_tests_skills_test_js --> N_tests_harness_js
  N_tests_skills_units_test_js --> N_bot_skills_js
  N_tests_telemetry_test_js --> N_bot_agent_js
  N_tests_telemetry_test_js --> N_bot_longrun_js
  N_tests_telemetry_test_js --> N_bot_planner_js
  N_tests_telemetry_test_js --> N_bot_skills_js
  N_tests_telemetry_test_js --> N_bot_telemetry_js
```

### Arquivos

| Arquivo | Responsabilidade | Exports principais | Linhas |
|---|---|---|---:|
| `analysis/build.js` | Usage: node analysis/build.js  -> writes analysis/out/*  (runs with a TRACELOG trace only) | - | 114 |
| `analysis/measure/ab_arms.js` | Paired comparison of eval arms against a control arm. node ab_arms.js <control-arm> <log>...   (rows: lines co | - | 23 |
| `analysis/measure/armor_deaths.js` | Q A: gift=armor vs gift=base, same 24 slots. Damage events/hit size by attacker, time to first death. Run from | - | 44 |
| `analysis/measure/common.js` | - | LOGS, band, eachLine, evalRows, files, fs, path, q | 11 |
| `analysis/measure/cover.js` | - | - | 13 |
| `analysis/measure/deaths.js` | - | - | 35 |
| `analysis/measure/earlyseal_paired.js` | Paired analysis of the earlySeal A/B (arm earlySeal=0 vs earlySeal=1, slots 100-123 by default; SLOT_MIN and S | - | 43 |
| `analysis/measure/earlyseal_stuck.js` | earlySeal A/B: why do runs end `stuck`? Run from the repo root: node analysis/measure/earlyseal_stuck.js [--al | - | 101 |
| `analysis/measure/earlyseal_telemetry.js` | earlySeal A/B telemetry (arms earlySeal=0/1, slots 100-123). Run from the repo root: node analysis/measure/ear | - | 68 |
| `analysis/measure/funnel_extract.js` | Per-run funnel milestones from logs/skills-*.jsonl joined with eval.jsonl -> funnel_runs.json | - | 44 |
| `analysis/measure/funnel_stats.js` | Stats on funnel_runs.json (from funnel_extract.js): funnel, phase time, endings, sensitivity, correlations, sl | - | 152 |
| `analysis/measure/gift_common.js` | Shared loader for the step-0 gift analyses. Run scripts from the repo root. | ARMS, cat, giftRows, hits, median, quant, skillsByRun, t0 | 42 |
| `analysis/measure/gift_paired.js` | Paired analysis of the gift ablation: per-slot diamonds banked, each arm vs base. Run from the repo root. | - | 38 |
| `analysis/measure/oracle.js` | Oracle: diamond ore positions inside a box, read straight from the pristine world's region files (no server). | aroundSpot, diamondsIn | 84 |
| `analysis/measure/reanalysis.js` | Offline re-analysis of every paired A/B in logs/eval.jsonl. Run from repo root: node analysis/measure/reanalys | - | 120 |
| `analysis/measure/runs.js` | Per-run extraction from skills-*.jsonl + eval.jsonl -> runs.json (cache for stats.js) | - | 38 |
| `analysis/measure/scenario_arms.js` | Paired scenario comparison. node scenario_arms.js <control-arm> <log>...   (rows with a "scenario" field, pair | - | 38 |
| `analysis/measure/shelter_cost.js` | Q C (time cost of shelter, gift runs) and Q D (shelter death rate by start health, with/without a nearby-hosti | - | 59 |
| `analysis/measure/sparepick_paired.js` | Paired analysis of the SPAREPICK A/B (arms SPAREPICK=0 vs SPAREPICK=1, slots 100-123 by default; SLOT_MIN and  | - | 72 |
| `analysis/measure/stats.js` | - | - | 48 |
| `analysis/measure/stats2.js` | - | - | 31 |
| `analysis/measure/stuck_armor.js` | Q B: what the bot did before ending `stuck`. Last K skill calls per stuck run, armor vs base (and other arms f | - | 38 |
| `analysis/sim/tunnels.js` | Offline tunnel model on the real world's diamonds (no server). Parallel 1x2 tunnels along x at height y (cells | - | 28 |
| `bot/agent.js` | Loop do objetivo (runObjective): observa, pede acao ao planner, executa skill, recupera falhas | afterSkill, chargeLinger, createStuckTracker, effectiveSurface, escalate, finish, forceEscape, handleDeath (+16) | 620 |
| `bot/bench.js` | Benchmark de contagem de bots (logs/bench.jsonl) | cpuPercent, evaluate, median, parseCounts, parseTps, recommend | 123 |
| `bot/bot.js` | Entrada do bot: liga o mineflayer e despacha comandos do dono | chatV2Auth, createBot, resolveCommand | 156 |
| `bot/chat/auth.js` | Pareamento do dono por whisper e lista de donos (nao ligado ao bot.js) | createAuth, isOfflineUuid, offlineUuid | 137 |
| `bot/chat/normalize.js` | Lowercase and strip accents (NFD, drop combining marks). | normalize | 4 |
| `bot/chat/parse.js` | Parser de chat em linguagem natural e rate limiter (nao ligado ao bot.js) | createRateLimiter, editDistance, parseChat | 136 |
| `bot/commands.js` | Parser dos comandos do chat do jogo e checagem de dono por UUID | MAX_COUNT, isOverCapGet, isOwner, parseCommand | 45 |
| `bot/eval.js` | Harness A/B: roda bots nos slots e grava logs/eval.jsonl | MAX_BOTS, SLOTS, assertSpawnSet, assignArms, chunk, clearStandCommand, distribute, giftOf (+17) | 385 |
| `bot/gift.js` | Presentes e equipamento iniciais para o harness de avaliacao (PRESETS) | PRESETS, equipGift, giveCommands, wornPoints | 47 |
| `bot/goals/expand.js` | Expande metas de goals.json (usado por chat/parse.js) | ExpandError, expand | 158 |
| `bot/items.js` | Chat items (F2): the goals the owner may ask for by chat, with the minimum tool each needs. | CHAT_ITEMS, canRun, isChatItem, itemGoal | 21 |
| `bot/longrun.js` | Estado de execucao longa: travamentos, mortes, armadura e snapshot de equipamento | DEATH_LIMIT, DEATH_WINDOW_MIN, GEAR_INTERVAL_MIN, HOP_BLOCKS, MAX_ESCALATIONS, PROGRESS_MOVE, SURFACE_BLOCKS, armorPoints (+6) | 82 |
| `bot/metrics.js` | Sumario estatistico (summarize, bootstrapCI, mulberry32) | bootstrapCI, isInvalid, mulberry32, summarize | 53 |
| `bot/physicsfix.js` | Correcoes de fisica/hitbox e patch de encantos do mineflayer | keepHitboxOutOfBlocks, normalizeEnchants, nudgeOffEdges, patchItemEnchants | 45 |
| `bot/planner.js` | Politica de decisao (nextAction) e parametros; SOURCES e GROUPS definem os blocos-alvo | ASCENT_MARGIN_MS, DEFAULT_PARAMS, EARLY_SEAL_WINDOW_MS, FIGHT_HEALTH, GROUPS, MAX_ASCENT_DELAY_MS, MAX_DIG_FAILS, MAX_FIGHT_FAILS (+9) | 645 |
| `bot/pregen.js` | Gera a espiral de chunks para pre-geracao do mundo | spiral | 106 |
| `bot/scenario.js` | Cenarios fixos (SCENARIOS) aplicados aos bots no eval | DEEP_Y, SCENARIOS, applyScenario, isScenario, oracleModule, scenarioCommands, trackScenario | 64 |
| `bot/server.js` | Servidor Paper de teste: start, snapshot/restore do mundo, disco e RAM | PRISTINE, WORLD, assertDiskSpace, checkDiskFor, freeBytes, instanceSpec, maxInstances, pristineSize (+5) | 152 |
| `bot/skills.js` | Skills de baixo nivel e o registro SKILLS | FIGHT_MIN_HEALTH, FIGHT_RANGE, Fail, MAX_TUNNEL_OUTS, SHELTER_MIN, SHELTER_WAITS, SKILLS, arrived (+52) | 1751 |
| `bot/telemetry.js` | Campos de telemetria, leitura de itens e encantos | RECENT_MAX, SEAL_FAILS_MAX, damageFields, isPickaxe, itemInfo, lostPicks, noteSealFail, occupant (+6) | 67 |
| `bot/tools/ab-summary.js` | usage: node tools/ab-summary.js <firstSlot> <lastSlot> <armKey>   e.g. 296 343 watchdog | - | 26 |
| `bot/tools/trace-summary.js` | Usage: node tools/trace-summary.js [logs dir]  (from bot/) | summarize | 36 |
| `bot/worker.js` | Processos filhos e medidor de TPS usados pelo eval | SPAWN_MS, botsPerProc, groupBots, reportRow, runInProcs, serverProxy, startMeter | 181 |
| `scripts/smoke_chat_v2.js` | Live smoke test of CHAT_V2 on a LOCAL flat server only (127.0.0.1:25565, online-mode=false, whitelist). | - | 198 |
| `scripts/update-graph.js` | Regenera o bloco AUTO-GRAPH de docs/GRAPH.md: grafo de modulos, tabela de arquivos e skills. | - | 200 |
| `tests/agent.test.js` | - | - | 614 |
| `tests/bench.test.js` | - | - | 54 |
| `tests/chat_auth.test.js` | - | - | 200 |
| `tests/chat_commands.test.js` | - | - | 107 |
| `tests/chat_dispatch.test.js` | - | - | 60 |
| `tests/chat_parse.test.js` | - | - | 123 |
| `tests/combat.test.js` | Observational live test (needs the flat-world dev server): can the existing shelter/fight skills handle an adj | - | 332 |
| `tests/commands.test.js` | - | - | 51 |
| `tests/enchants.test.js` | - | - | 23 |
| `tests/eval.test.js` | - | - | 332 |
| `tests/gift.test.js` | - | - | 49 |
| `tests/goals_expand.test.js` | - | - | 149 |
| `tests/harness.js` | Live-server test harness. Needs the dev server on 127.0.0.1:25565 with Owner opped (server/ops.json). | CENTER, connect | 95 |
| `tests/items_chat.test.js` | - | - | 58 |
| `tests/longrun.test.js` | - | - | 249 |
| `tests/metrics.test.js` | - | - | 42 |
| `tests/phase0_gate.test.js` | Run from bot/ (npm run gate). Requires server running on 127.0.0.1:25565. | - | 64 |
| `tests/phase2.test.js` | Live: needs server/snapshots/diamonds-pristine and NO server running (the test owns it). | - | 67 |
| `tests/physics.test.js` | - | - | 16 |
| `tests/planner.test.js` | - | - | 964 |
| `tests/pregen.test.js` | - | - | 14 |
| `tests/scenario.test.js` | - | - | 27 |
| `tests/shaft.test.js` | Live shaft-descent tests (needs the dev server). Reports seconds per block for shaft vs stairs. | - | 97 |
| `tests/skill_log.test.js` | - | - | 63 |
| `tests/skills.test.js` | Live-server skill tests (npm run test:live). Needs the dev server running. | - | 115 |
| `tests/skills_units.test.js` | - | - | 1439 |
| `tests/snapshot.test.js` | Live: needs server/snapshots/diamonds-pristine and NO server running (the test owns it). | - | 43 |
| `tests/telemetry.test.js` | - | - | 240 |

### Skills registradas (`bot/skills.js`, objeto SKILLS)

`explore`, `approach`, `mine`, `dig_down`, `go_up`, `recover`, `craft`, `smelt`, `equip`, `eat`, `flee`, `shelter`, `fight`, `hunt`, `deposit`, `toss`, `return_home`
<!-- AUTO-GRAPH:END -->

## (c) Fluxo de execucao: chat do jogo ate o objetivo

Caminho real do runtime (`bot/bot.js`), no modo padrao (sem `CHAT_V2=1`). Comandos aceitos hoje: `!get diamond N|max`, `!store [x y z]`, `!status`, `!come`, `!stop`. Com `CHAT_V2=1`, o chat tambem aceita ordens em PT/EN pelo parser de `bot/chat/parse.js` (ver secao g); a partir de `resolveCommand` o fluxo e o mesmo (`handleCommand`, `startObjective`).

```mermaid
flowchart TD
  chat["Chat do jogo: evento chat em bot/bot.js"] --> own{"isOwner: bot/commands.js"}
  own -->|nao| drop1["ignora"]
  own -->|"sim: UUID v4 igual a OWNER_UUID"| parse["parseCommand: bot/commands.js"]
  parse -->|"null: comando invalido"| drop2["ignora"]
  parse -->|"!get diamond max"| start["startObjective: bot/bot.js"]
  parse -->|"!store / !status / !come / !stop"| other["handleCommand: bot/bot.js"]
  start --> run["runObjective: bot/agent.js"]
  run --> plan["nextAction(estado): bot/planner.js"]
  plan -->|"{skill, args}"| exec["runSkill: bot/skills.js (SKILLS)"]
  exec --> skills["explore, approach, mine, dig_down, go_up, recover, craft, smelt, equip, eat, flee, shelter, fight, hunt, deposit, toss, return_home"]
  skills --> state["Estado: inventario do bot e bot.storage (bau definido por !store)"]
  run --> logs["logs/skills-NOME.jsonl (logSkill, uma linha por skill)"]
  run --> done["bot.chat: Objective ended (motivo): deposited N"]
```

Notas:
- No modo padrao, o dono e checado antes do parser. Com servidor online, o UUID precisa bater com `OWNER_UUID`. Nome so vale se `ALLOW_OFFLINE_OWNER=1` (UUID v3, servidor offline).
- `startObjective` chama `stopObjective` antes de começar outro objetivo e espera o anterior terminar (`objectivePromise`).
- O parser de linguagem natural de `bot/chat/parse.js` (com rate limiter) nao entra no modo padrao. Com `CHAT_V2=1`, `resolveCommand` em `bot/bot.js` chama `parseChat` antes de `parseCommand`; `!store` e o `!get` acima do limite continuam vindo de `commands.js` (ver secao g).

## (d) Fluxo de avaliacao A/B

```mermaid
flowchart TD
  slots["bot/slots.json: 0-99 gate (rodar uma vez), 100-199 dev, 200-599 treino"] --> evaljs["node eval.js primeiro ultimo bots minutos [instancias]: bot/eval.js"]
  queue["docs/night-queue.md: linhas [ ] pendente, [~] rodando, [x] feito"] --> night["scripts/night.sh: pega a 1a linha pendente"]
  night --> evaljs
  night --> restore["git checkout dos properties do servidor"]
  evaljs --> srv["startServer / snapshot / restore: bot/server.js"]
  evaljs --> runner["localRunner ou procRunner (bot/worker.js): bots nos slots"]
  runner --> one["runOne: roda o objetivo com a variante ARMS"]
  one --> agent["runObjective: bot/agent.js"]
  one --> skilllog["logs/skills-*.jsonl"]
  one --> evallog["logs/eval.jsonl: uma linha por run"]
  evallog --> ab["bot/tools/ab-summary.js: STATUS e veredito pareado"]
  evallog --> summ["bot/metrics.js: summarize e bootstrapCI"]
  night --> measure["analysis/measure/scenario_arms.js"]
  measure --> nlog["docs/night-log.md: resultado de cada linha da fila"]
  night --> nfile["logs/night/NOME.log: saida do eval"]
```

Notas:
- Slot 0-99 e o gate de holdout: roda uma vez (`CLAUDE.md`). 100-199 e dev; 200-599 treino.
- `MC_HEAP_GB=3 ... 3` e o valor validado para 3 instancias; `night.sh` exporta `MAX_INSTANCES=8`, enquanto o `CLAUDE.md` fala em no maximo 4. Confirmar qual vale.
- `bot/bench.js` grava em `logs/bench.jsonl`, nao em `eval.jsonl`.

## (e) Mapa de pastas

| Pasta | Conteudo |
|---|---|
| `bot/` | Codigo do bot (`bot.js`, `commands.js`, `agent.js`, `planner.js`, `skills.js`), harness (`eval.js`, `worker.js`, `server.js`, `metrics.js`), `chat/`, `goals/`, `tools/`, `slots.json`, `goals/goals.json`, `package.json` (scripts `test`, `gate`, `test:live`) |
| `tests/` | Testes `node --test` (`npm test` roda a maioria sem servidor; `gate` e `test:live` precisam de cuidado) |
| `scripts/` | Shell de experimentos (`night.sh`, `run_ab.sh`, `wait_eval.sh`...) e este `update-graph.js` |
| `server/` | Servidor Paper de teste (mundos `diamonds*`, configs). Nao versionar mundo nem cache |
| `agent/` | Agente Python auxiliar (`requirements.txt`; `.venv` ignorado) |
| `docs/` | Documentacao viva: `BOT_BEHAVIOR.md`, `NIGHT_PLAN.md`, `night-queue.md`, `night-log.md`, `project-map/`, `research/` |
| `logs/` | Saidas de runs: `eval.jsonl`, `skills-*.jsonl`, `night/`, logs `.log`. Nao versionar |
| `analysis/` | Scripts de medicao (`measure/`) e relatorios (`out/`) |
| `.claude/` | Skills e worktrees do Claude Code (ignorado pelo grafo) |
| `graphify-out/` | Grafo gerado por outra ferramenta (ignorado no `.gitignore`) |

## (f) Onde mexer para...

- **Adicionar um comando do chat:** `bot/commands.js` (`parseCommand`, novo `case`) e `bot/bot.js` (`handleCommand`). Teste em `tests/commands.test.js`.
- **Adicionar uma skill:** escrever a funcao em `bot/skills.js` e registrar no objeto `SKILLS` (mesmo arquivo, perto da linha 1677). O planner so a usa se `bot/planner.js` (`nextAction` e as funcoes de passo) a devolver como `{ skill, args }`. Testes em `tests/skills_units.test.js` e `tests/skills.test.js` (live).
- **Adicionar um item coletavel:** a fonte de bloco fica em `SOURCES` de `bot/planner.js` (hoje `log`, `stone`, `raw_iron`, `diamond`) e em `GROUPS` para grupos de blocos. Para o chat aceitar o item no modo padrao, incluir no `ITEMS` de `bot/commands.js` (hoje so `diamond`). Com `CHAT_V2=1`, o item precisa estar em `CHAT_ITEMS` de `bot/items.js`, e so executa se estiver em `EXECUTABLE` (hoje so `diamond`). Teste em `tests/planner.test.js`.
- **Mudar autorizacao e whitelist do dono:** `isOwner` e `parseCommand` em `bot/commands.js`; variaveis `OWNER`, `OWNER_UUID`, `ALLOW_OFFLINE_OWNER` lidas em `authFromEnv` (`bot/bot.js`). Com `CHAT_V2=1`, a checagem por UUID e o pareamento por whisper ficam em `bot/chat/auth.js` (`createAuth`, ligado em `chatV2Auth` de `bot/bot.js`). Ele guarda um unico dono (`OWNER_UUID` ou o pareado, salvo em `CHAT_OWNER_STORE`), nao uma lista de donos. Nomes de bots de teste (Bot0..Bot15) ficam em `MAX_BOTS` de `bot/eval.js`.
- **Mudar rate-limit:** `createRateLimiter` em `bot/chat/parse.js` (padrao `minIntervalMs = 2000`). Ele e aplicado no runtime somente com `CHAT_V2=1`: `wireChatV2` em `bot/bot.js` cria o limiter e o passa a `parseChat`. No modo padrao nao ha rate limit.

## (g) Pontos de extensao planejados

Marcados como NAO EXISTEM no runtime (ou existem so como peca isolada):

- **Ordens em PT e EN:** EXISTEM so com `CHAT_V2=1` (desligado por padrao). `bot/chat/parse.js` interpreta ordens em PT e EN (verbos em `bot/chat/verbs.json`, aliases em `bot/goals/goals.json`, ex.: `pega diamante`, `estado`, `pare`), e `bot/bot.js` chama `parseChat` via `resolveCommand`. Sem a flag, os unicos comandos sao os `!` em ingles de `bot/commands.js`. Cobertura: testes unitarios em `tests/chat_parse.test.js`; smoke ao vivo em `scripts/smoke_chat_v2.js`.
- **Madeira e ferro:** PARCIAL. `planner.js` tem `SOURCES.log`, `SOURCES.raw_iron` e `GROUPS.planks`, e `bot/items.js` lista como itens de chat `log`, `cobblestone`, `raw_iron`, `iron_ingot` e `diamond`. Com `CHAT_V2=1` o parser os reconhece, mas `bot/bot.js` so executa diamond (os outros recebem resposta de recusa, `unsupportedReply`). `commands.js` aceita so `diamond` no `ITEMS`. Falta o objetivo executavel para os demais itens e o craft/smelt.
- **Allowlist por UUID (varios donos):** NAO EXISTE. Ha um unico dono: `OWNER_UUID` ou o dono pareado por whisper (`CHAT_AUTH=pairing`, guardado em `CHAT_OWNER_STORE`). `bot/chat/auth.js` cuida disso e so e ligado ao `bot.js` com `CHAT_V2=1`.
- **Fila de ordens:** NAO EXISTE. `!get` novo para o objetivo atual (`stopObjective`). A fila que existe e a de experimentos (`docs/night-queue.md`), que nao e de ordens do chat. (`bot/chat/queue.js` existe so no working tree, nao commitado; nao conta para o HEAD.)
- **Rate-limit no chat:** EXISTE (`createRateLimiter`) e e ligado ao `bot.js` somente com `CHAT_V2=1`; no modo padrao nao ha rate limit.

## Observacoes da analise do grafo

- `package.json` e os scripts `npm test` ficam em `bot/`, nao na raiz; o `slots.json` tambem fica em `bot/`. Por isso o script `graph` foi colocado em `bot/package.json`.
- Dois sistemas de chat coexistem: `commands.js` (padrao, sempre ativo) e `chat/parse.js` + `chat/auth.js` (ligados por `bot.js` so com `CHAT_V2=1`, desligado por padrao). `parse.js` le `goals/goals.json` direto; `goals/expand.js` nao e chamado por ele no HEAD. Antes de mexer no chat, confirmar qual caminho vale (`CHAT_V2`).
- `worker.js` requer `eval.js` de forma preguicosa e `eval.js` requer `worker.js`: dependencia circular, contornada com o `require` dentro da funcao.
- `bot/skills.js` (1751 linhas) e o maior modulo e concentra 17 skills; quase todo o resto depende dele via `agent.js` e `bot.js`.
- `CLAUDE.md` manda ler `docs/MEMORY.md` e `docs/ROADMAP.md`; no momento da analise, os dois ainda nao existiam em `docs/`.
