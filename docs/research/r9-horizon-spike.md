# R9: spike do Horizon como servidor alternativo

Data: 2026-11-22. Pasta de trabalho: `C:\Users\Mancato\horizon-spike\` (fora do repo). Nada do repo foi alterado além deste arquivo.

## Veredito
**Parou na etapa 2 (falha dura).** O servidor compila e sobe, mas o Mineflayer atual não entra e consertar leva bem mais de 1 h. Chance de servir para o A/B: **~3%** (r1 dizia ~5%). Paper continua como referência.

## Segurança
Repo oficial `github.com/horizon-rust/horizon`, commit `0949a05`. Li README, Cargo.toml, `.cargo/config.toml`, `research-lock.json` e os build.rs de prepare e mimalloc. Não li os outros 21 build.rs nem o código-fonte inteiro. Sem curl/eval/leitura de segredos nesses, e Cargo.lock sem dependência por git. Nota: `.cargo/config.toml` seta `RUSTC_BOOTSTRAP=1` (flag instável de compilador, só desempenho). Veredito: sem sinal de problema nos arquivos lidos, não é auditoria completa. Rodei só em 127.0.0.1, sem credenciais.

## Etapa 1: compila e sobe (OK)
- Windows nativo (Docker Desktop estava parado), `cargo build --locked --profile fast -p horizon-game -p horizon-prepare -j 8`: 17 min 30 s. Perfil `fast`, não release.
- O "servidor" é `horizon-client.exe --dedicated --nogui` (152 MB), o jogo inteiro sem janela. Não é um binário leve separado.
- Precisa de arquivos preparados a partir do jar do Mojang: baixei `server.jar` 26.3 (62 MB, sha1 conferido), `horizon-prepare --prepare` com o 26.3 do launcher e JDK: 26 s. EULA aceito como autorizado.
- Sobe em 3,9 s. RAM em repouso: **~320 MB** de working set (privado ~545 MB), 32 threads.
- Por chunk: forceload de 182 chunks subiu 329 para 394 MB, ou **~0,36 MB/chunk** (medida grosseira, inclui sobreposição com spawn).
- Default `white-list=true` (precisa `false`).

## Etapa 2: Mineflayer (FALHOU)
- Servidor fala **protocolo 777 (26.3)**. Ele só aceita 26.3.
- `horizon-accept-older-clients=true` existe, mas responde "cannot translate 26.2 yet" e desconecta.
- minecraft-data 3.117 (instalado) e 3.119 (último no npm) só têm dados até 26.1 (775). 26.2 (776) e 26.3 (777) estão em protocolVersions.json mas sem dados de pacotes/blocos/itens. Mineflayer/minecraft-protocol 4.39.0/1.68.0 são os mais novos.
- Teste: 26.1 com handshake forçado para 777 faz login e entra em configuration, mas falha ao ler pacotes (`login success` com 16 bytes a mais, `tags` com VarInt quebrado, `custom_report_details`). O layout mudou, e o play (chunks, registros, entidades) quase certamente também.
- Correção real: gerar protocol.json, blocks, items e registries de 26.3 (diff 26.1 para 26.3 a partir do data generator) e portar para o Mineflayer. Estimativa honesta: vários dias, não 1 h. Critério de desistência atingido.

## Etapas 3 a 5: não executadas
Dependem de um bot dentro do servidor (3, 5) e do mesmo mundo 26.3 (4). Fidelidade de minério, durabilidade e TPS com 12 bots: sem dados.

## Outros riscos que já pesam contra
- Versão 26.3 não é o alvo 1.21.11: mundos e mecânicas diferem, mesmo com a migração autorizada, e tudo no bot (dados, skills, slots de eval) teria que ser revalidado.
- Horizon relata TPS 20 até 50 bots e ~10 com 100 (docs), mas o ganho de RAM vs Paper não foi medido com bots aqui.

## Comandos
```
git clone --depth 1 https://github.com/horizon-rust/horizon.git src
cargo build --locked --profile fast -p horizon-game -p horizon-prepare -j 8   # CARGO_TARGET_DIR=horizon-spike/target
horizon-prepare --prepare --server-jar dl/server.jar --root src --output res/26.3
horizon-client --resources res/26.3 --dedicated --nogui --port 25570   # em srv/ com eula=true, online-mode=false, white-list=false
node tests/join.js 775|777   # bot Mineflayer com handshake forçado
```

## Caminhos para retomar
Só valem se o dono quiser investir dias: (a) portar minecraft-data 26.3 e abrir PR no PrismarineJS; (b) esperar o PrismarineJS publicar 26.3. Reavaliar quando minecraft-data trouxer 26.3.
