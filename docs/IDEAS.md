# Ideias consolidadas (r11 a r14)

Data: 2026-11-22. Fontes: `docs/research/r11-cubic-loading.md`, `r12-time-and-io.md`, `r13-ai-ideas.md`, `r14-simulators.md`. r9 não foi lido (não existia).

## Meta do dono

- Meta: pelo menos 20 ideias promissoras.
- Testar sem medo: cada teste é barato, reversível e feito em cópia ou em arquivo novo.
- Tempo de teste A/B mínimo: o menor teste que ainda separa sinal de ruído.

## Legenda das colunas

- **ID**: número do IDEAS.md (I = promissora, D = descartada).
- **Fonte**: relatório e número da ideia (`r11 #1` = r11, Ideia 1). Quando duas fontes trazem a mesma ideia, as duas aparecem.
- **Por que pesa**: motivo, tirado do relatório.
- **Ganho esperado**: valor copiado do relatório. "estim." e "INFERÊNCIA" vêm do próprio relatório, não foram medidos aqui.
- **Chance %** e **Risco %**: julgamento dos autores dos relatórios, não medido. Risco é risco de fidelidade, salvo quando dito.
- **Teste barato (<=1h)**: teste que o relatório descreve.
- **Critério para desistir**: limite copiado do relatório.
- **Status**: todas "não testada".

## Ideias promissoras

| ID | Ideia | Fonte | Por que pesa | Ganho esperado | Chance % | Risco % | Teste barato (<=1h) | Critério para desistir | Status |
|---|---|---|---|---|---|---|---|---|---|
| I01 | Medir quanto do heap é dado de chunk (porta de entrada) | r11 #1 | Se dado de seção for ~10% da RAM, a esfera não compensa. Premissa do dono, sem número. | 0x direto (decide o resto) | 90 | 0 | (a) Node: `process.memoryUsage()` e heapdump com viewDistance far contra tiny, somando bytes de `bot.world`. (b) Servidor: `jcmd GC.class_histogram` com 1 bot, view-distance 3 contra 6. | Dado de chunk (servidor + Node) < 25% da RAM por bot | não testada |
| I02 | Filtro de seções no Node: trocar seções fora da esfera por uniforme compartilhado | r11 #2 | Node custa ~0,11 GB/bot e guarda 24 seções x 169 colunas. Não exige tocar no servidor. | 1,3-2x no Node (INFERÊNCIA); 0 no servidor | 50 | 15-25 | Em `chunkColumnLoad`, trocar seções com \|centro - bot\| > 3 cubos por `SingleValueContainer`. Medir `process.memoryUsage()` e rodar `eval.js` pareado nos slots 100-111. | Queda de RAM do Node < 20%, ou diamantes/min fora do ruído em rodada pareada | não testada |
| I03 | Qual preenchimento é seguro (barrier, bedrock, pedra, ar, null) | r11 #3 | O preenchimento define se o bot cai, cava no vazio ou fica cego. | 0x direto; remove o risco principal de I02 e I04 | 70 | 5 com barrier/bedrock; 30+ com ar | Sem servidor: `prismarine-world` sintético, corredor de 50 blocos, borda com cada material, pathfinder com goal 10 blocos além da borda. Registrar queda, cavar e travamento. | Nenhum material evita queda, cavar ou travamento | não testada |
| I04 | Servidor Minestom lendo mundo pré-gerado por seção (esfera no servidor, fidelidade exata) | r11 #4 | Único caminho com ganho real de servidor e minério idêntico: só lê Anvil por seção, nada é gerado em tempo de run. | Teórico 5-20x no dado de chunk; total provável 1,1-2x (depende de I01) | 10 | 40-60 | Sem Minestom. Script offline (`prismarine-provider-anvil` ou `anvil-parser`) sobre as regiões pré-geradas: contar seções não uniformes na esfera raio 3 e em view 3/6, e somar bytes. | Razão esfera / view 6 pior que 8x, ou I01 mostrar dado de chunk < 25% da RAM | não testada |
| I05 | Reduzir a altura do mundo por data pack (24 seções para ~10) | r11 #7 | Sem mexer em servidor. Menos seções por coluna no servidor e no Node. Ganho só nas seções com conteúdo acima do corte. | INFERÊNCIA 1,1-1,3x | 35 | 20-30 | Dimension type custom com `min_y -64` e `height` menor; mesma seed; gerar ~9x9 chunks nas duas versões; comparar blocos e diamante abaixo de Y 0; medir heap com 1 bot. | Qualquer diferença de bloco em Y < 0 contra vanilla, ou queda de heap < 10% | não testada |
| I06 | Restore parcial por slot (copiar só os .mca do lote, ou nem restaurar) | r12 #1 | `restore()` apaga e copia 14 GB / 9503 arquivos (server.js:137-144), ~4 min por lote. | estim. 4 min para 15-30 s por lote; 60 min: 1,05x; 6 min: ~1,6x | 70 | 5 | `Get-FileHash` do pristine contra o mundo da instância logo após um lote real (ou após 6 min de cenário). `Measure-Command` no restore. Feito em cópia do mundo. | Diferença de hash em arquivos fora dos slots do lote, ou economia < 60 s por lote | não testada |
| I07 | Pré-copiar o próximo lote em paralelo e trocar por rename (double buffer) | r12 #2 | Restore é serial; a instância espera ~4 min. Rename é O(1) no mesmo volume. | estim. 1,06x em 60 min; 1,7x em 6 min. Custo: +14 GB por instância | 65 | 3 | Com uma instância parada, copiar 14 GB para pasta nova enquanto outra roda 5-6 min de cenário. TPS em início, meio e fim, contra controle sem cópia. Registrar tempo da cópia. | TPS mínimo < 19,5 durante a cópia, ou cópia mais lenta que o lote | não testada |
| I08 | Snapshot em Dev Drive (ReFS) com block cloning | r12 #3 | Cópia de 14 GB vira metadado; 4 instâncias deixam de custar 56 GB de disco. | estim. restore de 4 min para 10-40 s; 60 min: 1,05x; cenário: ~1,6x | 45 | 2 | Admin: VHDX Dev Drive de 60 GB (`Format-Volume -DevDrive`, `fsutil devdrv trust`). `Copy-Item` de 1 GB contra NTFS, medir. Depois script Node com `fs.copyFile(..., COPYFILE_FICLONE_FORCE)`. | Cópia de 1 GB não ser pelo menos 5x mais rápida que NTFS, ou servidor perder TPS | não testada |
| I09 | Antivírus fora do caminho (Defender) e custo por arquivo | r12 #4 | 14 GB em 9503 arquivos a ~58 MB/s sugere custo por arquivo. Hipótese não verificada. | 1,0-2x só no restore; 60 min: 1,00-1,03x | 35 | 0 na lógica; segurança exige aprovação do dono | `Measure-Command` de cópia de 2 GB do pristine e `Get-MpPerformanceReport` na mesma hora. | MsMpEng < 10% do tempo da cópia, ou dono recusar a exclusão | não testada |
| I10 | Medir o teto de aceleração antes de mexer no bot (`/tick query`, atraso do event loop, CPU) | r12 #5 | "2x ou 5x?" depende de MSPT p95, atraso do event loop e CPU. Nenhum foi medido. TPS 19,9 esconde o MSPT. | Sem ganho direto; decide o k realista | 90 | 0 (só leitura) | Durante lote real de 6 min: `tick query` 3 vezes (p50, p95, p99); linhas de loop do worker; `Get-CimInstance Win32_Processor`; `typeperf`. | MSPT p95 > 30 ms com 12 bots | não testada |
| I11 | Dilatação 2x em lockstep (`tick rate 40` + física do bot a 40 Hz + relógio de jogo) | r12 #6 + r14 #6 (mesma ideia) | Única alavanca que ataca os 60 min. Tudo que importa ao bot e ao mundo conta em ticks. | r12: 1,8x em 60 min se MSPT e CPU permitirem. r14: estim. 3-10x | r12: 30; r14: 20 | r12: 25; r14: 55 | r12: em cópia do projeto, 1 servidor, 1 bot, `PHYSICS_INTERVAL_MS = 25`, andar 200 blocos e cavar 20; comparar `bot.time.age` com posição. r14: 1 bot parado, `/tick rate 100` por 30 s, depois dois runs com e sem escala. | Diferença de ticks ou posição > 3% a 2x; qualquer kick; loop p99 > 25 ms; cenário s1 fora do ruído | não testada |
| I12 | Sobrevivência e risco competitivo com o tempo parcial de cada run | r13 #1 | Run `stuck` aos 8 min vira "0" e perde informação. Separa "reduz stuck" de "troca stuck por morte". | ~1,3x a 2x de poder para o mesmo n (palpite) | 45 | 10 | Node lê `eval.jsonl` dos braços de 60 min: log-rank em `minutes` (evento = reason != timeout) e incidência acumulada por causa. Comparar com McNemar de `deposited >= 1` nos mesmos dados. | Log-rank não acha o que McNemar acha em 5 de 5 pares, ou < ~100 eventos por braço | não testada |
| I13 | Avaliação contrafactual (IPS / doubly robust) dos 6 parâmetros sorteados | r13 #2 | Parâmetros sorteados uniformes por slot (agent.js:126-138): política aleatória com propensão conhecida. | Mapa de sensibilidade com ~600+ slots em vez de 24; poupa 1-3 rodadas de A/B | 25 | 15 | Node filtra por `commit` e booleanas idênticos. Regressão logística de `deposited >= 1` nos 6 parâmetros. AUC em metade dos slots prevendo a outra metade. | AUC fora da amostra < 0,55 e nenhum \|z\| > 2,5 em 2 commits distintos | não testada |
| I14 | Prediction-Powered Inference: cenário curto como predição, run completa como rótulo | r13 #3 | Usa as 2555 linhas de cenário sem exigir proxy perfeito. IC continua válido se errar. | IC encolhe até (1 - rho^2) (NV); só se correlação > ~0,5 | 20 | 20 | Node lista `arm` com linhas em `scenario` e em run de 60 min. Se houver >= 6 braços, Spearman entre taxa de `firstDiamondMs` e taxa de `deposited >= 1`. | Menos de 6 braços na interseção, ou Spearman < 0,4 | não testada |
| I15 | Simulador semi-Markov dos skills, ajustado dos traces (sem voxels) | r13 #4 + r14 #3 (mesma ideia) | Traces guardam a sequência de skills. Simula runs em segundos. r13: prioriza correções. r14: usa 5991 linhas de eval. | r13: descarta ~3 de 5 candidatos sem rodar. r14: ~10^6x por episódio | 35 (r13 e r14) | r13: 25; r14: 60 | r13: node lê traces, tabela de transições por skill, duração por skill, simula 1.000 runs, compara fração com depósito e `minutes`. r14: ajustar duração e taxa de sucesso por skill em runs timeout, stuck e death; simular 10^4 runs; comparar `reason`. | r13: fração simulada fora de ±10 pontos, ou < ~100 runs com trace. r14: stuck simulado < 10% ou > 40% (real 25%) | não testada |
| I16 | Agrupamento automático de falhas de stuck, sem LLM | r13 #5 | 38% stuck é a maior perda. Falta agrupamento reproduzível, não mais parâmetros. | Achar 1-2 causas não nomeadas. Não é poder estatístico | 50 | 10 | Node agrupa registros finais de traces `stuck` por (`lastFailure.skill`, `lastFailure.reason`, chave de `failSigs`, faixa de y, picareta > 0). Mostrar 10 maiores grupos. Sem LLM. | Nenhum grupo cobre >= 10% das falhas, ou o grupo dominante já é a picareta | não testada |
| I17 | Fork a partir de checkpoint (Go-Explore) com mesmo estado | r13 #6 | Compara variantes do mesmo estado difícil sem repetir 30 min de abertura. | Até ~2-3x menos tempo por run (r13) | 25 | 30 | Com servidor: salvar 1 estado, restaurar 12 vezes com o mesmo braço, medir concordância. Offline: concordância de runs repetidas no mesmo slot e braço (repetição por slot = 77%). | Concordância do fork <= 77% | não testada |
| I18 | Bandit contextual de recuperação, dentro da run | r13 #8 | Recuperação é regra fixa. Bandit escolhe entre 2-4 ações por contexto de falha. | Atinge o teto da correção manual (~+15 a +19 pontos para picareta, R6); extra incerto | 20 | 30 | Offline: para cada par (`failSig` anterior, skill escolhido), fração em que o `failSig` some nos próximos 5 registros. | Taxas de resolução diferem < 15 pontos, ou < 30 amostras por par | não testada |
| I19 | Micro-simulador JS só da mineração funda, com a interface de ações do bot | r14 #1 | Fundo é ~1/3 do tempo e o único trecho em que A/B curto funciona (r8). Roda sem JVM, rede ou timer de 50 ms. | estim. 10^4-10^5x em runs/h para varrer `veinScan`, `returnAt`, `fleeHealth`, `branchY`, `spacing`, `tunnelLength` | 45 (15 se depender de pathfinding) | 50 | Chão 3D `Uint8Array` 64x64x80 com minério sorteado da distribuição medida em 20 slots. Bot de brinquedo: escavar túnel de L a cada `spacing`, picareta de durabilidade 250. Comparar diamantes/min e picareta gasta com runs s3 reais. | Sinal de `veinScan` não aparece, ou ordem de 3+ parâmetros conhecidos sai trocada | não testada |
| I20 | Gate de fidelidade por correlação de postos nos pares do `eval.jsonl` | r14 #2 | Sem isso nenhum simulador é confiável. É o critério objetivo para I19 e I15. | Evita meses de ajuste de sim errado; aprova só se rho >= 0,6 | 80 | 10 | Script em `analysis/` agrupa `eval.jsonl` por `params` e `difficulty`; imprime n e média de `deposited`; Spearman repetição contra repetição como teto (r10: 0,68 para `mined`). | Menos de ~8 configs com >= 20 slots em comum | não testada |
| I21 | Rounds de cenário empilhados em servidor reaproveitado (sem reinício) | r14 #4 | ~4 min de overhead para 6 min de cenário (r8). Teleporte para slots novos elimina o restart. | estim. ~360 para ~550 episódios/h, 1,5x | 60 | 10 | 12 bots s3, 3 rounds seguidos de 6 min nos slots 100-135 sem reiniciar. RSS e TPS por round; `deposited` e stuck do round 1 contra o round 3 nos mesmos slots. | RSS cresce > 1 GB por round, TPS < 18, ou round 3 diverge do 1 além do ruído (kappa 0,52) | não testada |
| I22 | Várias arenas por servidor em mundo mínimo (só a fatia funda) | r14 #5 | Limite é RAM por instância. Mundo recortado com y -64..-30 carrega menos chunks por bot. | estim. 1,3-2x episódios por GB; batch 25-35% mais curto (r8), não medido | 35 | 25 | Copiar só as regiões dos slots 100-123 para mundo novo (nunca tocar no original de 14 GB). Rodar s3. Comparar RSS e tempo de batch com o mundo cheio. | Economia < 1 min por batch, ou RSS não cai >= 0,3 GB por instância | não testada |
| I23 | Pular ticks ociosos (comer, esperar, andar em trecho conhecido) com sprint seletivo | r14 #7 | Ociosidade noturna 11% e shelter 12% do tempo (r8). Evita o problema de r3 porque o bot fica parado. | estim. 1,1-1,2x em run completo | 40 | 35 | Contar nos logs quanto tempo real o bot passa em `shelter`, `eat` e `wait` sem dano. Esse é o teto do ganho. | Teto < 8% do tempo do run, ou 1 morte a mais por 20 runs no A/B | não testada |
| I24 | Multi-fidelidade: sim para peneirar, s3 curto para afinar, 60 min real só para finalistas | r14 #8 | Passo caro roda com 3-5 finalistas em vez de 20. | estim. 4-10x em minutos de servidor real por A/B decidido (se passar o gate de I20) | 50 | 30 | Retroagir: pegar um A/B já decidido (veinScan). Ordenar só com os primeiros 12 slots e ver se mantém o top-3 da ordenação com 60 slots. | Vencedor real fora dos 3 primeiros em mais de 1 de 5 retroações | não testada |

Total de promissoras: 24.

## Descartadas

| ID | Ideia | Fonte | Motivo |
|---|---|---|---|
| D01 | Gerar por cubo com minério idêntico ao vanilla (provar que não dá) | r11 #5 | Chance 5%. Decoração escreve nos 8 vizinhos e depende de cavernas de vizinhança. Sem ganho de RAM de run. |
| D02 | Spike de leitura do Horizon (esfera em Rust) | r11 #6 | Chance 3%. Horizon é 26.3 e o Mineflayer vai até 26.1 (r1). Bloqueado por processo do projeto. |
| D03 | Usar OpenCubicChunks, Cubic Reworked ou C2Chunk direto | r11 (descartadas) | Exigem o mesmo mod em todo cliente. Mineflayer não fala o protocolo de cubos. Só servem de referência. |
| D04 | Proxy de rede que zera seções (node-minecraft-protocol entre Paper e bots) | r11 (descartadas) | Mesmo ganho de I02, só no Node, com mais peças. Plano B se I02 for invasivo. |
| D05 | Pumpkin e Valence como servidor | r11 (descartadas) | Worldgen incompleto ou sem versão declarada; sem prova de Mineflayer. |
| D06 | Baixar simulation-distance como atalho de "esfera" | r11 (descartadas) | Já descartado em r7: muda o cap de mobs de 58% para 28%. |
| D07 | Preencher com `null` (não enviar a coluna) | r11 (descartadas) | Pathfinder trata como intransponível; a busca de diamante fica cega. Só I03 pode reabrir. |
| D08 | `/tick sprint` direto, sem lockstep do bot | r12 (descartadas) | Bot roda a 20 Hz de parede; mobs e lava agem entre decisões. Fidelidade baixa (r3). |
| D09 | `/tick rate` de 5x ou mais | r12 (descartadas) | Thread principal do Paper e event loop do Node são únicos. Limite de pacotes e `tickTimeout` 40 ms inviabilizam acima de ~3x (INFERÊNCIA). |
| D10 | `/tick freeze` + `/tick step` por tick (lockstep exato) | r12 (descartadas) | 12 processos Node teriam de sincronizar a cada tick. Custo de RCON passa o ganho. |
| D11 | Sprint seletivo só quando todos os bots estão ociosos | r12 (descartadas) | Os 12 bots raramente ficam ociosos juntos. Exige o mesmo relógio de I11 sem ganho contínuo. |
| D12 | Hardlinks ou junctions para compartilhar região entre instâncias | r12 (descartadas) | Servidor escreve nos .mca; um hardlink corrompe o pristine. Só clone copy-on-write (I08) é seguro. |
| D13 | RAM disk (ImDisk) para o mundo | r12 (descartadas) | 14 GB x 4 instâncias = 56 GB; a RAM tem 32 GB. Só caberia o recorte de I06. |
| D14 | `region-file-compression=none` | r12 (descartadas) | Aumenta o tamanho (docs Paper). Sem clone, aumenta o tempo de cópia. Muda o pristine. |
| D15 | Reusar a JVM entre lotes; AppCDS | r12 (descartadas) | Startup ~16 s: máximo ~0,4% de um lote de 60 min. Risco de vazamento de estado entre lotes. |
| D16 | Ajuste de GC e JVM como ganho direto (G1 com heap, AlwaysPreTouch, GC log) | r12 #7 | Ganho direto 1,0x; só protege I11. Reabrir só se I10 mostrar pausas de GC relevantes. |
| D17 | Covariáveis do slot (`surface`, `y`) em regressão ou pós-estratificação | r13 #7 | Chance 15%. Phi entre slots é de -0,2 a 0,4 (R6). Critério de AUC <= 0,55 provável. |
| D18 | Cox com covariáveis das 36 chaves; Fine-Gray; IPS puro nas chaves booleanas | r13 (descartadas) | Sobreajuste com ~100-300 eventos; Fine-Gray soma CIF acima de 1; chaves não foram sorteadas por slot. |
| D19 | LLM no loop de ação | r13 (descartadas) | Custo de API, regra do projeto (r2). |
| D20 | Porte do sim para Rust ou JAX | r14 #9 | Chance 15%. Só faz sentido se o sim JS ficar abaixo de 10^5 passos/s (teste de I19). Duas implementações podem divergir. |
| D21 | Craftium, MineStudio, MineRL, Malmo, MineWorld, Mindcraft, Crafter/Craftax prontos, flying-squid | r14 (descartadas) | Outro jogo, outra API, Python ou versão antiga do jogo, FPS baixo, ou stack com LLM. Sem transferência para o planner JS. |

Total de descartadas: 21.

## Ordem sugerida de testes

### Os 6 mais baratos, sem servidor

1. **I03**: preenchimento seguro, `prismarine-world` sintético (chance 70%).
2. **I20**: gate de correlação de postos no `eval.jsonl` (chance 80%).
3. **I12**: sobrevivência com tempo parcial, leitura de `eval.jsonl` (chance 45%).
4. **I16**: agrupamento de falhas de stuck nos traces, sem LLM (chance 50%).
5. **I04**: contagem offline de seções com conteúdo nas regiões pré-geradas (chance 10%; teste barato, resultado útil).
6. **I13**: regressão de parâmetros sorteados, leitura de `eval.jsonl` (chance 25%).

### Demais sem servidor

- I15 (simulador semi-Markov), I19 (micro-simulador de mineração funda), I14 (PPI, pode ser inviável por falta de 6 braços), I09 (cópia de 2 GB com medição de Defender, exige aprovação do dono para qualquer exclusão).

### Com servidor

- I01 (medição de heap, Node e servidor), I10 (`tick query` em lote real), I06 e I07 (restore), I08 (Dev Drive, exige admin), I02 (filtro de seções no Node, depois A/B pareado), I05 (altura do mundo), I11 (lockstep 2x), I21 (rounds empilhados), I22 (arenas), I23 (ticks ociosos), I24 (multi-fidelidade), I17 (fork de checkpoint), I18 (bandit, com código novo).

## Incertezas herdadas (não verificado)

- **r11**: forma da região de carga do OpenCubicChunks (esfera ou cilindro); física do Mineflayer com `blockAt` null sob o bot; bytes reais por seção no Node e na JVM; datas de último commit de Horizon, Minestom, Valence e Pumpkin.
- **r12**: núcleos de CPU da máquina; MSPT p95 atual com 12 bots; se `fs.cpSync` e `COPYFILE_FICLONE` clonam em ReFS no Windows; se o `stop` grava o mundo com `save-off` (fontes contraditórias); se Defender é a causa dos 4 min; limites de "moved too quickly" no Paper; `/tick` no Paper 26.x.
- **r13**: `reason: stuck` é decidido pelo bot ou pelo harness; quantos traces são de runs completas; regra exata de `deaths` (pode ser 1 com `reason: timeout`); nenhum script Node foi executado (contagens por grep).
- **r14**: `/tick freeze` e `/tick step` no Paper; efeito de `/tick sprint` em spawn de mob e durabilidade; passos/s reais do Craftium; número de configs de `params` com >= 20 slots em comum (não contado); parâmetros exatos de geração de diamante 1.18+/26.x.
- **Geral**: chances e riscos dos relatórios são julgamento, não medida.

## Revisão do crítico (2026-11-22)

Veredito: meta de 20 atingida em número (24), não em substância. Restam ~10 ideias distintas com ganho próprio; I01, I03, I10 e I20 só medem.

**Ganhos contados duas vezes:** I06, I07, I08, I21, I22 atacam o mesmo overhead de ~4 min por lote (conta uma vez). Em A/B de 60 min o ganho é ~1,05x; os 1,6x valem só para lotes de cenário de ~6 min. I11 aparece como 1,8x (r12) e 3-10x (r14); r12 e D09 limitam a ~2-3x, e só se MSPT p95 < ~22 ms. I02 só atinge o Node (~1/3 da RAM): total ~1,1-1,2x. I15/I19/I24 são a mesma família e dependem de I20.

**Fidelidade:** I11 é aceleração (contra a regra do dono; risco real ~25-55%). Cortar I23 (pula ticks no shelter, janela de mobs) e I05 (min_y/height muda o worldgen 1.18+). Risco de I21 e I22 está subestimado.

**Dependências:** I02, I04, I05 só valem se I01 e I03 derem certo. I15, I19, I24, I14 dependem de I20 (>= 8 configs com >= 20 slots em comum, ainda não contado). I11 depende de I10. I06/I07/I08 são alternativas.

**Voltam à lista (vieram do r7):** viewDistance 4 só nos bots (-15 a -30% RAM do Node, chance 55%); NMT e flags de footprint do JVM (pode liberar um 5º servidor); 16 bots por servidor (~5%).

**Cair:** I23, I05, I17, I18, I14, I09, I13, I22; I04 vira só contagem offline dentro de I01.

**Lacunas que ninguém propôs (G1-G4):**
- G1: parada sequencial (SPRT/mSPRT) no A/B, com desfecho contínuo (`mined`, `firstDiamondMs`; Spearman de repetição 0,68 em `mined`, r10). Ataca os 60 min direto, sem mexer na fidelidade.
- G2: reaproveitar o controle já medido (baselines 100-159), com cuidado de deriva de commit.
- G3: encerrar o run no primeiro depósito se o desfecho for binário (não verificado se o harness já faz).
- G4: backtest de G1 em A/B já decididos (veinScan, noToolFix 100-123).

**Ordem de ações:** (1) I12 + I20 + contagens no `eval.jsonl`, sem servidor; (2) backtest de G1; (3) I16 nos traces de stuck; (4) uma instrumentação com servidor num lote de ~6 min (tick query, memoryUsage por bot, NMT, CPU; depois viewDistance 4 nos bots); (5) I06 com hash do mundo.
