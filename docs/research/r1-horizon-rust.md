# R1: Horizon (horizon-rust/horizon) como proxy de eval

Data da pesquisa: 2026-11-21. Só fontes web e páginas do GitHub/raw. Nada foi instalado nem rodado.

## Resposta curta

- O Horizon fala só o protocolo do Minecraft 26.3 (data version 5023). Não fala 1.21.11. Por isso não serve como proxy direto do alvo.
- O Mineflayer documenta suporte até 26.1. Não encontrei suporte a 26.3. Um bot Mineflayer provavelmente não entra no Horizon sem porte.
- O worldgen é um port estágio a estágio do gerador 26.3. Não é byte-idêntico. Minérios e diamante: não verificado.
- O servidor roda headless, a 20 TPS fixos em uma thread. Não há config de tick rate.
- Contribuir é possível, mas com regras pesadas: `/claim`, spec aprovada para trabalho grande, paridade rodada por mantenedor.

## Fatos verificados

- **Versão alvo:** "Minecraft: Java Edition 26.3 rewritten from scratch in Rust", com 281 harnesses diferenciais. VERIFIED: https://github.com/horizon-rust/horizon (About)
- **Protocolo:** "Horizon speaks 26.3's protocol". VERIFIED: https://raw.githubusercontent.com/horizon-rust/horizon/main/ROADMAP.md
- **Clientes:** o servidor atende "Horizon and vanilla 26.3 clients". VERIFIED: https://raw.githubusercontent.com/horizon-rust/horizon/main/docs/server.md
- **Versões antigas:** "Join servers that run older Minecraft versions" está em Later. Isso é lado cliente. VERIFIED: ROADMAP.md (link acima)
- **Decisão de versão:** "Don't move Horizon to a newer Minecraft version for now." VERIFIED: https://raw.githubusercontent.com/horizon-rust/horizon/main/CONTRIBUTING.md
- **Mineflayer:** "Supports Minecraft 1.8 to 26.1". VERIFIED: https://raw.githubusercontent.com/PrismarineJS/mineflayer/master/docs/README.md
- **minecraft-data:** a lista mais nova mostra 26.1 e depois 1.21.11. 26.3 não aparece. VERIFIED no momento do fetch: https://raw.githubusercontent.com/PrismarineJS/minecraft-data/master/data/pc/common/versions.json
- **Mineflayer 1.21.11:** suporte em 4.35.0. VERIFIED (secundário): https://socket.dev/npm/package/mineflayer/diff/4.35.0
- **Worldgen:** "ports vanilla 26.3's generator stage by stage". Seed 12345: 4 de 372 chunks diferentes. Estruturas: 0 diferenças em 35 sites. VERIFIED: https://raw.githubusercontent.com/horizon-rust/horizon/main/docs/world-generation.md
- **Worldgen, limites:** "a handful of single blocks near structure pieces" difere. VERIFIED: mesmo link.
- **Ores, lava, cavernas por bloco:** não citados por nome. Cavernas via `carver/`. UNVERIFIED para diamante e distribuição de minério.
- **Mobs e spawn:** natural spawning com 15.500 casos e IA de mob com 92 cenários. VERIFIED (cobertura de harness): https://raw.githubusercontent.com/horizon-rust/horizon/main/docs/status.md
- **Redstone e dispensers:** 6.000 casos listados. VERIFIED: mesmo link (status.md)
- **Crafting e menus:** mais de 8.000 sequências de clique. VERIFIED: status.md
- **Gaps:** "Player-visible gaps: 0 open" de 833 itens. A página avisa que score é cobertura, não prova de que nada mais difere. VERIFIED: status.md
- **Known issues:** página vazia. VERIFIED: https://raw.githubusercontent.com/horizon-rust/horizon/main/docs/known-issues.md
- **Fome, durabilidade, drops, dia/noite, clima:** não encontrei descrição de regra. UNVERIFIED.
- **Headless:** "The dedicated server is the game itself, run headless". Um motor leve sem janela está planejado. VERIFIED: server.md; server-next.md
- **Tick rate:** "It ticks at 20 TPS on one thread". Sem config de TPS em `server.toml`. VERIFIED: server.md
- **Alvo futuro do servidor:** 200 jogadores a 20 TPS em 8 núcleos; RSS ocioso < 32 MB. Isso é meta, não medida. VERIFIED (como meta): server-next.md
- **Bots:** `horizon-bots` é cliente de carga. "they never touch terrain". Não é fake player de gameplay. VERIFIED: server.md
- **Escala de bots:** "Today Horizon holds it up to 50 bots and drops to about 10 at 100." VERIFIED: ROADMAP.md (item Now)
- **1,11 GB com 50 bots:** não achei esse número. Os números de memória em `memory.md` são outros (RSS steady 1431 MB, Linux, Vulkan). UNVERIFIED.
- **Dados do Mojang:** o servidor precisa de arquivos locais preparados em `.local/`. Arquivos da Mojang não vão para o repo. VERIFIED: launcher-preparation.md; GOVERNANCE.md ("No Mojang files")
- **Requisito de JDK:** para o servidor, `server.md` diz que o preparo "currently needs a JDK". VERIFIED.
- **Licença:** LGPL-3.0 ou posterior; código antigo sob MIT. Dependências mantêm a própria. VERIFIED: README (raw)
- **Repo:** owner horizon-rust, 11,6k stars, 50.006 commits em main. VERIFIED: GitHub. Link ludovic111/horizon abre a mesma página.
- **Issues e PRs:** 953 issues abertas, 584 PRs abertas. Issues recentes de 21/11/2026. VERIFIED: github.com/horizon-rust/horizon/issues e /pulls
- **Contribuição:** sugestões no hub (playhorizon.dev/hub), não em issues. `/claim` na issue; liberada em 5 dias sem PR. Limite de 8 issues abertas. VERIFIED: CONTRIBUTING.md
- **Checks:** `python3 tools/pr_ready.py --base upstream/main` e cola a saída no PR. Roda rustfmt, clippy com warnings negados e testes. VERIFIED: CONTRIBUTING.md
- **Parity:** roda em máquina de mantenedor com label `run-parity`. VERIFIED: CONTRIBUTING.md
- **Escopo de PR:** uma mudança por PR, até ~3000 linhas. Trabalho grande precisa de spec aprovada antes. VERIFIED: CONTRIBUTING.md
- **Proibições:** sem código GPL ou AGPL. Sem arquivos de jogo. Código de jogador em Rust. VERIFIED: CONTRIBUTING.md
- **Governança:** conselho de seis membros fundadores. Mudança de comportamento vanilla exige decisão do conselho. VERIFIED: https://raw.githubusercontent.com/horizon-rust/horizon/main/GOVERNANCE.md
- **CLA/DCO:** não citado em CONTRIBUTING nem GOVERNANCE. VERIFIED (ausência)
- **Política de código gerado por IA:** não encontrada. Agentes reivindicam issues como humanos. VERIFIED (ausência e texto)
- **Tempo de resposta dos mantenedores:** sem promessa escrita. Não medi. UNVERIFIED.
- **Atividade de contribuidores:** o gráfico não carregou. UNVERIFIED.
- **Cleanroom:** `docs/cleanroom` diz que o time de implementação pode ler "Minecraft 26.3" como referência. Regra sobre código decompilado não está clara. UNVERIFIED.

## Módulos para um proxy fiel (se o Horizon fosse usado)

Só valeria a pena se o alvo fosse 26.3. Mesmo assim, faltam:

1. **Protocolo 1.21.11:** porte de `horizon-protocol` e de dados gerados. Tarefa grande, sem precedente no repo.
2. **Bot cliente:** Mineflayer ou porte. Ele precisa falar o protocolo do servidor.
3. **Modo de bench headless com tick acelerado:** hoje o tick é fixo em 20 TPS. Precisa de um modo sem limite de tempo real, em PR separada.
4. **Paridade de minério e de drops:** harness própria contra o vanilla do alvo.
5. **Fome, durabilidade, tempo de quebra:** verificar com harness antes de confiar.

## Contribuição upstream: plano realista

- Começar por um PR pequeno de harness ou bench (uma mudança, abaixo de 3000 linhas).
- Abrir sugestão no hub, pedir `/claim` na issue, esperar aprovação de spec.
- Usar `tools/pr_ready.py` e colar a saída no PR.
- Aceitar que parity roda com mantenedor e que mudança de comportamento vanilla vai ao conselho.

## Viabilidade (estimativa, não medida)

- Mineflayer 1.21.11 entrando no Horizon sem porte: **~3%**.
- Horizon como proxy fiel do alvo 1.21.11 em prazo útil: **~5%**.
- Contribuição upstream pequena (bench/harness) aceita: **~40%**.

## Recomendação

Não adotar o Horizon como proxy de eval agora. Escalar o servidor vanilla 1.21.11 com instâncias paralelas. Risco principal: eval mais lento. Reversível: sim. Reavaliar o Horizon quando ele anunciar protocolo 1.21.x.

## Riscos principais

1. **Versão errada:** resultado em 26.3 não transfere para 1.21.11. Mecânicas e worldgen mudam entre versões.
2. **Paridade declarada, não provada:** o score mede cobertura de harness, não ausência de diferenças. Known-issues está vazio.
3. **Processo upstream lento e pesado:** 953 issues abertas, 584 PRs, claim de 5 dias, spec obrigatória, paridade em máquina de mantenedor. Tempo de resposta não verificado.

## Pendências não verificadas

- Número de protocolo exato do 26.3 e do 26.1 (não consegui ler de fonte primária).
- Data do último commit em main.
- Distribuição de diamante e de lava.
- 1,11 GB com 50 bots.
- Tempo de resposta a PRs.
