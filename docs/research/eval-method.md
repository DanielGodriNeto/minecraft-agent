# Faster, lower-noise A/B evaluation for the Minecraft diamond bot

Date: 2026-10-20. Tags: [verified/URL] = read in a source this session; [derived] = my arithmetic from standard formulas (re-check in R/Python before relying); [unverified] = plausible, not confirmed.

## 0. Bottom line
Compute is the bottleneck (about 36 runs/h at 3 instances x 12 bots, so 72 pairs = 144 runs = about 4 h). Three levers matter: (a) use more information per run (diamond counts, time-to-first-bank), (b) use each run for several switches at once (fractional factorial), (c) stop early when the answer is clear. Speeding up the game clock is the weakest lever because Mineflayer is wall-clock bound.

## 1. Variance reduction

**Why 72 pairs cannot see 5-10 points [derived].** For paired binary data only discordant pairs carry information (McNemar conditions on them) [verified: https://rdrr.io/cran/exact2x2/man/mcnemarExactDP.html]. Let d = P(discordant), delta = p_treat - p_ctrl.
Approx power (two-sided alpha .05): Z = (delta*sqrt(n) - 1.96*sqrt(d)) / sqrt(d - delta^2).

**Worked example, n = 72 pairs, baseline 70%, treatment 78% (delta .08) [derived]:**
| concordance | d | power | pairs for 80% power |
|---|---|---|---|
| arms independent (no slot effect) | .388 | about 19% | about 475 |
| moderate slot correlation | .25 | about 27% | about 305 |
| strong slot correlation | .15 | about 42% | about 180 |
For delta .05 multiply the 80% pair counts by about 2.5. Your own "25 points" figure is consistent with a high-d regime (d about .45 gives about 90% power at delta .25 and 72 pairs). Practical point: 72 pairs gives roughly 80% power only for about 15+ points. Exact tests are slightly less powerful than these normal approximations.
**Do first (free):** from the 19 finished experiments, compute observed d and the b:c split. That tells you which row above you are in. [not done]

**Cheaper levers, ranked:**
1. **Higher-information endpoints.** Dichotomising a continuous outcome throws away information (rule of thumb: about 35% efficiency loss for a normal outcome split at the median) [unverified, Cohen 1983 folklore]. Use per-pair differences in diamonds banked (Wilcoxon signed-rank or paired permutation test), and an ordinal score (0 no bank / 1 diamond found, not banked / 2 banked 1 / 3 banked 2+ ...). Deaths/h: Poisson or negative-binomial regression with log(hours alive) offset and slot fixed effect, or conditional binomial test on paired counts.
2. **Time-to-first-bank with censoring at 60 min.** Stratified (by slot) log-rank or Cox model, HR as effect. Schoenfeld: events = 4(1.96+.84)^2 / (ln HR)^2 [derived, textbook]. For HR 1.3 (about 70% -> 79% banked) that is about 460 events, about 305 runs per arm. Unpaired binary at 70 vs 78 needs about 467 per arm, so about 35% fewer runs, before slot stratification helps further. Also use milestone times (first iron pick, reach y<16, first diamond seen) as secondary endpoints; they are less sparse than banking.
3. **CUPED / covariate adjustment** [verified: https://exp-platform.com/cuped/ ; https://docs.statsig.com/stats-engine/variance_reduction]. Variance shrinks by factor (1 - rho^2) where rho = correlation of covariate with outcome; covariate must be pre-treatment/unaffected by treatment; categorical covariate CUPED = stratification (same Deng et al. paper). Here: covariate = per-slot control result averaged over K replicate control runs (and slot features: ore count within radius, biome, spawn-to-lava distance). Caveat [derived]: a paired difference already removes the shared slot effect, so extra gain comes only from what the slot predicts about the size of the treatment effect, which is likely small. Realistic rho^2 for slot covariates is probably 5-15% [unverified]. Measure rho on existing data before investing.
4. **Replicates.** The bigger noise source is within-slot randomness (mob spawns, bot RNG), not the slot. Running the control arm 3x per slot once and reusing it as a fixed reference for every later experiment halves marginal compute (only treatment is run) and turns each slot's control rate into a good covariate. Risk: drift (code, server settings, machine load, difficulty). Mitigation: re-run 10% of slots as control each round and check against the pooled value; never mix across difficulty/server-config changes.
5. **Exact paired test.** Use exact McNemar (binomial on b vs c) or mid-p; not chi-square at these counts. Report effect with a CI (Newcombe/Wilson paired) rather than only p; a CI of [-3,+15] says "inconclusive", not "no effect". Most of your 15 "rejected" experiments should be re-labelled inconclusive.

## 2. Sequential testing and bandits
- **Group sequential on discordant pairs.** Under H0, b|d ~ Binomial(d, .5), so the problem reduces to a sign test; use Lan-DeMets O'Brien-Fleming spending with 3-4 looks (e.g. at 48/96/144 pairs). Typical savings 20-30% expected sample size at same power [unverified, standard group-sequential rule of thumb].
- **SPRT on discordant pairs** [derived]. Take H0: b share .5, H1: b share .66 (delta .08 at d .25), alpha .05, beta .2. Boundaries: reject at LLR 2.77, accept-null at -1.56; per discordant pair LLR +.278 (b) or -.386 (c). Expected discordant pairs to decision: about 37 under H1 (about 146 pairs at d .25), about 29 under H0 (about 115 pairs), versus 305 fixed. Cost: only tuned to one alternative; a true +4 effect drags on, so add a truncation at about 200 pairs. A pure mSPRT / always-valid framework is the safer generic version [verified: https://arxiv.org/pdf/1512.04922]; applying it to discordant-pair counts is my suggestion, no published validation found [unverified].
- Never peek with a fixed-horizon test; "stop when p<.05" inflates false positives.
- **Bandits (Thompson/successive halving)** help allocate runs among many switch settings during screening, not to prove a win; adaptive allocation biases effect estimates. Use for screening only, then confirm on fresh slots. Held-out gate slots 0-99 stay single-use.
- Winner's curse: effects picked from screening are inflated; plan the confirm run for about 1.5x the estimated sample.

## 3. Multiple comparisons and factorial designs
- Confirmatory family (the 1-3 switches you intend to ship): Holm (uniformly more powerful than Bonferroni, no independence assumption). Screening family: BH at FDR 10-20% [textbook, standard; not URL-checked].
- **Fractional factorial** [derived]: with k two-level switches, a 2^(k-p) design lets every run inform every main effect. 4 switches in a 2^(4-1) (8 configs, resolution IV: main effects clean of 2-factor interactions) give each main effect the precision of an N/2-vs-N/2 comparison using all N runs, about k-fold fewer runs than k separate A/Bs. Block by slot: give each slot one run per config (or a half-fraction of configs per slot, confounded with slot blocks). Analysis: logistic (or ordinal / Cox) regression with slot fixed effect and main-effect terms; test each coefficient, Holm across them. Interactions: if resolution III used, an interaction can masquerade as a main effect; keep switch count to 4-5, confirm winners with a plain A/B on new slots.
- Note existing code convention (one change per commit, param/env switch) already supports this: switches just need to be combinable via env and logged per run.

## 4. Faster than real time
| Option | Status | Verdict |
|---|---|---|
| Carpet `/tick warp [ticks] [cmd]`, `/tick rate` | [verified: https://github.com/gnembon/fabric-carpet/wiki/Commands] runs "as fast as it can"; Carpet is Fabric-only [verified: Modrinth listing via search, secondary] | You run Paper; switching to Fabric changes server behaviour and the validated baselines. Not recommended |
| Vanilla `/tick rate/sprint/freeze/step` (1.20.3+) | exists in vanilla TickCommand [verified: https://mappings.dev/1.21.4/net/minecraft/server/commands/TickCommand.html]; Paper exposure [unverified] | Possible on Paper, but see Mineflayer below |
| Mineflayer | physics driven by `setInterval(doPhysics, 50)` with a wall-clock accumulator, max 4 catch-up ticks, extra dropped [verified: https://raw.githubusercontent.com/PrismarineJS/mineflayer/master/lib/plugins/physics.js] | The bot cannot act faster than 20 ticks per wall-second. If the server runs at 2x, the bot lives in slow motion relative to the world (mobs, day cycle, lava flow, drowning at 2x), so results are not comparable to 1x |
| Vanilla client physics vs tick rate | Mojang report says client physics assumes <=20 TPS [verified: https://bugs.mojang.com/browse/MC-273725 ; marked invalid, so treat as symptom] | Same conclusion |
Making it work needs a patched Mineflayer loop that steps physics once per server tick (lockstep), plus replacing wall-clock `setTimeout/setInterval` in bot/skills.js:159, bot/eval.js:186, bot/worker.js:45 with a game-tick clock. And CPU: 3 instances x 12 bots on one box probably has little headroom, so realistic gain maybe 1.3-2x [unverified]. Validate by running the control at 1x and Nx on 48+ slots and demanding equal diamond rate. Feasibility low.
- **Checkpoint scenarios (better idea):** save world + inventory at a milestone (e.g. iron pickaxe, at y=16) and evaluate only the deep-mining/banking phase, 20-25 min instead of 60. Removes upstream noise as well as time. Only valid for switches that affect that phase; keep full 60-min runs for confirmation.
- **Unit arenas** (flat-world skill tests, existing `npm run test:live`): good for regression and for stuck/pickaxe-wear style failures; not a proxy for diamond yield.
- **Replaying logged states:** open-loop, so counterfactual actions are not simulated. Use only to unit-test pure decision functions (target choice, path cost) against logged states; never to estimate yield [derived reasoning].
- Cheap throughput: reduce memory-guard losses (they waste whole runs); count losses as missing at random only if unrelated to arm; log and analyse them.

## 5. Recommended protocol
1. Pre-register per experiment: primary endpoint (banked >=1, paired, exact McNemar), key secondary (diamonds banked, time-to-first-bank via stratified Cox), minimum effect of interest (e.g. +8 points), stopping rule.
2. Re-analyse the 19 old experiments with exact McNemar + CI + diamonds Wilcoxon + stratified log-rank. Compute d and rho. Expect several "inconclusive" to be actually promising.
3. Build a pooled control: 3 replicates x slots 100-199 once; keep 10% re-control per round.
4. Screening round: 2^(4-1) fractional factorial over 4 switches, 100 slots x 8 configs = 800 runs (about 22 h at 36/h; about 11 h if you also drop to checkpoint scenarios) [derived]; regression with slot fixed effects; BH FDR 15%.
5. Confirm top 1-2 as plain paired A/B on fresh slots with SPRT / group-sequential (looks at 48/96/144 pairs, truncate at 200), Holm over the confirmed family.
6. Gate on slots 0-99 once for the final bundle only.
7. Defer tick-speedup; revisit only after a spike (patch physics loop, 1x vs Nx control equivalence).

## Not verified
Paper `/tick` availability; exact CPU headroom; actual rho and d for your data; group-sequential savings figures; the 35% dichotomisation loss; all [derived] numbers were hand-computed (no code run), re-check with R `exact2x2`/`gsDesign` or Python statsmodels.
