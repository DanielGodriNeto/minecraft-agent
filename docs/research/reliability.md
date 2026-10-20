# Reliability research: stuck detection, tool budget, safety (2026-10-20)

Tags: [V/url] = read in primary source this session; [U] = unverified/inference.
Search tool returned weak results; most facts come from direct raw-file fetches. Cap ~12 calls used.

## Findings from other agents

### Mindcraft (mindcraft-bots/mindcraft)
- unstuck mode: stuck = within 2 blocks of last position AND same dig target; fires after 20 s (40 s if target is obsidian); recovery moveAway(5) with 10 s timeout, then cleanKill. Resets when bot moves 2+ blocks or dig target changes. [V/https://raw.githubusercontent.com/mindcraft-bots/mindcraft/main/src/agent/modes.js]
  - KEY: the "same dig target" clause is what keeps legitimate digging from tripping it. This is a progress-keyed detector, not a clock-only one.
- Door-stuck helper: every 200 ms, moved <0.1 block => add to stuck_time; >1200 ms => try opening door/gate/trapdoor nearby. [V/.../src/agent/library/skills.js]
- goToGoal: try non-destructive path then destructive, 1000 ms getPathTo timeout each. [V/skills.js]
- goToPosition: every 1000 ms, stop pathing if bot.targetDigBlock cannot be harvested with held tool. [V/skills.js]
- digDown: abort if target or block below is lava/water; MAX_FALL_BLOCKS = 2. [V/skills.js]
- self_preservation: lava/fire -> water bucket on self, else nearest water within 20, else moveAway(5); dying (damage in last 3 s and health<5) -> moveAway(20); water over head -> jump. [V/modes.js]
- Durability: NO checks anywhere. Death: records last_death_position in memory only, no item recovery. [V/skills.js, agent.js] So Mindcraft is NOT a source for tool budgets or gear recovery.

### Baritone (cabaletta/baritone)
- PathExecutor: off-path >2 blocks for >200 ticks (10 s) cancels; >3 blocks cancels at once; falling uses flat distance. [V/https://raw.githubusercontent.com/cabaletta/baritone/master/src/main/java/baritone/pathing/path/PathExecutor.java]
- Per-movement timeout: ticksOnCurrent resets whenever position changes; cancel if ticksOnCurrent > ORIGINAL cached cost estimate + movementTimeoutTicks (default 100). Cached because breaking blocks lowers live cost. [V/PathExecutor.java, Settings.java]
  - KEY: budget = expected cost of THIS step (dig time of the block), not a fixed 5 s. This is the principled fix for "watchdog cancels real digging".
- Re-skip/rewind: if player position matches an earlier/later path node, jump the path index instead of failing. [V/PathExecutor.java]
- maxCostIncrease 10: replan if a movement got >10 ticks costlier than planned. [V/Settings.java]
- blacklistClosestOnFailure=true: failed target block is blacklisted, next closest tried (MineProcess blacklists single block). [V/Settings.java, MineProcess.java]
- exploreForBlocks=true: when no ore known, explore instead of giving up. [V/MineProcess.java]
- itemSaver (default off) + itemSaverThreshold=10: stop using a tool when it has 10 durability left. Only tool-wear feature; MineProcess itself ignores durability. [V/Settings.java]
- maxFallHeightNoWater=3; allowWaterBucketFall (flagged "questionable reliability"). [V/Settings.java]
- failureTimeoutMS 2000 caps planning. [V/Settings.java]

### mineflayer-pathfinder (what our bot likely runs)
- stuck = no node progress for 3500 ms (lastNodeTime reset on node reached, empty path, dig finished/failed). thinkTimeout 5000, tickTimeout 40. Reasons: stuck, dig_error, no_scaffolding_blocks, place_error, chunk_loaded, block_updated, goal_updated... [V/https://raw.githubusercontent.com/PrismarineJS/mineflayer-pathfinder/master/index.js]
  - NB: lastNodeTime resets when a dig finishes, so a long dig is only "stuck" if one single block takes >3.5 s. Hard obsidian-like cases need a per-block expected time.

### GITM
- Every action returns success/failure plus reason; reason fed to planner; per-subgoal query cap 30 = failure; underground explore = DFS 1x2 tunnel; dig-down to target y; diamonds "levels 10-12" in its KB. 67.5% diamond in 10 min. Removing feedback => 0% diamond. No tool-replacement, no death handling, no lava handling in paper. [V/https://arxiv.org/html/2305.17144v2]
- Transferable: per-subgoal attempt cap + structured failure reason (we have craft->no_tool, go_up->not_reached loops, which a cap by reason would break).

### Voyager / Odyssey
- Voyager: 4 refinement rounds per task, critic checks success. No durability material found. [V-partial/search summary only; U for details]
- Odyssey: skills equip "best tool in inventory"; if no iron pickaxe, recursively craft one (Sec 2.1). Durability, lava, death NOT discussed. [V/https://arxiv.org/html/2407.15325] (last 39k chars unread)
- MineDojo/MineRL: not researched this session. [U]

## Mechanics
- Iron pickaxe 250 uses (Java). [V/https://minecraft.wiki/w/Pickaxe]
- Each block with hardness>0 costs 1 use; instant-break blocks 0. Unbreaking n: 1/(n+1) chance of spending a use (expected x(n+1)). Unbreaking III => ~1000 expected uses. [V/https://minecraft.wiki/w/Durability]
- Mending/anvil rates: not verified.

## Proposed ideas (new to us), ranked

1. Block-budget pickaxe rule [design is mine; inputs V]. Each step of a 1x2 tunnel/staircase costs ~1-2 uses (stone, deepslate; ore also 1). Rule: before leaving surface/each Y-band, compute needed = planned_dig_blocks * 1.25 (+ ~30 for detours/vein chasing). Available = sum of remaining durability over all pickaxes. If available < needed, craft another (3 iron + 2 sticks) NOW while a table/surface is near. Hard floor: always hold >=1 spare with full durability while below Y=0; swap when active pick <= 10 durability (Baritone itemSaverThreshold). Count wear in the bot (uses++ on each non-instant dig) rather than trusting item metadata lag. Expected impact: attacks the dominant cause (about 9/24 runs lose last pick; ~40% stuck). Feasibility 75% (SPAREPICK partly covers; the new part is budget-by-planned-blocks and carrying a table + sticks + 3 spare iron so a replacement can be crafted underground). Risk: iron supply gating, more time spent on iron; A/B on paired slots. Needs coordination with SPAREPICK to avoid double implementation.

2. Dig-target-keyed stuck detector [V pattern: Mindcraft modes.js unstuck + Baritone cost-based timeout]. Stuck only if (position within 2 blocks of last sample) AND (dig target unchanged) AND elapsed > max(20 s, k * expectedDigTicks(block, tool)). Progress counters that reset the clock: block broken, dig target change, position change >=2, inventory count change. Escalation ladder on trip: (a) re-path with different goal / blacklist target block (Baritone blacklistClosestOnFailure), (b) if tool can't harvest or durability<=threshold -> tool swap/craft, (c) tunnel sideways 2 and retry, (d) give up current subgoal after N=30 attempts (GITM cap) and pick next. Impact: converts go_up->not_reached loops into bounded retries; medium. Feasibility 80%. Risk: low; 20 s may be too slow for 60-min runs, tune (15 s). Differs from the rejected 5 s watchdog because it keys on dig target and expected cost.

3. Per-reason failure caps with blacklisting [V: GITM 30-query cap; Baritone blacklist]. Key attempts by (goal, failure reason); after 3 identical craft->no_tool or go_up->not_reached, blacklist that target/location and escalate to a different strategy (e.g. dig a fresh shaft 3 blocks over instead of retrying the same go_up path). Impact moderate; feasibility 85%; risk low.

4. Mindcraft-style harvest guard: each 1 s while digging verify canHarvest/tool durability of held tool vs target; if held tool will break within N blocks, swap before it breaks (itemSaver). Prevents the "pick snaps mid-vein, no tool" state, enabling idea 1. Feasibility 90%, impact small-to-moderate alone. [V skills.js goToPosition, Settings.itemSaver]

5. Fall / lava rules to cut death-in-flee: cap uncontrolled descent at 3 blocks (Baritone maxFallHeightNoWater=3) and 2 in digDown (Mindcraft MAX_FALL_BLOCKS=2); abort dig if target or adjacent-below is liquid. Buckets: Mindcraft/Baritone use water bucket for lava/fall; our bot has none -> adding a water bucket (3 iron) is a real option but Baritone itself calls bucket-fall unreliable. Impact unknown for our 69% flee/shelter deaths: neither source addresses mob shelters. Feasibility 60%; risk medium.

## Gaps (honest)
- Death recovery (gear locker, bed spawn, corpse run): Mindcraft only stores death coords; GITM/Odyssey silent. Nothing new to borrow. Not verified beyond that. Generic idea (own unverified): bury a chest with spare pick + iron at base, keep spawn bed. [U]
- Mending/anvil repair: not researched. For a 60-min run, spare-craft (3 iron) is cheaper than anvil logistics. [U]
- Shelter-failure (not_sealed with mob adjacent): no agent source found that solves it; shield and iron armor (already planned) are the likely lever.
- Voyager failure analysis, MineDojo/MineRL scripted diamond, Odyssey appendices E/F: not read.
