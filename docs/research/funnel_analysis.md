# Funnel analysis: where the bot loses diamonds

Read-only analysis of existing data (3323 eval runs joined with `logs/skills-*.jsonl`). Scripts: `analysis/measure/funnel_extract.js` (builds `funnel_runs.json`, about 5 s) and `analysis/measure/funnel_stats.js` (writes `funnel_stats.out.txt`, the source of every number below).

## Cohorts and caveats

| cohort | definition | n |
|---|---|---|
| E60c | easy, 60-min, control or no-arm (legacy, largest) | 1186 |
| E60 | easy, 60-min, all arms | 2117 |
| N30 | normal difficulty, longrun, 30-min, all arms (current A/B setup) | 239 (60 control-only runs: N30c) |
| L90 | easy, 90-min gift ablation (iron pickaxe gifted) | 288 |

- "Seen a diamond" is a proxy: first `mine[diamond_ore]` call (the planner only issues it for an exposed, visible diamond). 45 runs have `mined` without `seen` (logging gap), so `seen` is a slight undercount.
- "Deep" = any logged position at Y<=-50. "Banked" = `deposit` call that lowered the diamond count.
- Phase time is the sum of gaps between skill calls, each capped at 300 s, attributed to the phase active when the call ended.
- Normal/longrun 30-min runs end by timeout 96% of the time; the stuck tracker is neutralised there, so stuck causes below come from the easy cohorts.
- Pooled-run SDs ignore slot clustering; ICC below shows it matters for early milestones.

## 1. Funnel (E60c, n=1186; N30 in brackets, n=239)

| milestone | % of spawned | % of previous | median min | SD min |
|---|---|---|---|---|
| wood | 94.9 [99.2] | 94.9 | 0.2 | 1.0 |
| stone pickaxe | 93.2 [98.3] | 98.1 | 2.0 | 1.4 |
| iron pickaxe | 86.4 [95.4] | 92.8 | 7.6 | 4.7 |
| depth Y<=-50 | 82.6 [89.5] | 95.6 | 10.8 | 6.6 |
| saw a diamond | 75.1 [78.2] | 90.9 | 17.2 | 10.7 |
| mined a diamond | 76.1 [77.8] | - | 17.3 | 10.3 |
| banked >=1 | 64.8 [59.0] | 85.2 | 23.5 | 10.4 |

Deposited count: mean 3.29, SD 4.40 (E60c); mean 1.35, SD 2.16 (N30).

Where the runs stop (E60c, highest milestone reached): none 60 (5.1%), wood 21, stone 80, iron 31, deep 73, seen 18, mined-not-banked 134, banked 769. Biggest single drops, in points of spawned runs: iron to deep 3.8, deep to seen 7.5, seen/mined to bank 11.3, spawn to iron 13.6 (spread over wood, stone, iron).

Ends: stuck 39.6%, timeout 45.4%, death 13.7%, lost 1.3% (E60c). In N30: timeout 96%, death 2%.

## 2. Where diamonds are lost

Diamond accounting, E60c: 4994 mined, 3906 banked (78%). Of the 1088 not banked: 602 lost on death (carried at the fatal call), 479 still carried at run end (timeout or stuck), rest unaccounted (rounding in end-of-run bookkeeping).

- 14.8% of runs that mined a diamond never bank one (134 of 903): stuck 66, deaths 31, timeout 35. N30c: 22% (11 of 49), all timeouts: the 30-min budget ends while the bot is still climbing. N30 all arms: 24%.
- Seen but never mined: 2.0% of runs that saw one (18 of 891). Not a real leak.
- Diamond-mine call success: 78.6% (4219 of 5368). Failures: reach_failed 848, ok_nogain 195, pickup_failed 66, attacked 26. Median 5 mine calls per successful run, 1.28 failed per run.
- Time: phase 6 (mined, not yet banked) costs 7.7 min per run (E60c) / 5.1 min (N30c), dominated by go_up 30%, shelter 26%, explore 24%. Phase 4 (deep, no diamond seen) costs 7.3 min / 4.8 min, 78 to 83% explore.

Mean minutes per phase (E60c): spawn to wood 1.0, to stone 1.8, to iron 6.6, to deep 3.0, deep search 7.3, seen to mined 1.6, mined to bank 7.7, after first bank 16.5. N30c total to first bank: median 19.2 min of 30.

## 3. Deaths and stuck causes

Deaths (E60c, 1055 events, 0.89 per run, 51.8% of runs die at least once): zombie 45.7%, unknown 16.0%, skeleton 15.5%, spider 7.0%, drowning 5.4% (+2.2% drowned), lava 1.7%, creeper 0.9%. By depth: surface (Y>60) 39.4%, Y 0..60 32.1%, deep (<-40) 15.5%. Skill active at death: flee 35.9%, shelter 33.4%, go_up 14.6%, dig_down 6.8%. 71.7% of first deaths occur after the iron pickaxe, median first death at minute 23. So deaths are mostly surface night mobs while the bot is travelling or returning, not mining deaths. N30 is the same shape (zombie 53%, surface or 0..60 band 86%, flee 47%).

Stuck (E60c, 470 runs, 39.6%): last failed call in the final 8 calls is go_up:not_reached 142 (30%), craft:no_tool 80 (17%), explore:hazard 63, explore:not_found 38, dig_down:blocked 18, deposit:no_chest 11. 27.9% have a no_tool failure (pickaxe wore out and cannot be recrafted). 64% end at Y>0. Highest milestone of stuck runs: 215 had already banked (stuck late), 66 mined but not banked, 43 reached nothing. In L90 (gifted pick), 69.7% of stuck runs show no_tool: pickaxe wear-out dominates when the pick is not rebuilt.

## 4. Sensitivity: run-to-run SD and sample size

Per-arm runs, unpaired, two-sided alpha 0.05, power 0.8. Count metric: n = 2(1.96+0.84)^2 CV^2 / rel^2. Binary: two-proportion test with p to p*(1+rel); where p*(1+rel)>1 the change is expressed as a drop of the failure rate (marked F). Time metrics: reached-only, mean shifted by 10% or 20%.

| metric (E60c) | mean / p | SD | n/arm +10% | n/arm +20% |
|---|---|---|---|---|
| deposited count (final) | 3.29 | 4.40 (CV 1.34) | 2808 | 702 |
| any deposit | 0.648 | 0.477 | 811 | 190 |
| reach wood | 0.949 | 0.219 | 28061 F | 6663 F |
| reach stone | 0.932 | 0.252 | 20418 F | 4853 F |
| reach iron | 0.864 | 0.343 | 176 | 2283 F |
| reach deep | 0.826 | 0.379 | 263 | 47 |
| reach seen | 0.751 | 0.432 | 463 | 99 |
| reach mined | 0.761 | 0.426 | 433 | 91 |
| minute of iron | 9.0 | 4.7 (CV 0.53) | 439 | 110 |
| minute of deep | 12.7 | 6.6 | 423 | 106 |
| minute of mined | 20.1 | 10.3 | 408 | 102 |
| minute of first bank | 28.5 | 10.4 (CV 0.36) | 209 | 53 |
| mined a diamond by min 30 | 0.637 | 0.481 | 854 | 202 |

N30 (current setup), same readout: deposited count mean 1.35, SD 2.16, 4003 / 1001 per arm; reach seen 375 / 76; minute of first bank (reached, 141 runs) mean 21.4, SD 3.6, CV 0.17, **46 / 12 per arm**; minute of mined 204 / 51; any deposit 1063 / 256. The L90 gifted regime is noisier on time (CV 0.58 for first bank, 521 / 131).

Reading:
- Final deposited count needs about 2800 to 4000 runs per arm for a 10% effect and 700 to 1000 for 20%: not detectable at the 24 to 60 runs we run per arm.
- The best stage metric is **time to first bank** (conditional on banking): 5 to 8 times fewer runs than final count at +10% (46 to 209 vs 2800 to 4000) and 13 to 20 times fewer at +20%. It is ceiling-free and sits on the loss path (go_up, shelter).
- Time to mined / seen is next (about 200 to 430 per arm at +10%): about 7 to 15 times cheaper than final count.
- Early reach rates (wood, stone, iron) are saturated at 93 to 99%: a 10% relative gain is impossible, and a 10% failure-rate cut needs 20000+ runs. Not usable as gates. Reach-deep, seen, mined are usable only for improvements of 10 to 20% relative (90 to 460 per arm).
- Caveat: the time metrics are conditional on reaching the milestone. An arm that changes the reach rate changes the selected population; report them together with the reach rate (or use a survival or censored comparison).
- The SD of time-to-bank in N30 (3.6) is small partly because the 30-min cut truncates the long tail; the metric is bounded by the budget, so it cannot detect speed-ups of the late tail.

## 5. Correlation of milestone time with final deposits

Spearman rho vs deposited count (reached runs only):

| milestone time | E60c | N30 (all arms) | N30c |
|---|---|---|---|
| wood | -0.19 | -0.14 | -0.33 |
| stone | -0.15 | -0.10 | -0.45 |
| iron | -0.26 | -0.32 | -0.48 |
| deep | -0.29 | -0.26 | -0.53 |
| seen | -0.29 | -0.51 | -0.76 |
| mined | -0.35 | -0.59 | -0.79 |
| first bank | -0.37 | -0.54 | -0.48 |

Reaching the milestone at all vs deposits (all runs): wood 0.27, stone 0.31, iron 0.46, deep 0.52, seen 0.63, mined 0.65 (E60c). Also: stuck vs dep -0.30, deaths vs dep -0.15, time spent in "deep, no diamond seen" -0.27 (N30: -0.46).

Later milestones predict the final count better, and in the 30-min regime the correlation is strong (-0.5 to -0.8): the earlier the first diamond, the more diamonds banked because there is more time to repeat the loop. Wood and stone times carry almost no signal (|rho|<=0.15 in the larger cohorts). Early-stage speed is a weak proxy; time to first diamond and first bank are the useful ones. N30c is n=60, so its larger values have wide intervals.

## 6. Does slot or seed explain variance (ICC)

One-way ICC(1) with slot-cluster bootstrap CI, repeated runs of the same slot (E60c: 364 slots with >=2 reps, 967 runs; N30: 60 slots, 4 reps each, 238 runs).

| metric | E60c | N30 (all arms) |
|---|---|---|
| deposited count | 0.19 (0.12 to 0.29) | 0.14 (0.03 to 0.26) |
| any deposit | 0.18 | 0.07 (-0.05 to 0.19) |
| reach wood | 0.71 | ~0 |
| reach stone | 0.71 | 0.22 |
| reach iron | 0.45 | 0.24 |
| reach deep | 0.37 | 0.08 |
| reach seen | 0.27 | 0.13 |
| reach mined | 0.27 | 0.10 |
| minute of iron | 0.11 | 0.27 |
| minute of mined | 0.00 | 0.13 |

- Final deposits: only 13 to 19% of variance is attributable to slot. The rest is within-slot randomness (mob encounters, ore luck in a random chunk part, bot timing), so slot pairing helps only modestly: the paired design reduces variance by about that fraction.
- Early reach (wood, stone, iron) in the easy cohort is strongly slot-driven (ICC 0.45 to 0.71): terrain (no trees nearby, water spawn) decides it. In N30 the placement prelude (clear stand, flat chest area) seems to wash this out (wood ICC about 0).
- Time to a milestone has near-zero slot effect, so those metrics get no help from pairing but also are not biased by slot draws.
- Same-commit ICC is based on only 12 slots in E60c (CI useless); E60 all arms gives 0.15 for deposits, 0.31 for any deposit, same picture.
- Implication: use a fixed slot set per comparison for the early reach rates, but do not expect pairing to rescue the final count.

## 7. Existing scenario and setup tooling

| tool | what it does | location |
|---|---|---|
| eval prelude `placeAtSlot` | tp to slot (x, y+2), find ground, tp to stand, wait onGround, then `gamemode survival`, `clear`, `effect clear`, `effect give instant_health/saturation`, clear the stand area, `spawnpoint`, `setblock chest`, wait for health/food 20, then `give` for the gift preset | `bot/eval.js:89` |
| gift presets | `give <bot> iron_pickaxe`, `armor`, `spare` (3 picks), `fortune2` (data-component syntax), `diamondpick`; `equipGift` wears armor | `bot/gift.js`, arm param `gift=` |
| arms | `parseArm`/`assignArms` set params and env switches per arm; `ARM` env also applies | `bot/eval.js` |
| server lifecycle | `restore()` copies `server/snapshots/diamonds-pristine` to the live world, `startServer`, `stop`; `snapshot()` rebuilds pristine; N instances on separate ports/dirs | `bot/server.js` |
| pregen | picks 600 slots on a 1024-block grid spiral, pre-generates chunks within radius 256, resumable via `logs/pregen-done.txt`; slots in `bot/slots.json` | `bot/pregen.js` |
| flat-world harness | `connect()` starts spectator Owner plus DiamondBot, `cmd` (serialised via chat feedback), `reset` (fill area dirt/grass/air, clear, heal, tp), `teleport`, `give`, `setblock`, `fill`, `blockName`, `count`; area x,z 200..231, floor y=-61 | `tests/harness.js` |
| live skill tests | `skills.test.js` (npm run test:live), `shaft.test.js` (30x30 stone block via two fills), `combat.test.js` (mob scenarios, 15 shelter scenarios), `phase0_gate.test.js`, `snapshot.test.js` (restore integrity, uses slot 100) | `tests/` |
| difficulty/time | `/difficulty`, `/gamerule spawn_mobs false`, `/gamerule advance_time false`, `/time set midnight` in the harness; eval sets `difficulty` per run | harness, `bot/eval.js` |

Known limits: the harness needs a separate flat-world dev server on 25565 and cannot run while an eval is running; flat world has no ores, caves or lava; eval always starts from an empty inventory at the surface of a real slot.

## 8. What "start from a saved state" would take

Goal: begin a run at a mid-funnel state (for example with iron pickaxe at Y=-55, or carrying 3 diamonds at depth) so a single stage can be measured with the sample sizes in section 4 without paying for the first 10 to 20 minutes.

Cheapest route, uses only commands already in use (about a day of work, no server changes):
1. After `placeAtSlot`, add a "state preset" like gift presets: `give` iron pickaxe, food, torches, optional `armor`; `tp` the bot to a deep point of the slot (`tp name x -55 z`); `effect give` resistance 5 s for the landing.
2. Problem: a fresh deep point is not guaranteed to be open air or safe. Options: `fill x-1 -55 z-1 x+1 -52 z+1 air` to carve a 3x4 pocket (like `clearStandCommand`) plus a floor `setblock`; it works anywhere in a loaded chunk, and the pocket is the only cave the bot knows.
3. The bot's internal state (home, chest location, tech tracker, planner memory) is built from `agent.runObjective({ home, params })`. A mid-run start needs a `params` field (for example `startPhase`) so the planner skips craft/smelt goals once the inventory already holds the tools. Check how the planner derives goals from inventory first (it probably does already, since gift=base starts with an iron pick). The gift ablation (L90) proves "start with iron pick" works unchanged.
4. Keep the home chest at the surface for banking: then the return trip is real, which is the stage where diamonds are lost. Deposits measure mined to banked directly.

Heavier route, exact saved states: snapshot the world after the bot has reached a state, then restore. `snapshot()`/`restore()` handle world files only. A bot's inventory and position live in `playerdata/<uuid>.dat` inside the world folder, so a snapshot taken with the bot connected and saved (`save-all flush`) captures them. Offline-mode bots get a fixed uuid per username, so restoring the world and logging in as the same name resumes the saved inventory and position. Cost: one 1 GB-class snapshot per state (see `pristineSize`), one world directory per instance (already how instances work), `Bot<i>` name to state mapping, and the planner memory is still lost (home is re-set by `spawnpoint`/chest placement). This is a larger change and its repeatability needs a test like `snapshot.test.js`.

Recommendation: ship the command-based state preset first (steps 1 to 4) with two states: (A) "equipped at depth" (iron pickaxe, Y about -55, within 30 blocks of a known diamond seam if the slot has one) to measure search and mining; (B) "carrying 3 diamonds at depth" to measure return and banking, which is where 22% of mined diamonds die. State B isolates the biggest measured leak and its time-to-bank metric needs only about 50 to 200 runs per arm.

Unknowns I could not verify without running a server: whether the planner reacts correctly to a mid-depth start with a home 55 blocks above, and the failure rate of carving a pocket in solid stone next to water or lava.
