# R11: carregamento esférico de cubos 16x16x16 (estilo Cubic Chunks) para cortar RAM por bot

Data: 2026-11-22. Só web e leitura. Nada instalado, nada rodado. Não repete r1 (Horizon) nem r7 (pegada de RAM).
Legenda: VERIFIED = fonte lida. INFERÊNCIA = deduzido aqui, não testado. NÃO VERIFICADO = sem fonte.

## Resumo (leia isto)
- A conta do dono (~100 cubos contra ~1.200 seções) está certa na aritmética (esfera de raio 3 = 123 cubos; view 3 = 49 colunas x 24 = 1.176 seções), mas o ganho real é MENOR: seções só de ar são uniformes e quase não custam RAM (Horizon já compartilha seção uniforme: `chunk::share_uniform`, https://raw.githubusercontent.com/horizon-rust/horizon/main/docs/world-height.md; prismarine-chunk guarda seção uniforme sem BitArray: https://raw.githubusercontent.com/PrismarineJS/prismarine-chunk/master/src/pc/common/PaletteContainer.js). INFERÊNCIA: no overworld, ~10-12 das 24 seções por coluna têm conteúdo. Para um bot em Y -58 (seção 0 do mundo) a esfera é cortada pelo fundo: ~76 cubos. Razão real contra view 3: ~76 contra ~500 = ~6x, não 10x. Contra view 6 (atual): ~76 contra ~2.000 = ~25x. Só em seções com conteúdo.
- O ponto que pode matar a ideia: dado de bloco é pequeno. INFERÊNCIA: ~2,5 KB de blocos paletizados + 2 arrays de luz de 2 KB (cada nibble array tem 2048 bytes, verificado no prismarine-chunk) = ~6-10 KB por seção com conteúdo. 169 colunas x ~12 seções x ~10 KB = ~20 MB por bot sem compartilhar. O projeto mede ~220 MB/bot no servidor (r7). Se o dado de chunk for só ~10% disso, o corte de servidor é pequeno e o resto é overhead de objeto, entidades, JVM fixo (~0,6 GB). Isso não foi medido. A Ideia 1 mede.
- Protocolo: Mineflayer/prismarine-chunk 1.18+ SEMPRE lê `numSections` seções por coluna (24), e todas existem (nenhuma null). Não existe "seção ausente" no protocolo; só seção de ar uniforme. Fonte: https://raw.githubusercontent.com/PrismarineJS/prismarine-chunk/master/src/pc/1.18/ChunkColumn.js. Logo o servidor teria de enviar a coluna inteira com seções de preenchimento.
- Cubic Chunks de verdade (OpenCubicChunks, Cubic Reworked) exige mod nos dois lados; o Mineflayer não fala esse protocolo. Dá para aproveitar IDEIAS, não código nem protocolo.

## 1. Como os mods carregam cubos
- **OpenCubicChunks (Forge 1.12.2; porte 1.17+ separado):** config com `verticalCubeLoadDistance=6` ("como a view distance, só vertical", ajustada pelo slider do cliente), `spawnLoadDistanceXZ/Y=2`, `maxGeneratedCubesPerTick=50`. Fonte (gist de config, fraca): https://gist.github.com/Agrrox/afa9d634f12f7bceb029cd7f464ebcda. Forma da região (esfera ou cilindro): NÃO VERIFICADO. Provavelmente alcance horizontal x vertical independentes, ou seja, cilindro/caixa, não esfera. INFERÊNCIA.
- **Geração (porte 1.17+):** pipeline vanilla em 3D com ProtoCube que vira BigCube. Structure starts por cubo. Biomas, ruído e superfície por coluna 16x16, e o ruído simula o cubo de cima para saber se o terreno invade o cubo atual. Fonte: https://gist.github.com/CorgiTaco/96f968881636ceaa498101478a50fe4d. Carvers, features/minérios, luz, fluidos e persistência: a página não cobre. NÃO VERIFICADO. O resultado NÃO é descrito como idêntico ao vanilla (é um world type próprio).
- **Cubic Reworked (NeoForge 26.2, MatNX):** simulação em cubos (ticks agendados e aleatórios, block entities, game events, POI), luz de bloco e de céu, fluidos, persistência esparsa em `cubicreworked/` por dimensão. Geração: usa o gerador vanilla da dimensão e IMPORTA as seções prontas para o armazenamento de cubos. Ou seja, gera a coluna e guarda por cubo; não gera por cubo. Terreno fora da faixa vanilla é ar. Sem mod igual no servidor e em todo cliente não conecta. Limites: camada de compatibilidade de coluna vanilla (armazenamento de entidades, mob caps, forced load não são nativos de cubo); coordenadas empacotadas até ~±1,05 milhão. Só a página do CurseForge foi lida; estado de release e bugs NÃO VERIFICADOS. Fonte: https://www.curseforge.com/minecraft/mc-mods/cubic-reworked
- **C2Chunk (Fabric):** descrito como núcleo de performance com cubos 16x16x16 independentes, streaming horizontal e vertical sob demanda. Versões e detalhes NÃO VERIFICADOS. Fonte: https://modrinth.com/mod/c2chunk (obs.: o nome certo é C2Chunk; não confundir com C2ME, que é só concorrência).
- **Aproveitável:** (a) geração vanilla da coluna e importação por cubo (fidelidade exata, sem reescrever worldgen); (b) armazenamento esparso por cubo; (c) distância horizontal e vertical separadas; (d) cubo de ar/uniforme sem custo. **Não aproveitável:** protocolo de cubos (cliente precisa do mod), luz por cubo (Mineflayer não usa luz para decidir nada que importe aqui, mas o servidor precisa para mobs), geração 3D própria (não idêntica).

## 2. Viabilidade por servidor
| Servidor | Versão | Licença | Chunk/worldgen | Veredito |
|---|---|---|---|---|
| Horizon | 26.3 (Mineflayer só até 26.1; ver r1) | LGPL-3.0+ | `crates/horizon-world/src/{chunk,level,worldgen}`; worldgen port estágio a estágio (structure, biome, noise, surface, carver, decoração); seção uniforme compartilhada; `LevelShape` por nível | O mais promissor em arquitetura, bloqueado por versão e por processo (`/claim`, spec, paridade em máquina de mantenedor, conselho decide mudança de comportamento vanilla). Fonte: docs/world-generation.md e world-height.md no raw do repo. Onde a esfera entraria (chunk streaming em `level/`): NÃO VERIFICADO (só vi nomes de arquivo). |
| Minestom | repo diz "26.2" | Apache-2.0 | Instances em memória, pool de threads por chunk; `ChunkLoader` próprio lê Anvil (https://github.com/OneLiteFeatherNET/Falco/wiki/Anvil-Chunk-Loader); sem mobs/drops/durabilidade por padrão (r7) | Mais fácil de mexer no carregamento, mas fidelidade de jogo vira projeto. API de Generator e envio de seção: NÃO VERIFICADO. Fonte: https://github.com/Minestom/Minestom |
| Valence | "versão estável mais recente" sem número; 626 commits; "early development" | MIT | Anvil só leitura; sem detalhe de worldgen | Fraco. Fonte: https://github.com/valence-rs/valence |
| Pumpkin | "última versão" sem número; 3.343 commits; chunk generation ainda como item aberto (issue #36); luz e líquido marcados como feitos | GPLv3 | worldgen incompleto (minério/caverna não citados) | Fraco para fidelidade. Fonte: https://github.com/Pumpkin-MC/Pumpkin |
Datas de último commit: NÃO VERIFICADO em todos (a página não mostra). Compatibilidade com Mineflayer: NÃO VERIFICADO em todos.

## 3. Fidelidade de minério por cubo
- Vanilla decora cada chunk FULL com o quadrado 3x3 ao redor: uma feature de um chunk escreve nos 8 vizinhos, e uma feature anterior muda onde as seguintes cabem e quantos sorteios gastam. A ordem vem do escalonador de tickets. Fonte (Horizon, port do 26.3): https://raw.githubusercontent.com/horizon-rust/horizon/main/docs/world-generation.md. O mesmo documento diz que dois servidores vanilla concordam em só ~94% dos pares de chunks sobrepostos na ordem de decoração. Ou seja, nem o vanilla é reprodutível de um run para outro.
- Veios de minério cruzam chunks (MC-185925 cita veios em chunks vizinhos): https://bugs.mojang.com/browse/MC-185925.
- Diamante depende de "descartar se exposto ao ar" (chance 0,5/0,7/1,0 por variante; memória do código, NÃO VERIFICADO aqui). O ar vem das cavernas dos carvers, que em vanilla usam fontes de chunks vizinhos (raio até 8; NÃO VERIFICADO aqui). Então o minério de um cubo depende das cavernas de uma vizinhança grande.
- Seed por feature em vez de seed por chunk inteiro (`setFeatureSeed` por índice e passo) deixaria cada feature independente das outras; NÃO VERIFICADO (a busca não achou o código). Mesmo assim sobram as dependências de cavernas e de escrita nos vizinhos.
- Conclusão: gerar por cubo com resultado IDÊNTICO ao vanilla não é prático. Dá para ser idêntico gerando a coluna (ou a vizinhança 3x3) e descartando o que está fora do cubo, que é o que o Cubic Reworked faz. CPU: NÃO MEDIDO. Gerar a coluna inteira para guardar 1 cubo custa até ~24x de trabalho de ruído por cubo se não houver cache; com mundo pré-gerado (o projeto tem `bot/pregen.js`) o custo de geração em tempo de run é zero e a fidelidade é exata, porque só se lê o que já existe em disco.

## 4. Protocolo e Mineflayer
- Coluna parcial não existe: `load()` lê as 24 seções, nenhuma fica null. Seção ausente em `getBlock` devolve id 0 (ar). `setBlock` em seção ausente é descartado em silêncio. Fonte: ChunkColumn.js (link acima).
- Coluna nunca recebida: `bot.blockAt` devolve `null` ("null block means chunk not loaded"). Atualização de bloco em coluna não carregada é ignorada. Fonte: https://raw.githubusercontent.com/PrismarineJS/mineflayer/master/lib/plugins/blocks.js
- Pathfinder (mineflayer-pathfinder, `movements.js`): `null` vira um bloco-stub com `safe`, `physical`, `replaceable` todos falsos, então não é queda, não é sólido e é praticamente intransponível (custo 100 em `safeOrBreak`). Ar é seguro e não físico, e a descida continua pelo ar até achar bloco físico: AR É QUEDA. Lava está em `blocksToAvoid` (nunca seguro). Água entra em `liquids`, fora de `blocksToAvoid`. Fonte: https://raw.githubusercontent.com/PrismarineJS/mineflayer-pathfinder/master/lib/movements.js
- Física do Mineflayer com bloco `null` sob o bot (para ou cai?): NÃO VERIFICADO.
- Preenchimento (INFERÊNCIA, a testar na Ideia 3): `barrier` ou `bedrock` na borda são sólidos e inquebráveis em sobrevivência, então o pathfinder não planeja cavar nem cair ali. Pedra comum é sólida mas quebrável: o bot poderia planejar cavar para dentro de um "muro" falso e achar mais pedra. Ar é o pior: vira vazio com queda. `null` (coluna ausente) é seguro para o pathfinder mas deixa a busca de diamante cega e pode travar a física. Tudo precisa de teste.
- Lava e fluido na borda: tick de fluido só ocorre em região carregada/simulada. Lava na borda congela até a região chegar lá, e depois começa a escoar ao entrar. Com borda a 48 blocos do bot (raio 3) o risco é baixo, mas é um desvio de fidelidade real. Mobs: spawn exige chunk elegível e o cap escala com chunks elegíveis (r7), então uma esfera pequena derruba o cap de mobs como baixar simulation-distance. Isso muda a taxa de mortes.
- Reenvio: um servidor modificado tem de reenviar a coluna (`map_chunk`) quando a esfera cruza um cubo, com seções de preenchimento. O Mineflayer reaproveita a coluna e `load` sobrescreve todas as seções, então funciona. Histerese (carrega raio 3, descarrega raio 4) evita vai-e-vem. Custo de rede/CPU: NÃO MEDIDO.
- Persistência: se o servidor salvar uma coluna com seções de preenchimento, grava barrier no mundo. Salvar por seção com merge é obrigatório. Mundos de eval são cópias por slot (r7), então o dano seria só no slot, mas contamina o snapshot.

## 5. Números realistas
- Cubos por bot: esfera raio 3 = 123 cubos; no fundo do mundo ~76. Raio 2 = 33. Com histerese +1 a borda carrega mais. Só ~10 a ~70 desses têm conteúdo (o resto é pedra/ar uniforme, barato).
- RAM por bot: dado de seção ~6-10 KB (INFERÊNCIA). Esfera: ~76-123 cubos x ~8 KB = ~0,6-1 MB por bot. Coluna vanilla atual: ~20 MB por bot (INFERÊNCIA). O ganho em dado puro é de dezenas de MB por bot. O que decide é se o resto dos ~220 MB/bot (servidor) e ~110 MB/bot (Node) é dado de chunk ou overhead. Se for overhead, o corte total fica em ~5-15%, não 10x. Só medição resolve (Ideia 1).
- Node: cada bot guarda as colunas todas no `bot.world` (r7). Substituir seções distantes por uma seção uniforme compartilhada é onde o ganho tende a ser maior, e não exige mexer no servidor.

---

## Ideia 1: medir quanto do heap é dado de chunk (porta de entrada)
- Por que pesa: se dado de seção for ~10% da RAM, todas as outras ideias valem pouco e a esfera não compensa. É a premissa do dono, ainda sem número.
- Ganho esperado (x): decide o resto; 0x direto.
- Chance %: 90% de dar resposta útil.
- Risco de fidelidade %: 0%.
- Teste barato (<=1h, como): (a) Node: um bot parado, `process.memoryUsage()` e heapdump com viewDistance far contra tiny; somar bytes de `bot.world` por `Chunk`. (b) Servidor: 1 instância com 1 bot parado, `jcmd <pid> GC.class_histogram` antes e depois do bot sair (chunks descarregados), e a diferença por classe de chunk/section/light. Para a conta por seção, `view-distance` 3 contra 6 com 1 bot.
- Critério para desistir: dado de chunk (servidor+Node) < 25% da RAM por bot. Aí parar a esfera inteira e ficar nas ações de r7.
- Status: não testada

## Ideia 2: filtro de seções no Node (esfera só no cliente)
- Por que pesa: o Node custa ~0,11 GB/bot, ~1/3 do custo por bot, e guarda 24 seções x 169 colunas. Dá para trocar seções fora da esfera (~3 cubos) por uma seção uniforme compartilhada, sem tocar no servidor.
- Ganho esperado (x): INFERÊNCIA 1,3-2x no Node (de ~110 para ~55-85 MB/bot); 0 no servidor.
- Chance %: 50%.
- Risco de fidelidade %: 15-25% (busca de diamante a 32 blocos em `bot/skills.js:388-390`, `VEIN_RADIUS` em skills.js:808; esfera de 48 blocos cobre, mas o preenchimento muda o que o pathfinder vê).
- Teste barato (<=1h, como): em `chunkColumnLoad`, para cada seção com |centro - bot| > 3 cubos, trocar `column.sections[i]` por um `SingleValueContainer` do bloco de preenchimento (API exata a conferir); medir `process.memoryUsage()` por bot e rodar o `eval.js` pareado em ~12 slots de dev (100-111) para ver mortes e diamantes.
- Critério para desistir: queda de RAM do Node < 20%, ou diamantes/min cair fora do ruído em rodada pareada.
- Status: não testada

## Ideia 3: qual preenchimento é seguro (barrier, bedrock, pedra, ar, null)
- Por que pesa: o preenchimento define se o bot cai, cava no vazio ou fica cego. Ar é queda para o pathfinder; null é intransponível; pedra é quebrável.
- Ganho esperado (x): 0x direto; remove o risco principal das Ideias 2 e 4.
- Chance %: 70% de achar um preenchimento seguro (barrier ou bedrock).
- Risco de fidelidade %: 5% com barrier/bedrock; 30%+ com ar.
- Teste barato (<=1h, como): sem servidor. Montar um `prismarine-world` sintético com um corredor de 50 blocos e borda preenchida com cada material; rodar o pathfinder (goal a 10 blocos além da borda) e a física do bot, e registrar: caiu? tentou cavar? travou? Conferir também o que o Mineflayer faz com `null` sob os pés.
- Critério para desistir: nenhum material evita queda, cavar ou travamento. Então a esfera não serve para este bot.
- Status: não testada

## Ideia 4: servidor Minestom lendo o mundo PRÉ-GERADO por seção (esfera no servidor, fidelidade exata)
- Por que pesa: é o único caminho com ganho real de servidor e minério idêntico, porque nada é gerado em tempo de run; só se lê Anvil por seção. Elimina o problema da seção 3 (fidelidade de worldgen).
- Ganho esperado (x): teórico 5-20x no dado de chunk; ganho total depende da Ideia 1 (provavelmente 1,1-2x).
- Chance %: 10% de chegar a um eval comparável (faltam mobs, drops, durabilidade, fome: r7).
- Risco de fidelidade %: 40-60% (Minestom não traz regras de jogo).
- Teste barato (<=1h, como): sem Minestom. Script offline (prismarine-provider-anvil ou `anvil-parser`) sobre as regiões já pré-geradas: ler as posições do bot nos logs do eval, contar por posição as seções NÃO uniformes dentro da esfera de raio 3 e dentro de view 3/6, e somar bytes. Responde "~10x" com dado real.
- Critério para desistir: razão de seções com conteúdo (esfera / view 6) pior que 8x, ou a Ideia 1 mostrar dado de chunk < 25% da RAM.
- Status: não testada

## Ideia 5: gerar por cubo com minério idêntico ao vanilla (provar que não dá)
- Por que pesa: se desse, evitaria pré-gerar e carregar o mundo. Mas a decoração escreve nos 8 vizinhos, depende de ordem e de cavernas de vizinhança (seção 3).
- Ganho esperado (x): economia de disco/pregen; 0x de RAM de run.
- Chance %: 5%.
- Risco de fidelidade %: 40-60%.
- Teste barato (<=1h, como): medir a própria variância do vanilla: gerar a mesma seed duas vezes com ordens de chegada diferentes (bots entrando por lados opostos, 2 instâncias, região pequena de ~9x9 chunks) e comparar contagem e posição de diamante por chunk com o script de análise pareada já existente. Se o vanilla já difere de si mesmo, "idêntico" não é um alvo bem definido.
- Critério para desistir: diferença > 5% dos chunks entre duas gerações vanilla, ou nenhuma diferença (aí a geração é determinística e o teste vira "gerar por cubo e comparar", com custo alto).
- Status: não testada

## Ideia 6: spike de leitura do Horizon (viabilidade da esfera em Rust)
- Por que pesa: Horizon já tem seção uniforme compartilhada, port de worldgen e fluidos em arquivos próprios. É o servidor onde a esfera teria casa. Mas é 26.3 e o Mineflayer vai até 26.1.
- Ganho esperado (x): INFERÊNCIA 2-5x de RAM de servidor se o Horizon rodar bots; não medido.
- Chance %: 3% de ter eval utilizável em prazo útil (r1: 5% para proxy fiel).
- Risco de fidelidade %: 30-50% (paridade declarada, não provada; 4 de 372 chunks diferentes na seed 12345).
- Teste barato (<=1h, como): só leitura. (a) Abrir `crates/horizon-world/src/chunk` e `level` e achar onde se decide quais colunas/seções ficam residentes e como enviam ao cliente; (b) conferir o número de protocolo do 26.3 contra `minecraft-data`/Mineflayer; (c) verificar se existe regra de contribuição contra mudança de modelo de chunk. Nenhum clone nem build.
- Critério para desistir: protocolo 26.3 sem suporte no Mineflayer/minecraft-data, ou o modelo de chunk exigir spec do conselho para mudar.
- Status: não testada

## Ideia 7: reduzir a altura do mundo por data pack (24 seções para ~10)
- Por que pesa: sem mexer em servidor. Menos seções por coluna no servidor e no Node. Mas seções de ar já são quase de graça, então o ganho é só nas seções com conteúdo acima do corte (montanhas) e na luz de céu.
- Ganho esperado (x): INFERÊNCIA 1,1-1,3x.
- Chance %: 35% de funcionar sem mudar o terreno abaixo do corte (NÃO VERIFICADO que o ruído é igual com altura menor; o doc do Horizon diz que noise settings mais altas que o nível são "clampadas").
- Risco de fidelidade %: 20-30% (superfície, árvores, spawn, mobs de superfície).
- Teste barato (<=1h, como): dimension type custom com `min_y -64` e `height` menor (limites NÃO VERIFICADOS), mesma seed, gerar ~9x9 chunks em duas versões e comparar blocos e diamante abaixo de Y 0; medir heap com 1 bot.
- Critério para desistir: qualquer diferença de bloco em Y < 0 contra o vanilla, ou queda de heap < 10%.
- Status: não testada

---

## Ideias descartadas
- **Usar OpenCubicChunks, Cubic Reworked ou C2Chunk direto:** exigem o mesmo mod em todo cliente; o Mineflayer não fala o protocolo de cubos. Versões também não casam (Cubic Reworked é NeoForge 26.2; OpenCubicChunks 1.12.2 é Forge antigo). Só servem de referência de arquitetura.
- **Proxy de rede que zera seções (node-minecraft-protocol entre Paper e bots):** dá o mesmo ganho da Ideia 2 só no Node, com mais peças. Fica como plano B se o filtro dentro do bot for invasivo.
- **Gerar por cubo e comparar com vanilla como projeto:** custo de CPU alto (coluna inteira por cubo sem cache) e não-idêntico (seção 3). Sem ganho sobre mundo pré-gerado.
- **Pumpkin e Valence:** worldgen incompleto/sem versão declarada e sem prova de Mineflayer; Pumpkin é GPLv3. Sem vantagem sobre Minestom para este uso.
- **Baixar simulation-distance como atalho de "esfera":** já descartado em r7 (muda o cap de mobs de 58% para 28%).
- **Preencher com null (não enviar a coluna):** o pathfinder trata como intransponível e a busca fica cega; só a Ideia 3 pode reabrir.

## Pendências não verificadas
- Forma da região de carga do OpenCubicChunks (esfera ou cilindro) e como ele trata luz e fluidos (nenhuma fonte primária lida; só páginas de listagem e um gist).
- Seed por feature e raio dos carvers do vanilla (memória, não lido no código).
- Datas de último commit de Horizon, Minestom, Valence, Pumpkin.
- API de Generator/ChunkLoader do Minestom para enviar seções de preenchimento.
- Física do Mineflayer com `blockAt` null sob o bot.
- Bytes reais por seção no Node e na JVM (Ideia 1).
