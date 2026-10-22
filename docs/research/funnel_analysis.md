# Funnel analysis (step 1 of NIGHT_PLAN; written 2026-10-21 from `analysis/measure/funnel_stats.out.txt`)

Data: 3323 logged runs. Cohorts: E60c easy/60 min/control n=1186; N30c normal/30 min/control n=60 (the current A/B setup); N30 all arms n=239.

## Where diamonds are lost (E60c, % of spawned)
wood 95 -> stone 93 -> iron 86 -> deep (y<=-50) 83 -> seen 75 -> mined 76 -> banked 65.
- Early game (wood..iron) loses 14 points but is not what we tune; it costs median ~8 min before depth.
- Deep without seeing a diamond: 7 min mean per run, 78% of it `explore`. Seen->mined is 98%: once a diamond is seen it is almost always mined.
- Mined -> banked loses 14.8% of runs that mined (E60c). End reasons of those: stuck 66, death 31, timeout 35. At 30 min normal (N30c) it is 22% (11/49), all timeouts: the bot is still carrying diamonds when time ends.
- After first bank the bot spends 16.5 min (explore 46%, dig_down 23%): this is the "second trip" stage and the main place a 60-min run can still gain.

## Endings (E60c)
timeout 45%, stuck 40%, death 14%. Stuck runs end at median minute 33, 64% at y>0, 28% with a `craft:no_tool` failure in the last 8 calls (pickaxe gone), top last failure `go_up:not_reached`. Deaths: zombie 46%, skeleton 16%, spider 7%, drowning 8%, lava 2%; 71% of first deaths come after the iron pick; 39% at the surface.

## What this means for testing
1. Stage metrics are far more sensitive than final deposits. n per arm for 20% effect (unpaired): deposits 702, any-deposit 190, reach-seen 99, time-to-bank 53. Time-to-event metrics need 4-10x fewer runs than counts.
2. Slot explains a modest share of final deposits (ICC 0.19, CI 0.12-0.29); reach-wood/stone 0.71, iron 0.45, deep 0.37, seen 0.27. Slot-level covariates (diamonds available near the dive spot) are plausible but not proven strong: measure the correlation in the first scenario batch before relying on CUPED.
3. Stages worth scenario tests, in order of diamonds at stake: S1 depth mining (7 min dead time + second trip), S3 pick endurance (stuck 40%, 28% no_tool), S4 bank trip (15-22% mined-not-banked), S2 descent, S5 hazards (deaths 14%, mostly surface/mob, not lava).
4. Hazard note: lava is only 2% of deaths; zombies/skeletons dominate. S5 should be mob-heavy, not lava-only.
5. Same-commit ICC (n=12 slots) is too small to use (CI -0.2 to 0.8).

## Caveats
Easy-difficulty history differs from the current normal setup; only N30c (n=60) matches it. All numbers are descriptive, not causal.
