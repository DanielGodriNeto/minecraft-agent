# R12: tempo de relógio por teste A/B (dilatação de tempo e overhead de I/O)

Data: 2026-11-22. Só leitura de código e web. Nada instalado, nada rodado, nenhum servidor. Não repete r3, r7, r8 nem a seção Performance track do overnight-loop.
Legenda: VERIFIED = fonte primária ou código lido aqui. INFERÊNCIA = deduzido, não testado. NÃO VERIFICADO = sem fonte. "estim." = conta minha.

## Resumo

- Um lote de 60 min gasta ~4 min em restore (r8) = 6% do relógio. Cortar o restore a zero rende no máximo 1,06x em run de 60 min (1,7x em cenário de 6 min). A única alavanca grande para 60 min é rodar o jogo mais rápido (k = 2: ~1,8x).
- TPS 19,9 não prova folga. O TPS satura em 20, então esconde o MSPT real. A thread principal do Paper é uma só: `tick rate 40` exige MSPT < 25 ms nessa thread, e CPU total sobrando não ajuda. PLAN.md:200-201 mediu N=16 com TPS mínimo 17,6, ou seja, o servidor já se aproxima do limite da thread principal com 16 bots. MSPT atual com 12 bots: NÃO MEDIDO nos docs lidos. Medir primeiro (Ideia 5).
- Mineflayer não tem opção de taxa de física: `PHYSICS_INTERVAL_MS = 50` é constante de módulo (`node_modules/mineflayer/lib/plugins/physics.js:14-15`, timer em :489, acumulador em :71-75). Só `maxCatchupTicks` (padrão 4) é opção. VERIFIED (código local + https://github.com/PrismarineJS/mineflayer/blob/master/lib/plugins/physics.js).
- Núcleos de CPU da máquina: NÃO ENCONTRADO no repo e não consegui rodar comandos (sem shell). Dados indiretos: CPU 27-45% com 4 instâncias a 1x (docs/overnight-log.md:4,6), N=12 mediana 13% por servidor (PLAN.md:200). Estim.: a 2x o CPU total dobra para ~55-90% com 4 instâncias. Medir com `Get-CimInstance Win32_Processor | select NumberOfCores,NumberOfLogicalProcessors`.
- O pristine tem 9503 arquivos .mca (region+entities+poi) para ~600 slots, ~16 arquivos por slot (Glob em server/snapshots/diamonds-pristine). Um lote usa 12 slots = ~2% dos arquivos, mas `restore()` copia tudo e apaga tudo (server.js:137-144, eval.js:277). INFERÊNCIA: o custo de ~4 min vem de 14 GB em milhares de arquivos (58 MB/s é lento para SSD), provavelmente metadado e antivírus.

## Fatos de fonte primária usados

- `/tick rate` aceita 1.0 a 10000.0; "players não são afetados por taxas acima de 20"; `sprint` roda o máximo possível e restaura o estado; `freeze`/`step` existem; `tick query` mostra tempo médio de tick e percentis. 1.20.3+. https://minecraft.wiki/w/Commands/tick . Paper 1.21.11 expõe `ServerTickManager.setTickRate/requestGameToSprint`: https://jd.papermc.io/paper/1.21.11/org/bukkit/ServerTickManager.html (r3). Em 26.3 snapshot 1 só mudou o tratamento de erro de `step`/`sprint stop` (wiki acima). Existência no Paper 26.x: NÃO VERIFICADO diretamente (só a wiki vanilla).
- Paper: `paper.playerconnection.keepalive` = 30 (segundos, propriedade de sistema `-D`). https://docs.papermc.io/paper/reference/system-properties/ . A busca achou o patch do Paper com `Long.getLong("paper.playerconnection.keepalive", 30) * 1000` (mirror não oficial).
- Paper `packet-limiter.all-packets`: max-packet-rate 500, interval 7 s, action KICK. https://docs.papermc.io/paper/reference/global-configuration . Ou seja ~71 pacotes/s por jogador. O Mineflayer manda ~1 pacote de posição por tick de física (20/s a 1x). A 3x seriam 60/s só de movimento, perto do limite. A 2x (40/s) passa. INFERÊNCIA sobre a contagem de pacotes do bot.
- Vanilla limita pacotes de movimento por tick do servidor: mais de 5 desde o último tick vira "moved too quickly" e o contador volta a 1; a checagem de distância escala com o número de pacotes recebidos. Fonte secundária (Mojira): https://bugs.mojang.com/browse/MC-258862 . Paper pode mudar: NÃO VERIFICADO. Consequência: bot a 20 Hz em servidor a 40 TPS manda 1 pacote a cada 2 ticks e anda a meia velocidade do mundo; para ficar em lockstep o bot precisa de 1 pacote por tick do servidor (física a 40 Hz). Players a mais de 20 TPS não ficam mais rápidos (https://bugs-legacy.mojang.com/browse/MC-267511, bug report, "Works As Intended").
- ReFS block cloning: cópia vira operação de metadado; origem e destino no mesmo volume ReFS; mesmo setting de integrity streams; máx. 8175 regiões por bloco físico; "a partir do Windows 11 24H2 e Server 2025 o block cloning ocorre nativamente em operações de cópia suportadas". https://learn.microsoft.com/en-us/windows-server/storage/refs/block-cloning . Dev Drive: formato ReFS, mínimo 50 GB, pode ser VHDX, clone suportado a partir do 24H2, Defender em performance mode se marcado como trusted; volume existente não converte (só formata). https://learn.microsoft.com/en-us/windows/dev-drive/ . O PC é Windows 11 build 26200 (ambiente da sessão).
- Node `fs.copyFile` com `COPYFILE_FICLONE`: se a plataforma não clona, cai para cópia normal. Comportamento em Windows/ReFS: NÃO VERIFICADO (a página do Node foi lida só em parte; resposta veio de memória do modelo). Testar com `COPYFILE_FICLONE_FORCE`, que falha se não clonar.
- Paper 26.1 mudou o layout do mundo (dimensões em `world/dimensions/minecraft/...`) e o upgrade de mundo "não pode ser revertido". https://papermc.io/news/26-1 . O snapshot pristine atual é 1.21.11; migrar para 26.x refaz o pristine (e a pregeneração) e quebra a comparação com baselines antigos.
- `region-file-compression` aceita deflate, lz4, none; `none` aumenta muito o tamanho e faz sentido com compressão do sistema de arquivos. https://docs.papermc.io/paper/reference/server-properties . Valor atual: deflate (server/diamonds.properties:54).
- JVM: `-XX:+AutoCreateSharedArchive -XX:SharedArchiveFile=...` existe desde o JDK 19 (JDK-8261455); ganho de startup depende da aplicação (exemplo Red Hat ~47% em app pequena). https://openjdk.org/jeps/350 , https://developers.redhat.com/index.php/articles/2024/01/23/speed-java-application-startup-time-appcds . Start do Paper aqui: ~16 s (comentário em server.js:11).

## Relógios de parede no bot (para a Ideia 6)

Total: 80 ocorrências de setTimeout/setInterval/Date.now/performance.now em 18 arquivos de `bot/`. Os que dependem de tempo real e precisam escalar por k (ou trocar por relógio de jogo):
- Prazo do run: `eval.js:236` (`deadline: start + minutes * 60000`), `agent.js:566` (`Date.now() >= deadline`), `agent.js:207` (`msLeft`), duração gravada em `eval.js:246,260`.
- Planejador, tudo em ms de parede como orçamento de jogo: `planner.js:78` RETURN_BEFORE_MS 8 min, :100 EARLY_SEAL 10 min, :112 NIGHT_WAIT 15 min, :123-125 ASCENT 1/12/20 min, :135 WALK_CAP 10 min, :144 SPARE_BUDGET 8 min, :147 PREP_MIN 20 min.
- Skills: `skills.js:23,26,74` (GO_UP 60 s/360 s, REST 60 s), :96 timeout de skill, :159-161 watchdog de stuck (amostras por Date.now), :204/1398/1419/1483 esperas por `Date.now()+ms`, SKILL_CAP_MS em :288-296.
- Não escalar (tempo real mesmo): `eval.js:29` e `worker.js:15` SPAWN_MS, `eval.js:173,187` guarda de RAM, `server.js:11` START_MS, medidor de 60 s em `worker.js:30`.
- Fora do bot, no pathfinder (wall-clock, padrões): thinkTimeout 5000 ms, tickTimeout 40 ms, stuck 3500 ms sem progresso (docs/research/reliability.md:31, https://raw.githubusercontent.com/PrismarineJS/mineflayer-pathfinder/master/index.js). Nenhum aparece em `bot/` (padrões não sobrescritos).
- Já existe a anotação em docs/research/eval-method.md:48 (lockstep + relógio de jogo, "viabilidade baixa", ganho 1,3-2x não verificado). Esta pesquisa detalha o que mudar e como testar barato.

---

## Ideia 1: Restore parcial por slot (copiar só os .mca do lote, ou nem restaurar)

- Por que pesa: o lote mexe em 12 slots (~190 de 9503 arquivos) mas `restore()` apaga e copia 14 GB / 9503 arquivos (server.js:137-144). Em vez disso, manter o mundo da instância e re-copiar do pristine só `region/entities/poi` das regiões de cada slot do lote anterior (r.X.Z calculado de `slots.json` x/z e raio 256 = 3x3 regiões no pior caso), mais `level.dat`, e apagar `playerdata`/`stats`/`advancements`. Dado que o eval roda `save-off` (eval.js:280), é possível que o disco quase não mude; a fonte é contraditória (Mojira diz que o `stop` grava o mundo mesmo com save-off, corrigido em 15w46a; Spigot diz que descarrega não roda com save-off). Não resolvido: o teste abaixo decide.
- Ganho esperado (x): estim. 4 min -> ~15-30 s por lote. Run de 60 min: 1,05x. Cenário de 6 min: ~1,6x. Risco de ganho: o custo real pode ser outro (Ideia 4).
- Chance %: 70%
- Risco de fidelidade %: 5% (mundo sujo: chunk de lote anterior, playerdata com inventário, level.dat com hora/regras alteradas; mitiga com hash de verificação)
- Teste barato (<=1h, como): com o servidor parado, `Get-FileHash` do pristine versus o mundo da instância logo após um lote real (ou depois de rodar uma instância 6 min de cenário). Se só `level.dat`/playerdata diferem, restore = 2 arquivos + pastas. Senão, script que copia só os .mca das regiões dos slots usados e compara o hash dos outros. Medir com `Measure-Command`. Nada disso muda o código; faz em cópia do mundo.
- Critério para desistir: diferença de hash em arquivos fora dos slots do lote (mundo não isolado por slot) ou economia < 60 s por lote.
- Status: não testada

## Ideia 2: Pré-copiar o próximo lote em paralelo e trocar por rename (double buffer)

- Por que pesa: o restore é serial: a instância espera ~4 min antes do próximo lote. A fila já entrega o próximo (batch, arm) assim que a instância livra (eval.js:349-359). Dá para saber o próximo lote ao começar o atual e montar `diamonds.next/` enquanto os bots rodam 60 min; no fim `rename` (O(1) no mesmo volume) e `rmSync` do mundo velho em segundo plano. Remove o restore do caminho crítico mesmo se a cópia continuar lenta.
- Ganho esperado (x): estim. 1,06x em run de 60 min (4 de ~64 min); cenário 6 min ~1,7x. Custo de disco: +14 GB por instância (4 x 14 = 56 GB extra; 342 GB livres, overnight-loop.md:32). Sem a Ideia 1 ou 3, a cópia concorrente briga com o servidor por I/O.
- Chance %: 65%
- Risco de fidelidade %: 3% (I/O concorrente pode derrubar TPS no início; o servidor só lê regiões já em disco)
- Teste barato (<=1h, como): com uma instância parada, rodar `robocopy`/cópia de 14 GB para um diretório novo enquanto outra instância ativa roda 5-6 min de cenário; ler TPS por `tps` no console nos 3 pontos (início/meio/fim) e compará-lo ao controle sem cópia. Registrar também o tempo da cópia.
- Critério para desistir: TPS mínimo < 19,5 durante a cópia, ou cópia concorrente mais lenta que o lote (não termina a tempo).
- Status: não testada

## Ideia 3: Snapshot em Dev Drive (ReFS) com block cloning

- Por que pesa: se pristine e mundos de instância ficam no mesmo volume ReFS, a cópia de 14 GB vira metadado (segundos) e só o que o servidor escreve ocupa espaço novo. Reduz também disco: 4 instâncias deixam de custar 56 GB. Um VHDX Dev Drive permite fazer isso sem repartir o disco.
- Ganho esperado (x): estim. restore de 4 min para ~10-40 s (não há benchmark de Minecraft; o ganho depende de o Node/`cpSync` clonar). 1,05x em 60 min; cenário ~1,6x. Combina com Ideia 2.
- Chance %: 45% (pontos incertos: `fs.cpSync` clona em ReFS? Windows 11 24H2+ clona na cópia nativa; Node usa o libuv; NÃO VERIFICADO. Plano B: `robocopy`/`cmd /c copy`/PowerShell `Copy-Item`, que usam CopyFile nativo)
- Risco de fidelidade %: 2% (I/O de VHDX é um pouco mais lento; 8175 clones máx. por bloco; escrita em bloco compartilhado faz allocate-on-write)
- Teste barato (<=1h, como): admin: criar VHDX Dev Drive de 60 GB (Settings > Storage > Disks & volumes, ou `Format-Volume -DriveLetter X -DevDrive` num volume novo), `fsutil devdrv trust X:`, copiar uma pasta de ~1 GB de .mca com `Copy-Item`, medir tempo contra NTFS; depois um script Node curto com `fs.copyFile(a, b, fs.constants.COPYFILE_FICLONE_FORCE)` para ver se a flag funciona. Só então copiar o pristine inteiro (precisa de espaço: ~14 GB + instâncias).
- Critério para desistir: cópia de 1 GB em Dev Drive não é pelo menos 5x mais rápida que em NTFS, ou o servidor nesse VHDX perde TPS/tempo de chunk. Reversível: apagar o VHDX.
- Status: não testada

## Ideia 4: Antivírus fora do caminho (Defender) e custo por arquivo

- Por que pesa: 14 GB em 9503 arquivos a ~58 MB/s sugere custo por arquivo (Defender em tempo real analisa cada .mca escrito; NTFS cria metadados). Hipótese NÃO VERIFICADA, nenhum log de I/O foi lido. O Dev Drive documenta Defender em "performance mode" (varredura assíncrona) para volume trusted. Exclusão de pasta em NTFS é o equivalente mais simples (decisão de segurança do dono: só server/ e snapshots/, nunca bot/ ou a pasta de perfil).
- Ganho esperado (x): incerto. Estim. de 1,0x a 2x só no restore (0 a 2 min por lote). Em 60 min: 1,00-1,03x.
- Chance %: 35%
- Risco de fidelidade %: 0% na lógica. Risco de segurança: exclusão do Defender precisa de aprovação do dono.
- Teste barato (<=1h, como): sem mudar nada, medir o restore de uma cópia de 2 GB do pristine (`Measure-Command { Copy-Item ... -Recurse }`) e, na mesma hora, `Get-MpPerformanceReport`/Resource Monitor para ver quanto vem do MsMpEng. Se ele consome CPU durante a cópia, pedir autorização e repetir com a exclusão numa pasta de teste.
- Critério para desistir: MsMpEng < 10% do tempo da cópia, ou o dono recusar a exclusão.
- Status: não testada

## Ideia 5: Medir o teto de aceleração antes de mexer no bot (`/tick query`, spark, atraso do event loop)

- Por que pesa: a pergunta "2x ou 5x?" depende de três números que ninguém mediu: MSPT p95 da thread principal do Paper com 12 bots (limite do servidor = 1000/MSPT TPS), atraso p99 do event loop do Node por worker (worker.js:30 já mede `monitorEventLoopDelay` a cada 60 s) e CPU total. `tick query` mostra tempo médio de tick e percentis (wiki Commands/tick). Também testar os limites de config: keepalive 30 s e packet-limiter 500/7 s.
- Ganho esperado (x): decide o k realista. Sem ganho direto. Estim. com os dados indiretos: k = 2 só se MSPT p95 < ~22 ms; k = 3 pouco provável; k = 5 não (a thread principal do Paper e o event loop do Node são únicos).
- Chance %: 90% de obter o número
- Risco de fidelidade %: 0% (só leitura)
- Teste barato (<=1h, como): durante um lote real de cenário (6 min), rodar `tick query` no console 3 vezes (início, meio, fim) e salvar p50/p95/p99; ler as linhas do medidor do worker (loop p99); PowerShell `Get-CimInstance Win32_Processor` (núcleos) e `typeperf "\Processor(_Total)\% Processor Time" -sc 60`. Opcional, com um servidor vazio ou 1 bot: `tick rate 40` por 60 s e olhar `tick query` para ver se o servidor sustenta 40 TPS com 12 bots simulados.
- Critério para desistir: MSPT p95 > 30 ms com 12 bots (k >= 1,5 impossível sem reduzir bots por servidor, o que gasta RAM).
- Status: não testada

## Ideia 6: Dilatação 2x em lockstep (`tick rate 40` + física do bot a 40 Hz + relógio de jogo)

- Por que pesa: é a única alavanca que ataca os 60 min. Tudo que importa ao bot e ao mundo conta em ticks. A 2x o run de 60 min de jogo leva 30 min de relógio. Requisitos juntos: (a) servidor `/tick rate 40`; (b) bot com 1 pacote por tick do servidor, ou seja, `PHYSICS_INTERVAL_MS = 25` e acumulador a 25 ms por tick simulado de 0,05 s (hoje as duas coisas vêm de uma constante só, :14-15; linhas 182-183 também reenviam posição "1000 ms" de parede a cada segundo, vira 500 ms de parede); (c) um `clock.now()` global = início + (Date.now() - início) x k no lugar de `Date.now()` nos arquivos listados acima, com `setTimeout(ms / k)`; (d) pathfinder com stuck/think ajustados; (e) `-Dpaper.playerconnection.keepalive` e packet-limiter com folga (a 2x ainda cabe em 500/7 s). Sem (b) o bot anda a meia velocidade relativa e os mobs ganham ticks livres (era o risco de r3 e eval-method.md:48).
- Ganho esperado (x): 1,8x no tempo de teste de 60 min se MSPT permitir e o CPU total ficar < 85% (estim., k = 2 com ~10% de perdas de catch-up). Com 4 instâncias o CPU dobra (estim.), então talvez 3 instâncias a 2x (3 x 12 bots em 30 min) contra 4 a 1x (4 x 12 em 60 min): por runs/hora dá 1,5x contra 1x, mas por tempo de um teste A/B dá 1,8x. A decisão depende do objetivo do dono (latência por teste).
- Chance %: 30% (maior risco: mais ticks por GC pause e pathfinder 40 ms de tickTimeout > período de 25 ms bloqueando o event loop: o bot perde ticks, o catch-up de 4 descarta tempo, vira atraso invisível)
- Risco de fidelidade %: 25% (efeito de ordem: IA de mob, dano e chunks chegam em ticks, mas a latência de rede e o tempo de CPU do bot por decisão não escalam; o bot "pensa" menos em ticks de jogo; checagem "moved too quickly" ainda é por pacote)
- Teste barato (<=1h, como): em CÓPIA do projeto (nada no repo): 1 servidor, 1 bot, mundo flat de teste (server.properties já existe). Patch local de `physics.js` com `PHYSICS_INTERVAL_MS = 25` (ou `setInterval` com 25 e `timeAccumulator` a 25 ms), `/tick rate 40`; mandar o bot andar 200 blocos retos e cavar um túnel de 20 blocos; comparar ticks de jogo (`bot.time.age`) contra posição e relógio de parede com a corrida a 1x. Aceitar se: posição final e ticks iguais (±1%), zero kicks, `tick query` p95 < 25 ms, event loop p99 < 20 ms. Depois, 12 bots em cenário s1 de 6 min a 1x e a 2x nos mesmos 24 slots pareados (diamante em 6 min, mortes, stuck).
- Critério para desistir: diferença de ticks/posição > 3% a 2x, qualquer kick por packet-limiter/keepalive/"moved too quickly", loop p99 > 25 ms, ou cenário s1 pareado fora do ruído (eval-method.md: 24 runs só mostram ~25 pontos de efeito).
- Status: não testada

## Ideia 7: JVM e config do Paper só para dar folga de MSPT (G1 com heap maior só se medido)

- Por que pesa: se a Ideia 5 mostrar MSPT justo, as pausas de GC viram ticks perdidos a 2x. Opções com fonte: manter G1 (Aikar) e checar GC log por pausas > 25 ms; `-XX:+AlwaysPreTouch` evita page-fault no meio do run (o r7 notou que hoje não está ligado); `-XX:NativeMemoryTracking=summary` + `jcmd VM.native_memory` mede os ~0,6 GB fora do heap (r7). ZGC: sem prova independente (r3). `Paper.WorkerThreadCount` padrão = metade dos núcleos físicos por instância (docs system-properties): com 4 instâncias, oversubscrição de threads de chunk; só testar se o CPU saturar.
- Ganho esperado (x): 1,0x direto. Só protege a Ideia 6. Estim. de redução de pausas: nenhum número independente (NÃO VERIFICADO).
- Chance %: 25%
- Risco de fidelidade %: 0% (GC não muda a lógica)
- Teste barato (<=1h, como): ligar `-Xlog:gc*:file=gc.log` e `-XX:+AlwaysPreTouch` numa instância de 6 min de cenário, contar pausas > 25 ms e comparar RSS e MSPT p95 ao controle. Um flag por vez.
- Critério para desistir: pausas > 25 ms já são < 1 por minuto no controle, ou RSS sobe > 0,3 GB por instância (RAM é o limite, r7).
- Status: não testada

---

## Ideias descartadas

- **`/tick sprint` direto (sem lockstep do bot).** O bot roda a 20 Hz de parede; o sprint empurra o mundo mais rápido que o bot. Mobs, plantas e lava agem entre decisões do bot (r3, eval-method.md:48). Fidelidade baixa.
- **`/tick rate` 5x ou mais.** Thread principal do Paper e event loop do Node únicos; o limite de pacotes (500/7 s, ~71/s por jogador) e o `tickTimeout` 40 ms do pathfinder inviabilizam acima de ~3x (INFERÊNCIA). Só reavaliar depois da Ideia 5.
- **`/tick freeze` + `/tick step` por tick (lockstep exato).** 12 bots em processos Node diferentes teriam que sincronizar a cada tick; o custo de coordenação por RCON/console passa o ganho.
- **Sprint seletivo (só quando todos os bots do lote estão parados).** Os 12 bots raramente estão ociosos juntos, e exigiria o mesmo relógio de jogo da Ideia 6 sem o ganho contínuo.
- **Hardlinks/junctions para compartilhar região entre instâncias.** O servidor escreve nos .mca (chunks de lava/água, entidades, mineração descarregada): um hardlink gravado no lugar corrompe o pristine. Só clone com copy-on-write (Ideia 3) é seguro. (Paper 26.1 tem `paper.disableWorldSymlinkValidation`, o que confirma que symlink de mundo é tratado como risco.)
- **RAM disk (ImDisk).** Mundo de 14 GB x 4 instâncias = 56 GB; a RAM (32 GB) já é o limite (r7, r8). Não cabe. Só a ideia de apontar só os slots do lote (Ideia 1) caberia (~0,3 GB por lote), e sem ganho adicional sobre a Ideia 1.
- **`region-file-compression=none`.** Aumenta o tamanho (docs Paper) e, sem clone, aumenta o tempo de cópia. Só combinaria com a Ideia 3 (clone), onde a cópia deixa de depender do tamanho; ganho em CPU de chunk não tem fonte. Mudaria também o pristine.
- **Reusar a JVM entre lotes (descarregar e criar mundo por plugin).** Startup ~16 s (server.js:11): máximo ~0,4% de um lote de 60 min. Risco de vazamento de estado de chunk/entidade entre lotes. Não vale.
- **AppCDS/`AutoCreateSharedArchive`.** Mesma conta: economiza segundos de 16 s de startup.
- **ZGC/Shenandoah para reduzir RSS.** Evidência fraca ou contrária (r3, r7). Só como parte da Ideia 7 se o GC log mostrar problema.
- **Mundo flat + só região relevante.** Muda a geração de caverna/minério, o ponto de medição. Descartado por fidelidade (a Ideia 1 já corta o I/O sem mudar o mundo).
- **Trocar de servidor (Pumpkin, Minestom, Horizon, Folia).** Já descartado em r3/r7 por fidelidade e sem Mineflayer comprovado.

## Não verificado (lista)

- Núcleos da CPU; MSPT p95 atual com 12 bots; atraso p99 do event loop (worker.js:30 já grava, valores não lidos).
- `/tick` no Paper 26.x (só wiki vanilla e Paper 1.21.11 Javadoc).
- Se `fs.cpSync`/`copyFile(FICLONE)` clona em ReFS no Windows via libuv.
- Se o disco do pristine é SSD/NVMe/HDD; se Defender é a causa dos 4 min.
- Se o `stop` grava o mundo com `save-off` (fontes contraditórias) e se o disco muda entre lotes.
- Limites exatos de movimento do Paper (se muda "moved too quickly") e a contagem real de pacotes do Mineflayer por segundo.
- `misc.catchup-ticks` (padrão 5) do global-configuration: semântica não lida; não usado aqui.
