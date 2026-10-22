# Night plan v2: faster, sharper tests (written 2026-10-21)

## Why change the method
Whole-run A/B (30-60 min, 12 bots, 24-60 pairs) only sees effects above ~25 points, and every switch tried so far (NIGHTDEEP, NOTOOLFIX, FIGHTFIX, earlier SPAREPICK, VEINSCAN, SPAWNWALK, ...) came out "no effect". Two honest readings: the tweaks do nothing, or they touch a stage that is a small slice of a noisy run, so the test cannot see them. We cannot tell which, so stop judging a part with the whole run. Sources: `docs/research/fast_eval_methods.md`, `docs/research/mining_strategy_hypotheses.md`, `docs/research/funnel_analysis.md` (written by a funnel-analysis agent; it may be missing: rerun that analysis first if so).

## Funnel result (arrived after the plan; `docs/research/funnel_analysis.md`, 3323 runs)
- Funnel (easy 60-min cohort): wood 95%, stone 93%, iron 86%, deep 83%, saw diamond 75%, mined 76%, banked 65%. The biggest leak is AFTER mining: only 78% of mined diamonds get banked, 15% of runs that mined never bank (602 diamonds lost on death, 479 still carried at the end). Deaths are mostly zombies at the surface during flee/shelter; stuck is mostly `go_up:not_reached` and `craft:no_tool`.
- Final deposits need ~2800-4000 runs/arm for +10% (700-1000 for +20%); time-to-first-bank needs 46-209/arm for +10%, time-to-mined ~200-410. Wood/stone/iron reach rates are 93-99% so useless as metrics. Later milestones correlate better with final deposits (mined time rho -0.35 old, -0.59 current).
- Slot explains 13-19% of final-deposit variance but ~0 of time-to-milestone, so time metrics need no slot covariate.
- Consequence: **build scenario S4 first** (state B: carrying 3 diamonds at depth, metric time-to-bank and bank rate), then S1. Put the banking/return logic and the surface zombie flee/shelter path ahead of mining-efficiency ideas. Report time metrics together with the reach rate.

## Core idea: test the stage, with ground truth
Start the bot in the middle of the game (saved state), run 3-8 min, measure one sub-skill with a metric that has ground truth from the world files:
- **S1 Depth mining (main):** `/tp` to Y -58 at a spot, `/give` iron pickaxe + food + torches. Before the run, count the diamonds reachable in a fixed box around the spot (scan the world with a server-side script; this is the oracle). Metric: diamonds mined / diamonds available, plus time to first diamond. Normalising by availability removes most slot-to-slot luck (this is the CUPED covariate).
- **S2 Descent:** surface spawn with iron pickaxe -> reach Y -55. Metric: seconds, deaths, items lost.
- **S3 Pickaxe endurance:** N iron picks given, mine until out. Metric: blocks mined per pick, stuck rate (where NOTOOLFIX/SPAREPICK live, invisible at 30 min).
- **S4 Bank trip:** teleport to depth with a full inventory, measure time and safe arrival at the bank chest.
- **S5 Hazard:** place lava/water/gravel patterns with `/setblock`, measure death/escape rate (HAZARDGRACE, DROWNCAP).
Each scenario runs 12 bots x 5 servers = 60 runs per ~5 min, so a 4-arm comparison with 15 paired runs per arm takes about one 10-min slot instead of ~1 h per 12 pairs.

## Layers (cheapest first)
0. **Offline simulator (no server, no bots):** voxel model with the real diamond generation (read `ore_diamond*.json` from the server jar) and a model of tunnel layout + vision radius. Thousands of runs per second. Answers H1 (Y level), H3 (tunnel spacing), H10 (1x2 tunnels) before any live test. Validate against known live results (71% banked gate, ~1.75 diamonds per 30 min).
1. **Decision-diff replay:** feed logged states (trace logs) to the old and new planner and count how often the decision differs. A tweak that changes <2% of decisions cannot show up live: drop or redesign it.
2. **Scenario tests S1-S5**, with successive halving: all candidates on a short scenario, keep the top half, repeat with more runs.
3. **Confirmation:** only winners get a 60-min full-run A/B on untouched slots (>= 400), with a sequential test (mSPRT) so a clear win/loss stops early.
4. **Statistics:** paired, counts and time-to-event (not "banked yes/no"), regression-adjusted with the oracle covariate, Holm across the night's arms. A winner must win on two independent slot sets.

## Hypotheses (why each test)
| id | claim | evidence | first test |
|---|---|---|---|
| H1 | mining floor at Y -58/-59 beats -54 | diamond peak at -58/-59 (wiki Diamond_Ore) | simulator, then S1 with branchY -59 vs -54 |
| H2 | solid-rock tunnels reveal buried ore that caves hide (air-exposure skip 50/70/100%) | wiki Diamond_Ore | simulator |
| H3 | tunnel spacing 3 vs 2 vs 5-6 (`spacing` already in params) | wiki Tutorials/Mining | simulator, then S1 spacing arms |
| H5/H6 | spare iron picks / pick timing | durability 250; stuck is mostly last-pick wear-out | S3 |
| H7 | return on pick durability or inventory value, not fixed time | funnel + S4 | S4 + replay |
| H8/H9 | lava check before digging at Y<=-54; staircase descent | lava common near -54/-55 | S5, S2 |
| H4 | sight-line ore search | may break the project's perception rule: read `docs/BOT_BEHAVIOR.md` first | skip unless allowed |

Switches already rejected are listed in `docs/BOT_BEHAVIOR.md`: do not rerun them in a new guise without a new reason.

## Build order
1. Done: funnel analysis (see above). Start from state preset B (`give` + `tp`, carrying diamonds at depth) with time-to-bank.
2. Oracle scan script: for a slot, list diamond positions near a `/tp` point (read chunk data from the world files, or `/execute if block` probes through the console). Test on 3 slots.
3. `bot/scenario.js` (or an `eval.js` mode `SCENARIO=s1`): builds the saved state with `/tp /give /effect /setblock`, runs the existing planner for T minutes, writes one JSON row per run with the oracle fields. Unit test for the state builder; `npm test` stays green.
4. `analysis/measure/scenario_arms.js`: paired comparison on the normalised metric, mSPRT, successive-halving report.
5. Offline simulator in `analysis/sim/`.
6. Nightly runner `scripts/night.sh`: queue of scenario experiments from `docs/night-queue.md`, logs in `logs/night/`, morning summary in `docs/night-log.md`.
7. Perf knobs found earlier: 5 instances, `MC_HEAP_GB=2`, view 4, `MAX_INSTANCES=8` (6 hits the memory guard). Use for scenarios only; full-run confirmations stay at view 6, heap 3.

## Guardrails
- No pushes, no branches; local Conventional Commits, no AI attribution; scan diffs for secrets before each commit.
- Slots: 0-99 never; scenarios use 100-199 (dev); confirmations use fresh 200-599 slots, never reused for the same decision. Slots 388-411 are free.
- Defaults change only with the user's yes; new behaviour goes behind an env switch, default off.
- Do not edit `bot/` while an eval runs. After server runs: `git checkout -- server/diamonds.properties server/server.properties server/ops.json`.
- Memory guard: keep >= 2.5 GB free; at most 5 instances at heap 2 GB on this 32 GB box.
- Anti self-deception: for every claimed win record what the control did, the CI and the second slot set; report nulls too.

## Overnight schedule
Hourly cron tick reading `docs/night-queue.md`: check the running eval, analyse finished arms, queue the next experiment (scenario first; confirmation only for winners), commit. Morning report: scenario results with CIs, what was confirmed, what was dropped and why, throughput (runs/hour per method vs the old 12 pairs/hour), commits.

## Open decisions for the user
- Is H4 (scan for ore through exposed faces) allowed by the project's perception rules?
- OK to use view 4 / heap 2 as the default for scenario runs only?
