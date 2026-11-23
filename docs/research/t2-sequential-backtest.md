# T2 - Backtest de parada sequencial (G1/G4) em A/B ja decididos

Somente leitura de `logs/eval.jsonl` (5991 linhas). Script: `node analysis/offline/g1_backtest.js [--detail]` (semente fixa; `analysis/offline/g1_backtest.js` reusa `lib.js`). Nenhum servidor, bot ou eval foi tocado.

## 1. Pares encontrados
Definicao: mesmo contexto (cenario + dificuldade), mesmos slots, dois bracos de `arm` que diferem em EXATAMENTE um switch (valor diferente, ou presente vs ausente), >= 20 slots comuns. Por slot/braco usei o primeiro run (ordem de `run`); 401 celulas tem varios runs, os extras sao ignorados. Desfecho binario: `deposited >= 1`.

Total: **104 pares**. Deles, **37 sao "primarios"** (os dois bracos explicitos, sem `(base)`, sem `gift`, e o mesmo conjunto de commits nos dois bracos) e **67 sao "confundidos"** (braco `(base)`/controle de outro commit, ou contraste entre `gift`, ou commits diferentes entre bracos). Os confundidos incluem contrastes cuja diferenca vem em grande parte da versao do bot (ex.: `(base)` com 0% vs 66% de sucesso em watchdog/earlySeal/SPAREPICK/gift, slots 100-123 e 520-583).

Pares citados no pedido:
| par | n | taxa A/B | b/c (discordantes) | Z McNemar | Z contagem `deposited` | classe |
|---|---|---|---|---|---|---|
| veinScan=1 vs 0 (full easy, 392-533) | 64 | 0.67/0.64 | 11/9 | 0.45 | **5.51** | primario |
| veinScan s1 (gift=s1 vs +veinScan, 100-159) | 48 | 0.19/0.50 | 5/20 | -3.00 | -3.82 | confundido (controle 5bd811b/9c933fd vs 2c22325/66f4238) |
| NOTOOLFIX=0 vs 1 (full normal, 100-399) | 72 | 0.60/0.47 | 20/11 | 1.62 | 2.90 | confundido (commits diferem) |
| (base) vs NOTOOLFIX=1 (full normal, 100-171) | 60 | 0.77/0.42 | 30/9 | 3.36 | 4.80 | confundido (`(base)` e outro commit) |
| (base) vs noToolFix=1 (100-123 normal) | 24 | 0.79/0.67 | 5/2 | 1.13 | 1.66 | confundido |
| earlySeal=1 vs 0 (100-223) | 48 | 0.85/0.77 | 8/4 | 1.15 | 0.47 | confundido (4 commits diferem em cada braco) |
| SPAREPICK=0 vs 1 (100-123) | 24 | 0.71/0.75 | 3/4 | -0.38 | -0.85 | primario |
| sparePick s1 (+noToolFix) | 60 | 0.18/0.13 | 4/1 | 1.34 | 1.35 | primario |

Resultado final dos primarios com o conjunto completo (|Z McNemar| >= 1,96): **so 2 de 37 tem efeito** (hazardGrace=0 vs 1, 48 slots 248-295, 1/13 discordantes, taxa 0.52 vs 0.77; watchdog=0 vs 5, 48 slots 488-535, 16/6, 0.73 vs 0.52). Os outros 35 sao nulos/inconclusivos. Entre os 67 confundidos: 22 com efeito (3 A melhor, 19 B melhor), a maioria `(base)` com baseline quebrado.

## 2. Regras sequenciais (slots revelados em ordem crescente de slot)
Regras fixadas antes de olhar os dados: SPRT sobre pares discordantes, H0 p=0,5 contra p=0,75 (OR=3) e o espelho 0,25, alfa 0,05, beta 0,2 (parada no efeito se LLR >= ln(0,8/0,05); sem efeito se os dois LLR <= ln(0,2/0,95)). Pocock: 3 olhares a n/3, 2n/3, n, limite 2,289. O'Brien-Fleming: 3,471 / 2,454 / 2,004. Estatistica nos olhares do grupo sequencial: Z de McNemar (b-c)/sqrt(b+c). "Verdade" = decisao do teste fixo (|Z|>=1,96) no conjunto completo.

Primarios (37 pares, 3634 runs):
| regra | parou antes do fim | coincide com a verdade | acertou os 2 com efeito | bootstrap: decisao errada | erro tipo I (nulo por troca de bracos) |
|---|---|---|---|---|---|
| SPRT | 8 (2 efeitos + 6 "sem efeito") | 37/37 | 2/2, ambos paradas cedo (slot 34/48 hazardGrace, 34/48 watchdog=5; ~29% dos slots poupados) | 9,1% (falso positivo 1,0%; nao detectou 8,1%; sinal oposto 0%) | 2,2% |
| Pocock | 1 | 36/37 | 1/2 (hazardGrace parou em 32/48; watchdog=5 so decidiu "0") | 7,2% | 2,4% |
| OBF | 0 | 37/37 | 2/2 (so no ultimo olhar, sem economia) | 2,6% | 3,4% |
| Teste fixo | - | - | - | - | 4,4% |

Bootstrap = 2000 reamostras de slots (com reposicao, ordem aleatoria) por par; rotulo de verdade = teste fixo no conjunto completo da propria reamostra. A "decisao errada" e quase toda "nao detectou" (a regra sequencial e menos poderosa que o teste fixo), nao decisao de sinal contrario (0%).

Confundidos (67 pares, 6308 runs): SPRT parou cedo em 27 (21 de 22 efeitos acertados, ~57% dos slots poupados), Pocock em 20 (22/22 acertados), OBF em 18 (22/22, ~33% poupados). Esses pares tem efeitos enormes (ex.: 0% vs 88%), portanto superestimam a economia que se veria em A/B reais; mostrei por completude, nao use como estimativa.

## 3. Binario vs continuo (nos mesmos pares)
Contínuos disponiveis: `deposited` (contagem de diamantes depositados; existe em todo run; cauda pesada, 0..52) e `mined` (so em runs de cenario, 2555 linhas; ausente nos runs completos). `firstDiamondMs` so em cenarios e nao foi usado (nao existe nos runs completos; censura por stuck/morte nao tratada). Z do continuo = t pareado das diferencas por slot; binario = McNemar.

Primarios:
- Z² agregado: binario 42,0; `deposited` 71,5 (razao 1,70); `log1p(deposited)` 62,8 (1,50).
- **Essa razao vem de um unico par**: veinScan=1 vs 0 (full easy, 392-533): McNemar Z=0,45 contra Z=5,51 na contagem (media 12,7 vs 3,2 diamantes por run nos 185 runs veinScan; ver aviso abaixo). Sem esse par: binario 41,8, `deposited` 41,2 (razao 0,99), `log1p` 44,2 (1,06).
- Mediana por par (15 pares com Zb² >= 1) de Zc²/Zb²: 1,02 (`deposited`), 1,01 (`log1p`). Ou seja, **ganho tipico ~0%**: para o mesmo Z o continuo precisaria dos mesmos slots (n/razao ~ 0,98 n).
- `mined` (19 pares de cenario): Z² 15,1 vs binario 14,9 (razao 1,01).
- Para veinScan, a razao Z² e ~150: o continuo precisaria de ~0,4 slot para o mesmo Z (conta nao confiavel, o binario estava perto de zero; so mostra que o binario nao enxerga esse efeito).

Confundidos: Z² binario 357,0; `deposited` 445,3 (1,25); `log1p` 863,8 (2,42; sem o par de maior Z, 2,15); `mined` 56,7 vs 38,4 (1,48, 36 pares de cenario). Ganho de ~25% a ~2x, mas dominado pelos contrastes `(base)` com efeito enorme, onde o log1p amplifica diferencas entre 0 e varios diamantes.

## 4. Economia e o que nao deu para calcular
- Pares: 104 totais, so 37 primarios, e so 2 deles com efeito real. Pares NAO sao independentes (o mesmo braco de controle entra em varios pares, ex.: 6 bracos `spacing` x 15 comparacoes), entao somar runs entre pares conta duas vezes.
- Runs economizados (2 bracos x slots poupados): primarios, SPRT 232 de 3634 (6,4%), Pocock 32 (0,9%), OBF 0. Horas = runs x 60 min / 48 (12 bots x 4 servidores): SPRT 4,8 h de 75,7 h nominais; Pocock 0,7 h; OBF 0. Com os minutos reais medios do log (22,6 min/run nesse conjunto, porque cenarios duram ~6 min e runs completos 60-90): SPRT 1,8 h de 28,5 h; Pocock 0,3 h. Confundidos (limite superior otimista): SPRT 974 runs (20,3 h nominais, 6,6 h reais), Pocock 712 (14,8 / 4,8), OBF 364 (7,6 / 2,5).
- A economia primaria vem de parar cedo QUANDO HA EFEITO (2 pares) e de 6 paradas "sem efeito" do SPRT. A "sem efeito" do SPRT esta calibrada para OR=3: um efeito menor (ex.: +10 pontos) pode ser descartado cedo erradamente (nao medi esse erro de forma separada; a coluna "nao detectou" do bootstrap cobre so a verdade do conjunto completo).
- Nao calculado: SPRT/limites no desfecho continuo (so comparei Z² fixos); firstDiamondMs em runs completos (nao existe); tempo real de cada run na ordem de chegada (usei ordem de slot, nao a ordem real de termino dos bots); custo de ~4 min de overhead por lote; deriva de commit dentro de um mesmo braco (marcada, nao corrigida); poder do teste a efeitos menores que o observado; multiplicidade entre os 104 pares.
- Limitacoes: 35 de 37 primarios sao nulos, entao o backtest mede sobretudo o erro tipo I e a perda de poder (que e pequena), nao a economia em efeitos reais (so 2 exemplos); alfa do SPRT espelhado e ~0,1 bilateral (observado 2,2% no nulo, conservador por usar McNemar sem aleatoriedade em n pequeno); o contraste veinScan por `deposited` e sensivel a cauda pesada (poucos runs com 30+ diamantes) e nao foi confirmado por teste de permutacao; veinScan em cenarios s1 tem controle de outro commit.
- Conclusao honesta: nos dados atuais uma regra sequencial economizaria ~1-6% das runs (OBF ~0%) em A/B primarios, ~15% nos confundidos (limite superior); desfecho continuo nao ajuda em geral (razao ~1,0), mas pode detectar efeitos de produtividade que o binario nao ve (veinScan).
