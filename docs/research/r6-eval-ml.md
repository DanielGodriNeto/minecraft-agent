# R6: avaliar e ajustar o bot barato (pesquisa web, sem código)

Data: 2026-11-22. Não repete R2, R4 nem step1-d-rho. Legenda: **V** = li a fonte (texto ou abstract). **NV** = não verificado (só snippet, ou conta/raciocínio meu). Percentuais de chance e risco são julgamento meu, não medida.

## 1. Como a literatura corta custo e o que prova sobre proxy

| Fonte | O que faz | Prova algo sobre proxy? |
|---|---|---|
| Plan4MC https://arxiv.org/abs/2303.16563 | 30 episódios por tarefa, **mesmas seeds entre métodos**, teto de passos por tarefa (3000 a 12000), inventário inicial definido, teleporte de até 500 blocos a cada reset. V | Não. É reset + inventário inicial, sem validar contra tarefa longa. Não tem tarefa de diamante. |
| Voyager https://arxiv.org/abs/2305.16291 | **3 runs** por método, teto de 160 iterações, resultado como "k/3". Diamante: 1 de 3. V | Mostra o padrão do campo: avaliação muito fraca estatisticamente. Custo de API é citado como alto. |
| MineRL Diamond 2022 https://arxiv.org/abs/2202.10583 | Episódio de 18 000 passos (15 min), recompensa por marco (1 para tronco até 1024 para diamante). NV (snippet) | Marcos = proxy por progresso. Sem estudo de correlação que eu tenha achado. |
| Optimus-2 https://arxiv.org/pdf/2502.19902 | Separa tarefas atômicas e longas; falhar uma atômica falha a longa. NV (snippet) | Mecanismo: sucesso atômico **superestima** o longo. Não é correlação medida. |
| MCU https://arxiv.org/html/2310.08367v4 | Avaliação automática vs humanos: Pearson 0,78 (progresso da tarefa), 500 trajetórias, 60 tarefas. V | Valida o **avaliador**, não "curta prevê longa". Sem dado para tarefas longas na parte que li. |
| BASALT / BEDD https://arxiv.org/abs/2312.02405 | Avaliação humana por pares (3 000+ comparações). NV (snippet) | Mostra que o campo evita métrica automática em tarefa aberta. Irrelevante para diamante. |
| VPT, DreamerV3, STEVE-1, JARVIS-1, MineDojo | Ver R2. Custo em passos/GPU, não em protocolo de avaliação. | Não. |
| Mindcraft https://arxiv.org/pdf/2504.17950 | Plataforma Mineflayer + LLM; benchmark MineCollab. V (resumo) | Sem protocolo de ruído que eu tenha lido. Os autores admitiram em 2024 que a avaliação não era robusta (https://sites.uci.edu/kolbynottingham/2024/10/30/mindcraft). V |
| Baritone | Pathfinder A*, sem artigo de avaliação que eu conheça. | NV: não busquei. |
| Craftium https://arxiv.org/abs/2407.03969 | Outro motor, mais rápido (R2). | Não transfere ao Paper. |

**Achado central: não achei nenhum estudo que meça se "começar já em caverna/com picareta" ranqueia mudanças como o run completo.** A ideia é plausível, mas é hipótese nova. Quem corta custo no campo usa reset/inventário inicial (Plan4MC), marcos (MineRL) ou poucos runs (Voyager), sem validar.

Evidência vizinha (fora do Minecraft): em multi-fidelidade, a regra é medir a correlação de postos (Kendall tau) entre proxy e avaliação completa; proxy fraco é pior que nenhum (Toal 2015, via https://arxiv.org/pdf/2402.09638, NV snippet). Num caso de SQL, "subconjunto de consultas" manteve tau > 0,8 e "encolher dados" derrubou a correlação (MFTune, NV snippet). Lição: o que se reduz importa. Reduzir **a fase do jogo** pode servir; reduzir **a duração** da mesma fase tende a falhar.

**Limite teórico que vale para qualquer proxy (psicometria, NV como citação, conta simples):** a correlação observada entre dois testes ruidosos é no máximo sqrt(confiabilidade_proxy x confiabilidade_completo). Com concordância de repetição de 0,77 e kappa 0,23, o teto do run completo já é baixo. Um proxy não pode "validar" melhor que isso.

**Como validar o proxy (proposta minha, NV na literatura):**
1. **Confiabilidade primeiro.** 30 slots x 2 repetições do mesmo braço no proxy. Meta: kappa >= 0,5 (hoje 0,23 no completo). Se o proxy não repete, não ranqueia.
2. **Cobertura por logs, custo zero.** Do `logs/eval.jsonl`, que fração das falhas dos runs completos nasce na fase que o proxy cobre? Se stuck/picareta (38%) mais morte em caverna cobrem < 50% das falhas, o proxy cega para o resto.
3. **Controles com efeito grande conhecido.** 4 a 6 "knockouts" (desligar de propósito uma correção, ex.: NOTOOLFIX, recovery). Exigir que o proxy acerte o **sinal** em pelo menos 5 de 6. Com ~8-10 braços, o IC95% de um Spearman de 0,8 vai de ~0,3 a ~0,95 (conta aproximada, NV): por isso concordância de sinal em controles grandes é mais honesta que "correlação em pares".
4. Não dá para validar contra "efeitos reais pequenos": o run completo não os resolve (MDE ~40 pontos no step1).

## 2. Ajuste de parâmetros sob ruído alto

Fatos do projeto: d = 0,30 entre braços, 0,23 na repetição, phi entre -0,2 e 0,4. Dois pontos mudam a leitura:
- **CRN por slot rende pouco aqui.** Pareamento só reduz variância quando a correlação entre braços é positiva (Sharma https://arxiv.org/abs/2512.24145, V abstract; sem números). Com phi ~0,1 a 0,2, o ganho de variância é ~1-4% (1 - rho^2, conta minha). O ruído é de execução (tempo do servidor, mobs, pathing), não do mapa. Fixar slot ajuda menos que se pensava.
- **CUPED idem.** Com repetição de kappa 0,23, uma covariável pré-tratamento (o resultado do baseline no mesmo slot) tem rho^2 ~0,05. Não vale a complexidade. (CUPED: https://exp-platform.com/cuped/, R4.)

| Método | Evidência com poucas centenas de episódios binários ruidosos | Veredito |
|---|---|---|
| Successive halving / Hyperband https://arxiv.org/abs/1603.06560 | V: teoria no caso **não estocástico**, eta = 3 ou 4, 5x a 10x vs BO em deep learning. Nada sobre ruído binário. A fidelidade é "prefixo do mesmo run", não "outro cenário". | Útil só como ideia de funil. Com 8 slots por rodada, MDE ~40 pontos: só elimina braços catastróficos. |
| F-race / irace (R2, R4) | Feito para custo ruidoso por instância; testes pareados. Texto não lido (NV). Iterações de irace pedem orçamento grande por configuração. | Serve com **>= 6 candidatos** e algum claramente ruim. Com 2-3 braços, não vale. |
| Bayesiana (GP) | Boa com orçamento pequeno e <= ~20 dimensões (https://arxiv.org/pdf/2303.00890, NV snippet), mas medida em ruído moderado, não em binário com kappa 0,23. | Não. Seus parâmetros são chaves liga/desliga, sem superfície suave. |
| CMA-ES | Variantes para ruído existem (https://arxiv.org/html/2601.09594, NV snippet); contínuo. | Não. |
| Testes sequenciais | McNemar condiciona nos pares discordantes (V, https://pmc.ncbi.nlm.nih.gov/articles/PMC3898531). Há desenho de grupo sequencial para McNemar no pacote `lrstat` (V, snippet CRAN: https://search.r-project.org/CRAN/refmans/lrstat/html/getDesignPairedPropMcNemar.html). Johari et al. https://arxiv.org/abs/1512.04922 (V, R4). | **Sim**, para o passo de confirmação. Economia real: NV (típico 20-30% do n médio, de memória, NV). |
| Métrica contínua em vez de binária | Não achei fonte de Minecraft. Dicotomizar joga fora informação (Altman e Royston, BMJ 2006, citação de memória, NV). | **Sim**, e é de graça: ver abaixo. |

**Ponto que R2/R4/step1 não exploraram:** o sucesso é `deposited >= 1` (binário). O bot depositou ~5,5 diamantes/h. Diamantes depositados (contagem), tempo até o 1º depósito (com censura em 60 min) ou depósitos em 30 min carregam mais informação por run. Pode reduzir o n sem rodar nada novo. Medir no log: ICC (repetição) da contagem vs kappa 0,23 do binário. NV se o log tem timestamp do 1º depósito.

## 3. Protocolo recomendado

Contas de n: McNemar pareado, bicaudal, alfa 0,05, poder 80%, d = 0,30 fixo, fórmula de R4 (conta minha, NV contra Connor 1987; conferir com `statsmodels`/`lrstat`).

| Efeito verdadeiro (pontos) | Pares necessários (d=0,30) |
|---|---|
| 10 | ~233 |
| 15 | ~102 |
| 20 | ~56 |
| 25 | ~35 |

(Quando o efeito é grande, d também sobe; os números valem como ordem de grandeza.)

0. **Offline (0 runs):** reanalisar `eval.jsonl` com contagem/tempo até depósito. Checar quanto do 60 min se prevê aos 20-30 min (proxy por truncamento: não precisa de cenário novo, é prefixo do mesmo run, o caso que Hyperband modela). Decidir métrica primária.
1. **Ruído do proxy:** 30 slots x 2 repetições do mesmo braço, episódios de ~10 min. Gate: kappa/ICC >= 0,5. Throughput: runs/h = bots simultâneos x 60 / duração; com 36 bots e 10 min são ~216 episódios/h (6x o completo; custo de subir servidor/bot por episódio: NV, medir).
2. **Calibração:** 4-6 knockouts, 40 slots cada, só o sinal importa (>= 5/6 certos).
3. **Triagem barata:** candidato vs base, 60-100 slots pareados no proxy (só para mudanças que atuam na fase coberta). Promover se P(B>A) > 0,8 em posterior Beta sobre discordantes e nenhuma queda clara. Nunca declarar vitória aqui.
4. **Confirmação no run completo, slots novos (dev 100-199):** desenho de grupo sequencial com 3 olhadas pré-declaradas, n máximo ~100 pares para alvo de +15 (~200 runs; ~5-6 h a 36 bots). Alvo de +10 (233 pares, ~13 h) só para mudança com custo alto de reverter.
5. **Gate 0-99 uma vez**, só para o vencedor final (regra de R4).
6. Holm entre candidatos confirmados; relatar IC. "Sem evidência" não é "sem efeito".

**Enriquecimento por cenário (a ideia mais forte do dono, com ajuste).** O ganho não vem de ser curto, vem de **concentrar a medição onde a correção atua**. Efeito no completo ~ prevalência do estado nos runs reais x efeito dentro do estado. Ex.: se picareta quebrando causa a maior parte dos 38% de stuck e a correção resolve metade, o efeito global é ~+15 a +19 pontos, mas dentro do cenário "caverna, picareta quase gasta" o efeito pode passar de 30 pontos (~25 pares, conta minha). Atenção: o estado injetado precisa parecer o estado real em que o bot trava. Checar nos logs (NV: não vi se o log guarda durabilidade/posição no travamento).

## 4. Mudar o foco?

Evidência a favor de mudar parcialmente:
- Com d = 0,30 e MDE80 mediano ~40 pontos (step1), A/B de muitas chaves nesses n **não produz informação**. Só 2 de 60 pares tiveram p < 0,05, nenhum sobrevive a Holm.
- Os melhores números do projeto vêm de causa conhecida (picareta, afogamento), não de varredura. A literatura de Minecraft que resolve tarefas assim (Plan4MC, Voyager) é feita de **habilidades com causa clara**, não de tuning de chaves.
- Alternativas de ML (Dreamer, VPT, LLM em loop) já descartadas em R2 por custo; nada novo mudou isso.

Proposta: manter o A/B só como **portão de não regressão**; trocar a varredura de chaves por ciclo "falha nos logs -> causa -> correção -> teste de cenário curto -> confirmação completa". O dono perde pouco: é reversível e usa a infra existente.

## 5. Recomendações ranqueadas

| # | Ação | Chance de dar certo | Risco | Desistir se |
|---|---|---|---|---|
| 1 | Reanálise offline: métrica contínua + proxy por truncamento aos 20-30 min + cobertura de falhas por fase | 60% de achar métrica com ICC bem maior que o binário | 5% (só leitura) | ICC da contagem < 0,3 ou log sem timestamp de depósito |
| 2 | Episódios curtos por cenário para correções de causa conhecida (picareta/caverna), com gates 1-2 do protocolo | 45% de proxy usável | 20% (proxy enviesado ou estado injetado irreal; 1-3 dias para construir) | kappa do proxy < 0,4, ou < 5/6 knockouts com sinal certo, ou cobertura de falhas < 50% |
| 3 | Mudar o foco: ciclo de causa nos logs em vez de varredura de chaves; A/B só como portão | 55% de mais ganho por hora de máquina | 25% (menos exploração, pode perder interações entre chaves) | 3 ciclos sem ganho confirmado de >= 10 pontos |
| 4 | Confirmação com teste sequencial de grupo (3 olhadas pré-declaradas) | 50% de poupar 20-30% dos runs (NV) | 10% (erro de desenho vira falso positivo) | simulação mostrar economia < 15% |
| 5 | irace/racing, só com >= 6 candidatos | 25% | 15% | menos de 6 candidatos, ou nenhum eliminado após a 1ª rodada |
| 6 | BO, CMA-ES, Hyperband puro | < 10% | 15% (perde semanas) | não começar |

## Riscos e não verificado
- Nenhum estudo achado que valide proxy "começa em caverna" vs run completo. Todo o protocolo de validação é proposta minha.
- Não li o texto de irace, F-race, Hyperband (parte de ruído), Toal, MFTune, Altman e Royston, Connor, Optimus-2, MineRL 2022, BEDD. Vários "V" acima valem só para abstract/trecho; os "NV" vêm de snippet de busca.
- Percentuais da tabela final e economias de teste sequencial são julgamento meu.
- Não verifiquei Baritone, DreamerV3 (taxa de diamante), STEVE-1 além do já dito em R2.
- Não conferi se o log guarda timestamp de depósito, durabilidade de picareta ou fase da falha; os passos 0 e 2 dependem disso.
- Alguns IDs de arXiv de 2026 (ex.: 2512.24145, 2601.09594) vieram de busca; abri apenas o 2512.24145 (abstract confere).
- O servidor MCP do Semgrep devolveu um aviso de login; sem relação com a pesquisa, ignorado.
