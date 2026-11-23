# R7: pegada de RAM do servidor e do bot (mais bots por GB)

Data: 2026-11-22. Só leitura e web. Nada instalado, nada rodado. Não repete r1 (Horizon) nem r3 (velocidade).
Legenda: VERIFIED = fonte primária ou código lido. INFERÊNCIA = deduzido, não testado. NÃO VERIFICADO = sem fonte.

## Resumo
- Baixar só o `viewDistance` do cliente Mineflayer NÃO reduz a RAM do servidor se `simulation-distance` ficar em 6. O servidor carrega o maior dos dois raios. Reduz RAM do Node (cada bot tem o próprio mundo) e a rede.
- Custo medido do projeto: ~2,6 GB por servidor (heap 2 GB) para 12 bots = ~0,22 GB/bot, mais ~1,3 GB de Node por instância (overnight-loop.md:29) = ~0,11 GB/bot. O Node é ~1/3 do custo por bot.
- O gargalo de RAM está em overhead fixo do JVM (~0,6 GB fora do heap) e no Node. Trocar de servidor (Pumpkin, Minestom etc.) custa fidelidade e não tem prova de Mineflayer funcionando.

## 1. Paper: view/simulation distance
- Defaults e faixa: view-distance 10, simulation-distance 10, faixa 3-32, em chunks de raio. Simulation = quão longe entidades são atualizadas e blocos/fluidos ticam. VERIFIED: https://minecraft.wiki/w/Server.properties e https://minecraft.wiki/w/Options
- Distância efetiva enviada = maior de view e simulation (guias de hospedagem; fonte fraca): https://xgamingserver.com/docs/minecraft/optimize-server . Hoje view=sim=6, então baixar só a view abaixo de 6 não descarrega chunks no servidor. INFERÊNCIA.
- Chunks por bot (quadrado): raio r dá (2r+1)^2: r=6 -> 169, r=4 -> 81, r=3 -> 49, r=2 -> 25. Há uma borda extra de carregamento (tiers: entity-ticking, block-ticking borda, 33 só carregado). Fonte secundária: https://minecraft.fandom.com/wiki/Chunk . Sobreposição: a união conta cada chunk uma vez ("o menor nível vence, tickets não somam"). 12 bots juntos ~ 1 região; espalhados até 12 x 169 = 2028 chunks (r=6) contra 972 (r=4). Conta feita aqui.
- RAM por chunk carregado: NÃO VERIFICADO (nenhuma fonte com número). Medir com spark heap ou `jcmd GC.class_histogram`.
- Spawn de mobs: elegível = chunk com tick aleatório (dentro da simulation-distance) e jogador a até 128 blocos do centro; mínimo 24 blocos esférico do jogador; mob a mais de 128 blocos despawna. VERIFIED: https://minecraft.wiki/w/Mob_spawning
- O teto global de mobs escala com chunks elegíveis: cap = base x chunks / 289 (17x17). Com sim 6 (13x13 = 169) o cap já é ~58% do de um jogador isolado com sim >= 8. Isso já é um desvio de fidelidade em relação ao default, aceito pelo projeto. Wiki (mesma página). Paper tem `per-player-mob-spawns: true` por padrão (cap por jogador): https://docs.papermc.io/paper/reference/world-configuration
- A wiki diz que o spawn fica "severamente reduzido" com view distance <= 9. Contexto não claro para Paper; NÃO VERIFICADO se aplica à config atual (já em 6).
- Bot subterrâneo: ticks de lava/água ocorrem na faixa de block-ticking; mobs de caverna só aparecem em chunks dentro de sim. Baixar sim de 6 para 4 reduz o cap (81/289) e o raio de spawn para ~64 blocos. Muda fidelidade. Não recomendado sem prova (regra do projeto).
- Pathfinder e busca: `findVisible` usa maxDistance 32 blocos (bot/skills.js:388-390), `VEIN_RADIUS` em skills.js:808. Com a posição no meio do chunk, 32 blocos exige raio de chunk 3. Cliente com view 2 (a ideia de "2 chunks") trunca a busca de diamante. view do cliente 3 é o piso seguro; 2 muda o comportamento do bot.
- Mineflayer exige número > 0 mas comenta que deve ser >= 2 (settings.js). O servidor vanilla ainda limita o pedido do cliente ao teto do servidor: NÃO VERIFICADO em fonte primária (memória do código).

### Seguro baixar (sem mudar a regra de mobs)
- `viewDistance` do cliente para 3-4: só Node e rede. Ganho esperado no Node: NÃO MEDIDO.
- `delay-chunk-unloads-by` (default 10s) para 0-2s: descarrega chunks que o bot deixou para trás mais cedo. Risco baixo, chunk gerado fica no disco. Fonte do campo: world-configuration (acima). Efeito em RAM: NÃO MEDIDO.
- Mundo pré-gerado (o projeto tem `bot/pregen.js`): zera geração em tempo de run; só lê do disco.

### Muda fidelidade (não fazer sem 2 rodadas)
- simulation-distance, spawn-limits, despawn-ranges, activation range, `per-player-mob-spawns`, difficulty.

## 2. Cliente Mineflayer/Node
- `viewDistance` aceita far/normal/short/tiny (12/10/8/6) ou número > 0 e vai no pacote `settings`. VERIFIED (settings.js): https://raw.githubusercontent.com/PrismarineJS/mineflayer/master/lib/plugins/settings.js
- Cada bot tem o próprio `bot.world` (prismarine-world) com todas as colunas recebidas; só descarrega por pacote do servidor, sem limite de memória. VERIFIED (blocks.js): https://raw.githubusercontent.com/PrismarineJS/mineflayer/master/lib/plugins/blocks.js . Não há mundo compartilhado entre bots (INFERÊNCIA: não vi opção).
- Contraste: o Azalea (Rust) compartilha chunks entre bots do swarm (~1 MB por bot extra; 20-40 MB para um bot) e sugere view 2. VERIFIED, mas é outra lib: https://docs.rs/crate/azalea/latest/source/src/_docs/performance.md
- Bytes por coluna em prismarine-chunk: NÃO VERIFICADO. Só sei que existe `compact()` por seção (README do pacote).
- Como reduzir: (a) `viewDistance: 3` ou 4 no `createBot` (hoje só o `pregen.js:30` usa 'tiny'; os bots de eval usam o default 'far'); (b) `loadInternalPlugins: false` ou `plugins: {…: false}` para o que o bot não usa (VERIFIED na api.md: https://raw.githubusercontent.com/PrismarineJS/mineflayer/master/docs/api.md ; quais plugins são seguros: NÃO VERIFICADO); (c) `--max-old-space-size` por worker para limitar picos; (d) medir com `process.memoryUsage()` por bot antes e depois.

## 3. Alternativas de servidor
| Opção | Mineflayer? | Fidelidade | RAM | Maturidade |
|---|---|---|---|---|
| Horizon | não (26.3) | ver r1 | meta <32 MB ocioso, não medido | ver r1 |
| Pumpkin | NÃO VERIFICADO | pré-1.0, pistões não funcionam (blog); minério NÃO VERIFICADO | 25-27 MB com 1-10 jogadores, benchmark informal sem versão (https://snowiiii.github.io/Pumpkin-Website/about/benchmarks.html) | baixa |
| Minestom | NÃO VERIFICADO | sem features vanilla por padrão (sem mobs, drops, durabilidade): teria de ser escrito; lê Anvil, então minério de um mundo pré-gerado seria exato (https://minestom.net/docs/world/loading) | sem número | biblioteca, 1.21.11-rv2 no Maven (https://www.mintlify.com/minestom/Minestom/installation) |
| Folia | parcial | igual Paper, plugins quebram | ganho só com jogadores espalhados | ver r3 |
| Cuberite | não | protocolo 1.8-1.12.2 (agregador fraco) | n/a | sem atividade vista |
| Craftium/Luanti | não | outro jogo (https://arxiv.org/pdf/2407.03969) | NÃO VERIFICADO | pesquisa |
| MineStudio | não (MineRL) | NÃO VERIFICADO | NÃO VERIFICADO | pesquisa (arXiv 2412.18293) |
| MineLand | usa Mineflayer | roda servidor vanilla | diz 48-64 agentes num PC, não replicado (arXiv 2403.19267) | pesquisa |
Conclusão: nenhum mantém fidelidade de mobs/durabilidade/drops com RAM menor e comprovada. Minestom com mundo pré-gerado é o único com ganho teórico e custo enorme de reimplementação.

## 4. Mundo e JVM
- Flags atuais (bot/server.js:18-22): G1, Xms=Xmx, sem `AlwaysPreTouch`. Então os ~0,6 GB acima do heap não vêm de pre-touch. Vêm de metaspace, code cache, pilhas de thread, estruturas do G1, buffers diretos. INFERÊNCIA, não medido.
- Primeiro passo: `-XX:NativeMemoryTracking=summary` e `jcmd <pid> VM.native_memory summary` em uma instância, para ver onde estão os 0,6 GB. Não achei benchmark independente de RSS por coletor.
- `UseCompressedOops` já é o padrão abaixo de 32 GB de heap; adicionar a flag não muda nada (conhecimento do JVM, sem fonte lida aqui).
- ZGC: o rascunho JEP diz que não precisa de AlwaysPreTouch (https://openjdk.org/jeps/8329758); a evidência de que usa 10-20% mais memória é de blog (r3). Shenandoah: "mata throughput de servidor" no teste de um autor (https://github.com/brucethemoose/Minecraft-Performance-Flags-Benchmarks), sem números. Para heap de 2 GB, ficar no G1.
- Candidatos baratos sem efeito na lógica (todos NÃO MEDIDOS): `-Xss` menor, `-XX:ReservedCodeCacheSize` menor, `-XX:CICompilerCount`, `-XX:MaxDirectMemorySize`, `-XX:+UseSerialGC` ou `ParallelGC` (menos estrutura nativa que o G1, mas pausas maiores; risco no TPS). Aikar recomenda 1-1,5 GB de folga além do Xmx (https://docs.papermc.io/paper/aikars-flags), coerente com ~0,6 GB real aqui.
- Cópia de mundo por slot e snapshot já existem (server.js: restore de snapshot; ~14 GB por instância em disco). Clone de bloco do sistema de arquivos (ReFS/Dev Drive) para acelerar: NÃO VERIFICADO.

## Recomendações ranqueadas
| # | Ação | Ganho esperado | Chance | Risco de fidelidade | Desistir se |
|---|---|---|---|---|---|
| 1 | Medir antes: NMT do JVM + `process.memoryUsage()` por bot + spark heap (chunks por bot) | decide o resto; 0 GB direto | 95% | 0% | n/a |
| 2 | Bots eval com `viewDistance: 4` (ou 3), servidor igual | -15 a -30% RAM de Node (~0,02-0,03 GB/bot, +3-4 bots por GB); servidor 0 | 55% | 10-15% em 4; 25-35% em 3 (busca 32 blocos, skills.js:390); em 2 trunca a busca: não usar | diamantes por run ou mortes saírem do ruído das duas rodadas pareadas |
| 3 | Mais bots por servidor (12 -> 16, MAX_BOTS já é 16, eval.js:28) em vez de mais servidores: dilui ~0,6 GB fixo | de 0,33 para ~0,31 GB/bot (+5%); pouco | 40% | 10% (mais mobs/entidades por servidor, tps) | TPS < 19,5 ou loop p99 sobe |
| 4 | Flags JVM de footprint (code cache, Xss, CICompilerCount) | -0,1 a -0,3 GB por servidor (não medido); talvez 5º servidor | 30% | 0% na lógica; 5% TPS | RSS cai < 0,1 GB ou tick p10 < 19 |
| 5 | `delay-chunk-unloads-by` 10s -> 2s | pequeno, não medido | 40% | 2% | sem queda de RSS em medição |
| 6 | Trocar servidor (Pumpkin/Minestom/Horizon) | teórico 10x, não provado | <5% | 40-60% | sem Mineflayer a conectar e minério/drops/durabilidade provados por harness em 2 semanas |
| 7 | Baixar simulation-distance | maior ganho de servidor | 80% de ganho | alto (cap de mobs cai de 58% para 28%) | proibido pela regra do projeto sem 2 rodadas |

Principal risco: o ganho real depende de números que ninguém publicou (RAM por chunk, RSS por flag). Item 1 vem primeiro. Reversível: sim (todos os itens 1-5 são config/env).
Pergunta em aberto para o dono: por que o teto é 12 bots por servidor (MAX_BOTS é 16)? Não achei a razão no código.
