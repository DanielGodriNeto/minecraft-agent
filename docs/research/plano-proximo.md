# Plano do próximo passo (só Paper, sem Horizon)

Data: 2026-11-22. Rota R3: pesquisa + relatório com notas. Nada de código do bot muda até o dono aprovar.
Fontes: `r15-bot-gains.md`, `r16-node-ram.md`, `t3-ram-mspt.md` (medido), `t2-sequential-backtest.md`, `IDEAS.md`. Ganhos marcados **[inf]** são faixas minhas, não medidas.

## 1. Onde estamos (fatos medidos)

- 1 instância, 12 bots, heap 2 GB: ~3,7 GB de RAM (Java ~2,27 GB, Node ~1,4 GB). CPU total usada: ~6%.
- Gargalo de RAM e de thread única. Paper MSPT p95 26-33 ms; event loop dos workers p99 64-105 ms.
- Acelerar o tempo do jogo (`/tick rate`) está morto: o p95 passa do orçamento e quebra a regra de fidelidade.
- Parada sequencial (SPRT) economiza só ~6% dos runs. Não vale a complexidade.
- Teste A/B com 24 pares só enxerga efeito de ~25 pontos. Efeito grande é barato de medir; efeito pequeno não.
- Bot: 38% dos runs de 60 min terminam stuck (picareta zerada, sem saída). 13,7% terminam em morte, 71% delas na superfície/viagem ao banco.

Não existe ganho de 10x sem trair o jogo. Os ganhos reais são dois, e independentes: **rodar mais bots por hora** (A) e **melhorar o bot** (B).

## 2. Trilha A: velocidade do teste (mais runs/hora)

| # | Mudança | Ganho esperado | Chance | Risco |
|---|---|---|---|---|
| A1 | Memoizar o 2º registry de `patchItemEnchants` (`bot/physicsfix.js:33`, 1 linha) | -20 a -80 MB/bot [inf] | 70% | baixo |
| A2 | `NODE_OPTIONS="--max-old-space-size=384 --max-semi-space-size=2"` (sem editar código) | -0,1 a -0,5 GB/instância [inf] | 55% | OOM no run longo; p99 do loop sobe |
| A3 | Voltar a 5 instâncias com A1+A2 (e os slots 112-123 perdidos) | +25% runs/h (medido antes, 1 instância caiu) | 60% | memory guard mata uma instância |
| A4 | Tentar 6 instâncias | +~20% sobre A3 (72 vs 60 bot-runs/h) | ~40% | instabilidade |
| A5 | `viewDistance` do cliente 12 -> 4 | RAM Node menor | 30% | muda o raio de tick do bot: **teste de fidelidade antes** (falling_block) |

Resultado: um A/B de 48 runs cai de ~1 h para ~48 min (A3) ou ~40 min (A4). Ganho total de tempo: **+25% a +45%**, mais ~6% do SPRT se um dia valer. Não é mágica, mas é barato: ~1 h de medição em 1 instância.

Ordem: A1 + A2 medidos juntos em 1 instância (30-60 min), depois A3. A5 só depois do teste de fidelidade. A4 só se A3 sobrar >=3 GB livres.

## 3. Trilha B: bot melhor (aqui está o maior ganho)

Todos atrás de switch de parâmetro, um por commit, um por rodada de A/B.

| # | Mudança | Ataca | Ganho esperado [inf] | Chance | Risco |
|---|---|---|---|---|---|
| B0 | I16: agrupar traços stuck (offline, sem servidor) | decide M1 vs M2 | 0 (informa) | 90% | nenhum |
| B1 (M1) | Escape sem picareta: pillar/dig + craft com cobble/gravetos/bancada | `go_up:not_reached` 30% e `craft:no_tool` 17% dos stuck | stuck 39,6% -> ~25-32%; +2 a +5 pts; +0,3 a +0,8 diam/h | 50% | `noToolFix` dobrou mortes (causa desconhecida) |
| B2 (M3) | Picareta de diamante com 3 diamantes e ferro <50% | desgaste (1561 usos vs 250) | stuck -60%; banked neutro a +10% | 55% (stuck) / 25% (banked) | gasta 3 diamantes |
| B3 (M5) | Espada de ferro cedo; lutar se mob a <=2 blocos | selagem falha com mob adjacente (0/10) | -10 a -25% mortes; +1 a +3 pts | 40% | luta em sala aberta |
| B4 (M8) | `veinFollow` local em vez de scan distante | desgaste por bloco | +0,3 a +0,6 diam/h | 40% | detours |
| B5 (M2) | `spareAlways` (picareta de pedra proativa) | fim da cadeia | +1 a +4 pts | 35% | tempo perdido |

Fora desta lista, **precisam da sua decisão** (mexem na arquitetura/métrica do harness): M4 banco no fundo, M7 kit de casa no baú. Ganho potencial +0,5 a +1,5 diam/h cada, chance 25-45%.

Cada item passa por: (1) teste curto no cenário dirigido (6 min, 48 pares, barato), (2) só se passar, A/B completo de 48 runs pareados em 100-123.

**Soma realista da trilha B (B1+B2+B3, com sobreposição): +4 a +9 pontos no gate (71% -> ~75-80%) e ~5,5 -> 6,2-7 diam/h.** [inf] Cada ganho isolado é menor que o MDE de 24 pares (25 pts) quando pequeno: por isso o teste curto no cenário vem antes, e itens que não passam são cortados sem A/B.

## 4. O que recomendo (ordem)

1. **B0 (I16)** agora: grátis, offline, escolhe entre B1 e B5.
2. **A1+A2** em 1 instância: 1 h, destrava A3.
3. **B1** (escape) com cenário curto -> A/B.
4. **A3** (5 instâncias) em paralelo ao desenvolvimento do B2.
5. **B2**, depois **B3**. B4/B5 por último.
6. Ao fim: gate 0-99, uma vez só.

Por quê essa ordem: B0 e A1/A2 custam quase nada e reduzem incerteza. B1 ataca a causa dominante (stuck). Tempo de teste menor (A3) acelera tudo que vem depois.

## 5. Notas de higiene

- `logs/eval.jsonl` (gitignored) tem 12 linhas do t3 (slots 100-111, ~6 min, `reason: timeout`, 0 depositados). Excluir de análises de runs de 60 min.
- `server/ops.json` aparece modificado só por fim de linha (CRLF). Não é meu; não commitar.
- Arquivos F3 (`bot/chat/*`, testes de chat, `allowlist.example.json`) não são desta linha de trabalho; não tocar.

## 6. Incertezas

- Todas as faixas de ganho do bot são minhas; nenhuma foi medida. Só os números de RAM/MSPT/CPU (t3) são medição real (1 run de 6 min, sem repetição).
- Se `noToolFix` dobrou mortes por causa real ou por ruído (17 vs 37, 23 pares).
- O ganho de 5 instâncias veio de uma medição anterior em que uma instância caiu; reproduzir antes de contar com ele.
- Não rodei crítico externo neste plano; os itens vêm de `IDEAS.md`, que já passou por crítico (2026-11-22).
