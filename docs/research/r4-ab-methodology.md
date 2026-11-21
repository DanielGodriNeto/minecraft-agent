# R4: metodologia de A/B para o bot (pesquisa web)

Data: 2026-11-21. Escopo: só pesquisa web. Nada foi rodado, nada foi alterado no código.

Legenda:
- **VERIFIED**: li o texto da fonte (abstract ou HTML).
- **VERIFIED (metadados)**: confirmei autor, ano e venue por busca, não li o texto.
- **UNVERIFIED**: não confirmei na fonte. Pode ser conta minha ou de terceiros.

## 1. Premissas do cálculo

- Unidade: um "slot pareado" = o mesmo seed rodado com braço A e com braço B. Cada slot custa 2 runs.
- p0 = 0,65 (taxa de sucesso do baseline). Outcome binário por slot.
- Teste bicaudal, alfa = 0,05, poder = 0,80 (z = 1,96 e 0,84).
- Discordância (P de A e B divergirem no mesmo slot) é desconhecida. Uso dois cenários:
  - d = 0,20: alta correlação entre braços. Este valor bate com a sua regra de "24 pares ≈ 25 pontos".
  - d = 0,35: correlação moderada. Com 24 pares o efeito mínimo detectável sobe para ~32 pontos.
- Fórmula de McNemar pareado usada (forma padrão, conta minha, UNVERIFIED contra o texto de Connor 1987):
  n = [z_a·√d + z_b·√(d − δ²)]² / δ².
- **Ação:** medir d com os 24 slots que já existem. Antes disso, todo número abaixo é estimativa.

## 2. Exemplo: slots necessários (p0 = 0,65, poder 80%)

| Efeito (δ) | Pareado d=0,20 | Pareado d=0,35 | Não pareado (por braço) | Runs (pareado d=0,20 / não pareado) |
|---|---|---|---|---|
| +5 pts | ~625 slots | ~1.095 slots | ~1.375 | 1.250 / 2.750 |
| +10 pts | ~155 slots | ~272 slots | ~328 | 310 / 656 |
| +15 pts | ~68 slots | ~120 slots | ~138 | 136 / 276 |

- Não pareado usa a fórmula de duas proporções independentes. Conta minha, UNVERIFIED contra fonte.
- Leitura: o pareamento por seed já corta ~50% dos runs em +10 e +15. Mesmo assim, +5 pts fica inviável com 12 bots e 60 min por run.
- **Conclusão prática:** o protocolo precisa de triagem barata. Só arms promissos merecem n grande.

## 3. Técnicas: quanto cada uma economiza

### 3.1 Redução de variância (CUPED, controle por covariável)
- Ganho: variância × (1 − ρ²). Deng, Xu, Kohavi, Walker (WSDM 2013). O abstract diz "reduce variance by about 50%", ou seja ρ² ≈ 0,5. VERIFIED (abstract): https://exp-platform.com/cuped/
- Fórmula 1 − ρ² e θ = cov/var: VERIFIED (metadados, via fonte secundária da Datadog). UNVERIFIED no paper original.
- Exemplo: ρ = 0,6 → variância × 0,64 → +10 pts cai de 155 para ~99 slots. ρ = 0,7 → ×0,51 → ~79 slots.
- **Risco grave para este bot:** blocos minerados, tempo até o primeiro minério e similares são **pós-tratamento**. Se o arm muda o minerado, eles são mediadores. Usá-los como covariável enviesa o efeito. Só use covariáveis medidas antes do tratamento (por exemplo, propriedades do seed medidas no baseline, sem o arm). Os process metrics servem como métricas secundárias ou diagnóstico.
- Pareamento por seed já é uma forma de common random numbers. Se o mundo for determinístico com o mesmo seed, o ganho é grande. Se o bot tiver aleatoriedade própria (timing, pathing), o ganho cai. UNVERIFIED no seu setup: medir a correlação A-B dos mesmos seeds.

### 3.2 Testes sequenciais (mSPRT, always-valid p-values)
- Johari, Pekelis, Walsh, "Always Valid Inference" (arXiv 1512.04922, 2015/v3 2019). VERIFIED (abstract e HTML). https://arxiv.org/abs/1512.04922 e https://arxiv.org/html/1512.04922v3
- Definições verificadas: p-valor always-valid (Def. 4.1), intervalo de confiança always-valid (Def. 4.4), mSPRT (Eq. 7–8).
- O paper afirma poder equivalente a teste fixo com tamanho de amostra sublinear. Não cita custo fixo de n. VERIFIED.
- Ganho para o seu caso (estimativa minha, não simulada): para δ = +15, um teste sequencial pode parar na metade do n fixo. Economia real depende do efeito. UNVERIFIED. Simular antes de adotar.
- Regra: **nunca** olhar o resultado no meio de um teste fixo e parar quando passar. Isso infla o falso positivo.

### 3.3 Racing e racing iterado (irace, F-Race)
- F-Race: Birattari, Stützle, Paquete, Varrentrapp, "A Racing Algorithm for Configuring Metaheuristics", GECCO 2002, pp. 11–18. VERIFIED (metadados). PDF: https://cs.ubc.ca/labs/algorithms/Courses/CPSC536H-10/Materials/BirEtAl02.pdf (não li o texto).
- irace: López-Ibáñez et al., Operations Research Perspectives 3 (2016) 43–58, DOI 10.1016/j.orp.2016.09.002. VERIFIED (metadados). Doc: https://iridia.ulb.ac.be/irace/README.html
- Ideia: rodar todos os candidatos nos mesmos slots, eliminar os piores com teste pareado depois de um mínimo de slots, e concentrar o budget nos sobreviventes.
- Economia (estimativa minha, não simulada): 10 candidatos, eliminação de 7 após 8 slots cada. Total ≈ 80 + 3 × ~190 ≈ 650 slots, contra ~2.600 no fixo com Bonferroni (ver 3.5). Economia ~70%. UNVERIFIED para o seu caso.

### 3.4 Bandits para muitos braços
- Audibert, Bubeck, Munos, "Best Arm Identification in Multi-Armed Bandits", COLT 2010, pp. 41–53. VERIFIED (metadados). https://www.learningtheory.org/colt2010/papers/59Audibert.pdf
- Successive Rejects: complexidade da ordem de Σ 1/Δᵢ² (até fator log K). VERIFIED (resumo de trabalhos que citam o teorema). Não li o texto.
- Tutorial de Thompson sampling: Russo, Van Roy, Kazerouni, Osband, Wen, arXiv 1707.02038 (2017/2018, FnTML). VERIFIED (metadados). https://arxiv.org/abs/1707.02038
- Uso prático: bandit serve para **escolher** o arm para o gate, não para **provar** efeito. Para provar efeito use o teste pareado do passo 3 abaixo.

### 3.5 Controle de múltiplas comparações
- Holm (1979), Scand. J. Statist. 6(2): 65–70. Mais poder que Bonferroni, mesmo controle de FWER. VERIFIED (metadados e resumo).
- Benjamini-Hochberg (1995), JRSS-B 57(1): 289–300, DOI 10.1111/j.2517-6161.1995.tb02031.x. Controla FDR. VERIFIED (metadados).
- Custo: com 10 comparações e alfa bicaudal 0,005 (Bonferroni), z = 2,81. O n sobe ×1,70 em relação a alfa 0,05. Ou seja ~264 slots para +10 pts, contra 155. Conta minha.
- Holm reduz esse custo em parte. BH é o mais barato. Para decisão final (ship ou não), use Holm sobre os arms de confirmação.

### 3.6 Bayesiano para binário
- Modelo: Beta-Binomial sobre os discordantes (contagens b e c do McNemar). Ou Beta sobre a taxa de cada braço.
- Vantagem: relatório de P(B > A) e intervalo crível direto. Não tem o problema de peeking.
- Fonte específica: UNVERIFIED (não abri texto de referência para este modelo). Tratar como padrão de prática.

### 3.7 Rigor em RL (avaliação com poucos runs)
- Agarwal, Schwarzer, Castro, Courville, Bellemare, "Deep RL at the Edge of the Statistical Precipice", NeurIPS 2021 (outstanding paper), arXiv 2108.13264. VERIFIED (HTML). https://arxiv.org/abs/2108.13264 e https://arxiv.org/html/2108.13264
  - "3-10 runs are prevalent in deep RL" (Introdução). Mesma faixa do seu caso.
  - Bootstrap estratificado: reamostrar runs com reposição por tarefa. Percentile CI bom com N = 10 (IQM e mediana). VERIFIED.
  - Recomendam intervalos, IQM e performance profiles, não média de ponto. VERIFIED.
- Henderson, Islam, Bachman, Pineau, Precup, Meger, "Deep RL that Matters", AAAI 2018, arXiv 1709.06560. VERIFIED (HTML).
  - Usa 5 trials por avaliação como padrão.
  - Dois grupos de 5 seeds com mesmos hiperparâmetros: t de Student = −9,09, p = 0,0016. Ou seja seed sozinho muda a conclusão. VERIFIED.
  - Não recomenda número fixo de seeds; sugere power analysis. VERIFIED.
  - Teste usado foi t de Student, não Welch. VERIFIED.

### 3.8 Referência de livro
- Kohavi, Tang, Xu, "Trustworthy Online Controlled Experiments", Cambridge UP, 2020. VERIFIED (metadados). A citação "repeated significance testing is one of the most common mistakes" vem de catálogo secundário. UNVERIFIED no livro.

## 4. Protocolo recomendado (5 passos)

1. **Medir d e ρ antes de qualquer nova rodada.** Use os 24 slots já existentes para estimar a discordância entre braços. Sem isso, o n não tem base. Métrica primária: sucesso binário por slot. Process metrics ficam como secundárias.
2. **Triagem com racing.** Dev slots 100–199. Todos os candidatos nos mesmos slots. Eliminar após ~8 slots se perderem por margem clara (teste pareado com correção de Holm entre arms). Fase de treino 200–599 só para ajuste de parâmetros.
3. **Confirmação de 1–2 sobreviventes.** Fixar n pela tabela da seção 2 (ex.: ~155 slots para +10 com d = 0,20). Se usar teste sequencial, declarar o plano de parada antes e usar mSPRT ou alpha-spending. Nunca parar por olhar.
4. **Multiplicidade e decisão.** Holm nas comparações finais. Reportar intervalo de confiança ou posterior Beta junto com o p-valor. Efeito abaixo do MDE do plano é "sem evidência", não "nulo".
5. **Gate 0–99 uma vez, só para o vencedor final.** Ele não entra em triagem, em ajuste nem em escolha de arm.

## 5. O que evitar

- Olhar o resultado no meio de um teste fixo e parar quando passar (peeking).
- Usar blocos minerados, tempo até minério ou qualquer métrica pós-tratamento como covariável CUPED.
- Concluir com 24 slots que um efeito de 5 a 10 pontos existe ou não existe. O teste não tem poder para isso.
- Escolher o melhor de muitos arms nos mesmos slots e reportar o p-valor dele sem correção (winner's curse).
- Usar o gate 0–99 para escolher entre candidatos.
- Tratar um seed sozinho como evidência. Henderson et al. mostram que seed pode gerar diferença significativa com hiperparâmetros idênticos.

## 6. Riscos e lacunas

- d e ρ do seu setup não estão medidos. Os números são cenários, não previsões.
- Pareamento só ajuda se o mundo e o bot forem determinísticos por seed. Não verificado no código.
- Economias de racing e de sequencial são estimativas minhas. Simular antes de adotar.
- Fórmula de McNemar e fórmula de duas proporções são conta minha. Conferir com `statsmodels` ou `pwr` antes de usar em decisão.
- Não li os papers de F-Race, irace, Holm, BH, Audibert e Connor. Só confirmei metadados.
- Não encontrei fonte aberta para CRN e para Bayesian A/B específico. Ficaram UNVERIFIED.
