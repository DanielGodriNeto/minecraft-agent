# Passo 1: discordância (d) e correlação (rho) em pares A/B

Data: 2026-11-21. Fonte: `logs/eval.jsonl` (leitura apenas; a eval ainda roda, então o arquivo pode crescer).

## Escopo e método

- **Filtro:** `minutes > 30`, sem `invalid`, sem `reason` = `harness` ou `lost`. Sobram 2287 linhas de 5910. Os motivos restantes (stuck, deaths, timeout, error, disconnected) entram.
- **Sucesso:** `deposited >= 1`. Igual a `deposited > 0` para contagens inteiras (`analysis/build.js` usa a segunda forma).
- **Pareamento:** agrupa por `commit | difficulty | env`. Braços só são comparados dentro do mesmo grupo. Cada par precisa de pelo menos 8 slots em comum.
- **Corrida por slot e braço:** usa a primeira corrida cronológica. As corridas extras são contadas, mas não entram.
- **Estatística por par:** `b` = A sucede e B falha; `c` = A falha e B sucede. `d = (b+c)/n`. `phi` é a correlação dos resultados de A e B no slot. McNemar exato (binomial bilateral). McNemar com correção de continuidade (qui²) fica no script, não na tabela.
- **MDE80:** `(1,96 + 0,84) * sqrt(d/n)`, em pontos percentuais, com o `d` observado. É uma aproximação, não poder pré-registrado.
- **Legenda de env:** TRACE = `TRACELOG=1`. LR+TEL = `LONGRUN=1` + `TELEMETRY=1`. LR = `LONGRUN=1`. `-` = sem env extra.

## Resultado em resumo

- **60 pares** com n >= 8, somando 996 pares slot-braço.
- **Dois pares com p < 0,05 (exato):**
  - Par 2: `85f497d` drownCap=1 vs drownCap=0, n=39, 82% vs 97%, b=0, c=6, p=0,031 (qui² 0,041).
  - Linha 47: `1f3e702` NOTOOLFIX=0 vs NIGHTDEEP=1, n=11, 45% vs 100%, b=0, c=6, p=0,031.
- **Nenhum passa a correção para 60 testes** (Bonferroni: 0,05/60 = 0,0008; Holm também não). Os dois achados são candidatos a teste de confirmação, não conclusões.
- **Discordância entre braços:** pooled d = 0,30; mediana d = 0,30.
- **Discordância de repetição** (mesmo slot, mesmo braço, mesmo grupo): 7 de 31 pares = 0,23. Concordância bruta 0,77, kappa 0,23.
- **Leitura:** a discordância entre braços (0,30) fica perto da discordância de um mesmo braço consigo mesmo (0,23). Boa parte do sinal pode ser ruído de execução. Isso não é prova: a amostra de repetição é pequena e vem de grupos diferentes.
- **Poder:** MDE80 mediano perto de 40 pontos. Só 3 pares ficam abaixo de 20 pontos (`7343f6e`, `85f497d`, `66924e0`). Diferenças menores que 30 pontos quase nunca são detectáveis com n < 30.
- **phi:** a maioria fica entre -0,2 e 0,4. O pareamento por slot ganha pouca variância nestes dados.

## Tabela dos 60 pares (ordenada por n)

| # | commit | dif | env | braço A | braço B | n | faixa | sucA | sucB | b | c | d | phi | p exato | MDE80 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | 7343f6e | easy | TRACE | recovery=0 | recovery=1 | 60 | 344-487 | 83% | 90% | 4 | 8 | 0,20 | 0,15 | 0,388 | 16,2 |
| 2 | 85f497d | easy | TRACE | drownCap=1 | drownCap=0 | 39 | 200-247 | 82% | 97% | 0 | 6 | 0,15 | 0,35 | **0,031** | 17,6 |
| 3 | b315234 | easy | TRACE | stationAbove=1 | stationAbove=0 | 34 | 248-295 | 85% | 88% | 3 | 4 | 0,21 | 0,11 | 1,000 | 21,8 |
| 4 | d7e72ac | easy | TRACE | watchdog=3 | watchdog=0 | 31 | 536-581 | 87% | 81% | 5 | 3 | 0,26 | 0,05 | 0,727 | 25,6 |
| 5 | eb7bbc6 | easy | TRACE | watchdog=1 | watchdog=0 | 30 | 297-342 | 73% | 87% | 1 | 5 | 0,20 | 0,43 | 0,219 | 22,9 |
| 6 | 1e41ccf | easy | - | pickFirst=0 | pickFirst=1 | 29 | 200-247 | 86% | 83% | 5 | 4 | 0,31 | -0,18 | 1,000 | 29,0 |
| 7 | fc48429 | easy | - | hazardGrace=1 | hazardGrace=0 | 28 | 249-295 | 93% | 86% | 3 | 1 | 0,14 | 0,28 | 0,625 | 20,0 |
| 8 | fc90487 | easy | TRACE | branchY=-58 | branchY=-53 | 26 | 394-438 | 81% | 77% | 3 | 2 | 0,19 | 0,43 | 1,000 | 24,1 |
| 9 | d7e72ac | easy | TRACE | watchdog=0 | watchdog=5 | 26 | 488-534 | 85% | 77% | 5 | 3 | 0,31 | 0,02 | 0,727 | 30,5 |
| 10 | 69d756f | easy | LR+TEL | earlySeal=1 | earlySeal=0 | 23 | 200-223 | 87% | 83% | 4 | 3 | 0,30 | -0,18 | 1,000 | 32,2 |
| 11 | 1700aa0 | easy | LR+TEL | SPAREPICK=0 | SPAREPICK=1 | 23 | 100-123 | 74% | 78% | 3 | 4 | 0,30 | 0,17 | 1,000 | 32,2 |
| 12 | 9b2076d | normal | LR+TEL | NOTOOLFIX=0 | NIGHTDEEP=1 | 23 | 148-171 | 70% | 48% | 8 | 3 | 0,48 | 0,07 | 0,227 | 40,4 |
| 13 | 9b2076d | normal | LR+TEL | NOTOOLFIX=1 | NOTOOLFIX=0 | 22 | 148-171 | 50% | 68% | 2 | 6 | 0,36 | 0,29 | 0,289 | 36,0 |
| 14 | 9b2076d | normal | LR+TEL | NOTOOLFIX=1 | NIGHTDEEP=1 | 22 | 148-171 | 50% | 45% | 5 | 4 | 0,41 | 0,18 | 1,000 | 38,2 |
| 15 | 39bdc63 | easy | - | crowdflee=0 | crowdflee=1 | 21 | 248-271 | 52% | 62% | 5 | 7 | 0,57 | -0,16 | 0,774 | 46,2 |
| 16 | 9b2076d | normal | LR+TEL | NIGHTDEEP=1 | FIGHTFIX=1 | 21 | 148-171 | 43% | 52% | 5 | 7 | 0,57 | -0,14 | 0,774 | 46,2 |
| 17 | 6996bf6 | easy | TRACE | spawnWalk=0 | spawnWalk=1 | 20 | 488-534 | 95% | 75% | 4 | 0 | 0,20 | 0,40 | 0,125 | 28,0 |
| 18 | 9b2076d | normal | LR+TEL | NOTOOLFIX=0 | FIGHTFIX=1 | 20 | 148-171 | 70% | 55% | 6 | 3 | 0,45 | 0,07 | 0,508 | 42,0 |
| 19 | 2a0aedd | easy | LR+TEL | earlySeal=1 | earlySeal=0 | 19 | 101-123 | 89% | 84% | 2 | 1 | 0,16 | 0,32 | 1,000 | 25,5 |
| 20 | 9b2076d | normal | LR+TEL | NOTOOLFIX=1 | FIGHTFIX=1 | 19 | 148-171 | 47% | 58% | 3 | 5 | 0,42 | 0,17 | 0,727 | 41,7 |
| 21 | e5ea73e | easy | TRACE | pickReady=1 | pickReady=0 | 18 | 536-583 | 94% | 94% | 1 | 1 | 0,11 | -0,06 | 1,000 | 22,0 |
| 22 | 76b1d6b | easy | - | shaft=1 | shaft=0 | 17 | 224-247 | 82% | 59% | 5 | 1 | 0,35 | 0,24 | 0,219 | 40,4 |
| 23 | 66924e0 | easy | TRACE | spawnEscape=1 | spawnEscape=0 | 17 | 297-319 | 88% | 94% | 0 | 1 | 0,06 | 0,68 | 1,000 | 16,5 |
| 24 | 716f1a2 | easy | TRACE | veinScan=1 | veinScan=0 | 16 | 404-427 | 100% | 88% | 2 | 0 | 0,13 | NaN | 0,500 | 24,8 |
| 25 | 76b1d6b | easy | - | reserve=0 | reserve=1 | 15 | 200-223 | 73% | 73% | 3 | 3 | 0,40 | -0,02 | 1,000 | 45,7 |
| 26 | 5aa313d | easy | - | localSurface=1 | localSurface=0 | 15 | 298-318 | 73% | 87% | 1 | 3 | 0,27 | 0,21 | 0,625 | 37,4 |
| 27 | 716f1a2 | easy | TRACE | earlyBank=1 | earlyBank=0 | 15 | 441-487 | 87% | 87% | 1 | 1 | 0,13 | 0,42 | 1,000 | 26,4 |
| 28 | bb103a6 | easy | - | nightAscent+branchRelocate+goUpLoop=1 | ...=0 | 13 | 272-293 | 92% | 69% | 4 | 1 | 0,38 | -0,19 | 0,375 | 48,2 |
| 29 | 41fb9d5 | easy | TRACE | veinScan=0 | veinScan=1 | 13 | 392-438 | 85% | 100% | 0 | 2 | 0,15 | NaN | 0,500 | 30,5 |
| 30 | 04004e9 | normal | LR+TEL | NOTOOLFIX=1 | NOTOOLFIX=0 | 12 | 100-111 | 58% | 83% | 1 | 4 | 0,42 | 0,08 | 0,375 | 52,2 |
| 31 | 04004e9 | normal | LR+TEL | NOTOOLFIX=1 | FIGHTFIX=1 | 12 | 100-111 | 58% | 58% | 2 | 2 | 0,33 | 0,31 | 1,000 | 46,7 |
| 32 | 04004e9 | normal | LR+TEL | NOTOOLFIX=0 | FIGHTFIX=1 | 12 | 100-111 | 83% | 58% | 4 | 1 | 0,42 | 0,08 | 0,375 | 52,2 |
| 33 | 37a62f3 | normal | LR+TEL | NOTOOLFIX=0 | NOTOOLFIX=1 | 12 | 124-135 | 50% | 25% | 4 | 1 | 0,42 | 0,19 | 0,375 | 52,2 |
| 34 | 1f3e702 | normal | LR+TEL | NOTOOLFIX=1 | NIGHTDEEP=1 | 12 | 136-147 | 67% | 100% | 0 | 4 | 0,33 | NaN | 0,125 | 46,7 |
| 35 | 372d2d1 | easy | LR | gift=spare | gift=diamondpick | 11 | 100-110 | 91% | 100% | 0 | 1 | 0,09 | NaN | 1,000 | 25,5 |
| 36 | 278538c | easy | LR | gift=spare | gift=diamondpick | 11 | 112-123 | 82% | 82% | 1 | 1 | 0,18 | 0,39 | 1,000 | 36,0 |
| 37 | 04004e9 | normal | LR+TEL | NOTOOLFIX=1 | NIGHTDEEP=1 | 11 | 100-111 | 64% | 73% | 2 | 3 | 0,45 | -0,04 | 1,000 | 57,0 |
| 38 | 04004e9 | normal | LR+TEL | NOTOOLFIX=0 | NIGHTDEEP=1 | 11 | 100-111 | 82% | 73% | 3 | 2 | 0,45 | -0,29 | 1,000 | 57,0 |
| 39 | 04004e9 | normal | LR+TEL | NIGHTDEEP=1 | FIGHTFIX=1 | 11 | 100-111 | 73% | 64% | 2 | 1 | 0,27 | 0,39 | 1,000 | 44,1 |
| 40 | 37a62f3 | normal | LR+TEL | NOTOOLFIX=0 | NIGHTDEEP=1 | 11 | 124-135 | 45% | 55% | 1 | 2 | 0,27 | 0,47 | 1,000 | 44,1 |
| 41 | 37a62f3 | normal | LR+TEL | NOTOOLFIX=0 | FIGHTFIX=1 | 11 | 124-135 | 55% | 73% | 1 | 3 | 0,36 | 0,26 | 0,625 | 50,9 |
| 42 | 37a62f3 | normal | LR+TEL | NOTOOLFIX=1 | NIGHTDEEP=1 | 11 | 124-135 | 27% | 55% | 2 | 5 | 0,64 | -0,26 | 0,453 | 67,4 |
| 43 | 37a62f3 | normal | LR+TEL | NOTOOLFIX=1 | FIGHTFIX=1 | 11 | 124-135 | 27% | 73% | 0 | 5 | 0,45 | 0,38 | 0,063 | 57,0 |
| 44 | 1f3e702 | normal | LR+TEL | FIGHTFIX=1 | NOTOOLFIX=1 | 11 | 136-146 | 64% | 64% | 1 | 1 | 0,18 | 0,61 | 1,000 | 36,0 |
| 45 | 1f3e702 | normal | LR+TEL | FIGHTFIX=1 | NIGHTDEEP=1 | 11 | 136-146 | 64% | 100% | 0 | 4 | 0,36 | NaN | 0,125 | 50,9 |
| 46 | 1f3e702 | normal | LR+TEL | NOTOOLFIX=0 | NOTOOLFIX=1 | 11 | 136-147 | 45% | 64% | 3 | 5 | 0,73 | -0,45 | 0,727 | 72,0 |
| 47 | 1f3e702 | normal | LR+TEL | NOTOOLFIX=0 | NIGHTDEEP=1 | 11 | 136-147 | 45% | 100% | 0 | 6 | 0,55 | NaN | **0,031** | 62,4 |
| 48 | 0817a37 | normal | LR+TEL | NOTOOLFIX=0 | NOTOOLFIX=1 | 11 | 388-399 | 82% | 73% | 2 | 1 | 0,27 | 0,24 | 1,000 | 44,1 |
| 49 | 278538c | easy | LR | gift=base | gift=diamondpick | 10 | 112-123 | 100% | 90% | 1 | 0 | 0,10 | NaN | 1,000 | 28,0 |
| 50 | 37a62f3 | normal | LR+TEL | NIGHTDEEP=1 | FIGHTFIX=1 | 10 | 124-135 | 50% | 70% | 2 | 4 | 0,60 | -0,22 | 0,688 | 68,6 |
| 51 | 1f3e702 | normal | LR+TEL | FIGHTFIX=1 | NOTOOLFIX=0 | 10 | 136-146 | 60% | 40% | 6 | 4 | 1,00 | -1,00 | 0,754 | 88,6 |
| 52 | 2a708c1 | easy | TRACE | veinScan=1 | veinScan=0 | 9 | 512-531 | 78% | 100% | 0 | 2 | 0,22 | NaN | 0,500 | 44,0 |
| 53 | 372d2d1 | easy | LR | gift=spare | gift=fortune2 | 9 | 100-110 | 89% | 67% | 3 | 1 | 0,44 | -0,25 | 0,625 | 62,3 |
| 54 | 372d2d1 | easy | LR | gift=fortune2 | gift=diamondpick | 9 | 100-110 | 67% | 100% | 0 | 3 | 0,33 | NaN | 0,250 | 53,9 |
| 55 | 278538c | easy | LR | gift=fortune2 | gift=diamondpick | 9 | 112-123 | 100% | 100% | 0 | 0 | 0,00 | NaN | 1,000 | 0,0 |
| 56 | 278538c | easy | LR | gift=spare | gift=base | 9 | 112-123 | 89% | 100% | 0 | 1 | 0,11 | NaN | 1,000 | 31,1 |
| 57 | 372d2d1 | easy | LR | gift=spare | gift=base | 8 | 100-110 | 88% | 88% | 1 | 1 | 0,25 | -0,14 | 1,000 | 49,5 |
| 58 | 372d2d1 | easy | LR | gift=base | gift=diamondpick | 8 | 100-110 | 88% | 100% | 0 | 1 | 0,13 | NaN | 1,000 | 35,0 |
| 59 | 278538c | easy | LR | gift=fortune2 | gift=spare | 8 | 112-123 | 100% | 88% | 1 | 0 | 0,13 | NaN | 1,000 | 35,0 |
| 60 | 278538c | easy | LR | gift=fortune2 | gift=base | 8 | 112-123 | 100% | 100% | 0 | 0 | 0,00 | NaN | 1,000 | 0,0 |

Notas da tabela:
- **phi = NaN** quando uma marginal é 0% ou 100%. **Pares 51 e 47** têm d = 1,00 e 0,55 sem casos concordantes suficientes; o phi do par 51 (-1,00) é degenerado.
- **MDE80 = 0,0** nos pares 55 e 60 porque d = 0. Isso é artefato, não poder infinito.

## Repetição: mesmo slot, mesmo braço

| Grupo | Braço | Pares de repetição | Concordância | Slots |
|---|---|---|---|---|
| 85f497d (easy, TRACE) | drownCap=1 | 9 | 7 | 9 |
| 85f497d (easy, TRACE) | drownCap=0 | 6 | 6 | 6 |
| sem braço (easy, sem env) | (nenhum) | 16 | 11 | 16 |
| **Total** | | **31** | **24** | |

- Tabela 2x2 (primeira x segunda corrida): ambos sucedem 22; só a primeira 3; só a segunda 4; ambos falham 2.
- Raw agreement 0,77; kappa 0,23 (chance esperada 0,71).
- Discordância de repetição 0,23 contra discordância entre braços 0,30.

## Incertezas e pontos não verificados

1. **Multiplicidade:** 60 testes sem correção. Dois pares com p = 0,031. Nenhum sobrevive a Bonferroni ou Holm.
2. **Só a primeira corrida:** as corridas extras (85f497d tem 8 e 5) foram descartadas. Usar todas mudaria n e p.
3. **Ordem e lote:** não checamos se o braço se confunde com o momento do lote, o estado do servidor ou a ordem de execução. Isso pode inflar diferenças.
4. **3a4a1d3 não gera par:** só tem um braço, então não há comparação A/B. Comparar commits diferentes foi descartado, porque commit e braço ficam confundidos.
5. **MDE é aproximado:** usa o d observado, não um d pré-registrado. Serve de ordem de grandeza.
6. **Repetição pequena:** 31 pares, de grupos diferentes. O kappa 0,23 tem intervalo amplo. Não usar como estimativa precisa do ruído.
7. **Critério de sucesso:** `deposited >= 1`. Não olhamos o que cada corrida fez além do depósito (mortes, tempo, motivo).
8. **Eval rodando:** o arquivo cresce. Os números valem para o corte lido agora.

## Próximo passo sugerido

Antes de julgar qualquer braço, medir o ruído de execução: mais repetições do mesmo braço em slots fixos (por exemplo, 20 slots, 2 corridas cada). Só depois, testar os dois pares mais promissores (85f497d e 1f3e702) com slots novos (dev ou treino), com teste pré-registrado.
