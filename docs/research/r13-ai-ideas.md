# R13: ideias de IA novas para melhorar o bot gastando menos teste (pesquisa web + leitura)

Data: 2026-11-22. Só leitura e web. Nada foi rodado, instalado ou alterado. Não repete R2 (papers de agente, irace/SMAC/CMA-ES), R4 (McNemar, CUPED, mSPRT, racing, Successive Rejects, Holm) nem R6 (métrica contínua, proxy por truncamento, ICC, enriquecimento por cenário).

Legenda: **V** = abri a fonte ou li o arquivo. **NV** = não verificado (snippet de busca, conta minha ou julgamento). Chance % e Risco % são julgamento meu, não medida. "Ganho esperado (x)" é ordem de grandeza minha.

## 0. Colunas reais de `logs/eval.jsonl` (V, li linhas 1-2, 3329, 5890-5892 e contei com grep)

- Não consegui rodar scripts node (a ferramenta Bash não existe nesta sessão). As contagens abaixo vêm de grep por padrão, não de parse JSON. Conferir com node.
- Campos em toda linha: `slot, bot, run, reason, deposited, deaths, decisions, params, minutes, difficulty`. Linhas novas: `commit, env, tickRate{mean,min,p10}, loopDelayMs{mean,p99}`.
- `reason` terminal: `timeout` 3649, `stuck` 1942, `deaths` ~400 (por diferença; total de linhas com `reason` = 5991). NV: se existem outros valores.
- `minutes` é o tempo até o fim da run. Em `stuck`/`deaths` é tempo parcial (menos de 60); em `timeout` é ~60. É um tempo com censura pronto para sobrevivência.
- `deaths` pode ser 1 com `reason: timeout` (linha 3329), então morte nem sempre encerra a run (evento recorrente). NV: regra exata.
- `params`: 6 contínuos (branchY, spacing, tunnelLength, returnAt, woodStock, fleeHealth) mais ~30 chaves booleanas. Só em linhas de cenário: `arm, gift, scenario, oracle, mined, reachedMs, firstDiamondMs, armorPointsEnd`. `arm` aparece em 4974 linhas; `scenario` em 2555; `firstDiamondMs` em 777 (grep, V).
- **Não há** no eval.jsonl: bioma, profundidade do spawn, causa da falha detalhada, tempo do 1º depósito em run completa, estado da picareta. Run completa não tem `firstDiamondMs` (a regex de 55-60 min com `firstDiamondMs` deu 0 linhas).
- `bot/slots.json` (V) tem por slot: `id, x, y, z, surface` (bloco de superfície). Dá 2 covariáveis pré-tratamento. Bioma e seed não estão ali.
- `bot/agent.js:126-138` (V): `jitterParams(rand)` sorteia branchY 4 valores, spacing 3, tunnelLength 17, returnAt 6, woodStock 3, fleeHealth 7 valores, todos uniformes inteiros. `eval.js:217` usa `mulberry32(slot.id)`: o sorteio é **determinístico por slot**, igual nos dois braços. Logo a variação dos 6 contínuos é cruzada entre slots e tem propensão conhecida (uniforme); as chaves booleanas vêm do braço, não do sorteio.
- `logs/trace-slot*-*.jsonl` (V, ~1.500 arquivos pelo glob): um registro por decisão com `ts, skill, args, pos, y, health, food, inv{pickaxes,diamond,...}, deaths, hazardUp, stuck{digFails,goUpFails,hazards,homeTimeouts,failSigs}, lastFailure{skill,reason}`. Existem só para runs com `traceLog`. NV: quantas são runs completas.

---

## Ideia 1: sobrevivência e riscos competitivos com o tempo parcial de cada run

- **Por que pesa:** hoje uma run `stuck` aos 8 min vira "0" e joga fora a informação de que sobreviveu 8 min. Um modelo de tempo-até-evento (morte, stuck, depósito) usa o tempo parcial de cada run. Em oncologia, o desfecho de tempo-até-evento costuma poupar amostra frente ao binário (NV, de memória; não achei fonte aberta nesta rodada). Para o projeto, a ideia nova em relação a R6 é o **risco competitivo**: separar "o braço reduz stuck" de "o braço troca stuck por morte".
- **Evidência:** Aalen-Johansen é o estimador sem viés da incidência acumulada com riscos competitivos; 1-KM com evento competitivo tratado como censura superestima (V, resumo de busca: https://pmc.ncbi.nlm.nih.gov/articles/PMC5698744 e https://pmc.ncbi.nlm.nih.gov/articles/PMC7216972/). Fine-Gray tem a falha de somar mais de 1 entre causas; recomendação: modelos de causa específica para vários riscos (V, mesma busca). **Não achei estudo de agente de Minecraft com isso.** Com centenas de episódios: Cox/log-rank rodam com 100-300 eventos; o problema é de poder, não de método (NV).
- **Dados exigidos:** `minutes`, `reason`, `deaths`, `deposited`, `arm`/`params`, `commit`. Todos existem (V).
- **Ganho esperado (x):** ~1,3x a 2x de poder para o mesmo n (palpite; só stuck/morte têm tempo informativo, e timeout cai em ~60). NV.
- **Chance %:** 45 de achar poder claramente maior que McNemar em pares já feitos.
- **Risco %:** 10 (só leitura). Cuidado: censura informativa se `stuck` for uma decisão do harness e não evento do bot. NV: como `reason: stuck` é decidido.
- **Teste barato (<=1h, como):** node lê `eval.jsonl` das runs de 60 min dos braços A/B já feitos (ex. noToolFix, earlySeal). Para cada par de braços: log-rank sobre `minutes` com evento = reason != timeout, mais incidência acumulada por causa (3 curvas). Comparar o p e o IC com o McNemar de `deposited >= 1` nos MESMOS dados. Rodar a análise em R (`survival`, `cmprsk`) ou `lifelines` (Python) só leitura.
- **Critério para desistir:** log-rank não encontra nenhuma diferença que o McNemar também não ache, em 5 de 5 pares, ou stuck/morte têm menos de ~100 eventos por braço.
- **Status:** não testada.

## Ideia 2: avaliação contrafactual (IPS / doubly robust) dos 6 parâmetros sorteados

- **Por que pesa:** os 6 parâmetros contínuos foram sorteados de forma uniforme por slot (V, agent.js:126-138). É um "log com política aleatória e propensão conhecida", o caso ideal de off-policy evaluation. Em vez de rodar um braço novo, estima-se o valor de "returnAt=5" em todos os slots com os runs existentes.
- **Evidência:** Dudík, Erhan, Langford, Li (2014), "Doubly Robust Policy Evaluation and Optimization", Statistical Science: combina modelo de recompensa e peso de importância (V, resumo de busca: https://projecteuclid.org/journals/statistical-science/volume-29/issue-4/Doubly-Robust-Policy-Evaluation-and-Optimization/10.1214/14-STS500.pdf). Swaminathan e Joachims (2015): IPS tem variância ilimitada, resolve-se com clipping (V, abstract: https://arxiv.org/abs/1502.02362). Su et al. 2019, DR com shrinkage (NV, snippet: https://arxiv.org/abs/1907.09623). **Nenhum desses fala de ~centenas de episódios binários.** Com 6 parâmetros e 4x3x17x6x3x7 valores, as células são raras; o modelo de resultado domina e o IPS puro é inutilizável (NV, conta minha). Só vale para efeitos de primeira ordem (1 parâmetro por vez).
- **Dados exigidos:** `params` (6 contínuos), `commit`/chaves booleanas (para filtrar a um só braço), `deposited`. Existem (V).
- **Ganho esperado (x):** não vira "zero runs"; vira um **mapa de sensibilidade** dos 6 parâmetros com ~600+ slots de evidência em vez de 24, poupando 1-3 rodadas de A/B de parâmetro. Variância ainda alta (d=0,30).
- **Chance %:** 25 de achar um parâmetro com efeito claro (p<0,01 após Holm).
- **Risco %:** 15 (confusão: as runs vêm de commits e braços diferentes; filtrar ao mesmo commit e às mesmas booleanas, senão vira falsa causa).
- **Teste barato (<=1h, como):** node filtra runs com `commit` e booleanas idênticos (ex. os 3 exemplos lidos, commit 3a4a1d3, `slot` 100-199). Ajusta regressão logística de `deposited>=1` em 6 parâmetros (splines simples). Pergunta: algum coeficiente com |z|>3? Checagem de calibração: ajustar em metade dos slots, prever a outra metade (AUC; esperado perto de 0,5 se tudo é ruído).
- **Critério para desistir:** AUC fora da amostra < 0,55 e nenhum parâmetro com |z|>2,5 em 2 commits distintos. Então os 6 contínuos não importam e o jitter vira só ruído (achado útil: pode-se fixá-los para baixar a variância).
- **Status:** não testada.

## Ideia 3: Prediction-Powered Inference com cenário curto como "predição" e run completa como "rótulo"

- **Por que pesa:** R6 pede validar o proxy curto por correlação. PPI evita a exigência de proxy bom: o proxy só encolhe o IC quando acerta, e o IC continua válido se errar. Dá um jeito honesto de misturar 2.555 linhas de cenário com poucas runs completas.
- **Evidência:** Angelopoulos, Bates, Fannjiang, Jordan, Zrnic, Science 382:669-674 (2023), arXiv 2301.09633: pequeno conjunto rotulado mais grande conjunto com predições dá IC garantido; predições melhores dão IC menor (V, resumo de busca: https://arxiv.org/abs/2301.09633). Na mesma linha, controle variado multi-fidelidade (Peherstorfer, Willcox, Gunzburger, SIAM Review 60(3) 2018, DOI 10.1137/16m1082469, V metadados; fórmula de alocação ótima NV). Não achei uso em agentes de jogo. Evidência em ~centenas de binários ruidosos: NV; PPI assume rótulos e predições do mesmo modelo/ambiente (o cenário injeta estado, então há viés de covariate shift, NV).
- **Dados exigidos:** mesma variante (`arm`/`params`) medida nos dois formatos: `scenario`, `oracle`, `mined`, `firstDiamondMs`, `reachedMs` (cenário) e `deposited` (run completa). Interseção desconhecida.
- **Ganho esperado (x):** só vale se a correlação cenário-completa ficar acima de ~0,5; então o IC encolhe até (1 - rho^2) (NV). Se rho≈0, não há ganho e não há dano.
- **Chance %:** 20.
- **Risco %:** 20 (o estado injetado do cenário não reproduz o estado em que a run real trava; julgamento R6 também).
- **Teste barato (<=1h, como):** node lista `arm` com linhas em `scenario` e em run de 60 min. Se houver >=6 braços nos dois, calcula a correlação de postos (Spearman) entre taxa de `firstDiamondMs` no cenário e taxa de `deposited>=1` na run completa. Sem >=6 braços na interseção, o teste não pode ser feito hoje.
- **Critério para desistir:** menos de 6 braços na interseção ou Spearman < 0,4 (com IC enorme, aviso: n=6 mal distingue 0,4 de 0,9).
- **Status:** não testada.

## Ideia 4: simulador semi-Markov dos skills, ajustado dos traces

- **Por que pesa:** o planner é uma máquina de estados de skills. Os traces já guardam a sequência (skill, tempo, `lastFailure`). Dá para estimar P(próximo skill | skill, resultado) e a duração de cada skill, e então **simular** 10.000 runs de 60 min em segundos para prever o efeito de "reduzir stuck por picareta de 38% para 19%" sem rodar o servidor. É modelagem de simulador aprendido, não RL.
- **Evidência:** não achei paper de Minecraft com isso (NV). A técnica geral é cadeias de Markov de decisão fitadas de logs (modelos de ambiente de DreamerV3 são a versão neural, R2). Com ~centenas de runs completas, cada transição rara fica com poucos dados; precisa suavização. NV.
- **Dados exigidos:** traces (`ts, skill, lastFailure.reason, stuck.failSigs, inv.pickaxes, y, health`) de runs com `traceLog`. Quantos são de 60 min: NV.
- **Ganho esperado (x):** substitui rodar para **priorizar** correções (qual falha vale mais horas de máquina). Não substitui a confirmação. Ordem: de 5 candidatos, descartar ~3 sem rodar.
- **Chance %:** 35 de o simulador reproduzir a taxa de depósito/stuck observada por braço (e de rankear 2 de 3 knockouts).
- **Risco %:** 25 (modelo não captura causalidade: mudar a probabilidade de stuck no simulador assume que a correção não muda o resto).
- **Teste barato (<=1h, como):** node lê os traces, monta a tabela de transições por skill (V: campo `skill`, `lastFailure`) e a duração por skill (`ts` seguinte menos `ts`). Simula 1.000 runs e compara a fração com depósito e a distribuição de `minutes` com o observado (QQ simples).
- **Critério para desistir:** a fração simulada fora de ±10 pontos da observada, ou menos de ~100 runs de 60 min com trace.
- **Status:** não testada.

## Ideia 5: análise automática de falhas, primeiro sem LLM, depois com LLM rotulado

- **Por que pesa:** 38% stuck é a maior perda e o dono quer "falha -> causa -> correção -> teste". O que falta é um **agrupamento reproduzível**, não mais parâmetros.
- **Evidência:** AgentRx (arXiv 2602.02475) localiza o primeiro passo crítico e rotula causa raiz, com ganho de 23,6% em localização (NV, snippet: https://www.arxiv.org/pdf/2602.02475). Estudo de workflows de agentes (arXiv 2509.23735): LLM sem taxonomia nem localização acerta a causa em 9,6%, com taxonomia 27,4% (NV, snippet: https://arxiv.org/pdf/2509.23735). Taxonomia de falhas de agente de código, classificador GPT-4 com 82% de acerto (NV, snippet: https://arxiv.org/pdf/2603.05941.pdf). Lição: LLM sem taxonomia e sem localização acerta pouco; custo de API exige estimativa (regra do projeto). Não achei estudo com ~centenas de falhas de Minecraft. Voyager (R2) cobre só o loop.
- **Dados exigidos:** traces: `stuck.failSigs`, `lastFailure`, `y`, `pos`, `health`, `inv.pickaxes`, `skill`; eval.jsonl: `reason`, `minutes`. Falta: fase do jogo e lugar da falha em runs sem trace (NV).
- **Ganho esperado (x):** não é poder estatístico; é **achar 1-2 causas de stuck ainda não nomeadas** (como o achado de picareta e afogamento, R6). Ganho depende da causa.
- **Chance %:** 50 de nomear uma causa que cubra >=15% dos stuck.
- **Risco %:** 10 (leitura; LLM só se o dono aprovar custo).
- **Teste barato (<=1h, como):** node agrupa os registros finais de cada trace de run `stuck` por `(lastFailure.skill, lastFailure.reason, chave dominante de failSigs, faixa de y, picareta>0)`. Mostra os 10 maiores grupos com contagem e exemplo. Sem LLM. Só depois, se o grupo for vago, um LLM com taxonomia e o trecho dos 20 últimos registros.
- **Critério para desistir:** nenhum grupo cobre >=10% das falhas ou o grupo dominante já é a "picareta" conhecida.
- **Status:** não testada.

## Ideia 6: fork a partir de checkpoint (Go-Explore) com mesmo estado e mesmo seed

- **Por que pesa:** compara variantes de um mesmo estado difícil (caverna, picareta gasta, noite) sem repetir 30 minutos de abertura. Corta o tempo por run e fixa o estado, reduzindo variância de abertura.
- **Evidência:** Ecoffet, Huizinga, Lehman, Stanley, Clune, "First return, then explore", Nature 590:580-586 (2021), arXiv 2004.12919: arquivo de estados, retorna a um estado, explora a partir dele (V, resumo de busca: https://arxiv.org/abs/2004.12919). O código original usa **determinismo e simulador restaurável** (V, mesma fonte); Paper/Minecraft **não é determinístico** (mobs, tick). O servidor repete só 77% por slot (dado do dono), então o mesmo estado ainda diverge. Não achei benchmark de variância reduzida por snapshot em Minecraft (NV).
- **Dados exigidos:** eval.jsonl atual **não** guarda snapshot. Exige novo código (copiar mundo e playerdata, restaurar). Fora do escopo "sem servidor".
- **Ganho esperado (x):** até ~2-3x menos tempo por run para correções de causa conhecida (R6 chega a ~25 pares). Poder: depende de repetibilidade pós-fork (NV).
- **Chance %:** 25.
- **Risco %:** 30 (1-3 dias de engenharia; divergência igual).
- **Teste barato (<=1h, como):** com servidor (só depois da aprovação): salvar 1 estado, restaurar 12 vezes com o MESMO braço e medir a concordância dos 12 desfechos. Comparar com a repetição por slot (77%). Hoje, offline, dá só uma leitura prévia: dos `scenario` com `gift`, a taxa de concordância de runs repetidas no mesmo `slot` e `arm` (node, V campos).
- **Critério para desistir:** concordância do fork <= 77% (sem ganho sobre repetição de slot).
- **Status:** não testada.

## Ideia 7: pós-estratificação e ajuste de regressão com covariáveis do slot (`surface`, `y`) e do tempo

- **Por que pesa:** R6 descartou CUPED com o resultado do baseline (rho^2~0,05). Aqui a covariável é diferente: propriedade do mundo (`surface`, `y` do spawn em `slots.json`), medida antes do tratamento, sem viés de mediador (cuidado de R4). Mais barato: nenhuma run nova.
- **Evidência:** Lin (2013), "Agnostic notes on regression adjustments to experimental data", Annals of Applied Statistics 7(1):295-318, arXiv 1208.2301: ajuste com interação tratamento-covariável centrada, EP robusto; o ajuste **pode melhorar ou piorar** a precisão (V, abstract: https://arxiv.org/abs/1208.2301). O texto principal é de 2 braços; binário não verificado (NV). Evidência com ~centenas de binários: a literatura de ensaio clínico cita ganho de precisão modesto com covariáveis fracas (NV).
- **Dados exigidos:** `slot` (liga em `bot/slots.json`: `surface`, `y`, `x`, `z`), `deposited`, `arm`. Bioma e seed: não existem (V). Chance de a profundidade do spawn explicar o resultado: baixa, pois o phi entre slots é de -0,2 a 0,4 (R6).
- **Ganho esperado (x):** <=1,1x de poder na leitura de R6 (NV). Só vale se `surface`/`y` explicarem >=10% da variância.
- **Chance %:** 15.
- **Risco %:** 5 (leitura).
- **Teste barato (<=1h, como):** node junta `slot` a `slots.json` e ajusta `deposited>=1 ~ surface + y` nos runs do braço base. Medir a queda de deviance e AUC (validação cruzada por slot).
- **Critério para desistir:** AUC <= 0,55 ou queda de deviance não significativa.
- **Status:** não testada.

## Ideia 8: aprendizado online dentro da run (bandit contextual de recuperação), sem RL profundo

- **Por que pesa:** cada run faz dezenas a centenas de decisões (`decisions` 16-193 nas linhas lidas), e 12 bots rodam no mesmo servidor. Hoje a "recuperação" é uma regra fixa. Um bandit simples (Thompson, Beta por ação) escolhe entre 2-4 ações de recuperação (trocar picareta, subir, cavar para o lado, voltar à base) por contexto de falha, e aprende **durante** a run ou entre bots. Dá 100x mais dados por hora que o A/B por run.
- **Evidência:** Thompson sampling tem tutorial (Russo et al., arXiv 1707.02038, R4; V metadados). Uso para skills de recuperação em agente de Minecraft: **não achei** (NV). Plan4MC (R2) usa RL por skill com milhões de passos, longe do orçamento. Em ~centenas de episódios binários o bandit converge só se o efeito da ação for grande (d>=0,3 por ação; NV).
- **Dados exigidos:** (offline) traces com a ação tentada e o resultado do próximo registro (`skill`, `lastFailure`, `stuck.failSigs`); online exige código novo. Os traces mostram a falha seguinte, não o resultado final da recuperação (NV).
- **Ganho esperado (x):** atinge o teto da correção manual (já ~+15 a +19 pontos para picareta, R6); o ganho extra do bandit sobre uma regra boa é incerto.
- **Chance %:** 20.
- **Risco %:** 30 (comportamento instável entre bots; precisa de switch para A/B; ver regra "mudança atrás de param").
- **Teste barato (<=1h, como):** offline: dos traces, contar para cada par (`failSig` anterior, `skill` escolhido depois) a fração de casos em que o `failSig` desaparece nos próximos 5 registros. Se uma ação tem taxa de resolução muito diferente da escolhida pelo planner, há espaço para escolha adaptativa.
- **Critério para desistir:** as ações têm taxas de resolução parecidas (diferença < 15 pontos) ou menos de ~30 amostras por par.
- **Status:** não testada.

---

## Ideias descartadas e por quê

- **Thompson sampling, Successive Rejects, mSPRT/SPRT e Hyperband/BOHB como método:** já cobertos em R4 e R6; BOHB (arXiv 1807.01774, V metadados: https://arxiv.org/abs/1807.01774) combina Hyperband com TPE. Não acrescenta aqui porque a fidelidade que importa é o cenário (R6) e a métrica é binária com d=0,30.
- **RL ou imitação profunda para lava/achar saída:** DreamerV3, VPT e Plan4MC foram descartados em R2 por custo (centenas de milhões de passos, 1,3M episódios). Nada nesta rodada muda isso. A versão barata é a Ideia 8.
- **Cox com covariáveis dos 36 switches ao mesmo tempo:** com ~100-300 eventos e ~36 chaves, sobreajuste (regra de ~10 eventos por variável, NV). Só vale com 1 braço por vez (Ideia 1).
- **Fine-Gray para prever risco por causa:** soma de CIF acima de 1 (V na busca acima); usar causa específica ou Aalen-Johansen.
- **IPS puro nas chaves booleanas:** foram atribuídas por braço e commit, não aleatorizadas por slot; confusão com tempo e hardware (`tickRate` varia). Só DR com filtro de commit (Ideia 2).
- **Métricas melhores (diamantes depositados, tempo até 1º depósito):** já em R6. Só noto que `firstDiamondMs` existe apenas em 777 linhas de cenário (V), não nas runs completas; o tempo até o 1º depósito exige trace ou campo novo.
- **LLM no loop de ação:** descartado em R2 (custo de API, regra do projeto).

## Riscos e não verificado
- Sem Bash: nenhum node foi executado. As contagens vêm de grep; `deaths` ~400 é por diferença.
- Não li o texto completo de nenhum paper citado. V = abstract/snippet/arquivo local; NV = resto.
- Os números de AgentRx, 2509.23735 e 2603.05941 vêm de snippet de busca, não do PDF.
- Chance %, Risco % e "Ganho esperado (x)" são julgamento meu, sem simulação.
- Não verifiquei quantos traces são de runs completas, nem se `reason: stuck` é do bot ou do harness.
- O servidor MCP do Semgrep devolveu aviso de login (sem relação, ignorado).
