# R3: velocidade do servidor para mais runs de A/B

Data da pesquisa: 2026-11-21. Escopo: só pesquisa web (docs oficiais, repositórios, wiki). Nada foi instalado nem rodado.

Legenda: **VERIFIED** = confirmado em fonte primária (link). **UNVERIFIED** = não confirmado, ou só em fonte secundária, bug report ou blog de fornecedor.

## Resumo

- A versão do Paper mudou. A linha 1.21.x terminou em 1.21.11 (21/12/2025). Depois vieram 26.1, 26.2 e 26.3 (26.3 marcado como "Latest", 26.09.2026). Paper não faz backport de correções de exploit para versões antigas. **Risco:** o projeto roda 1.21.11, que já não é a linha atual.
- `/tick rate` e `/tick sprint` existem desde 1.20.3. Eles mudam o ritmo do mundo, mas o bot (Mineflayer) roda a física num timer local de 50 ms. Por isso o bot e o mundo deixam de estar na mesma escala de tempo. Fidelidade baixa.
- A maior parte do custo de servidor vem de chunks, entidades e spawn. Dá para cortar com `spigot.yml` (activation range) e com distâncias de view/simulação. Isso não muda o modelo do jogo, mas muda o comportamento de mobs longe do bot.
- Forks e servidores alternativos (Minestom, Pumpkin, Folia, Canvas, Leaf, Purpur) não trazem números independentes de ganho. Minestom e Pumpkin não servem para transferir para vanilla.
- JVM: G1 com flags do Aikar é a base segura e verificada. ZGC generacional no Java 21 parece melhor com heap grande, mas a evidência é fraca. Não mede ganho para heaps de 3 GB.
- Simuladores rápidos (Craftium, MineStudio, MineLand) ou não são Minecraft Java, ou ganham com paralelismo de bots, não com velocidade de jogo. Não resolvem o problema para vanilla.

## 1. `/tick rate` e `/tick sprint`

- `/tick rate <rate>` aceita de 1.0 a 10000.0 TPS. O padrão é 20.0. Foi adicionado em 1.20.3 (23w43a). Players não são afetados por taxas acima de 20. **VERIFIED** [wiki Commands/tick](https://minecraft.wiki/w/Commands/tick).
- Paper API: `setTickRate` usa o mesmo intervalo (1.0 a 10000). `requestGameToSprint(int ticks)` executa os ticks mais rápido que o normal. `stopSprinting()` e `isSprinting()` existem. **VERIFIED** [jd.papermc.io ServerTickManager 1.21.11](https://jd.papermc.io/paper/1.21.11/org/bukkit/ServerTickManager.html).
- `/tick sprint [tempo]` roda o máximo possível por tempo+1 ticks e depois volta ao estado anterior. `/tick sprint stop` para antes. **VERIFIED** [wiki Commands/tick](https://minecraft.wiki/w/Commands/tick).
- Efeito em mob spawn, dia/noite, durabilidade e mineração: a wiki diz que a maior parte das ações é contada em ticks, não em tempo real. Spawn, ciclo de dia, random ticks e entidades rodam por tick. A wiki não cobre durabilidade nem mineração. **Inferência:** em sprint, esses efeitos por tick ficam iguais, mas acontecem em menos tempo real. **UNVERIFIED** no código. [wiki Tick](https://minecraft.wiki/w/Tick).
- Jogadores acima de 20 TPS: bug reports dizem que o movimento do player continua na taxa de 20. Não é documentação oficial. **UNVERIFIED** [MC-267015](https://bugs.mojang.com/browse/MC-267015), [MC-267511](https://bugs-legacy.mojang.com/browse/MC-267511).
- Abaixo de 20 TPS: players ficam lentos e pode haver rubber-banding. Bug reports, não docs. **UNVERIFIED** (mesmos links).
- **Mineflayer:** a física roda com `setInterval(doPhysics, 50)` local. Não há opção de escala de tempo nem de tick rate. Há `maxCatchupTicks` (padrão 4). **VERIFIED** [physics.js](https://github.com/PrismarineJS/mineflayer/blob/master/lib/plugins/physics.js).
- **O que quebra:** com sprint, o mundo roda mais ticks por segundo real, mas o bot continua com 20 passos físicos por segundo real. Cada ação do bot passa a cobrir mais ticks do mundo. Isso muda o que os mobs e a plantação fazem entre duas ações do bot. Também pode gerar timeouts e desync de posição. Timeouts e keepalive do Mineflayer: **UNVERIFIED** (não achei fonte).
- Conclusão: bot time-scaling exige mudar a física do bot (fork do Mineflayer ou um timer próprio). Sem isso, o resultado não transfere.

## 2. Paper: menos carga

- Activation range fica em `spigot.yml`, em `world-settings.default.entity-activation-range`. Padrões: animals 32, monsters 32, raiders 64, misc 16, water 16, villagers 32, flying-monsters 32. **VERIFIED** [spigot-configuration](https://docs.papermc.io/paper/reference/spigot-configuration). (Não fica em `paper-world-defaults.yml`.)
- `view-distance` e `simulation-distance`: não achei a página oficial com as chaves. A busca indicou `server.properties`. **UNVERIFIED** (valor padrão e local exatos).
- `paper-world-defaults.yml`: `chunks.max-auto-save-chunks-per-tick` 24; spawn-limits -1 (cai no `bukkit.yml`); `tick-rates.*` 1; `unsupported-settings.disable-world-ticking-when-empty` false. **VERIFIED** [world-configuration](https://docs.papermc.io/paper/reference/world-configuration).
- `paper-global.yml`: `chunk-system.worker-threads` -1 (automático); `chunk-loading-basic.player-max-chunk-load-rate` 100; `misc.region-file-cache-size` 256. Paper já carrega chunks de forma assíncrona. **VERIFIED** [global-configuration](https://docs.papermc.io/paper/reference/global-configuration).
- Mundo pré-gerado plano ou void: ganho provável em worldgen, mas não achei fonte. **UNVERIFIED.**
- Desligar spawn de mobs muda o resultado (mobs são parte do risco). Não recomendo sem medição.

## 3. Forks e servidores alternativos

- **Paper 1.21.11:** lançado em 21/12/2025. **VERIFIED** [papermc.io/news](https://papermc.io/news/). A própria página diz que 26.x é a nova numeração.
- **Minestom:** biblioteca Java para escrever o próprio servidor. Sem features vanilla por padrão (sem mob AI nem física vanilla). Não roda plugins Bukkit/Paper. README sem benchmark. **VERIFIED** [README](https://github.com/Minestom/Minestom). Release 1.21.11 existe em mirror secundário, não confirmado no GitHub oficial. **UNVERIFIED.** Não serve para transferir para vanilla.
- **Pumpkin:** pré-1.0, API própria (WASM/Rust), não roda plugins Paper. Redstone parcial (fonte secundária). Versão 1.21.11 só num log de exemplo. **VERIFIED** [README](https://github.com/Pumpkin-MC/Pumpkin) (pré-1.0); resto **UNVERIFIED.**
- **Leaf:** fork do Paper, branch `ver/26.3`, Java 25. Diz ser compatível com plugins Spigot/Paper. Async pathfinding e spawn: mudam timing de IA. Sem números. **VERIFIED** [README](https://github.com/Winds-Studio/Leaf). Build 1.21.11 existe só em fonte de terceiros. **UNVERIFIED.**
- **Folia:** threads por região. Quebra a maioria dos plugins Paper. Scoreboard e load/unload de mundo quebrados (docs espelhados). Sem 1.21.11. **VERIFIED** [Folia](https://github.com/PaperMC/Folia), [plugin compat](https://github.com/PaperMC/Folia/wiki/Plugin-Compatibility). Ganho só com muitos jogadores espalhados. Descarto.
- **Canvas:** fork do Folia, Java 25+, "não é drop-in" para Paper. Mais de 80 fixes de threading. Sem números de velocidade. **VERIFIED** [README](https://github.com/CraftCanvasMC/Canvas).
- **Horizon:** ferramenta de build (fork do paperweight) para o Canvas, não um servidor. **UNVERIFIED** (só busca).
- **Purpur:** fork do Paper, drop-in, config extra em `purpur.yml`. Ganho de velocidade não documentado. Download 1.21.11 via API `api.purpurmc.org/v2/purpur/1.21.11/latest/download`. **UNVERIFIED** (URL vem de busca). [purpurmc.org](https://purpurmc.org/downloads).

## 4. JVM

- Flags Aikar (G1): `-Xms` = `-Xmx`; `-XX:+UseG1GC`, `-XX:MaxGCPauseMillis=200`, `-XX:+ParallelRefProcEnabled`, e o resto do bloco. Exemplo com 10 GB. Deixar 1 a 1,5 GB de folga para o SO. **VERIFIED** [Aikar's flags](https://docs.papermc.io/paper/aikars-flags).
- ZGC: no Java 21 é preciso `-XX:+ZGenerational` para o modo generacional. Java 17 é não generacional. Fonte: blog de fornecedor (um teste de 16 GB, pausa média 0,18 ms, TPS >= 19,6). Sem benchmark independente. **UNVERIFIED** [mineguard.pro](https://mineguard.pro/en/blog/zgc-vs-g1gc-minecraft-java-21-benchmark). Um gist antigo relata o contrário, sem versão de Java. **UNVERIFIED.**
- ZGC pode precisar de 15-20% mais memória (blog de fornecedor). **UNVERIFIED.**
- RSS por instância: não achei número medido para Paper 1.21.11. Pelo seu `MC_HEAP_GB=3` validado com 3 instâncias, o limite prático já foi medido por você. **Não verificado externamente.**
- GC não muda a lógica do jogo, então fidelidade é zero. O ganho em MSPT é o que precisa de medição.

## 5. Simuladores para agentes

- **Craftium:** 2746,69 steps/s (single) contra 71,87 do MineDojo, e mais de 12K steps/s em paralelo com 16 núcleos. Números do próprio paper. Não é Minecraft Java (roda Luanti). **VERIFIED** (que o paper publica os números) [arXiv 2407.03969](https://arxiv.org/pdf/2407.03969). Transferência para vanilla: baixa.
- **MineStudio:** baseado em MineRL. Paralelismo com Ray para inferência. Não achei steps/s publicado. **UNVERIFIED.** [arXiv 2412.18293](https://arxiv.org/abs/2412.18293).
- **MineLand:** Mineflayer com uma thread por bot. Diz 48 agentes (v1) e 64+ (v2) num PC de consumo. Números próprios. **UNVERIFIED** (não replicado). [arXiv 2403.19267](https://arxiv.org/abs/2403.19267), [GitHub](https://github.com/jbarrerobuch/MineLand). Ainda roda um servidor a 20 TPS: ganha em número de bots, não em velocidade de jogo.

## Shortlist A/B (máx. 4, ranqueada)

1. **Carga do Paper (activation range, view/simulation distance, mundo pré-gerado).** Ganho: moderado e não medido (MSPT por spark). Fidelidade: média, porque mobs longe do bot ficam menos ativos. Validação: mesmo conjunto de slots pareados, rodar baseline e variante com a mesma semente; checar que a média de baseline reproduz antes de comparar; comparar contagem de mobs perto do bot. Reversível (só config).
2. **ZGC generacional vs G1 em heap de 3 GB.** Ganho: pequeno e não medido. Fidelidade: zero para a lógica. Validação: GC log + spark MSPT em 3 instâncias paralelas. Reversível (flags).
3. **Leaf 26.3 ou Purpur (mesma base Paper).** Ganho: desconhecido. Fidelidade: média (Leaf muda pathfinding e spawn; Purpur é config). Problema: Leaf e Purpur estão na linha 26.x, o que quebra a comparação com 1.21.11. Validação: rodar baseline 1.21.11 e candidato no mesmo conjunto de slots. Reversível.
4. **`/tick sprint` com física do bot escalada.** Ganho: potencialmente alto. Fidelidade: alta, muda o resultado de mineração (ações do bot cobrem mais ticks). Não recomendo sem fork do Mineflayer e prova de equivalência. Validação: dois runs idênticos, um com sprint e um sem; diferença de inventário e de posição deve ficar dentro do ruído.

**Recomendação:** item 1, com um run de controle (baseline repetido) antes da variante. É só config, reversível, e não exige fork.

**Principal risco:** o projeto está em 1.21.11, que já não é a linha atual do Paper. Uma troca de versão para 26.x muda o baseline e invalida comparações antigas.

## Não verificado (lista)

- `view-distance` e `simulation-distance`: local e padrões exatos.
- Efeito exato de `/tick sprint` em mob spawn, dia/noite e durabilidade (código-fonte não lido).
- Timeouts e keepalive do Mineflayer em velocidade diferente de 20 TPS.
- Mundo pré-gerado: ganho de worldgen.
- Builds 1.21.11 de Minestom, Leaf e Purpur (só fontes secundárias).
- Ganhos de velocidade de Leaf, Canvas, Purpur, Pumpkin: nenhum número independente.
- ZGC vs G1 em Minecraft: só um blog de fornecedor.
- RSS por instância em 1.21.11: não medido por fonte externa.
