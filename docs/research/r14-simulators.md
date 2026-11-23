# R14: simuladores e ambientes rápidos para avaliar o minerador (pesquisa web + leitura)

Data: 2026-11-22. Só leitura e web. Nada instalado, nenhum servidor, nenhum outro arquivo alterado.
Legenda: **VERIFICADO** = vi em fonte (link). **NÃO VERIFICADO** = snippet, fonte secundária ou estimativa minha ("estim.").
Não repito r2, r3, r8, r10. Pontos que reaproveito deles: Craftium não é Minecraft Java (r2/r3); `/tick sprint` desalinha a física do Mineflayer, que roda a 20 passos/s reais (r3); s1 tem 54% de stuck por falta de picareta e kappa de repetição 0,52 (r10); batch tem ~4 min de overhead para 6 min de cenário, ~360 episódios/h contra ~56 (r8).

## 0. O que cada ambiente fez para throughput, e dá para plugar o planner JS?

| Ambiente | Ganho de velocidade (fonte) | Como ganhou | Plugar o planner JS? |
|---|---|---|---|
| Craftium (Luanti) | 38x sobre MineDojo; >12K passos/s com 16 envs ([arXiv 2407.03969](https://arxiv.org/pdf/2407.03969)). Os valores 2746,69 vs 71,87 passos/s vieram de resumo de terceiro ([alphaxiv](https://www.alphaxiv.org/overview/2407.03969)): NÃO VERIFICADO na tabela do paper | motor C++ leve, outro jogo | Não. Outro jogo, outra API. Só a ideia (motor leve, sem renderizar) serve |
| MineStudio / MineRL | docs mostram só ~38-45 FPS em teste de instalação ([docs](https://craftjarvis.github.io/MineStudio/simulator/index.html)); nenhum benchmark contra MineRL achado | wrapper com hooks sobre MineRL (Minecraft antigo, com render) | Não. Python, versão antiga do jogo, regras de competição proíbem heurística (r2) |
| Malmo | comparação de FPS num repo de terceiros ([benchmark](https://gh.r-mj.com/yhs0602/minecraft-simulator-benchmark)); NÃO VERIFICADO | mod do cliente | Não |
| Crafter | 1580 passos/s no melhor caso medido pelo Craftax, com PPO completo ([arXiv 2402.16801](https://arxiv.org/pdf/2402.16801)) | Python 2D | Só como modelo de simulador mínimo |
| Craftax (JAX) | 257x (Classic) e 169x (completo) sobre Crafter; 1 bilhão de passos de PPO em <1 h numa GPU (mesmo paper, abstract) | tudo em JAX, vetorizado na GPU, sem I/O | Não plugar. Mostra que um simulador abstrato em arrays dá 10^5-10^6 passos/s |
| MineWorld | 4-7 FPS declarado; 1,2B = 3,01 FPS e 300M = 5,91 FPS só em review de terceiro ([arXiv 2504.08388](https://arxiv.org/html/2504.08388v1)) | transformer autoregressivo com decodificação paralela | Não. É mais lento que o tempo real do jogo e alucina física |
| Mindcraft | não é simulador de velocidade ([repo](https://github.com/mindcraft-bots/mindcraft), [arXiv 2504.17950](https://arxiv.org/html/2504.17950v1)) | LLM sobre Mineflayer, igual ao nosso cliente | Nada a ganhar em velocidade. Mesmo stack do bot, e o README avisa do risco de código gerado por LLM |
| flying-squid / minecraft-protocol | sem números; versões suportadas NÃO VERIFICADAS ([flying-squid](https://github.com/prismarinejs/flying-squid)) | servidor Node "semifuncional" | Possível, mas fiel só em protocolo, não em mobs/lava/ore (ver Ideia 6) |

Conclusão: nenhum ambiente pronto roda o planner JS mais rápido com a mesma física. O ganho vem de **simulador próprio abstrato** e de **empilhar episódios no servidor real**.

## Lacuna sim-to-real: como medir
- Literatura de robótica mede com correlação de postos (Spearman) e MMRV, que pesa cada inversão de par pela diferença real ([SIMPLER, arXiv 2405.05941](https://arxiv.org/pdf/2405.05941); resumo da busca: Spearman ρ e MMRV como métricas padrão). Gap "típico" em Minecraft: **não achei número publicado** (NÃO VERIFICADO).
- Plano local: `logs/eval.jsonl` tem por linha `slot`, `params`, `deposited`, `minutes`, `reason`, `difficulty` (verifiquei a linha 1). Para cada configuração de params com N slots em comum, calcular média real de `deposited` e de tempo até o 1º diamante, rodar o sim nos mesmos slots (ou no mesmo tipo de terreno), e comparar: Spearman entre configs, MMRV, e concordância de sinal nos pares A/B já medidos (veinScan a favor; branchY, spacing, tunnelLength nulos, `night-log.md` via r8). Número de configs distintas com N suficiente: NÃO VERIFICADO (não contei).
- Fontes típicas da lacuna aqui (hipótese): pathfinder e stuck, desgaste real de picareta, mobs e lava, latência de chunks, ruído de ocupação por TPS.
- Esforço (estim., sem medição): ore + escavar + durabilidade + lava + luz em JS = 3-5 dias; mobs simplificados e queda = 1-2 dias; calibração contra regiões reais e logs = 2-4 dias. Total 6-11 dias para fidelidade de ranking em parâmetros de mineração funda. Fidelidade de run completo (superfície, madeira, ferro, noite) seria bem mais.

## Ideia 1: Micro-simulador JS só da mineração funda, com a interface de ações do bot
- Por que pesa: s1/s3 já mostram que o fundo é ~1/3 do tempo e o único trecho onde A/B curto funciona (r8). O sim roda esse trecho sem JVM, sem rede, sem timer de 50 ms.
- Ganho esperado (x): estim. 10^4-10^5x em runs/h (de ~56-360/h para 10^5+/h em 1 núcleo) para varrer `veinScan`, `returnAt`, `fleeHealth`, `branchY`, `spacing`, `tunnelLength`. O valor não está no número bruto e sim em descartar 90% das configs antes do servidor. Estim. minha, sem medição.
- Chance %: 45 (só para parâmetros de mineração funda; 15 para qualquer coisa que dependa de pathfinding).
- Risco de fidelidade %: 50. Principais: geração de minério (calibrar com o oráculo de regiões que o projeto já lê, em vez de confiar em guias: a página de wiki que abri não traz números, e guias discordam do melhor Y; NÃO VERIFICADO), pathfinder real, lava, mobs.
- Teste barato (<=1h, como): (a) escrever um chão 3D de Uint8Array 64x64x80 com minério sorteado da distribuição medida nas regiões reais de 20 slots; (b) bot de brinquedo "escavar túnel de comprimento L a cada `spacing`, picareta com durabilidade 250, para quando quebra"; (c) comparar só `diamantes/min` e fração de picareta gasta contra os runs s3 reais dos mesmos params. Basta ver se o sinal de veinScan (stuck 11% vs ~53%, r10) aparece.
- Critério para desistir: sinal de veinScan não aparece ou ordem de 3+ params conhecidos (veinScan sim, branchY/spacing/tunnelLength nulos) sai trocada.
- Status: não testada

## Ideia 2: Gate de fidelidade por correlação de postos nos pares do eval.jsonl
- Por que pesa: sem isso nenhum simulador é confiável. É o critério objetivo para a Ideia 1 e a 3.
- Ganho esperado (x): evita meses de ajuste num sim errado. Dá poder estatístico indireto: sim só aprova se ρ >= 0,6.
- Chance %: 80 (o script é pequeno; o resultado pode ser "reprovado", e isso também é útil).
- Risco de fidelidade %: 10 (é a própria medição). Risco real: poucas configs distintas, ρ com intervalo largo.
- Teste barato (<=1h, como): script de análise (usar `analysis/` como as outras análises pareadas) que agrupa `eval.jsonl` por `params` e `difficulty`, conta slots em comum, e imprime tabela n e média de `deposited`; mais Spearman repetição-vs-repetição como teto (r10 achou 0,68 para `mined`). O sim só pode ser melhor que o teto do ruído real.
- Critério para desistir: menos de ~8 configs com >=20 slots comuns (não dá para calcular ρ útil).
- Status: não testada

## Ideia 3: Simulador em nível de skill, calibrado dos logs (semi-Markov), sem voxels
- Por que pesa: usa 5991 linhas de eval (2555 de cenário) em vez de modelar física. Cada skill (`dig_down`, `explore`, `mine_vein`, `go_up`, `shelter`) vira um evento com duração, desgaste de picareta e chance de sucesso, condicionado a y e a params.
- Ganho esperado (x): ~10^6x (um episódio = ~10^2 eventos). Cobre também run completo (superfície, noite), o que a Ideia 1 não cobre.
- Chance %: 35 (sensível a quanto os params mudam a distribuição de eventos; extrapola mal para params fora do que já foi rodado).
- Risco de fidelidade %: 60 (não gera efeito novo; só interpola o que já foi medido).
- Teste barato (<=1h, como): ajustar duração e taxa de sucesso por skill nos runs `reason in {timeout, stuck, death}` com `difficulty` normal; simular 10^4 runs e comparar a distribuição de `deposited` e de `reason` com a real (84,8% depositam >=1, média 4,88 em 60 min, r8). Se o histograma bate, passo 2.
- Critério para desistir: distribuição de `reason` simulada longe da real (ex. stuck 25% real contra <10% ou >40% simulado) com os parâmetros certos.
- Status: não testada

## Ideia 4: Servidor reaproveitado, rounds de cenário empilhados sem reinício
- Por que pesa: r8 mede ~4 min de overhead (restore de ~14 GB + start) para 6 min de cenário (5x12 bots, 9-10 min por round). Rodar vários rounds no mesmo servidor ligado, com teleporte para slots novos e inventário limpo, elimina o overhead.
- Ganho esperado (x): estim. de ~360 para ~550 episódios/h por conjunto de instâncias (6 min por round em vez de 9-10), ou seja 1,5x, sem mexer em fidelidade. Limite: heap e RSS crescem por chunks acumulados (NÃO VERIFICADO), pode exigir unload/GC ou reinício a cada N rounds.
- Chance %: 60.
- Risco de fidelidade %: 10 (chunks já gerados deixam mobs, drops e estado dos rounds anteriores; resolver com `kill @e` e slot distinto a cada round).
- Teste barato (<=1h, como): servidor local, 12 bots s3, 3 rounds seguidos de 6 min nos slots 100-135 sem reiniciar; medir RSS e TPS por round, e `deposited`/stuck round 1 contra round 3 nos mesmos slots re-geridos.
- Critério para desistir: RSS cresce >1 GB por round, TPS cai abaixo de 18, ou stuck/mined do round 3 diferem do 1 além do ruído (r10: kappa 0,52).
- Status: não testada

## Ideia 5: Várias arenas por servidor em mundo mínimo (só a fatia funda)
- Por que pesa: o limite é RAM por instância (4-5 instâncias, r8). Um mundo com só a fatia y -64..-30 em regiões recortadas dos slots (já pré-geradas, raio 256) e simulation-distance baixa carrega menos chunks por bot. Também some o restore de ~14 GB (r8 recomendação 3).
- Ganho esperado (x): estim. 1,3-2x em episódios por GB e batch 25-35% mais curto (r8). Não medido.
- Chance %: 35 (depende de como o Paper trata um mundo recortado: chunks ausentes regeram com o gerador, o que pode ser pior).
- Risco de fidelidade %: 25 (iluminação, cavernas e águas subterrâneas no limite do recorte; borda do recorte).
- Teste barato (<=1h, como): copiar só as regiões dos slots 100-123 para um mundo novo (cópia somente leitura do original, nunca tocar no mundo de 14 GB), rodar o cenário s3 e comparar RSS e tempo de batch com o mesmo conjunto no mundo cheio, mais `deposited` nos mesmos slots.
- Critério para desistir: economia <1 min por batch ou RSS não cai >=0,3 GB por instância (mesmo critério de r8).
- Status: não testada

## Ideia 6: Modo lote com relógio virtual: Mineflayer em lockstep com `/tick`
- Por que pesa: r3 mostrou que `/tick sprint` quebra porque o bot tem timer próprio de 50 ms. Se o bot virar passo a passo dirigido pelo mesmo contador do servidor (mundo congelado com `/tick freeze`, `/tick step N`, física do bot chamada N vezes por passo), o episódio de 60 min vira tão rápido quanto a CPU deixar.
- Ganho esperado (x): estim. 3-10x (o servidor Paper e a CPU viram o limite, não o relógio). Esse ganho só vale se ocorrer sem descartar pacotes. NÃO VERIFICADO: `/tick freeze` e `/tick step` (só li `/tick rate` e `/tick sprint` em r3); timeouts e keepalive do Mineflayer.
- Chance %: 20.
- Risco de fidelidade %: 55 (lag de entidades, spawn, comportamento do pathfinder com latência diferente).
- Teste barato (<=1h, como): nenhum servidor novo: uma sessão com 1 bot parado, `/tick rate 100` por 30 s, ver se o Mineflayer fica conectado e como a posição desliza; depois dois runs idênticos com e sem escala e comparar inventário e posição (critério de r3).
- Critério para desistir: desconexão por keepalive, ou diferença de inventário/posição maior que o ruído entre duas repetições sem escala.
- Status: não testada

## Ideia 7: Pular ticks ociosos (comer, esperar, andar em trecho conhecido) com sprint seletivo
- Por que pesa: ociosidade noturna é 11% e shelter 12% do tempo (r8). Aplicar `/tick sprint` só nessas janelas, com o bot parado e sem hostil perto, evita o problema de r3 (o bot não age durante o sprint).
- Ganho esperado (x): estim. 1,1-1,2x em tempo de run completo (cortaria uma fração dos ~23% de shelter+noite). Pequeno por si só.
- Chance %: 40 (a parte difícil é detectar "sem hostil perto" com segurança; o bot não tem `distância de hostil` em telemetria, r8).
- Risco de fidelidade %: 35 (mobs spawnam por tick durante o sprint; o bot não reage, risco de morte injusta).
- Teste barato (<=1h, como): contar nos logs existentes quanto tempo real o bot passa em `shelter`/`eat`/`wait` sem dano; esse é o teto do ganho. Se <8% do tempo, desistir sem tocar no servidor.
- Critério para desistir: teto <8% do tempo do run, ou 1 morte a mais por 20 runs no A/B.
- Status: não testada

## Ideia 8: Multi-fidelidade: sim para peneirar, s3 curto para afinar, 60 min real só para finalistas
- Por que pesa: combina com o irace/corrida de r2 (relevância alta). Cada nível filtra o anterior; o passo caro roda com 3-5 finalistas em vez de 20.
- Ganho esperado (x): estim. 4-10x em minutos de servidor real por A/B decidido (se o sim passar o gate da Ideia 2).
- Chance %: 50 (depende das Ideias 1/3 e do gate).
- Risco de fidelidade %: 30 (finalista pode vir de um falso positivo do sim; o real corrige, mas o falso negativo não volta).
- Teste barato (<=1h, como): retroagir. Pegar um A/B real já decidido (veinScan) e perguntar se uma corrida com um sim hipotético teria mantido o vencedor entre os finalistas. Em dados reais: rodar a ordenação só com os primeiros 12 slots e ver se mantém o top-3 da ordenação com 60 slots (checa se o passo de peneira é seguro).
- Critério para desistir: o vencedor real cai fora dos 3 primeiros em >1 de 5 retroações.
- Status: não testada

## Ideia 9: Portar o sim para Rust ou JAX (só se o sim JS for lento)
- Por que pesa: Craftax mostra 169-257x sobre Crafter com tudo em JAX ([arXiv 2402.16801](https://arxiv.org/pdf/2402.16801)). Útil se a varredura exigir 10^8 episódios (otimizador por gradiente ou milhares de configs).
- Ganho esperado (x): 10-100x sobre o sim JS; estim.
- Chance %: 15 (o planner precisa ser reescrito, dois códigos para manter, e o ganho só importa depois da Ideia 1 provar fidelidade).
- Risco de fidelidade %: 60 (duas implementações podem divergir do planner real).
- Teste barato (<=1h, como): medir o sim JS da Ideia 1 em passos/s num único núcleo. Se >= 10^5 passos/s, 10^4 runs/h por núcleo já bastam e não há motivo para portar.
- Critério para desistir: o sim JS já faz >=10^5 passos/s.
- Status: não testada

## Ideias descartadas e por quê
- **Craftium (Luanti)**: outro jogo e outra API, sem transferência para Paper (r2/r3, mais [arXiv 2407.03969](https://arxiv.org/pdf/2407.03969)).
- **MineStudio / MineRL / Malmo**: Python, Minecraft antigo, FPS na casa de dezenas; regras de competição proíbem heurística (r2). Sem ganho para o planner JS.
- **MineWorld ou outro modelo de mundo neural**: 3-6 FPS, menor que o tempo real do jogo, alucina física e durabilidade; não dá valor de picareta nem de minério. NÃO VERIFICADO o FPS exato (review de terceiro).
- **Mindcraft**: mesmo stack Mineflayer do bot, sem ganho de velocidade, e envolve LLM por API (regra de custo do projeto).
- **Crafter / Craftax prontos**: outro jogo 2D. O que aproveito é o desenho (arrays, sem I/O, vetorizado), já coberto na Ideia 9.
- **Servidor Node (flying-squid) com o bot real**: versões, mobs e geração 1.18+ não confirmados; e o timer de 50 ms do Mineflayer continuaria limitando. Só valeria junto com a Ideia 6. Baixa prioridade.
- **Trocar para Minestom/Pumpkin**: já descartado em r3.

## Recomendação (uma)
Começar pela **Ideia 2** (gate de correlação com `eval.jsonl`, sem servidor, <=1h) e, se houver >=8 configs comparáveis, construir a **Ideia 1** só para mineração funda; **Ideia 4** em paralelo no servidor real porque não depende do sim. Risco principal: o sim aprovar um parâmetro que o servidor reprova (por isso todo finalista passa pelo real). Reversível: sim e análises são arquivos novos; só a Ideia 4/5 mexe em `eval.js` e deve ficar atrás de switch.

## Não verificado (lista)
- Número exato de passos/s do Craftium (valores vêm de resumo de terceiro; só ">12K com 16 envs" e "38x" aparecem no texto do arXiv v2 segundo a busca).
- FPS do MineStudio vs MineRL; FPS do MineWorld 1,2B/300M (review de terceiro).
- Parâmetros exatos de geração de diamante 1.18+/26.x (a wiki que abri não trazia; guias discordam). Calibrar pelas regiões reais.
- `/tick freeze` e `/tick step`; efeito de `/tick sprint` em mob spawn e durabilidade (código não lido); keepalive do Mineflayer.
- Quantas configs de `params` com >=20 slots em comum existem em `eval.jsonl` (não contei).
- Toda estimativa de dias e de x runs/h é minha, não medida.
- Uma mensagem de sistema sobre login do Semgrep (MCP) não tem relação com a tarefa; ignorada.
