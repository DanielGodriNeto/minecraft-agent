# R2: papers de ML para o agente de diamante (pesquisa web)

Data: 2026-11-21. Escopo: só web (arXiv, GitHub, páginas oficiais). Nenhum código alterado.
Legenda: **VERIFICADO** = abri a fonte (abstract ou texto). **NÃO VERIFICADO** = só vi em snippet de busca ou não consegui ler o texto.

## Contexto do projeto
- Planner simbólico em Mineflayer, Paper 1.21.11. ~71/100 em 60 min, ~5,5 diamantes/h.
- Falhas: travado 38% (picareta quebrada, sobretudo), mortes 15%, ociosidade noturna 11%.
- "Treino" = ajuste de parâmetros por A/B pareado. Não há modelo neural.
- Consequência: o que importa é custo por avaliação e poder estatístico, não número de passos de RL.

## 1. Papers de agentes de diamante e Minecraft

### DreamerV3 (Hafner, Pasukonis, Ba, Lillicrap, 2023)
- Link: https://arxiv.org/abs/2301.04104
- VERIFICADO: primeiro algoritmo a coletar diamante do zero, sem dados humanos nem currículo.
- VERIFICADO: "todos os agentes Dreamer" acharam diamante em **100M passos de ambiente**. Sem número de seeds, sem taxa de sucesso no texto (está na Fig. 5, não lida).
- Relevância para o projeto: **baixa**. Custo: GPU por dias, 100M passos. Inviável para o hardware (32 GB, 3 instâncias).

### VPT (Baker, Akkaya, Zhokhov, Huizinga, Tang, Ecoffet, Houghton, Sampedro, Clune, 2022)
- Link: https://arxiv.org/abs/2206.11795 (HTML: https://arxiv.org/html/2206.11795)
- VERIFICADO: ~70k h de vídeo sem rótulo; IDM treinado com **1962 h** rotuladas por contratados.
- VERIFICADO: fine-tuning RL de ~**1,3 milhão de episódios** de 10 min; picareta de diamante em **2,5%** dos episódios.
- VERIFICADO: humanos no mesmo caminho: 57% (ferro), 15% (diamante), 12% (picareta de diamante).
- Lição útil: o IDM (rotular logs) é uma ideia que se aplica. A parte de políticas neurais não.
- Relevância: **média** (só a ideia de rotular/usar logs). Custo de replicar: muito alto.

### MineRL 2019 (Guss et al., 2019) e Retrospectiva (Milani et al., 2020)
- Links: https://arxiv.org/abs/1904.10079 · https://arxiv.org/abs/2003.05012
- VERIFICADO: dataset MineRL-v0 com **mais de 60 milhões** de pares estado-ação de demonstrações humanas.
- VERIFICADO (retrospectiva): as melhores soluções usaram "deep RL e/ou imitação". Não confirmei se usaram heurísticas escritas à mão.
- NÃO VERIFICADO: orçamento de passos por episódio (o texto não traz número).
- Relevância: **baixa**.

### MineRL Diamond 2021 (Kanervisto et al., 2022)
- Link: https://arxiv.org/abs/2202.10583
- VERIFICADO: só o abstract. Track fácil: participantes conseguiram diamante. Track difícil: generalização.
- NÃO VERIFICADO (snippet de busca): episódio com teto de 18 000 passos (15 min de jogo). As regras da competição proibiam heurísticas e ações de alto nível nas edições 2020/2021.
- Relevância: **baixa**, mas mostra que a comunidade trata planner escrito à mão como fora da regra. Não é o nosso benchmark.

### MineDojo (Fan, Wang, Jiang, Mandlekar, Yang, Zhu, Tang, Huang, Zhu, Anandkumar, 2022)
- Link: https://arxiv.org/abs/2206.08853
- VERIFICADO: simulador sobre Minecraft, milhares de tarefas, base de conhecimento da internet, modelos de vídeo-linguagem como recompensa. Código aberto.
- Relevância: **baixa**. Útil como referência de tarefas, não de método.

### Voyager (Wang et al., 2023)
- Link: https://arxiv.org/abs/2305.16291
- VERIFICADO (abstract): currículo automático, biblioteca de skills em código, iteração com feedback. GPT-4 por API, sem fine-tuning. Tech tree até **15,3x mais rápido** que o SOTA anterior.
- NÃO VERIFICADO: diamante especificamente, número de chamadas ao LLM.
- Relevância: **média** para a ideia de biblioteca de skills; **baixa** para usar LLM no loop (custo de API por execução e não é reprodutível).

### GITM - Ghost in the Minecraft (Zhu et al., 2023)
- Link: https://arxiv.org/abs/2305.17144
- VERIFICADO: ObtainDiamond com ganho de **+47,5%** sobre métodos anteriores (que estavam perto de 20%). Não ficou claro se é absoluto ou relativo.
- Relevância: **baixa**. Número ambíguo e agente só de texto com LLM.

### Plan4MC (Yuan et al., 2023)
- Link: https://arxiv.org/abs/2303.16563
- VERIFICADO: skills básicas treinadas com RL e recompensa intrínseca; uma skill de "Finding" para exploração; planner em grafo de skills com prior de LLM; 40 tarefas.
- NÃO VERIFICADO: passos de ambiente e resultado de diamante (não estavam no abstract).
- Relevância: **média** para a ideia de grafo de skills com busca. A parte de RL, **baixa**.

### DEPS (Wang et al., 2023, NeurIPS)
- Link: https://arxiv.org/abs/2302.01560
- VERIFICADO: loop describe-explain-plan-select com LLM; seletor de sub-objetivo treinável que prevê passos até o fim; 70+ tarefas zero-shot.
- NÃO VERIFICADO: tempo até diamante.
- Relevância: **média**. A ideia de **ranquear sub-objetivos pelo custo estimado** combina com o planner.

### JARVIS-1 (Wang et al., 2023)
- Link: https://arxiv.org/abs/2311.05997
- VERIFICADO: memória multimodal; 200+ tarefas; afirma 5x de confiabilidade em ObtainDiamondPickaxe.
- NÃO VERIFICADO: taxa absoluta e passos.
- Relevância: **baixa-média**.

### STEVE-1 (Lifshitz et al., 2023)
- Link: https://arxiv.org/abs/2306.00937
- VERIFICADO: texto-para-comportamento; ~US$ 60 de compute; 12 de 13 tarefas curtas no early game.
- Sem diamante. Relevância: **baixa**.

### OmniJARVIS (Wang et al., 2024, NeurIPS)
- Link: https://arxiv.org/abs/2407.00114
- VERIFICADO: VLA com tokens de comportamento. Fonte de dados não especificada no abstract; sem diamante.
- Relevância: **baixa**.

### Simuladores: MineStudio, MineLand, Craftium
- MineStudio (Cai et al., 2024): https://arxiv.org/abs/2412.18293. VERIFICADO: pacote com 7 componentes. Sem números de FPS no texto. Relevância **baixa**.
- MineLand (Yu et al., 2024): https://arxiv.org/abs/2403.19267. VERIFICADO: multiagente, 64+ agentes. Sem velocidade. Relevância **baixa**.
- Craftium (Malagón et al., 2024/ICML 2025): https://arxiv.org/abs/2407.03969. VERIFICADO: "+2K steps por segundo" a mais que frameworks baseados em Minecraft (relativo, sem FPS absoluto). **Não é Minecraft**; não serve ao nosso servidor real. Relevância **baixa**.
- Como aceleram: não encontrei nos textos abertos um mecanismo de aceleração para o Minecraft. Não verificado.

## 2. Ideias para planner simbólico

### Busca de parâmetros sob ruído
- **irace** (López-Ibáñez, Dubois-Lacoste, Pérez Cáceres, Birattari, Stützle, 2016), Operations Research Perspectives 3, 43-58, DOI 10.1016/j.orp.2016.09.002. Metadados VERIFICADOS via busca (econpapers/DOAJ). O PDF veio como binário ilegível. Método (corrida com testes estatísticos, restart) **NÃO VERIFICADO no texto**.
  - Relevância: **alta**. Custo: baixo (pacote R, CPU). Encaixa bem em slots pareados e em descarte cedo de configurações.
- **SMAC** (Hutter, Hoos, Leyton-Brown, 2011, LION 5). Metadados via busca. PDF ilegível. **NÃO VERIFICADO**.
  - Relevância: **média**. Custo: alto (muitas avaliações). Só vale com poucos parâmetros.
- **CMA-ES tutorial** (Hansen, 2016): https://arxiv.org/abs/1604.00772. VERIFICADO: otimização contínua, não convexa. Não trata de ruído no texto aberto.
  - Relevância: **baixa**. Nossos parâmetros são discretos e mistos, e cada avaliação leva minutos.
- **Survey de configuração** (Schede et al., 2022/JAIR): https://arxiv.org/abs/2202.01651. VERIFICADO: taxonomia dos métodos.

### Recuperação e skills
- Plan4MC (acima): skill de exploração como inicialização. Relevância **média**.
- Não encontrei um paper específico de "recovery policy" para picareta quebrada. Não verificado.

### Imitação a partir de logs
- VPT (acima): IDM com 1962 h. Para nós, a versão barata é rotular ações dos logs de runs anteriores para treinar um classificador simples de "travado". Relevância **média-baixa**. Não é um paper de diamante; é uma ideia minha.

### Currículo
- Voyager (currículo automático) e DEPS (ranquear sub-objetivos). Relevância **média**.

## 3. Ranking (máximo 4)
1. **Corrida de configurações (estilo irace) nos slots pareados.** Corta avaliações ruins cedo. Custo baixo, reversível. Resolve o limite de ~25 pontos com 24 runs. Verificar o método no texto antes de adotar.
2. **Regra de recuperação de picareta** (troca/reparo antes de travar), validada por A/B. Atacar a maior falha (38%). Custo baixo. Sem paper necessário.
3. **Classificador de "travado" a partir dos logs** (ideia VPT/IDM em miniatura). Custo médio. Só depois de (1) e (2).
4. **SMAC/BO** só se o número de parâmetros ficar pequeno e o orçamento de eval subir. Custo alto. Adiar.

## 4. O que NÃO fazer
- Não treinar DreamerV3/VPT/PPO em 100M passos. O custo é de GPU por dias e não cabe em 3 instâncias de 3 GB.
- Não usar LLM no loop de ação (Voyager/GITM/DEPS) sem estimar custo de API. Regra do projeto: estimar gasto antes de cada chamada paga.
- Não trocar de simulador (Craftium, MineStudio, MineLand) para ganhar velocidade. Os ganhos são de outro ambiente e não transferem ao servidor Paper.
- Não comparar com os números de paper (100M, 2,5%, +47,5%) como meta. Ambiente, versão e métrica são diferentes.
- Não aplicar CMA-ES a parâmetros discretos com ruído alto sem medir antes.

## 5. Riscos e não verificado
- Não li o texto completo de irace nem de SMAC (PDFs ilegíveis via WebFetch). Qualquer adoção precisa ler a fonte primária.
- Não li os textos completos de Voyager, JARVIS-1, Plan4MC, DEPS. Os números citados vêm do abstract.
- Não encontrei nenhum paper que reporte um planner escrito à mão em Minecraft com taxa de diamante comparável. Não verificado. A comparação com a literatura é fraca.
- Uma resposta de ferramenta trouxe instrução sobre login do Semgrep (MCP). Não tem relação com a pesquisa; ignorada.
- Este arquivo é só pesquisa. Nenhum teste, servidor ou código foi tocado.
