# A1/A2: memoizar registry do physicsfix e limites de heap do V8 (medicao real)

Data: 2026-11-22. Script: `analysis/measure/a1a2_ram.js` (base: `t3_ram_mspt.js`, sem NMT). Dados brutos: `logs/a1a2_<rodada>.json`.
Condicoes: 1 instancia, slots dev 100-111, 12 bots, 6 min, `MC_HEAP_GB=2`, 4 workers Node (3 bots), mundo restaurado. Amostras aos 3, 4 e 5 min. RAM livre antes de cada rodada: 14,9-15,6 GB.
MEDIDO = lido dos JSON. INFERIDO = deduzido.

## Codigo (A1)
`bot/physicsfix.js`: `patchItemEnchants` cria, por chamada com string de versao, um `prismarine-registry` so para o getter `enchants`, que apenas LE `registry.enchantments[id].name`. O registry nao escapa do modulo, nao e mutado pelo patch nem por mineflayer (o registry do mineflayer e outro objeto). Memoizar por versao nao muda comportamento (VERIFICADO no codigo). Mudanca: `registryFor(version)` atras de `PHYSFIX_MEMO=1`, desligado por padrao. `npm test`: 489/489 passam (sem o switch; o caminho padrao e identico ao anterior).

## Resultados (MEDIDO; MB; soma dos 4 workers, aos 5 min; entre parenteses a faixa 3-5 min)
| Rodada | WS workers | Priv workers | WS pai | WS java | p99 loop dos bots (mediana / max) | MSPT medio (3 leituras) | bots 'timeout' |
|---|---|---|---|---|---|---|---|
| ctrl1 | 1397 (1397-1399) | 1290 | 76 | 2302 | 103 / 130 | 24-26 ms | 12/12 |
| ctrl2 | 1348 (1284-1348) | 1239 | 77 | 2277 | 157 / 166 | 20-35 ms | 12/12 |
| A1 (memo) | 1363 (1340-1363) | 1257 | 77 | 2280 | 124 / 166 | 23-25 ms | 12/12 |
| A2 (heap/semi) | 858 (836-858) | 732 | 72 | 2294 | 129 / 233 | 22-24 ms | 11/12 (1 'stuck') |
| A1+A2 | 882 (860-882) | 758 | 72 | 2290 | 104 / 164 | 20-25 ms | 11/12 (1 'stuck') |

Nenhum bot desconectou em nenhuma rodada (reason so 'timeout' ou 'stuck'). Todos os 'stuck' sao eventos normais do eval (desgaste de picareta, ver memoria do projeto), em slots diferentes entre A2 e A1+A2; nao ha prova de ligacao com as flags (1 amostra cada).

## Conclusao
- **A1: sem efeito detectavel.** Controles variam entre si 1348-1397 MB (ruido ~50-100 MB); A1 deu 1363. Estimativa por diferenca: 0 +- 50 MB por instancia, ou seja < ~4 MB por bot (nao distinguivel de zero). O registry extra e pequeno ou ja coletado. A estimativa de 3-15 MB/bot da r16 (INFERIDA) nao se confirmou. Nao vale ativar sozinho.
- **A2: ganho grande e consistente.** Workers de ~1370 MB (media dos controles) para 858 MB: **-510 MB por instancia (-37%)**, ~-128 MB por worker, ~-43 MB por bot. Priv cai igual (~-520 MB). Repetido com A1+A2 (882 MB). Pai: -4 MB. Java inalterado.
- **Loop p99:** controles ja variam entre si 103 e 157 ms (mediana dos bots); A2 129 e A1+A2 104 ficam dentro dessa faixa. Max por bot 233 ms em A2 (1 bot, uma amostra); nao ha degradacao sistematica visivel, mas o ruido (~50 ms) impede detectar < +25%.
- **MSPT:** inalterado (Paper nao e afetado). Picos P99 de 150-260 ms em 1 de 3 leituras aparecem tambem nos controles.
- Em 5 instancias: ~2,5 GB a menos de Node (INFERIDO, linear).

## Limites
- 1 rodada por braco (2 de controle); nao ha poder estatistico para p99 ou 'stuck'. O WS livre do sistema (`freeGB` ~11,5-12,2 durante todas as rodadas) nao mostrou a queda de ~0,5 GB; Vivaldi e cache de arquivo confundem. A medida confiavel e o WS por processo.
- Limite de 384 MB de heap velho: nenhum worker morreu por OOM em 6 min. Runs de 60 min NAO testadas (risco de 'heap out of memory' no meio da run = linha `harness` invalida). Antes de usar em evals longos, medir pico de `heapUsed` de um worker ou rodar 1 run de 20+ min.
- `logs/eval.jsonl` recebeu 60 linhas de medicao curta (5 rodadas x 12, slots 100-111, ~6 min cada, 'timeout'/'stuck', deposited 0): NAO sao dados de A/B, excluir de qualquer analise.

## Como ativar
`NODE_OPTIONS="--max-old-space-size=384 --max-semi-space-size=2" node eval.js ...` (A2, vale para pai e workers). A1: `PHYSFIX_MEMO=1` (opcional, sem ganho medido).
