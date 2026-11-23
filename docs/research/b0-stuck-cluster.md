# B0 (I16): agrupamento dos runs stuck, M1 vs M2

Data: 2026-11-22. Somente leitura. Script: `analysis/offline/b0_stuck_cluster.js` (`node analysis/offline/b0_stuck_cluster.js`, imprime todas as tabelas). Números abaixo vêm da saída desse script. **[inf]** = inferência.

## Amostra

- `logs/eval.jsonl`: 6003 linhas; `reason=stuck` com `minutes>=30`: **521** (easy 506, normal 15). Isso já exclui as 12 linhas t3 (~6 min) e qualquer run curto.
- Só **269 (51,6%)** têm `logs/trace-<run>.jsonl`. Sem trace: 177 easy, 68 longrun, 7 normal. Os 68 longrun têm `telemetry/gear` no próprio eval.jsonl, mas não foram agrupados aqui. Há viés de cobertura **[inf]**: os traces vêm dos lotes com `traceLog`.
- Cada run é classificado pelo **último registro do trace** (estado de fim). O trace não tem a bancada (`crafting_table`) na mochila: só picaretas por tier, `stick`, `stone`, `wood`, `diamond`. "Cobble" = `inv.stone`. Bancada **não verificável**.
- Em `eval.jsonl` os stuck não trazem `lastFailure`/`failSigs`; vêm só do trace.

## Resultado (n=269 stuck com trace)

| Dimensão | Distribuição |
|---|---|
| Último fail | craft:no_tool 32,0% (86); go_up:not_reached 28,6% (77); explore:not_found 8,2%; go_up:no_progress 5,6%; dig_down:blocked 3,7%; resto <3% cada |
| failSigs dominante | explore:not_found 87,0% (234). Pouco informativo: é ruído de fundo presente em quase todo run **[inf]** |
| Picaretas no fim | **0 picaretas: 71,4% (192)**; 1: 12,3%; 2+: 16,4% |
| Materiais (dos 192 sem picareta) | cobble>=3 e gravetos>=2: 74,0% (142); cobble sem gravetos 17,7% (34); sem cobble 8,3% (16) |
| Banda de y | 0..64: 33,1%; y<=-40: 27,1%; -40..0: 24,2%; >64: 15,6% |
| Minuto do fim | 30-40: 18,2%; 40-50: 45,0%; 50-60: 36,8% |
| Já depositou | 79,6% sim (214); 20,4% nunca (55) |

Cadeia (mutuamente exclusiva):

| Grupo | n | % |
|---|---|---|
| **M1**: 0 picaretas, cobble>=3 e gravetos>=2 | **142** | **52,8%** |
| 2+ picaretas no fim (stuck não é de picareta) | 53 | 19,7% |
| 0 picaretas, sem material craftável | 50 | 18,6% |
| **M2**: 1 picareta no fim, com material | **12** | **4,5%** |
| 1 picareta, sem material | 12 | 4,5% |

Dentro de M1 (142): último fail craft:no_tool 60,6% (86), go_up:not_reached 33,8% (48), go_up:no_progress 4,2%; 92,3% já tinham depositado; y: -40..0 38%, fundo 33%, superfície 23%.
Maior grupo conjunto: `craft:no_tool | -40<y<0 | sem picareta | cobble+gravetos` com 14,9% (40); os 6 maiores grupos conjuntos são todos "sem picareta com cobble+gravetos" e somam ~50%.

Dos 192 sem picareta, **189 já tiveram 2+ picaretas** antes (só 3 nunca passaram de 1). Ou seja, o bot gastou a reserva; não começou sem ela.

## Conclusão

- **M1 domina M2 por 142 contra 12 (11,8 vezes)**: 52,8% dos stuck terminam sem picareta com cobble e gravetos na mochila, contra 4,5% com 1 picareta restante. Mais 18,6% terminam sem picareta e sem material (nem M1 nem M2 resolvem; precisa de madeira/cobble).
- Os dois últimos fails de M1 (`craft:no_tool`, `go_up:not_reached`) cobrem 94,4% do grupo. Bate com o R15 (30% e 17% no E60c) e confirma a direção, com proporção ainda maior neste subconjunto.
- Recomendação: **fazer M1** (craft/escape com cobble+gravetos na mochila, `noPickEscape`). Testar antes por que `craft:no_tool` falha com material presente (bancada ausente? local sem espaço?): o trace não diz.
- M2 (`spareAlways`) ataca só os ~4,5% que ainda tinham 1 picareta; **[inf]** teria alcance maior se evitasse chegar a 0 (189/192 tiveram reserva antes), mas a reserva de pedra gasta rápido e o trace não mede isso. Não dá para estimar o ganho de M2 por esses dados.

## Limites

- Só 51,6% dos stuck têm trace; 68 longrun fora (usar `gear`/`telemetry` do eval.jsonl seria o passo seguinte). Dominância em ~72% dos runs com trace; o resto não foi visto.
- Run `stuck` é fim por stuck detectado; o tempo sem picareta até o fim ficou curto no trace (mediana 0,4 min **[inf]**: o trace termina quando o stuck dispara), então não mede duração da paralisia.
- Bancada ausente da mochila no trace; `stone` pode incluir pedra não-cobble **[inf]**.
- Contagem do R15 (470 stuck no E60c) é de outra base (60 min easy); aqui 521 vem de todo o eval.jsonl com >=30 min.

## Ressalva (2026-11-22): os dados são anteriores à correção do craft:no_tool

- Os traces usados são de 2026-10-01 a 2026-10-05 (só 6 de 2026-10-22). O eval.jsonl não tem data por linha.
- O commit `caf632d` (2026-10-08) já cava o spot da mesa à mão quando não há picareta (`digSpot`/`breakBlock byHand`), que é a causa descrita em `analysis/measure/sparepick.md`. Então o `craft:no_tool` (32% aqui) provavelmente já está corrigido no código atual.
- Sobra `go_up:not_reached` (28,6%) como alvo do M1. O tamanho real do stuck hoje é desconhecido: falta um baseline de 60 min no código atual.
