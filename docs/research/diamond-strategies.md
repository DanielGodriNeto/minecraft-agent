# Estratégias para subir sucesso e diamantes/h

Data: 2026-11-20. Somente leitura: nenhum código, git ou servidor foi tocado.
Complementa `docs/research/mining_strategy_hypotheses.md` (H1-H10, não repetidos aqui), `docs/RESEARCH_REPORT_2026-10.md` e `docs/MEMORY.md`.

## Conflitos a resolver antes de decidir

- **Dificuldade:** `docs/MEMORY.md` diz normal (decisão de 20/11/2026, F0.1). `docs/IMPROVEMENT_PLAN.md` §8 diz easy. Esta pesquisa assume normal. O item 3 muda de tamanho conforme a dificuldade.
- **Baseline:** `RESEARCH_REPORT_2026-10.md` dá 67,6% de banco e 38,1% de stuck (1329 runs). `analysis/measure/FINDINGS.md` §4 dá 58,0% (2402 runs). Congelar um só antes de comparar (item 6).

## Já testado, não reproposto

veinScan (só tempo até o 1º diamante), branchY, spacing 2/4/6, tunnelLength, returnAt, earlyBank, watchdog, recovery, spawnEscape, earlySeal e SPAREPICK. A réplica SPAREPICK (200-223) ainda não foi lida. Os itens abaixo são mecanismos novos ou ligados à causa do desgaste.

## Fatos verificados nas fontes

- **Diamante, 1.18+** ([minecraft.wiki Diamond_Ore](https://minecraft.wiki/w/Diamond_Ore)): quatro lotes. Lote 1: 7 veios de 1-5, Y 16 a -63, 50% de pular se exposto ao ar. Lote 2: 1 veio de 1-23 por 1/9 de chunk, 70% de pular. Lote 3: 4 veios de 1-10, nunca encostados no ar, Y 16 a -63. Lote 4: 2 veios de 1-10, Y -4 a -63, 50% de pular. Pico de deepslate em -58/-59.
- **Spawn hostil** ([minecraft.wiki Mob_spawning](https://minecraft.wiki/w/Mob_spawning)): na Java overworld, luz do céu ≤ 7 e luz de bloco 0 no ponto. Nenhum spawn a menos de 24 blocos do jogador. Cavernas sem céu têm luz de céu 0, então o spawn depende só da luz de bloco.
- **Pathfinder** ([PrismarineJS mineflayer-pathfinder](https://github.com/PrismarineJS/mineflayer-pathfinder)): `thinkTimeout` 5000 ms, `tickTimeout` 40 ms, `canDig` true, `digCost` 1, `maxDropDown` 4, `allowParkour` true por padrão. O bot já sobrescreve `allowParkour` em `skillMovements`.
- **Mineração** ([minecraft.wiki Tutorials/Mining](https://minecraft.wiki/w/Tutorials/Mining)): espaçamento ~6 dá ~1,7% de diamante por bloco removido. Espaçamento 5 perde veios pequenos. Teste 1x1 para baixo (100 amostras, citado no wiki): 62% bedrock, 27% caverna, 8% lava, 3% ravina.

## Ranking

### 1. Recuperar picareta gasta por craft no lugar (stuck)

- **Efeito esperado:** atacar a maior fatia de stuck (38%). `analysis/measure/FINDINGS.md:179`: 12 de 14 stuck no braço medido são picareta gasta seguida de `craft no_tool` ou `go_up not_reached`. `FINDINGS.md:192`: o SPAREPICK não atrasou a perda da última picareta. Alvo a definir pelo baseline congelado.
- **Evidência:** `RESEARCH_REPORT_2026-10.md` item 1. O watchdog do Mindcraft (<2 blocos em 20 s) é citado no report, sem link verificado.
- **Mecanismo:** quando a picareta quebra, montar bancada e picareta com material perto (`nearbyOrPlaced`), em vez de subir para craftar. Outra opção: craftar a próxima picareta antes da última quebrar (limiar de durabilidade).
- **Risco:** baixo para segurança. Gasta madeira e cobble. Se o craft falhar, o bot fica sem picareta, mas já está nesse estado hoje.
- **Switch A/B:** `ARM=craftInPlace=1` (param novo, lido por `parseArm` em `bot/eval.js:218`).
- **Arquivo:** `bot/skills.js`, função de craft e `nearbyOrPlaced`.

### 2. Caminhar sem escavar no trânsito (desgaste e tempo)

- **Efeito esperado:** menos durabilidade gasta no trânsito vertical, que é 45% de uma run boa (report, seção 2). Menos tempo de escavação de caminho.
- **Evidência:** pathfinder README (`canDig` true, `digCost` 1). Que o pathfinder usa a picareta equipada para escavar é o comportamento vanilla, mas não verificado no código do bot.
- **Mecanismo:** em `skillMovements`, `movements.canDig = false` quando o destino é um caminho já cavado (escada ou túnel). Se o `goto` falhar, reexecutar com `canDig = true`.
- **Risco:** mais `goto` falhos, que podem subir o stuck. Precisa de fallback explícito e de contagem de falhas.
- **Switch A/B:** `ARM=gotoDig=0`.
- **Arquivo:** `bot/skills.js:113-118` (`skillMovements`). `scaffoldMovements` fica igual.

### 3. Minerar à noite no fundo, com luz no túnel (idle 11%)

- **Efeito esperado:** trocar a espera do amanhecer (~10 pontos, `FINDINGS.md:77`) por mineração. Parte dos 11% de tempo parado sai.
- **Evidência:** spawn hostil exige luz de bloco 0 no ponto ([Mob_spawning](https://minecraft.wiki/w/Mob_spawning)). Tocha no túnel protege o próprio túnel, não as cavernas abertas por ele.
- **Mecanismo:** de noite, o planner continua no fundo, colocando tocha a cada N blocos (N a medir) e evitando caverna escura. O comportamento atual de subir ou esperar precisa ser lido antes em `bot/planner.js`.
- **Risco:** mobs em caverna escura. O efeito depende da dificuldade (normal, ver conflito acima). Sem medir a luz real, o efeito é uma hipótese.
- **Switch A/B:** `ARM=nightDeep=1`.
- **Arquivo:** `bot/planner.js` (prioridade noturna) e `bot/skills.js` (espera).

### 4. Espada de pedra e ataque no ritmo do cooldown (mortes 15%)

- **Efeito esperado:** menos mortes em combate. Sem espada, o bot bate com picareta ou mão a cada ~12 ticks (report, seção 2).
- **Evidência:** `RESEARCH_REPORT_2026-10.md` item 2. O cálculo de "espada ~2,5x o dano por segundo" é estimativa, não medição. Valores de dano e cooldown do datapack 1.21.11 não foram verificados (ver não verificados).
- **Mecanismo:** craftar espada de pedra (2 cobble e 1 graveto) com o resto das ferramentas. Atacar só quando o cooldown liberar. Em túnel 1x2, colocar só 1 bloco à frente, em vez de selar a célula inteira.
- **Risco:** custo extra de cobble. Trocar de slot pode deixar a picareta fora da mão na hora de cavar. Precisa de checagem de slot ativo.
- **Switch A/B:** `ARM=stoneSword=1`.
- **Arquivo:** `bot/skills.js`, função de ataque e equipamento (nome a confirmar ao ler o código).

### 5. Subir pela escada já cavada (trânsito de volta)

- **Efeito esperado:** o bot usa a escada que já cavou na descida. Menos `goto` no trânsito de volta.
- **Evidência:** `bot/skills.js` já tem `stairStep`, `stairRefusal` e checagem de lava (`skills.js:589-613`, `:977-1012`). H9 cobre a descida em escada; este item cobre a subida reaproveitada. Sem medição ainda.
- **Mecanismo:** guardar o caminho da descida (coordenadas dos degraus) e usá-lo na subida. Se um degrau faltar, cair para o pathfinder.
- **Risco:** degraus podem ter sido refeitos ou ter água e lava. Já há checagem por `nearLava`, mas não por água nova.
- **Switch A/B:** `ARM=ascendStairs=1`.
- **Arquivo:** `bot/skills.js`, `stairStep` e a subida (a função de subida precisa ser confirmada no código).

### 6. Medir com baseline congelado e métricas de processo (pré-requisito)

- **Efeito esperado:** sem isso, 1-5 aparecem como "sem efeito". `RESEARCH_REPORT` item 1: 24 runs só detectam ~25 pontos. `FINDINGS.md:143`: 48 pares não resolvem 0,5 mortes por run.
- **Mecanismo:** congelar um commit e um conjunto de slots (100-199, 72 pareadas). Medir mortes/h, % stuck, % tempo parado e diamantes/h. Calcular o poder antes de cada A/B.
- **Risco:** nenhum de código. Custo de tempo de servidor.
- **Switch:** nenhum. É regra de análise.
- **Arquivo:** saída de `eval.js` e `analysis/`.

## Não verificado (marcar como pendente)

- MineDojo e bots de diamante em Mineflayer: não pesquisados nesta sessão.
- Baritone (`MineProcess`): só o resultado de busca foi visto em [cabaletta/baritone](https://github.com/cabaletta/baritone). O código de mineração não foi lido.
- Valores de dano, cooldown de ataque e durabilidade no datapack 1.21.11: conflitam entre fontes. Confirmar antes de implementar 4.
- Status de anti-xray no servidor: desconhecido.
- Voyager ([arXiv 2305.16291](https://arxiv.org/abs/2305.16291)): trata currículo e biblioteca de skills, sem detalhe de picareta. Não se aplica direto a um planner escrito à mão.

## Próximo passo sugerido

Ler `bot/planner.js` e a função de ataque em `bot/skills.js` antes de implementar 3 e 4. Implementar 1 primeiro: é o maior alvo e o switch é pequeno. Não implementar nada até o baseline do item 6 estar congelado.
