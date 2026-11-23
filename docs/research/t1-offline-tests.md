# Testes offline sobre logs/eval.jsonl (T1 a T4)

Somente leitura. 5991 linhas (5988 runs distintos, nenhum duplicado por run+bot). Scripts em `analysis/offline/` (`lib.js`, `t1.js` a `t4.js`; rode `node analysis/offline/tN.js`). KM, log-rank, Spearman e regressao logistica (IRLS) feitos a mao, sem libs.

## Colunas reais
- Sempre: `slot, bot, run, reason, deposited, deaths, decisions, minutes, difficulty`. `params` em 5960 (os 6 sorteados + switches). Nao existe campo `jitterParams`: os 6 parametros do jitter estao direto em `params` (branchY, spacing, tunnelLength, returnAt, woodStock, fleeHealth).
- Parciais: `arm` (4974), `tickRate{mean,min,p10}` e `loopDelayMs` (5533), `scenario`/`gift` (2555/2693), `mined`, `reachedMs` (2458), `oracle` (2266), `firstDiamondMs` (777, so cenarios), `bankMs` (652), `telemetry` (823), `detail` (5).
- `reason`: timeout 3640, stuck 1942, deaths 347, lost 31, disconnected 26, harness 4, error 1.
- Sucesso = `deposited >= 1` (docs/BOT_BEHAVIOR.md).
- NAO existe tempo por evento de morte nem de stuck: so o tempo de fim do run (`minutes`). O 1o diamante tem tempo (`firstDiamondMs`) apenas em runs de cenario (s1/s2/s3/s3x); runs completos nao tem.

## T1 - Sobrevivencia (KM e log-rank vs binario)
Eventos usados e limitacoes:
- Morte/stuck: runs completos, evento = `reason` in {deaths, stuck}, tempo = `minutes`; censura = timeout/lost/disconnected/harness/error. A contagem `deaths` de runs que seguem vivos nao tem timestamp, entao ignorada.
- 1o diamante: so cenarios s1/s2/s3/s3x, tempo = `firstDiamondMs/60000`, censura em `minutes` (stuck conta como censura: censura informativa, vies possivel). Em nenhum run firstDiamondMs excede `minutes`.
- Runs completos: tempo ate 1o diamante NAO calculavel (sem o campo).

KM, morte/stuck: easy (n=2780, 1319 eventos) S(10)=0.917, S(30)=0.768, S(60)=0.505. Normal (n=656, 49 eventos) S(30)=0.949, S(60)=0.810.
KM, 1o diamante: s1 (n=1528, 641 ev) S(2)=0.788, S(5)=0.576, plato 0.576 apos ~5 min. s2 (n=289) S(5)=0.816. s3 (n=60) S(8)=0.473. s3x (n=60) S(8)=0.462.

Log-rank vs taxa binaria, 15 pares de bracos (mesmos dados, evento "ocorreu" no binario):
- Razao de informacao (SE_bin/SE_LR)^2: mediana 2.03, faixa 0.91-2.39. Ou seja, o SE do log(HR) e ~30% menor que o do log(OR).
- Cuidado: essa razao e inflada, porque logHR e logOR estao em escalas diferentes (OR e maior que HR quando o evento e comum). Comparacao justa e a estatistica Z nos mesmos dados: Z^2 agregado LR=142.9 vs binario=64.5 (razao 2.21), mas so por causa de UM par (veinScan s1: Z 11.09 vs 6.48). Sem ele a razao e 0.88, isto e, nenhum ganho. Pares individuais: hazardGrace 2.86 vs 2.65; stationAbove 2.12 vs 2.65 (pior); recovery 0.16 vs 0.43; tunnelLength=12 -0.13 vs -1.04.
- Conclusao honesta: o ganho de poder do log-rank medido aqui vai de ~0% (Z comparado, sem outlier) a ~+100% (razao de SE, inflada por escala). Nao ha numero unico confiavel; a vantagem real aparece quando os braços tem duracoes diferentes e muita censura, e so tem tempo do evento nos cenarios curtos. Para runs completos o ganho nao e testavel sem timestamp de morte e de 1o diamante.

## T2 - Gate de correlacao curto vs completo
Config = switch=valor extraido de `arm` (curto = tem `scenario`, completo = nao tem). Dificuldade: curto so normal; completo 2780 easy e 656 normal.
- Configs presentes nos dois lados: 13 (base, shaft, localSurface, hazardGrace, recovery, branchY=-58, drownCap, stationAbove, spawnEscape, veinScan, earlyBank, spawnWalk, noToolFix).
- Configs com >=20 slots em comum: 2 (`base`, 172 slots; `noToolFix=1`, 24 slots). Limiar do gate e >=6. Gate INVIAVEL com os dados atuais: os runs curtos usaram slots 100-159 e os completos dessas configs usaram outros slots (0 em comum para 11 das 13 configs).
- Spearman frouxo (ignora slots em comum; 13 configs): rho=0.49. Nao e o teste pedido; e fraco por n=13, mistura de cenarios (s1 ~17%, s4 ~55% de sucesso) dentro de cada config, e dificuldades diferentes. Nao serve como evidencia do gate.
- Observacao: taxas de sucesso de cenario s1 sao ~12-18% em quase todos os braços, enquanto completos ficam 50-85%: escalas muito diferentes.

## T3 - Regressao logistica do sucesso vs 6 parametros do jitter
Runs com os 6 params: 5960; excluidos os que fixam um deles via arm (branchY=, spacing=, ...): sobram 4942. Parametros padronizados (coef por 1 DP). Faixas observadas: branchY -59..-56, spacing 2..4, tunnelLength 24..40, returnAt 3..8, woodStock 5..10 (8..10 nos runs recentes), fleeHealth 10..16.

| Modelo | n | |z|>2 (OR por DP [IC95], z) |
|---|---|---|
| A. completos, sem arm, ctrl dificuldade | 1016 | woodStock 1.22 [1.07,1.39] z=2.90 |
| B. todos validos, ctrl dificuldade+cenario | 4942 | branchY 0.93 [0.88,0.99] z=-2.32; spacing 0.94 [0.88,0.99] z=-2.13; returnAt 1.09 [1.03,1.16] z=2.90 |
| C. B + commit (ridge 1e-3) | 4942 | spacing 0.92 z=-2.57; returnAt 1.12 [1.05,1.20] z=3.35; fleeHealth 0.91 [0.85,0.97] z=-2.77 |
| D. so cenario s1 | 774 | tunnelLength 0.77 [0.64,0.92] z=-2.82; returnAt 1.31 [1.08,1.59] z=2.78 |

- Unico parametro com sinal consistente em todos os modelos: `returnAt` (OR positivo em A, B, C, D: voltar mais cedo/mais tarde conforme a semantica do parametro, +9% a +31% de odds por DP). Os demais mudam de sinificancia ou sinal entre modelos.
- Sao 6 parametros x 4 modelos sobre dados sobrepostos: sem correcao de multiplicidade, 1-2 achados |z|>2 sao esperaveis por acaso. Ver ressalvas abaixo.
- E CORRELACAO, nao causa: o sorteio por slot e aleatorio dentro de cada eval, mas pooling entre evals mistura versoes do bot (commits), dificuldade, cenario e arms. Controles incluidos (dificuldade, cenario, commit) so reduzem isso; modelo C tem quase-colinearidade (precisou de ridge). Sem interacoes nem nao-linearidades; o efeito de um parametro pode depender de outros switches.
- Nao e OPE de verdade: nao ha propensao registrada nem estimador de politica; e so regressao de associacao.

## T4 - Runs de 33 a 57 min com tickRate.min = 0
- Runs com `minutes` em [33, 57]: 557 (494 com tickRate).
- Com `tickRate.min == 0`: 1 (slot104-1791745004948, 38.5 min, reason `disconnected`, tick mean 19.2, p10 0.6, loop p99 335 ms; sem campo `detail`). Ou seja, a telemetria de tick quase nao explica o termino nessa faixa.
- Razoes dos 557: stuck 393, deaths 145, lost 17, disconnected 2 (nenhum timeout nessa faixa: timeouts caem em ~60 e ~90 min). Com tickRate.min<10: 20 runs (stuck 10, deaths 6, lost 2, disconnected 2).
- No log inteiro: tickRate.min==0 em 254 de 5533 runs (timeout 221, stuck 21, disconnected 12), todos fora da faixa pedida na sua maioria; a causa de tick 0 nao esta no log (campo `detail` so existe em 5 linhas, ex.: "Timeout waiting for 12 chunks to load after 10000ms", "worker exited before reporting"). O motivo de fundo do tick 0 nao pode ser inferido daqui.

## Nao deu para calcular
- Tempo ate morte/stuck por evento (so ha fim do run) e tempo ate 1o diamante em runs completos.
- Gate T2 no limiar pedido (apenas 2 configs com >=20 slots em comum).
- Efeito causal dos parametros (T3); poder de log-rank em runs completos (T1).
