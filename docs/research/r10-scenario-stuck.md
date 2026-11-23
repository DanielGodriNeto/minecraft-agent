# R10: por que s1/s2/s4 terminam "stuck" (somente leitura)

Fontes: `logs/eval.jsonl` (1528 runs s1, 289 s2, 618 s4, 60 s3, 60 s3x; 2468 completos), `bot/agent.js:480-533,593-596`, `bot/scenario.js:10-60`, `logs/trace-slot104-1792647554116.jsonl`, `docs/night-log.md:116,149-151,179-189`. Números são cálculos meus sobre os logs.

## 1. Causa

- **Stuck em s1 = picareta única gasta.** O traço (6 runs, `night-log.md:151`; confirmado em `trace-slot104-...`): explore branch em y=-58, picareta de ferro vai a 0 (`explore:no_tool`), depois `go_up:66` falha 3x com `not_reached` (130 blocos sem picareta, sem poço pronto). 3 falhas sem mudança de inventário = stuck (`agent.js:11,508`). Mediana do stuck: 5,4 min com 10 decisões, 672 dos 831 sem nenhum diamante minerado.
- **A contraprova está nos dados:** s3 (4 picaretas) tem stuck 5/60 (8%), s3x 4/60 (7%), contra 831/1528 (54%) em s1. Mas o rendimento não sobe (média minerada: s1 0,86, s3 0,97, s3x 0,55; `night-log.md:182`). Ou seja, stuck é sintoma de falta de picareta, não do limite de rendimento.
- **Efeito de veinScan:** em `66f4238`, veinScan=true tem stuck 5/47 (11%) contra 32/60 sem. Menos blocos cavados por diamante, menos desgaste. O A/B de veinScan no cenário vale, mas por poupar picareta.
- **Comparação com run completo:** o "7/247" do r8 não se reproduz. Runs completos de 25-40 min têm stuck 185/491 (38%); todos os completos 610/2468 (25%). Em 60 min, stuck mediano aos 45 min (completos) contra 5,4 min (s1). A diferença real é 54% contra 38%, não 54% contra 3%. Run completo também gasta picareta, mas fabrica reserva (reserve, restock) e tem poço de volta.
- Timeouts de s1 não são limpos: 250/694 têm morte. Stuck quase nunca tem morte (4/831).

## 2. Definição e contagem

- `stuck` (`agent.js:480-509`): 3 falhas seguidas sem mudança de inventário e <5 blocos, janela de 12 decisões sem sucesso, ou 5 decisões ociosas. Não depende do tempo, então não há "janela de watchdog curta". O watchdog=0 em todas as linhas de cenário. A definição é justa; o cenário que é curto para o recurso.
- `mined` (`scenario.js:44-58`): soma de deltas positivos de diamante no inventário menos o presente. Sem bug de contagem: `deposited > mined` em 0 runs s1, e todo run s1 com depósito tem mined>0. A mediana 0 é real: 887 de 1528 s1 têm mined=0 (quase todos os stuck). Viés menor: diamante dropado na morte e recoletado conta de novo (superconta, não subconta). s4 tem mediana 0 porque os 3 diamantes dados são descontados (só 8/618 depositam >3).
- Injustiça de projeto, não de código: `scenarioCommands` (`scenario.js:21-31`) dá 1 picareta e carne, sem madeira/ferro/carvão, e teleporta para um bolso 3x3x3 selado a 130 blocos da superfície, sem poço. O bot não pode fabricar picareta nem subir. Spawn em rocha com espaço não é o problema (reachedMs presente em todos os stuck; só 21 stuck em <2 min).

## 3. O que mudar, correção mínima, switch, validação

Correção mínima: `gift=s3` (4 picaretas) como cenário de triagem, em vez de s1. Já existe, sem código novo; remove o stuck por desgaste (8% em vez de 54%). Alternativa a medir: s1 mais `iron_pickaxe: 2` sob novo nome (`s1b`, uma linha em `SCENARIOS`), switch A/B é o próprio `arm gift=...` (`eval.js:127`); nada no bot muda. Para stuck por desgaste real ser parte da métrica, manter s1 como está e reportar "picaretas gastas" a parte.

Validação com pares já existentes (`gift=s1` sem veinScan, mesmo slot em 2 commits): 160 slots, stuck concordante em 122/160, kappa de repetição = 0,52 (moderado); correlação de postos de `mined` entre repetições = 0,68. Isso é ruído alto: o s1 atual só detecta efeitos grandes (veinScan: stuck 11% vs 53%). Critério: s3 precisa kappa >= 0,6 no 'mined>0' e Spearman >= 0,6 entre repetições (roda 60 slots x 2) e reproduzir o sinal de veinScan (a favor) e a nulidade de branchY/spacing (a favor de não dar falso positivo), antes de ser triagem do A/B.

## Recomendações ranqueadas

| # | Ação | Ganho | Chance | Risco | Desistir se |
|---|---|---|---|---|---|
| 1 | Trocar a triagem para `gift=s3` e medir kappa/Spearman de repetição em 60 slots x 2 | alto: tira 46 pontos de stuck artificial | 65% | 10% (rendimento igual ao s1, só reduz stuck) | kappa <0,5 ou Spearman <0,5 |
| 2 | Usar s3 só para mudanças de mineração funda (veinScan, geometria); nunca para o resto | médio | 70% | 5% | veinScan não reproduz o efeito em s3 |
| 3 | Reportar stuck por `no_tool` separado do stuck total no cenário | pequeno | 80% | 2% | sem diferença entre braços |
| 4 | Corrigir a contagem de recoleta pós-morte em `trackScenario` | pequeno | 50% | 2% | afeta <3% dos runs |
