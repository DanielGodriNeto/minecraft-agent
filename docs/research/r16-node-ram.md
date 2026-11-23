# R16: RAM do lado Node (mais bots por GB sem mudar o jogo)

Data: 2026-11-22. Só leitura do repo e web. Nada rodado, nada instalado.
Legenda: VERIFICADO = código lido ou fonte primária citada. INFERÊNCIA = deduzido, não medido. NÃO VERIFICADO = sem fonte.
Todo número de MB abaixo é INFERÊNCIA, salvo onde marcado. O repo não tem nenhuma medição de RSS por processo Node.

## 1. Como os bots rodam hoje (VERIFICADO no código)
- Um processo `eval.js` (pai) cria os servidores Paper e NÃO cria bots quando `BOTS_PER_PROC>0` (bot/eval.js:281-284).
- Padrão `BOTS_PER_PROC=3` (bot/worker.js:19-24): 12 bots = 4 processos Node por instância, cada um via `fork(__filename)` (worker.js:93). Com 4 instâncias são 16 workers + 1 pai. O pai também carrega `eval.js` e `server.js`.
- Cada worker faz `require('./eval.js')` inteiro (worker.js:157), então carrega agent, skills, planner, scenario, metrics etc. mesmo sem usar tudo. Tamanho do efeito: INFERÊNCIA, pequeno.
- Os 3 bots de um worker dividem o mesmo `minecraft-data` (cache de módulo do Node) mas NÃO o `bot.registry`: o mineflayer faz `bot.registry = require('prismarine-registry')(version)` por bot (https://raw.githubusercontent.com/PrismarineJS/mineflayer/master/lib/loader.js) e o prismarine-registry não guarda cache, cada chamada roda `loader(staticData)` (https://raw.githubusercontent.com/PrismarineJS/prismarine-registry/master/lib/index.js).
- Plugins: `mineflayer.createBot` carrega os 43 plugins internos (abilities, bed, title, boss_bar, scoreboard, team, tablist, sound, particle, rain, villager, book, fishing, anvil, enchantment_table, command_block, creative, explosion, experience, resource_pack e outros; lista em loader.js acima). O projeto só acrescenta `pathfinder` (bot/bot.js:140). `mineflayer-collectblock` está no package.json mas nenhum `require` o usa: não carrega, não custa RAM (pode sair do package.json, sem efeito).
- Uso real da API em bot/*.js (grep): blocks (`blockAt`, `findBlocks`, `world`), entities (`entities`, `nearestEntity`, `players`), inventory, health/game/time, physics, digging, place_block, craft, chest/furnace (`openContainer`, `openFurnace`), breath (`oxygenLevel`), ray_trace (`canSeeBlock`), chat (`bot.chat`, `whisper`). Nada usa boss_bar, scoreboard, team, title, sound, particle, rain, villager, book, fishing, anvil, enchantment_table, command_block, creative, explosion, experience.
- `viewDistance`: NÃO aparece em bot/eval.js:210. Essa linha só chama `createBot({ username, port })`. `createBot` (bot/bot.js:135) também não define. O padrão do mineflayer é 'far' = 12 chunks (https://raw.githubusercontent.com/PrismarineJS/mineflayer/master/lib/plugins/settings.js). Só `bot/pregen.js:30` usa 'tiny'. O servidor tem view-distance=6 e simulation-distance=6 (server/diamonds.properties:62,69). O servidor limita o pedido do cliente: INFERÊNCIA (r7 linha 21 também marca NÃO VERIFICADO).
- Duplicação extra criada pelo projeto: `patchItemEnchants` (bot/physicsfix.js:28-43) envolve `prismarine-item`; quando recebe uma STRING de versão (o plugin entities faz `require('prismarine-item')(bot.version)`, entities.js:36) chama `require('prismarine-registry')(versão)` de novo. É um registry a mais por bot, só para ler `registry.enchantments`.
- Histórico já medido (docs/overnight-log.md:13-21): 5 instâncias, heap 2 GB, 10 min, TPS 20, sem guard. 6 instâncias bateram o memory_guard (2,4 GB livres, limite 2,5, eval.js:172). Ou seja, o teto medido é 5, e o 6º falha por pouco. 4 para 5 já deu +25% runs/hora. O "4 é o teto" do enunciado vale só para heap 3 GB.

## 2. O que a literatura diz (e o que falta)
- Mineflayer guarda cada coluna recebida em `bot.world` por bot, sem limite de memória; descarrega só quando o servidor manda (issue antiga de colunas que não descarregavam, corrigida em 2020: https://github.com/PrismarineJS/mineflayer/issues/1123). Vazamentos de longa duração são relatados sem causa confirmada: https://github.com/PrismarineJS/mineflayer/discussions/2779 (~2 GiB em 30 min, sem número por bot).
- prismarine-chunk 1.18+: seções com paleta e `BitArray`, luz de céu e de bloco em `BitArray` de 4096 entradas por seção (~2 KB cada), biomas por seção (https://raw.githubusercontent.com/PrismarineJS/prismarine-chunk/master/src/pc/1.18/ChunkColumn.js). Bytes por coluna: NÃO VERIFICADO. Conta aproximada: 24 seções x (paleta + 2 KB + 2 KB de luz) dá dezenas a poucas centenas de KB por coluna. Para raio 6 (169 colunas) isso é ~10-50 MB por bot. INFERÊNCIA.
- Número por bot na internet: o issue https://github.com/vgbn2/minecraft/issues/24 diz ~170 MB por bot em processo próprio (42 V8, 38 minecraft-data, 35 plugins, 48 chunks). É proposta de design sem método de medição. Tratar como NÃO VERIFICADO. O número do projeto (~110 MB/bot com 3 bots por processo) é a única referência real.
- Azalea (Rust) compartilha chunks entre bots e sugere view 2 (https://docs.rs/crate/azalea/latest/source/src/_docs/performance.md). Outra biblioteca, só contraste.
- Node: `--max-old-space-size` limita o heap velho e faz o V8 coletar mais; `--max-semi-space-size` limita o espaço jovem e "aumentar pode melhorar a vazão ao custo de mais memória"; ambos valem em `NODE_OPTIONS` (https://nodejs.org/docs/latest-v24.x/api/cli.html). A jovem geração tem 3 semi-spaces (fonte secundária: https://blog.platformatic.dev/optimizing-nodejs-performance-v8-memory-management-and-gc-tuning). Custo de CPU de baixar o valor: NÃO VERIFICADO (nenhuma fonte com número).
- Snapshot de V8 (`node --snapshot-blob x --build-snapshot s.js`, mesma página): serve para acelerar o início; cada processo ainda desserializa a própria cópia do heap, então não divide RAM entre processos (INFERÊNCIA). Descartado, ver Ideia 7.
- Paper e distância de ticking: um commit do Paper diz que a distância de tick é limitada pela distância de carga do jogador menos 1 (https://ayakael.net/mirrors/papermc/commit/65ca4c191191d875e7116ee1ae3b93a5ddffcbde). Se a view distance efetiva do jogador vira min(pedido do cliente, servidor), um bot com view 4 pode ter tick radius 4, abaixo do simulation-distance 6. É uma leitura de um commit antigo, NÃO VERIFICADO na versão 1.21.11. Isso contradiz a premissa de r7 ("o servidor carrega o maior dos dois") e é o maior risco de fidelidade desta lista.

## 3. Como medir (comum a todas as ideias, <= 1 h, 1 a 3 bots, Paper local, sem eval A/B)
- Por processo Node: `Get-CimInstance Win32_Process -Filter "Name='node.exe'" | Select ProcessId,CommandLine,WorkingSetSize` (os workers têm `worker.js` no CommandLine; o pai tem `eval.js`). Colher aos 2 min e aos 8 min de uma run curta. `WorkingSetSize` é o que o memory_guard soma indiretamente via RAM livre.
- Por bot, dentro do processo: `process.memoryUsage()` (rss, heapUsed, external, arrayBuffers; os BitArray de chunk contam em arrayBuffers/external) com `node --expose-gc` e `global.gc()` antes de ler. Só como medida local, não commitar.
- Intercepto e inclinação (baratos e decidem tudo): mesma run curta com `BOTS_PER_PROC=3` e (a) 1 bot, (b) 3 bots no mesmo worker. Inclinação = (RSS3 - RSS1) / 2 = custo por bot adicional. Intercepto = RSS1 - inclinação = custo fixo por processo. Comando de exemplo: `node eval.js 100 100 1 3 1` e `node eval.js 100 102 3 3 1`. Não rodar com outro eval ativo.
- Controle de fidelidade/CPU: as linhas do eval.jsonl já trazem `tickRate` (mean/min/p10) e `loopDelayMs` (mean/p99) por bot (worker.js:30-60). Todo teste de RAM deve manter p10 >= 19,5 e p99 não pior que ~+25%.

## Ideia 1: BOTS_PER_PROC 3 -> 4 ou 6 (menos processos, menos custo fixo)
- Ganho: com 4 workers e ~1,3 GB de Node por instância, a divisão entre custo fixo por processo (V8, módulos do mineflayer, skills.js, registry base) e custo por bot é desconhecida. Se o fixo for 60-120 MB (INFERÊNCIA), passar de 4 para 3 workers poupa ~0,06-0,12 GB por instância e para 2 workers ~0,12-0,24 GB. Em bots por instância: +0 a +2 se o ganho virar espaço. Em 5 instâncias: 0,3-1,2 GB.
- Chance: 45% de poupar >= 100 MB por instância; 30% de passar nos critérios de CPU.
- Risco: o isolamento em processos reduziu p99 de event loop de 440 para 125 ms e subiu p10 de 14,4 para 19,9 ticks/s (PLAN.md:258-260). Colocar 6 pathfinders num loop pode devolver o problema e muda o tempo de reação dos bots, ou seja, altera o que se mede. Fidelidade do jogo: nenhuma. Fidelidade do bot: possível.
- Teste barato: medir o intercepto (seção 3). Depois `BOTS_PER_PROC=6 node eval.js 100 105 6 5 1` contra `BOTS_PER_PROC=3` na mesma run de 5 min; comparar soma de WorkingSet dos workers, tickRate.p10 e loopDelayMs.p99.
- Critério para desistir: intercepto < 50 MB (economia < 0,1 GB por instância), ou p99 > 150 ms, ou p10 < 19,5. Reversível (variável de ambiente).

## Ideia 2: registry compartilhado por processo (e eliminar o registry extra do physicsfix)
- Ganho: hoje cada bot cria 2 registries (um do mineflayer, um do `patchItemEnchants` via string de versão). Memoizar `prismarine-registry` por versão com o mesmo truque de `require.cache` que bot/physicsfix.js:42 já usa deixa 1 registry por processo. Tamanho de um registry: NÃO VERIFICADO; o minecraft-data base já é compartilhado, então o que se duplica são índices e objetos derivados. INFERÊNCIA: 3-15 MB por bot, ou seja, 0,04-0,18 GB por instância (12 bots).
- A parte barata e sem risco é só o `patchItemEnchants`: guardar o registry em vez de recriá-lo por chamada (uma linha). Isso sozinho tira 1 registry por bot.
- Chance: 35% de >= 5 MB por bot.
- Risco: o registry pode ser mutado por bot (por exemplo `loadDimensionCodec` ao entrar no mundo); como todos os bots falam com o mesmo servidor e a mesma versão, o dado seria igual, mas se o mineflayer guardar estado por bot no objeto o compartilhamento corrompe. Classes `Block`, `Chunk`, `World` são criadas por bot a partir do registry (blocks.js:24-26) e continuariam separadas. Fidelidade do jogo: nenhuma. Teste unitário existente (`npm test`) cobre `patchItemEnchants` (tests/enchants.test.js).
- Teste barato: script de 3 criações de `createBot` sem conectar não funciona (o registry nasce depois do ping). Usar 3 bots reais num Paper local, `--expose-gc`, ler `heapUsed` após `gc()` com e sem o patch; diferença / 3.
- Critério para desistir: ganho < 3 MB por bot, ou qualquer teste de enchant/craft/equip falhar.

## Ideia 3: viewDistance do cliente 12 -> 4 (ou 3), por env
- Ganho: colunas guardadas por bot caem de 169 (raio 6) para 81 (raio 4, -52%) ou 49 (raio 3, -71%). Com 10-50 MB por bot em raio 6 (INFERÊNCIA), poupa ~5-26 MB por bot em raio 4: 0,06-0,3 GB por instância. Também corta rede e CPU de parse de pacotes.
- Chance: 55% de poupar >= 10 MB por bot; só 40% de ser aceitável pela fidelidade (ver risco).
- Risco 1 (o maior): possível redução do raio de ticking de mobs/blocos do bot de 6 para 4 chunks se o Paper limitar o tick à view distance do jogador (seção 2, NÃO VERIFICADO). Isso viola a regra "não mudar simulation-distance". O overnight-log já rodou "view 4 / sim 6" (overnight-log.md:13) e anotou que precisa de grupo de controle contra view 6; é o mesmo caminho.
- Risco 2: `findVisible` usa maxDistance 32 (bot/skills.js:388) e `VEIN_RADIUS` é 48 (skills.js:789). Pior caso de blocos carregados de um lado com raio de chunk r é r x 16 (bot na borda do chunk): r=2 dá 32, r=3 dá 48, r=4 dá 64. Então raio 3 é o piso e raio 4 dá folga ao pathfinder. Entidades não dependem disso (rastreio de entidade é outro parâmetro do servidor).
- Onde: `viewDistance` no objeto de opções de `createBot` (bot/bot.js:135), lido de uma env (ex.: `BOT_VIEW`), padrão inalterado.
- Teste barato de fidelidade (5 min, 1 bot, ANTES de qualquer eval): com o bot em view 4 e outro em view 6, a 5 chunks (80 blocos) de cada um, `summon falling_block ~ 200 ~ {BlockState:{Name:"minecraft:sand"},Time:1}`; depois de 3 s `data get entity @e[type=falling_block,limit=1] Pos`. Se a areia do lado view 4 não cai, o raio de tick encolheu e a ideia está morta. Teste de RAM: `WorkingSetSize` do worker com 3 bots a view 12 e a view 4, após 5 min parado e após `tp` para 2 pontos distantes.
- Critério para desistir: areia congelada a 5 chunks (fidelidade) OU ganho < 8 MB por bot OU qualquer run com `unreachable`/`chunk not loaded` novo no eval.jsonl.

## Ideia 4: limites de heap do V8 nos workers (`--max-old-space-size`, `--max-semi-space-size`)
- Ganho: o padrão do V8 deixa o heap crescer e a jovem geração chegar perto de 16 MB por semi-space (3 espaços, até ~48 MB) em máquinas com muita RAM; lixo de pacotes (buffers de `map_chunk` descomprimidos e parseados) fica no heap até a coleta. INFERÊNCIA: `--max-semi-space-size=2` poupa 20-35 MB por worker; `--max-old-space-size=384` por worker de 3 bots poupa 0-100 MB. Soma: 0,1-0,5 GB por instância (4 workers), ~0,5-2 GB em 5 instâncias.
- Chance: 55% de poupar >= 100 MB por instância sem custo de CPU relevante.
- Risco: coletas mais frequentes elevam `loopDelayMs.p99`; limite de heap baixo demais vira OOM no meio de uma run de 60 min (crash do worker = linha `harness` inválida, worker.js:141). Fidelidade do jogo: nenhuma. Os `fork` herdam `process.execArgv` do pai, então `NODE_OPTIONS="--max-old-space-size=384 --max-semi-space-size=2" node eval.js ...` já vale para todos os workers, sem editar código (flags permitidas em NODE_OPTIONS, doc do Node acima). Isso também aplica ao pai; custo desprezível.
- Teste barato: 1 instância, 12 bots (4 workers), 8 min, com e sem as flags; ler `WorkingSetSize` somado dos workers aos 8 min e `process.memoryUsage()` no fim. Antes, medir o pico de `heapUsed` de um worker de 3 bots em run de 20 min para escolher o limite com 2x de folga.
- Critério para desistir: soma dos workers cair < 0,1 GB por instância, ou p99 +25%, ou qualquer worker morrer com "heap out of memory".

## Ideia 5: desligar plugins internos que o bot não usa
- Ganho: pequeno. Cada plugin é um conjunto de listeners e estado; INFERÊNCIA 1-3 MB por bot (0,01-0,04 GB por instância) e algum CPU a menos por pacote de scoreboard/bossbar/partícula/som que o servidor manda. Lista candidata (nenhum uso em bot/*.js): `boss_bar`, `scoreboard`, `team`, `title`, `sound`, `particle`, `rain`, `villager`, `book`, `fishing`, `anvil`, `enchantment_table`, `command_block`, `creative`, `explosion`, `experience`. Manter `tablist`, `entities`, `blocks`, `inventory`, `physics`, `digging`, `place_block`, `craft`, `chest`, `furnace`, `breath`, `ray_trace`, `game`, `health`, `time`, `settings`, `resource_pack`, `kick`, `chat`, `spawn_point`, `bed`, `abilities`, `generic_place`, `place_entity`, `sequence`, `block_actions` até medir (dependências entre plugins: NÃO VERIFICADO).
- Como: `createBot({ plugins: { boss_bar: false, ... } })` (api.md: "set a plugin name to false to skip an internal plugin", https://raw.githubusercontent.com/PrismarineJS/mineflayer/master/docs/api.md). Evitar `loadInternalPlugins: false`: obriga a listar tudo.
- Chance: 20% de >= 5 MB por bot; 90% de não quebrar nada se a lista for só a de cima.
- Risco: um plugin ainda necessário referenciar o desligado e lançar no spawn (`bot.xxx` indefinido). Fidelidade do jogo: nenhuma (o cliente continua enviando as mesmas respostas de pacote). `chat: 'disabled'` e `brand` não entram: poupam ~0 MB e `chat` desligado muda o que o servidor entrega ao bot.
- Teste barato: 1 bot, `plugins` desligados, esperar `spawn` e rodar o `npm run test:live` de um skill curto (só fora de eval) ou `eval.js 100 100 1 3 1`; comparar `heapUsed` pós-gc.
- Critério para desistir: ganho < 5 MB por bot (não vale o risco), ou qualquer erro de plugin no spawn.

## Ideia 6: descarregar colunas distantes no cliente sem mudar o pedido ao servidor
- Ganho: mesmo efeito de memória da Ideia 3 (0,06-0,3 GB por instância, INFERÊNCIA), sem mexer na view distance enviada ao Paper. Mantém o raio de tick do servidor intacto. Implementação: ao evento `chunkColumnLoad`, agendar o descarregamento de colunas a mais de N chunks do bot (`bot.world.unloadColumn`).
- Chance: 25%.
- Risco: o servidor não reenvia a coluna descartada enquanto ela continuar dentro da view do jogador; `blockAt` devolve null ali, `block_change` de colunas ausentes pode dar erro, e `groundY`, `waitForChunksToLoad` e o pathfinder tratam null como "não carregado". Exige código novo (~30 linhas) e teste unitário; fidelidade do bot muda se N < 4. Só vale se a Ideia 3 morrer pelo teste da areia.
- Teste barato: 1 bot, N=4, andar 200 blocos por `tp`, medir `bot.world.async.columns` (contagem) e `arrayBuffers`; depois 1 run de 5 min.
- Critério para desistir: qualquer exceção em `blocks.js` por coluna ausente, ou ganho < 8 MB por bot.

## Ideia 7: snapshot de V8, carga preguiçosa de módulos e `--jitless` (descartadas para RAM)
- `node --build-snapshot`: acelera o início, não divide RAM entre processos; cada worker ainda tem sua cópia de heap (INFERÊNCIA). Também exige empacotar os módulos do usuário num arquivo (limites do snapshot de usuário: NÃO VERIFICADO além da nota da doc de que um app vindo de snapshot não pode ser snapshotado de novo, https://nodejs.org/api/v8.html). Ganho esperado em MB: ~0. Descartar.
- Worker que não carrega `eval.js` inteiro (worker.js:157 carrega tudo): ganho INFERIDO < 5 MB por worker, mexe no código de eval. Só vale se a medição de intercepto mostrar custo fixo grande dos módulos.
- Mais bots por worker com um `Worker` do `worker_threads` compartilhando `minecraft-data`: threads têm isolates próprios; compartilhar objetos entre isolates não é possível (só `SharedArrayBuffer`), então o registry não é dividido. NÃO VERIFICADO em fonte; descartado por custo.
- Critério para desistir: já desistido.

## 4. Soma realista e efeito no A/B pareado
Custo hoje por instância (r7 e overnight-loop.md:29): servidor ~2,6 GB (heap 2) + Node ~1,3 GB. Os números abaixo são de INFERÊNCIA, somados com cautela (as ideias se sobrepõem: 3 e 6 não somam; 1 e 4 se sobrepõem parcialmente).

| Cenário | Economia de Node por instância | Em 5 instâncias |
|---|---|---|
| Só mudanças sem efeito no jogo: Ideias 2, 4, 5 | 0,15-0,6 GB (média ~0,3) | 0,75-3 GB |
| + Ideia 1 (BOTS_PER_PROC 6) se passar CPU | +0,06-0,24 GB | +0,3-1,2 GB |
| + Ideia 3 (view 4) se passar o teste da areia | +0,06-0,3 GB | +0,3-1,5 GB |

- Quantas instâncias a mais: 5 já está medido (heap 2, TPS 20, +25% runs/hora, overnight-log.md:13-15). O 6º ficou em 2,4 GB livres contra guard de 2,5 GB, então faltou pouco. Só com as ideias seguras (2, 4, 5) a economia esperada em 5 instâncias é ~1-3 GB, o que provavelmente leva o 6º a ~3,5-5 GB livres no pico: passa o guard, mas a margem é fina. Chance de 6 instâncias estáveis só com as seguras: ~40%. Com as ideias 1 e 3 aprovadas: ~60%. 7 instâncias: < 10% (cada uma custa ~3,9 GB; a soma realista não chega perto). Além da RAM, CPU e TPS com 6 não foram medidos (o perf6c só reportou TPS "fine" nas outras 5): NÃO VERIFICADO.
- Aceleração do A/B pareado (24 pares = 48 runs de 12 bots por batch, runs de 60 min, instâncias paralelas; sem contar a restauração do mundo, ~minutos por batch): 4 instâncias rodam 48 bot-runs por hora (1 h para 48 runs), 5 rodam 60 (48 min, +25%, medido), 6 rodam 72 (40 min, +20% sobre 5 e +50% sobre 4, teórico se o TPS segurar). O ganho de poder estatístico é o mesmo número: com 6 instâncias, 48 runs em 40 min em vez de 60 min, ou 72 runs na mesma hora.
- Para o sinal estatístico ser comparável, as Ideias 1 e 3 exigem um grupo de controle (mesmo braço com e sem a mudança) por regra do projeto (docs/overnight-loop.md:24, 26). As Ideias 2, 4, 5 não mudam o que o bot ou o servidor veem, mas ainda precisam de 1 run de controle com tickRate e p99.

## 5. Ordem recomendada
1. Medir intercepto/inclinação por processo (seção 3, ~30 min). Sem isso, as estimativas de MB acima são palpite.
2. Ideia 4 (só variável de ambiente, nada no repo) e a parte de uma linha da Ideia 2 (`patchItemEnchants`). Maior chance, zero risco de fidelidade, reversíveis.
3. Teste da areia (Ideia 3) antes de qualquer run com view menor; ele também diz se o "view 4 / sim 6" do overnight-log já mudou a fidelidade em runs passadas.
4. Ideia 1 só se o intercepto for >= 80 MB. Ideia 5 só como carona.

Risco principal: todo ganho em MB aqui é estimativa; o intercepto por processo e o tamanho de uma coluna não foram medidos nem publicados. Reversível: sim, tudo é env ou 1-30 linhas.
Dúvida em aberto: a Ideia 3 depende de como o Paper 1.21.11 limita o tick distance (NÃO VERIFICADO, só um commit antigo).
