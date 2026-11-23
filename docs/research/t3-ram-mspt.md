# T3: RAM, MSPT e CPU com 1 servidor Paper e 12 bots (medicao real)

Data: 2026-11-22. Script: `analysis/measure/t3_ram_mspt.js` (usa `runBatch` do `bot/eval.js` com o gancho `onStart`; harness intacto). Dados brutos: `logs/t3_ram_mspt.json`.
Condicoes: 1 instancia, slots dev 100-111, 12 bots, 6 min de run, `MC_HEAP_GB=2`, `BOTS_PER_PROC` padrao (3 => 4 workers Node), mundo restaurado do snapshot. Amostras com o lote em regime (3, 4 e 5 min depois do inicio das runs). Maquina: Ryzen 7 5800X, 8 nucleos / 16 logicos, 32 GB. RAM livre antes: 15,98 GB.
Observacao: rodei com `JAVA_TOOL_OPTIONS=-XX:NativeMemoryTracking=summary` (NMT liga por env, sem mexer em `server.js`); NMT custa um pouco de CPU/RAM, os numeros de java incluem esse efeito.

## 1. RAM (MB; WS = WorkingSet64, Priv = PrivateMemorySize64)
| Processo | WS | Priv |
|---|---|---|
| java (Paper, Xmx 2 GB) 3/4/5 min | 2273 / 2245 / 2278 | 2596 / 2565 / 2588 |
| node worker x4 (3 bots cada) | 322-341 cada (total ~1330) | 295-316 cada (~1215) |
| node pai (eval.js, dono do servidor) | 76 | 42 |
- Processos Node do lote: 5 (1 pai + 4 workers). Java: 1.
- Por bot no Node: ~110 MB WS (~100 MB Priv) = workers / 12; com o pai, ~115 MB. Estavel entre 3 e 5 min (variacao < 10 MB).
- Java: ~2,26 GB WS, dos quais heap 2,0 GB e ~0,25 GB fora do heap. Dividido por bot: ~190 MB, mas isso e custo do servidor, nao do bot.
- Total do lote: ~3,7 GB WS. RAM livre do sistema caiu de 15,98 para 12,4-12,7 GB (~3,3 GB consumidos, o resto e cache/compartilhado). Por instancia, ~3,5 GB: bate com a regra de 3 GB/instancia de `pickInstances` com folga pequena.

## 2. MSPT (thread principal do Paper, `tick query` e `mspt`)
| Momento | media | P50 | P95 | P99 |
|---|---|---|---|---|
| 3 min | 20,2 ms | 19,5 | 26,6 | 29,4 |
| 4 min | 19,8 ms | 18,8 | 26,1 | 29,7 |
| 5 min | 23,3 ms | 19,8 | 32,6 | 151,0 (pico unico) |
- `mspt` (1 min) 3 min: avg/min/max 20,8/16,6/37,7; 5 min: 21,3/16,2/151,3 ms. TPS 1m = 20,0.
- Amostra do `tick query` = 100 ticks (5 s), so da 3 leituras; P95 de 26-33 ms, ou seja ja ACIMA de 25 ms (limite de `tick rate 40`) e acima do criterio de desistir da r12 (P95 > 30 ms em 1 de 3 leituras; P95 medio ~28 ms).
- Media ~20 ms = ~40% do orcamento de 50 ms; folga real para 2x so no valor medio (20 ms < 25 ms), nao no P95.
- Pico de 151 ms em 1 leitura (provavel GC/IO; nao investigado, GC log nao estava ligado). TPS inicial amostrado pelo eval: 8,5 (inicio, colocacao dos bots), depois 20 / 20.

## 3. CPU
- 16 nucleos logicos (8 fisicos).
- Janela de 120 s (3 a 5 min), soma de `TotalProcessorTime`: java 0,69 nucleo (4,3% da maquina), node (workers + pai) 0,32 nucleo (2,0%). Total ~1,0 nucleo = 6,3% da CPU total. Java de uma instancia ~0,7 nucleo, perto de uma unica thread principal saturada, coerente com MSPT ~20 ms.
- Atraso p99 do event loop dos workers (medidor do worker.js, por bot): 64-105 ms (media 17 ms). Valor alto, o limite de desistir da r12 era 25 ms: o Node, nao o Paper, parece o gargalo para acelerar o tempo.
- Todos os 12 bots terminaram com `reason: timeout` (nenhum desconectou); tickRate fisico ~20 (min 19,9 no exemplo lido).

## 4. NMT (Java, `jcmd <pid> VM.native_memory summary`)
`-XX:NativeMemoryTracking` NAO esta nos flags de `bot/server.js:18-22` (GC_FLAGS). Para ligar sem alterar o harness: `JAVA_TOOL_OPTIONS=-XX:NativeMemoryTracking=summary` (o spawn herda o ambiente). Ou, no harness, adicionar o flag em `javaArgs`.
Resultado (committed, 2 GB de heap): total 2,54 GB = heap 2,05 GB + GC 0,10 + Metaspace 0,13 + Code 0,07 + Symbol 0,05 + Class 0,03 + Arena 0,005 + Thread 0,005 + Other/Internal ~0,01 (todos GB). Fora do heap ~0,49 GB; o WS de java (2,27 GB) e menor que o committed pois nem toda a pagina foi tocada. Onde cortar: GC (~100 MB, estrutura de G1 por Xmx) e metaspace (~135 MB) sao os maiores; nenhum e facil de reduzir.

## Conclusoes
1. RAM: o Node (~1,3 GB em 4 workers + 76 MB pai) pesa ~40% do lote, o Java ~60%. Reduzir bots por worker (mais processos) so aumenta RAM; juntar mais bots por worker (ex. `BOTS_PER_PROC=4` ou 6) economiza RAM do runtime (~30-40 MB por worker evitado, estimativa nao medida) mas piora o atraso do event loop, que ja e alto.
2. CPU: ha muita folga de CPU total (6% usado de 16 logicos); o limite nao e CPU total e sim thread unica: main thread do Paper (P95 26-33 ms) e event loop de cada worker (p99 64-105 ms). Mais instancias cabem em CPU; a RAM (~3,5 GB por instancia) e o que limita.
3. Aceleracao de tempo 2x/k=2: MSPT P95 > 25 ms e loop p99 > 25 ms => nao recomendado antes de mexer em carga por thread.

## O que nao deu para medir
- MSPT p95 verdadeiro (so 3 leituras de 100 ticks, 5 s cada).
- Nao ha GC log nem causa do pico de 151 ms.
- CPU por processo individual (so somas java e node); sem separacao de thread principal do Paper.
- Uma unica execucao de 6 min, sem repeticao; NMT pode ter inflado java um pouco; Windows WS inclui paginas compartilhadas.
- `server/ops.json` ficou com diferenca so de fim de linha (CRLF); `server/diamonds.properties` restaurado com `git checkout`. `logs/eval.jsonl` recebeu 12 linhas desta run (slots 100-111).
