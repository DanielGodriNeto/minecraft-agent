# Faster, more powerful evaluation of bot changes

Date: 2026-10-21. Research only; nothing in the bot was changed.
Project facts used (from docs/BOT_BEHAVIOR.md): slots are pre-generated land seeds, per-slot RNG is deterministic (`jitterParams(mulberry32(slot.id))`), so arms are already paired on slot (this is already common-random-numbers at the world level). Outcome today is mostly binary "banked" plus diamond count, 60-min runs. Trace JSONL (`logs/trace-*.jsonl`, `logs/skills-*.jsonl`) and `logs/eval.jsonl` already exist (about 1200 files in docs/project-map alone, 26k skill calls logged).

Legend for evidence: [V] verified in a primary or near-primary source I read; [S] secondary/vendor source; [NV] not verified, my inference.

## Ranked techniques

### 1. Scenario (checkpoint) tests for one sub-skill, 3-8 min each
- What: start the bot from a saved state instead of the whole run. Example scenarios: (a) "branch mine": iron pickaxe + food at y=-58 in slot X, measure diamonds found and blocks mined in 5 min; (b) "descend": surface to y<-50 with a stone pickaxe, measure time-to-depth; (c) "bank": 3 diamonds in inventory 60 blocks from chest, measure success and time; (d) "stuck recovery": drop bot in a sealed shaft with worn pickaxe.
- Why: a 60-min run becomes 3-8 min (about 10x more runs per hour on the same 12 bots x N servers), and a change to the stage under test is not diluted by variance from all other stages. Your own finding that most tweaks are "no effect" is expected when a tweak touches a stage that decides only a fraction of runs.
- How: `/tp <bot> x y z`, `/give <bot> iron_pickaxe 1`, `/give <bot> bread 16`, `/fill` to carve a start shaft or seal a room, `/setblock` to place a chest, `/gamemode survival`, `/gamerule doMobSpawning false` or `/difficulty peaceful` for pure-mining scenarios (kills one noise source; keep a hostile variant for the death-related tweaks). Reuse the existing `equipGift`/gift mechanism in eval.js for the inventory. Put the scenario name and start pose in the slot spec so it stays paired. Use `/execute in minecraft:overworld run tp` only if multi-world.
- Cost: low-medium, 1-2 days (a `scenario` field in slots.json plus a runner mode in eval.js). Risk: scenario start state is unrepresentative of the real state at that moment (distribution shift); mitigate by sampling start states from real trace logs (pose/inventory at the moment the planner entered the stage). Reversible: yes, additive.
- Sources: Voyager and MineRL both evaluate through tech-tree milestones rather than only the final diamond [V: https://arxiv.org/pdf/2305.16291, https://arxiv.org/pdf/1904.10079 (ObtainDiamond with milestone rewards)]. No source found for a standardized "saved-state" Minecraft benchmark; the scenario design is my adaptation [NV].

### 2. Use a richer metric: counts and time-to-event, not "banked yes/no"
- What: analyze diamonds banked per run as a count (Poisson/negative-binomial or rank test) and time-to-first-diamond / time-to-bank as a censored survival outcome (log-rank or Cox with slot as stratum). Binary banked at 60 min throws away most information.
- Why: for a 25-point detectability limit on a binary outcome, the same runs analyzed as count/time typically give a tighter effect interval [NV, depends on your data; check with a power simulation on logs/eval.jsonl before trusting]. Time-to-event also lets a run censor early.
- How: no game change; log timestamps (first diamond seen, first diamond mined, first bank) in metrics.js. Analysis in a small script: paired Wilcoxon on per-slot differences plus a stratified Cox model.
- Cost: low. Risk: low; wrong model choice (use paired permutation test over slots as the model-free fallback). Reversible: yes.
- Sources: power in few-run RL evaluation: https://arxiv.org/pdf/1806.08295 [S, tutorial]. I found nothing specific on Poisson regression adjustment in simulation A/B [NV].

### 3. Regression adjustment / CUPED with pre-run slot covariates
- What: subtract the part of the outcome predictable from things known before the run. Y_adj = Y - theta (X - mean X), theta = Cov(Y,X)/Var(X); variance falls by Corr(Y,X)^2, and it is equivalent to ANCOVA [S: https://metricgate.com/calculator/cuped-analysis, https://www.optimizely.com/optimization-glossary/what-is-cuped; original is Deng et al. 2013, not read].
- Why: slot difficulty is the big nuisance. Good covariates: (a) count of diamond ore blocks (and exposed-to-air ore) within N blocks of the spawn column, computed offline from the world files/chunk data; (b) the slot's jittered params (branchY etc.); (c) control-arm result for that slot from earlier batches (the true CUPED pre-period: you already have many baseline runs on slots 200-599). Even a paired design leaves variance from arm-by-slot interaction; the covariate soaks up the slot main effect for unpaired batches and extra variance in paired ones.
- How: offline script reading region files (prismarine-provider-anvil / `minecraft-data` + `prismarine-chunk`) to count `diamond_ore` and `deepslate_diamond_ore` per slot; store in slots.json; fit OLS `Y ~ arm + covariates`, report arm coefficient with robust SE. Reuse the control arm's past results as covariate for every future experiment (no new runs).
- Cost: medium (1 day for ore counting). Risk: covariate must be measured before treatment and unaffected by it (ore counts are; a covariate from the same run is not). Gain depends on correlation, which you can measure on existing data first [NV]. Reversible: yes (analysis only).
- Sources: https://arxiv.org/html/2509.13944v2 (control variates and regression adjustment, [S]).

### 4. Paired sequential testing with early stopping (mSPRT / confidence sequences)
- What: monitor the paired per-slot difference as runs finish and stop as soon as an always-valid confidence sequence excludes zero (win), or excludes a meaningful effect (futility). Peeking with ordinary p-values is invalid; mSPRT p-values stay valid under continuous monitoring [V: https://arxiv.org/pdf/1512.04922, Johari, Pekelis, Walsh].
- Why: clear losers and big winners stop at 12-20 pairs instead of 48; only ambiguous tweaks spend the full budget. Cost of validity is wider intervals than fixed-horizon [V, same paper], so the gain is in expected sample size, not worst case. Secondary comparison of power: https://blog.analytics-toolkit.com/?p=1524 [S, not read in detail].
- How: batch results arrive per server-round (12 pairs per round); after each round compute the mSPRT on paired differences (normal approximation needs a variance estimate; with small n, prefer a permutation-based or t-based confidence sequence). Choose the mixing variance tau from the effect you care about (for example 10 points). Pre-register stop rules in a file before each A/B.
- Cost: low-medium. Risk: normal approximation on small, skewed paired differences; formulas in calculators disagree with each other so implement from the paper and unit test by simulating null A/A runs (verify false-positive rate below alpha). Reversible: yes.

### 5. Screening with successive halving across many tweaks
- What: run all candidate tweaks as cheap scenario tests (technique 1) at small budget, keep the top fraction, rerun survivors with more slots, and only the final 1-2 get the 60-min end-to-end run. Hyperband hedges against misleading early rankings by running several brackets [S: https://metricgate.com/docs/hyperband-multi-armed-bandit/, https://mlr3hyperband.mlr-org.com/reference/mlr_optimizers_successive_halving.html].
- Why: one expensive full test per promising candidate rather than per idea. Control arm shared across all candidates (Dunnett-style comparison to a common control) so you do not pay a control arm per tweak. For several arms against one control, use a multiple-comparison correction; CRN complicates exact inference [S: https://pubsonline.informs.org/doi/fpi/10.1287/mnsc.39.8.989].
- How: `ARMS="a=1;b=1;c=1"` style multi-arm in eval.js already exists for two arms; extend to k arms and a shared control, allocate arms across the 12 bots by slot-blocked randomization. Keep rejection thresholds conservative because low-fidelity rankings can mislead [S].
- Cost: medium. Risk: scenario-vs-full-run mismatch makes the screen drop true winners; mitigate with technique 6. Reversible: yes.

### 6. Validate proxies against your own history, then use them
- What: candidate proxies: time-to-depth (y below -50), blocks mined per diamond seen, diamonds seen per 1000 blocks traveled below y=-50, ore-exposed-per-block-mined, stuck-free minutes, tunnel meters per minute. Validate on existing data: for each proxy compute per-run correlation with final diamonds, and, more important, whether the proxy's treatment effect agrees in sign with the final-metric effect across your past A/Bs (hazardGrace adopted, earlySeal, branchY, pickaxe-first rejected: you have a handful of labeled outcomes).
- Why: the surrogate-index literature shows short-term proxies can agree with long-term decisions in about 95% of cases when built from lagged versions of the outcome, but 79%/65% precision/recall for launch decisions at Netflix [V: https://arxiv.org/pdf/2311.11922]; a proxy is only valid if it captures the whole treatment effect, so a tweak that helps only via deaths or stuck can fool a depth proxy. Use proxies to screen (technique 5), never to adopt.
- How: derive from trace-*.jsonl and skills-*.jsonl (already logged: position, y, diamonds, stuck counters). One script, no game changes.
- Cost: low. Risk: with about 5-10 labeled past A/Bs the validation itself is weak [NV]. Reversible: yes.

### 7. Offline replay of planner decisions (counterfactual) for pure-logic changes
- What: for tweaks that only change planner choice (nextAction, gating conditions, thresholds), replay logged states from trace files through old and new `nextAction` and measure how often decisions differ and in which states. Only differing states need a live test. This is "decision diffing", not true off-policy value estimation; real OPE (importance sampling/doubly robust) needs logged action probabilities and a stochastic policy, which this planner is not, so effect size cannot be estimated this way [NV].
- Why: zero game time for tweaks that change behavior in a tiny fraction of states (probably why many came out "no effect": if the diff rate is 1%, the effect is unmeasurable and you can know that in a minute). That also tells you how many runs a live test needs.
- How: pure function `nextAction(state)` called on states reconstructed from trace lines (traceLine already holds position, health, food, pickaxe tiers, counters, last failure; extend with missing fields). Run old and new, tabulate disagreements.
- Cost: low-medium. Risk: traces miss state used by the planner; reconstructing may be partial. Reversible: yes.

### 8. Fast-forward the server (test first, expect limited benefit)
- Facts [V: https://minecraft.wiki/w/Commands/tick]: `/tick rate` accepts 1.0-10000.0 (default 20); `/tick sprint <time>` runs ticks as fast as possible and restores the previous state at the end, with `t`, `s`, `d` units; `/tick freeze`/`step` exist; added in 1.20.3. The page says tick rates above default do not affect players, and it does not say how sprint affects connected players or whether the server accepts connections during a sprint. A Mojang report (MC-277631) describes sprint re-freeze problems in 1.21.1 [S: https://bugs-legacy.mojang.com/browse/MC-277631].
- Why it may not help: Mineflayer bots run client-side physics on a real-time timer and send movement packets at their own pace [NV: I could not confirm Mineflayer's loop details; check `lib/plugins/physics.js`]. Speeding the server does not speed the bot's own physics, pathfinding or digging animation timing. Digging time is server-validated in ticks, so a faster server could make break-block timing mismatch with the bot's wait [NV].
- Cheap experiment (1 hour): on a single test server, `/tick rate 40`, run a scenario test, compare wall time, and compare outcomes against rate 20 on the same slots. If outcome distribution is equal and wall time halves, adopt per scenario. Use `/tick query` to read ms-per-tick; the 5-server box is probably CPU-bound at 20 TPS already, so there may be no headroom [NV].
- Other server-side noise cuts: `/gamerule doDaylightCycle false` plus `/time set day` (removes night as a variable if the bot sleeps/avoids night), `doWeatherCycle false`, `doMobSpawning false` for mining-only scenarios, `randomTickSpeed 0` (saves CPU, no effect on mining). Pre-generate and keep chunks loaded (already done with slots).
- Cost: low to test. Risk: medium (silent behavior change through tick/packet timing); validate by A/A against rate 20 before any A/B. Reversible: yes.

## Recommended order
1. Do 2 + 3 (analysis only, no game change) on existing logs to quantify how much variance drops and re-compute power for past A/Bs.
2. Build 1 (scenarios) for the mining stage and the stuck recovery stage; add 4 (sequential stop) on top.
3. Run 7 on every new tweak before any live run.
4. Try 8 as a one-hour experiment; keep only if A/A matches.
5. 5 and 6 once there are 5+ scenarios.

## Not verified / caveats
- No source gives a Minecraft saved-state benchmark; scenario method is my adaptation.
- Variance reduction numbers in vendor pages (30-70%) come from web A/B, not simulations; measure on your data.
- Pairing benefit depends on seed-level correlation of outcomes; a preprint (single author) claims large gains in multi-agent simulations [S: https://arxiv.org/pdf/2512.24145]. Counter-risk: if the intervention changes the execution path, shared random streams diverge and pairing weakens [S: https://arxiv.org/pdf/2603.11084]. Your slot-seeded jitter is stateless per slot so it is safe; any RNG drawn mid-run with a shared stream is not.
- Hyperband/successive-halving noise guarantees not read at source.
- Mineflayer physics loop and Paper behavior under `/tick sprint` with connected bots: not verified.
