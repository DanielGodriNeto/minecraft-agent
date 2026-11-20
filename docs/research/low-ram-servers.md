# Servidor leve para bots Mineflayer: pesquisa (2026-11-20)

Escopo: reduzir RAM e CPU do servidor Paper 1.21.11 que hospeda 3 instâncias de até 12 bots cada, numa máquina Windows de 32 GB.
Somente leitura. Nenhum código, configuração ou servidor foi alterado.

## Resumo

- Nenhuma fonte independente mediu economia de RAM ou CPU para os candidatos. Os números são auto-declarados ou de blogs.
- O único ganho com dado concreto é de configuração: distância de visão/simulação e limites de spawn. Não foi medido com bots.
- O "-100 MB" vem do Pumpkin. Os números são do próprio projeto e sem teste com Mineflayer.
- Horizon ainda não tem fonte primária que confirme fake players. A pergunta do dono segue aberta.

## Candidatos

| Candidato | O que é | Números publicados | Fonte (tipo) | Compatível com Mineflayer 1.21.11 | Compatível com geração, mineração, baús, whitelist, chat | Risco | Esforço para testar |
|---|---|---|---|---|---|---|---|
| Pumpkin | Servidor Minecraft em Rust, GPLv3, sem versão estável | ~100 MB ocioso vs ~1,4 GB Paper vs ~1,8 GB vanilla (view 10, 9 clientes, 1 máquina) | [botmonster](https://botmonster.com/self-hosting/pumpkin-minecraft-server-in-rust-status/) cita o projeto (auto-declarado). A página de benchmarks do projeto deu 404 nesta pesquisa | Não testado. Mineflayer fala protocolo vanilla, então a questão é a versão do protocolo do Pumpkin | Sem API Bukkit/Paper: plugins de whitelist e chat não rodam. Geração e baús não verificados | Alto: sem release estável, API própria | Alto: instalar, testar com 1 bot, depois 12 |
| Horizon (GideonWhite1029) | Fork do Purpur com "optimizations" e `/bot` | Nenhum | [README do repo](https://github.com/GideonWhite1029/Horizon) não cita fake players nem economia; sem release | Não verificado | Não verificado | Médio: sem release, versão incerta (branch `ver/26.1.2` e link para `ver/1.21.4`) | Médio |
| Horizon (docs) | Docs dizem fake players tipo Carpet, via `/bot`, "powered by Leaves" | Nenhum | [docs de fake players](https://gideonwhite1029.github.io/Horizon-Documentation/fake-player.html) (2024, 1.21.1) | Docs para 1.21.1 | Não verificado | Médio | Baixo: só ler o código |
| Leaves | Fork do Paper com fake players tipo Carpet, no servidor | Nenhum encontrado | Busca; página oficial sem menção a fake players | Não verificado | Igual ao Paper, com plugins Bukkit | Médio | Médio |
| Leaf | Fork do Paper (ramo para 26.x, Java 25) | Só afirmações qualitativas | Busca; repo lido na pesquisa anterior | Não verificado (Java 25 e ramo novo) | Igual ao Paper | Médio | Médio |
| Purpur | Fork do Paper, mais opções | Nenhum de RAM | Sem fonte de medição | Sim (é Paper) | Igual ao Paper | Baixo | Baixo |
| Folia | Multithreading por região | Não é economia de RAM; exige ≥16 núcleos físicos | [FAQ Folia](https://docs.papermc.io/folia/faq/) | Não verificado | Plugins incompatíveis em parte | Alto | Alto. Não serve a esta máquina |
| Paper: distância de visão e simulação | Config do mundo e `server.properties` | Não há número publicado | Docs de config (ver abaixo) | Sim | Sim. Afeta o chunk que o bot carrega | Baixo | Baixo |
| Paper: limites de spawn | `entities.spawning.spawn-limits` (padrão -1, usa `bukkit.yml`) | Não há número | [docs de config global](https://docs.papermc.io/paper/reference/global-configuration/) | Sim | Sim | Baixo | Baixo |
| JVM: G1 com flags Aikar | Coletor padrão, flags de Aikar | Não há número independente para bots | [Aikar's flags](https://docs.papermc.io/paper/aikars-flags). Resultados de busca eram de versões 1.18/1.19 | Sim | Sim | Baixo | Baixo |
| JVM: ZGC | Coletor de baixa pausa | "10–20% mais memória que G1", sem fonte primária | [mineguard ZGC vs G1](https://mineguard.pro/en/blog/zgc-vs-g1gc-minecraft-java-21-benchmark) (blog). Documentação oficial da Oracle não confirmou o número | Sim | Sim | Baixo | Médio: mede RSS e MSPT |
| JVM: GraalVM | JVM alternativa | Não verificado | Não pesquisado a fundo | Não verificado com Paper | Não verificado | Alto | Alto |
| Heap fixa | `-Xms` = `-Xmx` | Não medido | Recomendação das docs Aikar | Sim | Sim | Baixo | Baixo |

## Fatos verificados nesta pesquisa

- **Mineflayer** declara suporte de 1.8 até 26.1, então cobre 1.21.11. [Repositório PrismarineJS](https://github.com/PrismarineJS/mineflayer). Não há opção de distância de visão no README.
- **Bots externos** são clientes comuns. A compatibilidade depende do protocolo do servidor, não dos plugins.
- **Paper, distância de visão e simulação.** A página de config do mundo consultada não traz as chaves; conferir no config do mundo antes de mexer. Não foi possível confirmar os padrões nesta pesquisa.
- **Paper, limites de spawn.** Padrão -1 (usa `bukkit.yml`). [Docs de config global](https://docs.papermc.io/paper/reference/global-configuration/).
- **Aikar.** Flags de G1 com heap grande ainda aparecem nas docs de Paper. Os resultados de busca vinham de 1.18/1.19; a página atual deve ser conferida antes de copiar a lista.
- **ZGC.** Generational ZGC foi opt-in no JDK 21 (JEP 439, `-XX:+ZGenerational`), padrão no JDK 23 (JEP 474) e o flag saiu no JDK 24 (JEP 490). ZGC devolve memória ao SO por padrão (`ZUncommit`, `ZUncommitDelay` 300 s). Conferir essas JEPs antes de citar.
- **Folia.** Exige ≥16 núcleos físicos e tem plugins incompatíveis. [FAQ](https://docs.papermc.io/folia/faq/).
- **Mineguard, benchmark 2026.** Diz que forks do Paper (Purpur, Folia, Leaf) não economizam memória. Blog, sem método público detalhado. [Link](https://mineguard.pro/en/blog/minecraft-server-performance-benchmarks-2026).
- **Pumpkin.** Projeto Rust, sem versão estável, sem API Bukkit/Paper. Números do próprio projeto, idle, Ryzen 7600X, 1.21.1, view 10.
- **WarpMC** (Purpur fork, FakePlayer server-side, Codeberg). Projeto diferente do Horizon. [Repo](https://codeberg.org/Lalaggi/warpMC). Sem número de RAM.

## Dados do próprio projeto

- `mc-perf` (ATM10, NeoForge 1.21.1): Lithium + G1 com `MaxGCPauseMillis=50` levou o MSPT de 49,4 para ~21,7 ms. Heap de 8 GB usou ~10 GB. Sem bots. Fonte: `docs/MEMORY.md` do repo.
- Heap atual: `MC_HEAP_GB=3` com 3 instâncias (validado). Um heap menor pode ser o gargalo: testar isso é mais barato que trocar de servidor.

## Ranking para A/B (máximo 3)

1. **Distância de visão/simulação e limites de spawn no Paper.** Sem risco, reversível em um arquivo. Medir RSS e MSPT das 3 instâncias com 12 bots. Hipótese: menos chunks carregados por bot. Teste: slots pareados, `/tick` a cada minuto, `Get-Process` para RSS. Critério: MSPT e RSS, não só diamantes.
2. **JVM: G1 (atual) contra ZGC generational, com heap de 3 GB.** Medir RSS e pausas nas mesmas condições. Só vale se o ZGC não piorar o MSPT. Tirar a suposição de "10–20% mais memória" da conta: medir antes.
3. **Pumpkin em experimento isolado (não no eval).** Só se o 1 e o 2 não bastarem. Primeiro, um bot conecta e minera; depois 12 bots. Se faltar plugin de whitelist/chat, esse servidor não serve ao projeto como está.

Horizon fica fora do ranking: sem fonte primária que mostre fake players ou economia. Antes de testar, ler o código do repo GideonWhite1029/Horizon (ou confirmar o dono).

## Pendências e lacunas

- Nenhuma medição independente de RAM por bot Mineflayer foi encontrada. Os números de bots estão no plano de medição (1, 2, 5 e 10 bots) e no estudo da Okanagan, sem valor de RAM.
- [Okanagan (PDF)](https://www.okanagan.bc.ca/sites/default/files/2024-03/utilizing_minecraft_bots_to_optimize_game_server_performance_and_deployment.pdf) recomenda um processo Node por bot. Não dá número de RAM.
- Página de benchmarks do Pumpkin deu 404. Os números dependem do botmonster.
- Não confirmado: a notícia original do "-100 MB". Pergunta 7 em `docs/MEMORY.md`.
- Não confirmado: o que é o "Horizon" do dono (pergunta 6). Relação com `horizon-turbo` não resolvida.
- Não pesquisado: GraalVM com Paper; efeito de chunk preloading sobre bots.

## Você precisa fazer

- Responder as perguntas 6 e 7 de `docs/MEMORY.md` (o que é o Horizon do dono; onde viu o "-100 MB").
- Dizer se o servidor de teste pode ser trocado (Paper atual contra Pumpkin) ou se fica no Paper.

## Riscos

- Os ganhos de Pumpkin e ZGC vêm de fontes de blog ou do próprio projeto. Não contam como evidência.
- Trocar de servidor sem plugin de whitelist e chat quebra o fluxo de comandos (pareamento por whisper, `CHAT_V2`).
- Mudar distância de visão pode afetar o carregamento de chunk dos bots: medir antes de adotar.
