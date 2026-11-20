# Horizon: o que é e se ajuda nos evals

Data da pesquisa: 2026-11-20. Só fontes web. Nenhum servidor foi rodado, nenhum código foi alterado.

Legenda: **VERIFICADO** = fonte primária com link. **NÃO VERIFICADO** = sem fonte primária ou sem medição independente.

## Resumo

- Existem pelo menos três projetos chamados "Horizon". Nenhum é um fork de Paper que reduz ~100 MB de RAM. **Não achei fonte para o número de 100 MB.** (NÃO VERIFICADO: a afirmação do dono.)
- Só o Horizon da CraftCanvasMC é um servidor Paper-compatível. Ele é um "mixin loader", não um servidor otimizado.
- O Horizon em Rust (horizon-rust) não serve para os bots agora: alvo é Java 26.3, sem plugins Bukkit/Paper.

## Candidatos

### 1. CraftCanvasMC/Horizon (Paper mixin loader)

- **O que é:** "Mixin loader for Paper servers and forks", que substitui o Paperclip. Sucessor do Eclipse, segundo a documentação. Licença MIT. **VERIFICADO** ([repo](https://github.com/CraftCanvasMC/Horizon), [docs](https://docs.canvasmc.io/horizon/introduction)).
- **Último commit:** 2026-09-22 (merge "bump/26.4", "Added support for 26.4-snapshot-1"). **VERIFICADO** ([API de commits](https://api.github.com/repos/CraftCanvasMC/Horizon/commits?per_page=1)). Não há releases publicadas.
- **Versão MC:** a doc diz "todas as versões mais novas que 1.20.6". 1.21.11 está nessa faixa, mas não é citada pelo nome. **NÃO VERIFICADO** para 1.21.11 (precisa teste).
- **Plugins Bukkit/Paper:** a doc diz que usa o carregamento moderno de plugins. Spigot e Bukkit são "não testados e não suportados". **Parcial.**
- **Whitelist e chat:** não citados na doc. **NÃO VERIFICADO.**
- **Ganho de RAM/CPU/TPS:** a doc não traz nenhum número de performance. **NÃO VERIFICADO** (sem ganho provado).
- **Bots Mineflayer:** é um servidor Paper com mixin, então o protocolo é o vanilla. Deve aceitar bots. **NÃO VERIFICADO** (sem teste).

### 2. horizon-rust/horizon (reescrita em Rust do Java 26.3)

- **O que é:** reescrita do Minecraft Java Edition 26.3 em Rust, "checada contra vanilla com 281 differential harnesses". Licença LGPL-3.0 (o README cita MIT para código antigo). **VERIFICADO** ([repo](https://github.com/horizon-rust/horizon)).
- **Último commit:** 2026-11-20 (muito ativo). **VERIFICADO** ([API](https://api.github.com/repos/horizon-rust/horizon/commits?per_page=1)). Sem releases.
- **Versão MC:** 26.3. Não é 1.21.11. Não há número de protocolo na página.
- **Plugins Bukkit/Paper:** não. Tem um sistema próprio de mods em WebAssembly. Mods Fabric/Forge/NeoForge não rodam. **VERIFICADO** ([artigo, 2026-10-27](https://pbxscience.com/horizon-a-rust-rewrite-of-minecraft-java-edition-draws-attention-within-weeks/)).
- **Whitelist e chat:** não citados. **NÃO VERIFICADO.**
- **Números do próprio projeto:** 50 bots: tick médio 47,83 ms, RSS 1,11 GB, em 4 threads. A página diz que Paper é "referência, não comparação direta". Metodologia completa está em `docs/performance/server-vs-vanilla.md`, que não consegui abrir. **Auto-reportado, NÃO VERIFICADO** por medição independente.
- **Bots Mineflayer:** não há menção a clientes de terceiros. Mineflayer lista 1.21.11 como suportado ([docs](https://cdn.jsdelivr.net/npm/mineflayer@4.37.1/docs/README.md)). Um gist de maio/2026 fala em 26.1.2 ([gist](https://gist.github.com/mneuhaus/decaae9cd8767a651272d31cdf97ac60)). Suporte a 26.3 **NÃO VERIFICADO**.
- **Veredito:** não serve para o eval agora (versão errada, sem plugins, bots não confirmados).

### 3. "Horizon Documentation" (gideonwhite1029, 1.21.1)

- Documentação de um servidor com comando `/bot` (fake players, estilo Carpet), "powered by Leaves" ([doc](https://gideonwhite1029.github.io/Horizon-Documentation/fake-player.html)). **VERIFICADO** para o texto; o repo do próprio servidor não foi localizado. **NÃO VERIFICADO** como servidor real.
- Sem números de RAM. Fake players, se usados, ficam no servidor e custam RAM, mas o bot de eval é conexão real, não fake player.
- Veredito: não achei o repositório. Não recomendo sem contato com o autor.

### Outros nomes citados

- **Glowstone** (Java, do zero, não é Paper): fora do escopo. [link](https://github.com/projecthorizon993/Glowstone)
- **Leaf** (Winds-Studio, fork de Paper focado em async pathfinding e entity tracking) e **Leaves** (LeavesMC, fork de Paper): candidatos reais de fork Paper. Não achei números de RAM independentes. **NÃO VERIFICADO** para ganho. Links: [Leaf](https://github.com/Winds-Studio/Leaf), [Leaves](https://github.com/LeavesMC/Leaves).

## Opções para acelerar evals com muitos bots

Os bots são conexões reais, então o custo é chunk loading, entity ticking e pacotes. Pontos conhecidos:

- **Distância de visão e simulação menores** (`view-distance`, `simulation-distance` em `server.properties`): reduz chunks enviados e entidades ticadas. Conhecimento geral. **NÃO VERIFICADO** nesta pesquisa (a doc de Paper que consultei não listou essas chaves). Este é o ganho mais barato e fácil de medir.
- **Paper global config** (`chunk-system.io-threads`, `worker-threads`, default -1): não há chave de "entity activation range" na doc consultada. **VERIFICADO** para essas duas chaves ([doc](https://docs.papermc.io/paper/reference/global-configuration)).
- **Paper world config**: tick-rates e `entities.behavior.inactive-mob-goal-selector-throttle-rate` existem. Mexer nisso afeta a simulação dos mobs do eval. **VERIFICADO** ([doc](https://docs.papermc.io/paper/reference/world-configuration)).
- **Mundo plano pré-gerado**: evita geração de chunk durante o eval. Ganho depende de quanto o eval gera terreno. **NÃO VERIFICADO** (sem medição).
- **Leaf/Leaves/Folia**: ganho em pathfinding e tracking, não necessariamente em RAM. **NÃO VERIFICADO**.

## Shortlist A/B (máximo 3, em ordem)

1. **Paper 1.21.11 atual com `view-distance` e `simulation-distance` baixos + mundo plano pré-gerado.** Sem risco de compatibilidade. Medir: bots por servidor, tick médio e RAM RSS, pareando os slots. Reverter se o eval mudar de resultado.
2. **CraftCanvasMC Horizon em 1.21.11, mesma carga.** Testar só se o item 1 não bastar. Antes: confirmar que 1.21.11 sobe e que os bots conectam. Medir RSS e tick contra o baseline.
3. **Leaf (Winds-Studio) ou Leaves, mesma carga.** Só se o gargalo for pathfinding ou tracking de entidade, não chunk. Antes: medir onde o tempo vai (profiler).

Horizon (horizon-rust) fica de fora: versão 26.3 e bots não confirmados.

## O que o dono precisa confirmar

- De onde veio o número "~100 MB a menos". Se for de um post ou issue, o link muda a conclusão.
- Se a RAM de 100 MB importa mais que tick médio. Eval limitado por CPU ou por RAM?
- Se o eval roda em 1.21.11 obrigatoriamente (o projeto citou esse número). Se não, Horizon rust poderia ser reavaliado mais tarde.
- Autorização para instalar um fork (Horizon CanvasMC, Leaf) no servidor de teste. Isso é mudança de software, então pergunto antes.

## Riscos

- Nenhum número de RAM ou TPS desta pesquisa foi medido por terceiros.
- Mineflayer em forks Paper: sem teste, não assumir compatibilidade.
- Plugins e whitelist do eval (se usados): não verificados nos forks.
