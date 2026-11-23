# R8: investigação local (somente leitura)

Fontes: código em `bot/`, `logs/eval.jsonl` (5991 linhas; 2555 de cenário), `analysis/measure/funnel_stats.out.txt`, docs de perf. Nada foi executado em servidor. Números marcados "estim." são cálculos meus sobre logs; "doc" são alegações de docs não medidas aqui.

## 1. Onde o tempo vai

Funil E60c (easy, 60 min, n=1186; `analysis/measure/funnel_stats.out.txt:29-40`), minutos médios por fase:

| Fase | min |
|---|---|
| spawn->madeira | 1.0 |
| madeira->pedra | 1.8 |
| pedra->ferro | 6.6 |
| ferro->y<=-50 (dig_down 82%) | 3.0 |
| fundo, sem diamante visto (explore 78%) | 7.3 |
| visto, não minerado | 1.6 |
| minerado, não depositado (go_up 30%, shelter 26%) | 7.7 |
| depois do 1º depósito | 16.5 |

Banked: 1º depósito na mediana 23.3 min. Fins: timeout 45%, stuck 40%, morte 14%.

Reconstrução minha (normal, runs completos >50 min, n=165; categorias heurísticas por nome de skill e y):

| Grupo | transit | mineração funda | shelter | prep superfície | 1º diamante (mediana) |
|---|---|---|---|---|---|
| todos | 32.6% | 33.0% | 11.7% | 8.8% | 15.5 min |
| bons (>=5 dep., n=71) | 34.7% | 35.8% | 12.8% | 5.1% | 13.4 min |
| ruins (0 dep., n=25) | 26.3% | 22.1% | 12.5% | 22.6% | 30.7 min |

Leitura: run bom gasta ~1/3 em transit e ~1/3 no fundo. Run ruim perde tempo na superfície (prep 22.6%) e só 17/25 chegam a minerar. 84.8% dos runs de 60 min depositam >=1 diamante; média 4.88.

O que a telemetria não tem (`bot/telemetry.js`: só stuck, dano, desgaste de picareta): timestamps de fase (reconstruo por lacunas do log de skills), distância de hostil ao iniciar skill, valor dos golpes, dano de queda, e noite/dia (derivado de `time set 0` em `eval.js:326`, `worker.js:134`).

## 2. Como o slot define o início

- `placeAtSlot` (`bot/eval.js:90-108`): tp ao slot, acha groundY, spawnpoint, chest, depois `applyScenario` ou gift.
- Slots a 1024 blocos (`bot/slots.json`), pré-gerados com chunky raio 256 (`bot/pregen.js:10`). Custo de geração de chunk já pago.
- **O modo "começar fundo com picareta" já existe**: `bot/scenario.js:10-31`, ARM `gift=s1|s2|s3|s3x|s4` (parse em `eval.js:127`). s1 = picareta de ferro + 16 carne cozida em bolso 3x3x3 de ar no Y=-58 sobre piso de deepslate. s2 = mesmo kit na superfície (mede tempo até Y<=-55). s4 = s1 + 3 diamantes (mede tempo até depositar). s3/s3x = 4/10 picaretas. `trackScenario` grava firstDiamondMs, reachedMs, bankMs, mined e o oráculo (diamantes numa caixa, lidos das regiões). Presets de gift em `bot/gift.js`.
- 2555 linhas de cenário já existem. Duração ~6 min por run.
- Falta só: tochas no kit, outras profundidades/cavernas. Mexe em `scenario.js` (`scenarioCommands`) e nada mais. Fora do raio 256 do slot teria custo de geração.

O que cenário não mede: descent/transit, volta e depósito (exceto s4), preparo de superfície, noite. Isso é ~50% do tempo de um run completo (transit 33% + prep 9-23% + shelter 12%).

## 3. RAM, view distance, propriedades

- Servidor: `server/diamonds.properties` view-distance=6, simulation-distance=6, difficulty normal. `server/server.properties` (mundo flat de teste) 10/10. `BOT_BEHAVIOR.md` diz easy: desatualizado.
- Bot: viewDistance não é setado. Default do mineflayer é `'far'` = 12 (`node_modules/mineflayer/lib/plugins/settings.js:16-21,74`). `bot/bot.js:135` espalha `...opts` em `createBot`, e `eval.js:210` (`newBot`) passa só `{username, port}`. Dá para passar `viewDistance` sem editar mineflayer.
- Paper usa min(cliente, servidor): hoje o servidor já limita os 12 do bot a 6. Baixar o cliente abaixo de 6 reduz tráfego de chunks por bot; **não verificado** se reduz RSS do Java (simulation-distance 6 mantém o raio de ticking).
- Chunks que o bot precisa: `findVisible` maxDistance 32 (`skills.js:388`), `VEIN_RADIUS` 48 (`skills.js:789`), explore de superfície 8-16 blocos (`skills.js:834`), `waitForChunksToLoad` exige 5x5 chunks (mineflayer `blocks.js:70-82`). `docs/overnight-loop.md`: "nunca abaixo de 3".
- Heap: 3 GB com >=3 instâncias (`eval.js:170`), override `MC_HEAP_GB` (`server.js:13`). Guarda `GUARD_FREE_GB=2.5` (`eval.js:172-181`). Doc: heap 2 GB = ~2.6 GB RSS + ~1.3 GB de workers por instância (`docs/overnight-loop.md`, não medido aqui). 5 instâncias com heap 2, view 4/sim 6 funcionaram; 6 bateram na guarda (`docs/overnight-log.md`); `PLAN.md:375-378`: 3x3 GB passa, 4 deixa 1.7 GB livre.
- Overhead por batch: restore de ~14 GB do mundo (`server.js:137-144`) + start; ~4 min por batch (estim., timestamps de `docs/night-log.md`). Um round de cenário (5x12 bots, 6 min) leva 9-10 min de relógio.

## 4. Fidelidade e teste pareado

| Mudança | Risco de fidelidade | Como testar |
|---|---|---|
| bot viewDistance 4 | veinScan (48) e findVisible (32) dependem de chunks; pode cortar descobertas | env `BOTVIEW=4` via `eval.js:210`; pareado em slots 100-159, mesmos slots com/sem; métricas: 1º diamante, deposited, RSS, TPS |
| kit com tochas/comida | pode mudar o comportamento de luz/spawn e esconder falhas de preparo | novo valor `gift=s1t`; comparar com s1 nos mesmos slots |
| s1 como proxy | **54% dos runs s1 (204/380 controle) terminam `stuck` em 6 min**, contra 7/247 em runs completos de 30 min; o cenário talvez exponha um bug do bolso e não o comportamento real | investigar antes de confiar em s1; checar o campo `mined` (mediana 0, parece subcontagem) |
| menos overhead de restore | nenhum de fidelidade | medir só tempo de batch |

Resultados passados em s1 (`docs/night-log.md`): branchY, spacing e tunnelLength sem efeito detectável; veinScan cortou ~156 s até o 1º diamante. Ou seja, s1 já detecta efeitos de mineração funda e só esses.

## 5. Achados

Contradizem a ideia: (a) o teste curto em profundidade já está pronto e usado; (b) ele só enxerga mineração funda; (c) a taxa de stuck em s1 é alta; (d) com ~4 min de overhead por batch de 6 min, o ganho real é ~6x em episódios (estim. ~360/h contra ~56/h), não 10x.
Reforçam: (a) o tempo funcional é dominado por fases que o cenário isola bem (fundo ~1/3); (b) view menor é barato de tentar via env; (c) RAM por instância é o limite de paralelismo (4-5 instâncias).

## Recomendações ranqueadas

| # | Ação | Ganho | Chance | Risco | Desistir se |
|---|---|---|---|---|---|
| 1 | Diagnosticar o stuck de 54% em s1 (ler logs de skill dos runs stuck) antes de qualquer outro A/B de cenário | alto: valida a ferramenta | 70% | 5% | stuck for igual ao de runs reais |
| 2 | A/B de bot viewDistance 4 (env, pareado, dev 100-159), medir RSS/TPS/1º diamante | +1 instância (~20%) | 30% | 15% (perda de veinScan) | RSS não cair >=0.3 GB/instância ou 1º diamante piorar >10% |
| 3 | Reduzir overhead de batch (restore do mundo, ex. reaproveitar ou apontar para cópia só-leitura) | batch 25-35% mais curto | 40% | 10% (corrupção de mundo) | economia <1 min por batch |
| 4 | Variante de kit s1 com tochas e comida extra | pouco | 20% | 5% | sem diferença em 2 rounds de 60 slots |
