# Mining strategy hypotheses (diamonds banked per hour)

Date: 2026-10-21. Target: Mineflayer, MC Java 1.21.11, Paper.
Quality warning: most web guides are SEO copies with unsourced numbers. Only the Minecraft Wiki pages and the Paper/Baritone docs are treated as primary. Effect sizes below are my estimates unless a source gives a number. Nothing here was measured on the bot. Per the project rule, a change under ~25 points on 24 runs is not detectable; use paired slots.

## Verified facts used below
- Diamond batches (wiki Diamond Ore, "Natural generation"): 7 blobs of 1-5 (skip 50% if touching air); 1 blob of 1-23 every ~9 chunks (skip 70% if touching air); 4 blobs of 1-10 (NEVER generate touching air, i.e. fully buried); 2 blobs of 1-10 (skip 50%). Triangle distribution, denser toward bedrock, most common Y -58/-59. Water/lava do not trigger the skip. https://minecraft.wiki/w/Diamond_Ore . The wiki page lists a lower bound of Y=-63 for the batches (the summarizer I used read it this way); the exact per-batch Y ranges are not re-verified against the datapack.
- A second source (distribution tool) gives the same discard values (buried 100%, large 70%, regular 50%): https://www.minecraftmaps.com/tools/ore-distribution/diamond
- Tunnel spacing (wiki Mining tutorial, written for older ore gen, so the shape is valid, the numbers are not 1.18-calibrated): spacing 1-2 is very inefficient (overlaps), spacing ~6 gives best diamonds per block removed (~1.7% of removed blocks were diamonds), spacing 3 finds >=90% of a chunk's diamonds, spacing 5 misses small blobs. https://minecraft.wiki/w/Tutorials/Mining
- Durability: iron pick 250, diamond pick 1561. Deepslate diamond ore: iron pick 1.15 s, diamond 0.85 s; deepslate: iron 0.75 s, diamond 0.6 s. Efficiency speeds: iron 6 base, diamond 8 base. https://minecraft.wiki/w/Pickaxe
- Unbreaking I/II/III: tools last ~2x/3x/4x. https://minecraft.wiki/w/Unbreaking
- Baritone `legitMine`: only mines ore it can see, otherwise explores randomly around y=11 (an outdated pre-1.18 default). https://github.com/cabaletta/baritone/blob/master/USAGE.md
- Lava: common near Y -54/-55 per community sources; wiki says lava is common below Y=-55. Carry a water bucket and plug blocks. https://minecraft.wiki/w/Tutorials/Mining

## Not verified
- Diamonds per chunk. Blog numbers (5/chunk, 15/run) have no method. A wiki-derived raw figure (~55 ore blocks/chunk before air discards, and before the triangle cutoff to the Y range) is the summarizer's rough sum, not a wiki figure. Treat as unknown. Cheap fix: count diamonds per chunk from the bot's own server world (ore scan over slots.json worlds).
- Exact 1.21.11 datapack values (check `data/minecraft/worldgen/placed_feature/ore_diamond*.json` in the server jar).
- Voyager/MineRL details: neither source set covers a depth or spacing strategy. Voyager relies on LLM-written skills, MineRL winners (SEIHAI) on hierarchical RL; no transferable mining heuristics found. https://arxiv.org/abs/2305.16291, https://arxiv.org/pdf/2111.08857
- Whether Paper anti-xray is on for your server (a bot sees only what the server sends). Check `config/paper-world-defaults.yml` anti-xray. Not verified.
- Lava-lake and noise-cave sound clues as search signals: no source found. Sounds are not exposed to Mineflayer reliably; treat as untested idea.

## Hypotheses

### H1. Mine the floor at Y -58/-59, not -54 or above
- Claim: diamond density peaks at Y -58/-59; tunnels below -55 meet less lava-lake level (-54) but the bot must still handle the lava-heavy -55..-63 band.
- Evidence: wiki Diamond Ore (peak -58/-59); lava notes at https://minecraft.wiki/w/Tutorials/Mining ; community Y -53 vs -59 tradeoff (low quality).
- Test: A/B param `mineY` in {-53, -58} on paired slots; metric diamonds seen/mined per 1000 blocks dug plus deaths.
- Effect: moderate; density difference between -53 and -58 is on the order of tens of percent (triangle slope), my estimate.
- Risk: more lava exposure at -58 (deaths cost the whole inventory). Reversible (param).

### H2. Prefer solid-rock tunnels over caves (buried diamonds exist only away from air)
- Claim: 4 of the 14ish diamond blobs per chunk never generate touching air, others lose 50-70% of exposed ore. Open caves show fewer diamonds per visible block; ore discovery from tunnels reveals the buried batch.
- Evidence: wiki Diamond Ore discard numbers (above).
- Test: log diamond blocks found and whether they touched air when found; compare yield per minute for "cave explore" vs "tunnel" modes on paired slots.
- Effect: large for what tunnels see; cave exploring still finds ore faster in time-to-first-diamond because it needs no digging (so this may favor a hybrid). Not measured.
- Risk: tunnelling is slow (deepslate 0.6-0.75 s/block). Reversible.

### H3. Tunnel spacing 3 (leave 2 solid rows) beats 1-2 and likely beats 5+
- Claim: spacing 1-2 re-digs blocks already in view; spacing ~6 maximizes diamonds per block removed but misses blobs; spacing 3 sees >=90% of ore.
- Evidence: https://minecraft.wiki/w/Tutorials/Mining (efficiency vs thoroughness). Numbers predate 1.18, so recheck.
- Test: param `branchSpacing` in {2,3,4,6} in a simulator on cached chunks (no server), then live A/B on the best two.
- Effect: could be large vs. spacing 1; between 3 and 4 small. Unknown for diamonds/hour since fewer blocks/ore also means fewer blocks to dig.
- Risk: low. Reversible.

### H4. Use sight lines: scan for ore through exposed faces and only dig toward ore (Baritone-style) instead of blind digging
- Claim: with a visible-ore queue (nearest ore in loaded chunks), the bot digs only when the ore is reachable; blind branch digging is the fallback. Baritone mines nearest known ore and explores otherwise.
- Evidence: Baritone USAGE (`mine`, `legitMine`). Mechanism unverified at source level.
- Test: log fraction of time digging blind vs toward known ore.
- Effect: depends on server anti-xray; if the server hides ore, this gives nothing. If chunk data is full, large (bot sees buried ore, which a human cannot; confirm this is allowed by the project rules in docs/BOT_BEHAVIOR.md).
- Risk: may be considered cheating by the project's own "legit" definition. Reversible.

### H5. Pickaxe: craft iron first, switch to diamond only when banked; Unbreaking cuts wear
- Claim: iron pick (250 uses) wears out quickly; stuck-bot cases were mostly wear-out (from memory notes). Deepslate costs 1 use per block. A 250-use pick covers < 250 blocks; the diamond pick (1561) ~6x. Unbreaking III gives ~4x.
- Evidence: https://minecraft.wiki/w/Pickaxe , https://minecraft.wiki/w/Unbreaking
- Test: log durability at each dig; compute blocks/pick; force "craft/replace pick at <10% durability" and compare stuck rate.
- Effect: likely large on stuck/death-free time (stuck was identified as mostly wear-out).
- Risk: spending diamonds on a pick lowers banked count (3 diamonds). Reversible.

### H6. Carry 2-3 spare iron picks (3 iron each) instead of one
- Claim: iron picks cost 3 iron + 2 sticks; with ~750 uses in spares, a trip covers about 750 blocks, enough for several strips.
- Evidence: durability numbers above; iron cost from standard recipe (not re-fetched).
- Test: count blocks mined per trip vs pick count. Param `sparePicks`.
- Effect: moderate. Risk: inventory space, extra iron mining. Reversible.

### H7. Return-and-bank trigger on inventory value or pick durability, not fixed time
- Claim: trips should end at (diamonds >= N) or (durability < threshold) or (unsafe). Each banked diamond early eliminates the death-loss risk; deeper trip length beyond the point where risk grows has diminishing return.
- Evidence: not found in sources; design reasoning only (not verified).
- Test: sweep N in {1,3,6} on paired slots; measure banked diamonds/hour and lost diamonds.
- Effect: reduces variance; yield effect unknown.
- Risk: more walking. Reversible.

### H8. Lava handling: never dig into unlit-unknown cells at Y<=-54 without a check, and carry water + plug blocks
- Claim: before breaking a block or stepping, check the 6 neighbors of the target (and the cell above/below) for lava; if lava is adjacent, place a block (cobblestone/deepslate) or pour water on the lava. Scan for lava in loaded chunk data 2 blocks ahead (no need to see it).
- Evidence: wiki mining tutorial (water bucket + plug blocks); 8% of straight 1x1 shafts hit lava (older tests, video-cited, low confidence).
- Test: count lava deaths per 1000 dug blocks with check on/off.
- Effect: removes most lava-related losses; yield impact depends on current death rate (check the project logs).
- Risk: overly cautious plugging wastes time; low. Reversible.

### H9. Descent by staircase, never straight down; end the descent at the target Y
- Claim: digging straight down hits caves or lava (wiki test: 8% lava, 27% cave). A 1x2 staircase (or spiral) keeps a retreat path and avoids falling damage.
- Evidence: https://minecraft.wiki/w/Tutorials/Mining ; community sources agree.
- Test: compare deaths/falls per descent between straight shaft and staircase.
- Effect: reduces deaths; costs more digging blocks (about 2x vertical distance).
- Risk: slower descent. Reversible.

### H10. 1x2 tunnels (not 3x3 or 2x1 wide) with torches only where mobs spawn
- Claim: a 1x2 tunnel mines the fewest blocks per unit length and reveals the same neighbors as 3-high ones at spacing 3. Deepslate takes ~0.6-0.75 s per block, so tunnel width dominates time. At depth (Y<0 in deepslate) mobs spawn in darkness (light level 0 in 1.18+), so lighting costs time but avoids damage.
- Evidence: width cost derived from the Pickaxe page numbers above; spawn rule not re-verified (not verified).
- Test: time-per-diamond for 1x2 vs 1x3; mob damage events with/without torches.
- Effect: 1x2 vs 1x3 saves ~33% digging, estimated. Risk: low. Reversible.

## Suggested test order (cheap first)
1. H3 and H1 in the chunk simulator, no server.
2. H5/H6 durability logging (no behaviour change), then param.
3. H8/H9 hazard guards, measured by deaths.
4. H2/H7 live A/B on paired slots (100-199 dev).
