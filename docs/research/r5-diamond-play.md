# R5: como um jogador acha diamante rápido, e como montar testes curtos de mineração

Data: 2026-11-22. Só leitura e web; nenhum código, git ou servidor foi tocado. Não repete H1-H10 (`mining_strategy_hypotheses.md`), `diamond-strategies.md` nem o funcionamento do bot (`BOT_BEHAVIOR.md`).
Limite honesto: o buscador bloqueia reddit.com e não devolveu fontes de speedrun. Tudo sobre "o que o jogador faz" vem do wiki e de guias SEO (qualidade baixa, sem método). Marquei cada ponto.

## 1. Geração e métodos (fatos)

- Quatro lotes de diamante (Java atual). Lote 1: 7 veios de 1-5, Y 16 a -63, bloco ao lado de ar tem 50% de não gerar. Lote 2: 1 veio de 1-23 a cada 1/9 de chunk, 70%. Lote 3: 4 veios de 1-10, nunca encostam em ar. Lote 4: 2 veios de 1-10, Y -4 a -63, 50%. Água e lava não anulam. Mais comum em Y -58 e -59. [Diamond_Ore](https://minecraft.wiki/w/Diamond_Ore)
- Mudou na 1.20.2 (23w31a: mais frequente no deepslate) e na 21w40a (mais diamante sem ar). Os docs do repo não citam isso; o ganho existe na 1.21 e não é efeito de Y. Mesma fonte.
- Ar em Y -63 a -55 virou lava na geração; lava é "menos comum" abaixo de -61. Abaixo de Y -54 todo espaço aberto de aquífero é lava com superfície em -54. Lago de lava existe e não é aquífero. [Tutorials/Mining](https://minecraft.wiki/w/Tutorials/Mining), [Aquifer](https://minecraft.wiki/w/Aquifer)
- Consequência para um piso em -58: qualquer caverna aberta ali tende a ser lava, não ar. Ravina e caverna rasas (-40 a -50) mostram parede de diamante, mas diamante exposto ao ar perde 50-70% das gerações. O wiki diz que caverna dá mais minério por tempo e gasta menos ferramenta. [Tutorials/Mining](https://minecraft.wiki/w/Tutorials/Mining)
- Espaçamento: 2 revela quase tudo, mas é caro. 5 perde veios menores que 4. Melhor eficiência por bloco em ~6 (1,7% dos blocos removidos eram diamante); com 3 espaços e 4 de "tiering" acha ~98%. A simulação é marcada "verify" no wiki e é de antes da 1.18 (não verificado para 1.21). Mesma fonte.
- Cavar 1x1 para baixo (100 testes citados de vídeo): 62% bedrock, 27% caverna, 8% lava, 3% ravina. Mesma fonte, baixa confiança.
- Diamantes por hora: nenhuma fonte tem número confiável. Um guia diz "3-8 por hora em Y -58", outro "9-24 com Fortune III", sem método. Não verificado; não usar. [guia](https://gamingpromax.com/how-to-find-diamonds-in-minecraft/)
- Y -53 versus -59: guias dizem -53 evita o lago de lava de -54; é trade-off, não medido. [shockbyte](https://shockbyte.com/blog/the-best-y-level-for-diamonds-in-minecraft), [stealthygaming](https://stealthygaming.com/how-to-find-diamonds-in-minecraft-1-21/)
- Escada, espiral e usar água para revelar lava: o wiki só dá "escada para não se perder / evitar cascalho" e "água no fundo do poço evita queda". Não achei número de diamante por bloco ou por minuto para esses métodos. Não verificado.

Leitura prática: por bloco removido, tronco 1x2 com ramos a 3-4 e fiscalização de lava é o método padrão. Caverna ganha em tempo até o primeiro diamante, se existir. Os dados já medidos no repo (45% de trânsito vertical) dizem que a descida pesa mais que a escolha do método.

## 2. Jogador versus bot (inferência dos guias, não medido)

- Descida: guias descem em escada ou poço com balde de água para queda; o bot desce em escada de 3 células e recusa lava/água/cascalho. Não vi diferença de método, só de equipamento (jogador leva balde de água; o bot não tem, ver `BOT_BEHAVIOR.md` §7.2).
- Lava: guias mandam levar 2 baldes de água e blocos de tampão. O bot só recusa a célula e vira. Ele nunca neutraliza lava para passar.
- Ferramenta: guias mandam picareta de diamante com Eficiência/Unbreaking/Fortune. O bot gasta ferro (250 usos) e ainda quebra no fundo. [Pickaxe](https://minecraft.wiki/w/Pickaxe)
- Noite: sem céu, a luz de céu é 0, então o spawn no túnel depende só de tocha. Fonte: [Mob_spawning](https://minecraft.wiki/w/Mob_spawning) (citada em `diamond-strategies.md`). O jogador minera de noite no fundo e acende túneis. O bot já tem `nightDeep` (não medido).

## 3. Cenário de teste por comandos (fatos do wiki, não executado)

Ordem segura, tudo como operador:
1. `tp` gera o chunk de destino antes de teleportar, e não garante posição segura (sem checagem de bloco). [Commands/tp](https://minecraft.wiki/w/Commands/tp)
2. `/fill` falha se uma ponta estiver em chunk não carregado. Teleportar primeiro, esperar, depois `fill`. [Commands/fill](https://minecraft.wiki/w/Commands/fill) O limite de blocos por comando é a gamerule `max_block_modifications` (valor padrão não verificado).
3. `/forceload add` mantém chunks carregados (máx. 256 por comando, assíncrono). Não está claro se gera chunk novo. [Commands/forceload](https://minecraft.wiki/w/Commands/forceload)
4. Gamerules na 1.21.11 e 26.x usam snake_case: `spawn_mobs`, `spawn_monsters`, `advance_time`, `advance_weather`, `immediate_respawn`, `fall_damage`, `natural_health_regeneration`, `respawn_radius`, `lava_source_conversion`. [Game_rule](https://minecraft.wiki/w/Game_rule) Nomes antigos (`doMobSpawning`) quebram: confira `server/` e `eval.js` antes.
5. Pegadinhas: (a) teleportar para dentro de rocha sufoca; escavar uma célula 1x2 com `fill ... air` logo depois do `tp`, e olhar lava ao redor antes de soltar o bot. (b) Em Y -58 o "ar" ao lado pode ser lava; checar 6 vizinhos com `execute if block`. (c) Bedrock fica em -64..-60; ficar em -58 deixa o piso com poucos blocos de margem (não verificado quanto). (d) Chunks do `pregen.js` já existem para as lajes; tp fora delas gera na hora e gasta CPU/RAM, que é o que se quer evitar.
6. Equipamento: `give` com `iron_pickaxe`, comida, tocha; a sintaxe de encantamento já está testada só como string (`BOT_BEHAVIOR.md` "gift").

## 4. O que isolar e o que depende do trânsito

Vale testar isolado (cenário de ~8-12 min em Y -58, rocha sólida, sem descida):
- Ramo 1x2 com espaçamento e `veinScan` (diamante exposto por minuto cavado, sem depender de chegada).
- `mine` do veio visível: 11% de falha em `pickup_failed/reach_failed`.
- Tampão e recusa de lava, e queda de cascalho/água no túnel.
- Picareta que quebra no fundo (`craft no_tool`, causa de 12 de 14 stuck medidos), com bancada e material na mochila.
- Luta e selagem em túnel 1x2 (`earlySeal`, `fightFix`), e `nightDeep`.

Depende do trânsito, não isolar: descida em escada (`dig_down`, 36% do tempo), `go_up`/`return_home`, bancar, relocação, árvore de tecnologia e ferro em Y 16, decisão de noite na subida. Um teste curto só mede o piso da mineração, não "diamantes bancados/h". O gate de verdade continua sendo a rodada de 60 min.

## 5. Visão de chunks (fato local)

`server/diamonds.properties` já está em `view-distance=6`, `simulation-distance=6`. O bot enxerga até 32 blocos e só em chunk carregado, então ver 3 é o mínimo teórico (não testado). `docs/overnight-loop.md` proíbe reduzir `simulation-distance` como "aceleração" sem provar que o resultado não muda, e ROADMAP F6.2 já tem isso aberto. Reduzir view-distance mexe no que o bot enxerga e no que o servidor guarda em RAM; reduzir simulation-distance mexe em mobs.

## 6. 26.x

- 26.1 saiu em 2026-03-24 (versão final), exige Java 25. [wiki](https://minecraft.wiki/w/Java_Edition_26.1)
- Paper 26.1 publicado em 2026-04-26; mundo muda de layout (`world/dimensions/minecraft/`), sem volta depois de abrir. Jar sem ofuscação. [Paper](https://papermc.io/news/26-1)
- Nada achado sobre mudança no diamante em 26.1. Não verificado (só li partes da página).
- Suporte de `mineflayer`/`minecraft-data` à 26.1: não verificado. É o maior risco de migrar.

## Recomendações ranqueadas

1. **Arena de mineração em Y -58 com cenário por comandos (8-12 min).** Chance de funcionar 65%. Risco 20% (o resultado não transfere para a rodada de 60 min). Critério para desistir: rodar 2 A/B já medidos (por exemplo `noToolFix` e `earlySeal`) e, se a arena não reproduzir o sinal ou o ranking deles em 48 pares, parar. Reversível: só testes e script.
2. **Reduzir view-distance de 6 para 4 (depois 3), mantendo simulation-distance.** Chance 55%. Risco 25% (mobs e carregamento mudam o resultado). Desistir se deposits, mortes ou TPS divergirem do braço de controle nos mesmos slots, ou se a RAM por instância não cair visivelmente (não medida). Reversível.
3. **Cenário de risco (lava, cascalho, picareta gasta) com a arena.** Chance 50%. Risco 30% (testes de perigo morrem muito e o valor depende de bem montar o terreno). Desistir se 1 em 5 execuções cair em lava aleatória ou sufocar no spawn.
4. **Migrar para 26.x agora.** Chance 30% (depende do suporte do mineflayer, não verificado). Risco 40% (mundo irreversível, Java 25, plugin e dados novos). Fazer só como spike com backup, depois de 1-2, e só se o cliente fechar o handshake. Desistir se `mineflayer` não conectar em 1 tarde.
