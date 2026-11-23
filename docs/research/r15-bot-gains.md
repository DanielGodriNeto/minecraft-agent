# R15: por que o bot termina stuck e morre, e 8 mudanças de comportamento

Data: 2026-11-22. Somente leitura (repo, `logs/eval.jsonl` por Grep, saídas já existentes em `analysis/measure/`) mais web. Nenhum servidor, bot ou eval foi iniciado. Não consegui rodar scripts (Bash indisponível), então não há cálculo novo sobre o log: os números vêm de `FINDINGS.md`, `funnel_stats.out.txt`, `reanalysis.out.txt`, `MEMORY.md` e dos docs R5/R8/R10. Linhas marcadas **[inf]** são inferência minha; **[nv]** = não verificado.

## 1. Por que termina stuck e morre

Base: E60c (easy, 60 min, controle, n=1186; `analysis/measure/funnel_stats.out.txt`). Fins: timeout 45,4%, stuck 39,6%, morte 13,7%. O normal-30min atual (N30c, n=60) tem stuck 0% e mortes 3,3%: stuck é fenômeno de run longo (desgaste), não de início.

### 1.1 Stuck (470 runs no E60c)

| Causa | Evidência | Peso |
|---|---|---|
| Fim da cadeia de picaretas: sem picareta no fim, com cobble (132-232), gravetos e bancada na mochila | `FINDINGS.md`: 12 de 14 stuck medidos; no_tool em 27,9% dos stuck E60c e 69,7% no L90 | dominante |
| `go_up:not_reached` sem picareta e sem movimento | último fail em 142/470 stuck (30%) | segunda maior |
| `craft:no_tool` (mesa/cobble/gravetos presentes, falha mesmo assim) | 80/470 (17%) | |
| `explore:hazard` 63, `explore:not_found` 38, `explore:timeout` 18, `dig_down:blocked` 18, `deposit:no_chest` 11 | mesma tabela | cauda |
| Quando: 215 stuck depois do 1º depósito, 255 antes; mediana min 33; 64% terminam em y>0 | idem | |

Gift ablation (90 min, 24 pares, `FINDINGS.md`): stuck base 7, diamondpick 1. Em s1 (1 picareta) stuck 54%, em s3 (4 picaretas) 8% (`r10-scenario-stuck.md`), mas o rendimento não sobe. **Leitura:** stuck é sintoma de picareta zerada sem saída, não de falta de minério. Mas **[inf]** parte do ganho de matar stuck é só prolongar o run no mesmo ritmo (~7/h), e runs stuck pré-banco (255) rendem menos que a média.

Custo **[inf]**: 215 stuck pós-banco perdem a mediana de ~27 min restantes a ~7/h, ~3,2 diamantes cada, ~680 diamantes (+17% sobre os 3906 banked). Stuck pré-banco acrescenta +420 a +840 se o run se recuperasse na média. Teto de remover todo stuck: +15% a +40% da produção do E60c. Remoção real será bem menor (recovery deu +5pp, SPAREPICK +4pp; ver §3).

### 1.2 Mortes (1055 no E60c, 0,89/run)

- Causa: zumbi 45,7%, esqueleto ~15%, ar desconhecido (queda) ~12%, aranha 7%, afogamento 5%, lava 2% (`FINDINGS.md`, n=1964).
- Onde: superfície 39% (e 69% das mortes ocorrem em flee/shelter), 0..60 32%, fundo só 15%. 71,7% das primeiras mortes vêm depois da picareta de ferro, mediana min 23,2: é a viagem de ida/volta ao banco e a noite, não a mineração funda.
- Selagem falha com mob adjacente (0/10; com mob a 3+ blocos 10/10). Mortalidade em shelter ~50% quando começa após golpe de mob adjacente, 3-5% senão. 52% das selagens por ameaça falham. Luta: picareta de ferro 0/10, espada de pedra 1/10, espada de ferro 5/10 (`combat_baseline.md`).
- Custo: 602 diamantes perdidos na morte (15% do banked); 14,8% dos runs que minam nunca bancam. Mais ~12-15 min de reconstrução por morte **[inf]**: 18-22% da hora. Total ~25-35% do potencial **[inf]**, teto, não ganho realista.
- Armadura: corta dano por golpe 40-60%, mas mortes só ~13%, e banked caiu (4,63 vs 7,33). Não é alavanca.

## 2. Jogadores e bots versus o bot

- Geração (fato): pico em Y -58/-59; abaixo de -54 ar de aquífero é lava; ar exposto anula 50-70% da geração. Fonte: [Diamond_Ore](https://minecraft.wiki/w/Diamond_Ore), [Aquifer](https://minecraft.wiki/w/Aquifer), resumo em `r5-diamond-play.md`. O bot já minera em Y -58; Y -53 evita o lago de lava, mas é guia SEO, trade-off não medido [nv].
- Espaçamento de ramos ~6 é o mais eficiente por bloco, mas a simulação é anterior à 1.18 [nv para 1.21]. Em s1 branchY/spacing/tunnelLength não mostraram efeito (`night-log.md`), então não é onde está o ganho.
- Ferramentas (fato): o wiki manda levar picaretas de reserva (pedra para pedra, ferro/diamante para minério), tochas em pilha, balde de água para queda em lava e Mending/Unbreaking ([Tutorials/Mining](https://minecraft.wiki/w/Tutorials/Mining); li só os primeiros 100k caracteres). O bot não tem tocha, balde, nem picareta de diamante (só tier lists no código).
- Bots: Voyager desbloqueia a árvore de tecnologia até 15,3x mais rápido que o estado da arte e tem diamante como último marco, via biblioteca de skills ([arXiv 2305.16291](https://arxiv.org/abs/2305.16291)); número exato da linha "diamond" não recuperado [nv]. VPT com RL: picareta de diamante em ~2,5% de episódios de 10 min, ferro ~80%, diamante ~20% ([OpenAI VPT](https://openai.com/index/vpt)). Ambos medem tempo até o 1º diamante/picareta, não banco por hora com retorno seguro: o problema do repo (execução e retorno) não está neles. Mindcraft e MineDojo mineração: não pesquisei [nv].
- Reddit bloqueado; "o que jogador faz" vem de wiki e guias SEO (baixa confiança).
- Conclusão: o bot já segue o padrão (Y -58, ramos, picareta de ferro para minério). Diferença real é equipamento (balde, picareta de diamante, tocha) e o que fazer quando a picareta acaba. Isso bate com os dados: 38% stuck por picareta, mortes na superfície.

## 3. Mudanças de comportamento (ordem de ganho esperado)

Ganho em pontos do gate (ou diamantes/h). Todos os intervalos são **[inf]**, o MDE mediano dos A/B é 24pp (`reanalysis.out.txt`), então com 24 pares só se vê ~25pp; usar o teste curto indicado e depois o par pareado em 100-123.

**M1. Escape de picareta zerada: `pillar_out`/`dig_out` por padrão (e `craft` sem picareta usa cobble+gravetos+bancada na mochila).**
- Ataca: `go_up:not_reached` (30% dos stuck) e `craft:no_tool` (17%), ambos com cobble na mochila.
- Ganho: stuck -20 a -40% relativo (de 39,6% para ~25-32%), ~+2 a +5 pontos de gate, +0,3 a +0,8 diamantes/h **[inf]**. Base: recovery +5,2pp (reanalysis), sozinho não bastou.
- Chance: 50%. Risco de regressão: baixo-médio (ações extras podem causar queda/morte; noToolFix dobrou mortes, 17 vs 37, causa não entendida).
- Switch: `recovery=true` já existe; estender com `noPickEscape=true` (novo).
- Teste mínimo: cenário novo "s1c": 1 picareta quase gasta (durabilidade 5) + 8 cobble + mesa + gravetos no Y -58; medir fração que craft/sobe em 6 min. 48 pares.

**M2. Estoque de picaretas: fabricar picareta de pedra proativamente enquanto há cobble/gravetos/mesa, antes de zerar.**
- Ataca: o mesmo fim da cadeia, antes dele. `spareStep` hoje só quer reserva se picks<2 ou pickLeft<20 e picks<3; SPAREPICK deu banked 139→174 (n.s.), mortes p=0,049, stuck não caiu.
- Ganho: +1 a +4 pontos, +0,2 a +0,6/h. Chance 35%. Risco: gasta tempo e a picareta de pedra é pior que a de ferro para minério.
- Switch: `spareAlways=true` já existe (não medido isolado); medir ele.
- Teste: `gift=s3` já mostra stuck 8%; comparar `gift=s1c,spareAlways` contra `gift=s1c` em 48 pares.

**M3. Fabricar picareta de diamante quando houver 3 diamantes e a ferro estiver abaixo de 50% (1561 usos vs 250).**
- Ataca: desgaste (picareta zera 6x mais devagar). Evidência: gift `diamondpick` stuck 1 vs 7 em 90 min (24 pares), banked 7,21 vs 7,33 (empate), mortes altas (2,08/run) no braço presente.
- Ganho: stuck -60%, banked neutro a +10% **[inf]**; custa 3 diamantes (~25 min de produção de 3 diamantes, ~0,4h). Chance 55% de reduzir stuck, 25% de aumentar banked.
- Risco: gastar 3 diamantes em run curto (30 min). Fazer só se stuck for medido como o custo.
- Switch: novo `craftDiamondPick=true`, ativado com `diamonds>=3 && ironLeft<120`.
- Teste: `gift=s4` (3 diamantes, ferro quase gasto), 6 min, medir se craftou e sobreviveu; depois `s3`.

**M4. Menos exposição na superfície: banco no fundo (baú de retorno cavado perto do nível de mineração) ou viagem de volta só de dia.**
- Ataca: 71% das mortes na superfície/0-60, 69% em flee/shelter, 602 diamantes perdidos na morte.
- Ganho: -20 a -40% de mortes, +0,5 a +1,0 diamante/h. Chance 25%. Alto custo: o harness só conta o baú do spawn (2 blocos a leste), então precisa de mudança de métrica e de arquitetura, o que é decisão do dono.
- Alternativa barata: `nightDeep=true` (não medido) e `wantsReturn` só de dia. Teste: trace-analysis das mortes por hora do dia (derivável de `time set 0`), sem run novo.

**M5. Espada de ferro/pedra mais cedo e lutar em vez de selar quando o mob está a ≤2 blocos.**
- Ataca: selagem falha com mob adjacente (0/10), 52% falham, 50% de mortalidade após golpe adjacente. Luta: espada ferro 5/10.
- Ganho: -10 a -25% de mortes, +1 a +3 pontos. Chance 40%. Risco: média (luta pode piorar em sala aberta; `fightFix`/`earlySeal` deram +2pp, n.s.).
- Switch: `fightFix`, `earlySeal` existentes; novo `swordFirst=true`.
- Teste: `combat_baseline` (zumbi adjacente, 10 por braço): espada de ferro mais luta vs selar; só serve se >=7/10.

**M6. Sem tochas, mas com tampão de lava e balde de água (ou ao menos recuo imediato de lava e proibir dig_down sobre ar).**
- Ataca: lava 2,3% das mortes + queda ~12% (ar desconhecido). Wiki manda balde de água para queda em lava.
- Ganho: -1 a -4% do total de mortes, ~+0,5 ponto. Chance 20%. Baixo valor absoluto; só vale como segurança. Custo de código alto (bucket não existe no bot).
- Switch: `bucket=true` novo. Teste: cenário de lava em Y -58 com `gift=bucket`; medir sobrevivência em 6 min.

**M7. Kit de casa: baú com picaretas/comida/espada no spawn, para o respawn pular a árvore de tecnologia (~8 min de prep).**
- Ataca: 11,7% da vida em prep + ~12-15 min de reconstrução por morte.
- Ganho: +0,5 a +1,5 diamantes/h em runs com morte **[inf]**. Chance 45%. Risco: baú consumido por drop fora de ordem; o harness conta só o baú do spawn.
- Switch: `homeKit=true` (novo). Teste: matar o bot por `/kill` em Y>0 (cenário de morte controlada), medir min até o banco seguinte.

**M8. Seguir o veio (veinFollow) em vez de veinScan distante; usar veinScan só até raio local.**
- Ataca: desgaste por bloco cavado e tempo (veinScan cortou stuck em s1: 11% vs 53%, e ~156 s até o 1º diamante).
- Ganho: stuck s1 -40% relativo; +0,3 a +0,6 diamantes/h em run completo **[inf]**. Chance 40%. Risco: detours (histórico do veinScan).
- Switch: `veinScan` e novo `veinFollow` (IMPROVEMENT_PLAN l.113).
- Teste: `gift=s3` (stuck baixo isola efeito), 48 pares.

## 4. Primeiro passo barato (antes de qualquer run)

I16 de `IDEAS.md` (cluster dos traços stuck por lastFailure/failSigs/banda de y/picareta>0) separa M1 de M2 sem custo de servidor. Honestidade: não tive Bash para calcular isso aqui. Ele custa só leitura de `logs/trace-*.jsonl`. Faça isso, escolha M1 ou M2, depois M3.

## 5. Recomendação

Ordem: I16 (trace) -> M1 (escape) -> M3 (diamantes para picareta) -> M5 (luta adjacente). M4 e M7 só com decisão do dono (arquitetura). M6 e M8 por último.

## 6. Não verificado

- Todos os ganhos acima são faixas minhas, não medidas; custos por causa são aproximações (sem recálculo no log).
- Linha "diamond" da Tabela 1 do Voyager; Mindcraft e MineDojo/VPT para mineração segura.
- Se `noToolFix` dobrou mortes por causa real ou ruído (23 pares, 17 vs 37 mortes).
- Y -53 vs -59 e espaçamento em 1.21 (só guias SEO).
- Contagem exata do `eval.js` (5991 linhas; stuck 1942, timeout 3649, morte 347 por Grep).

Sources: [Diamond_Ore](https://minecraft.wiki/w/Diamond_Ore), [Aquifer](https://minecraft.wiki/w/Aquifer), [Tutorials/Mining](https://minecraft.wiki/w/Tutorials/Mining), [Voyager](https://arxiv.org/abs/2305.16291), [VPT](https://openai.com/index/vpt).
