# Overnight improvement loop (user-approved 2026-10-21, runs 24 h)

An hourly cron tick reads this file. Hard stop: **2026-10-22 11:45** (check `date`); after it, delete the cron (CronList/CronDelete), write a final summary at the top of `docs/overnight-log.md`, and stop.

## Each tick (keep it cheap; no polling, no sleeping)
1. Is an eval running? (`powershell Get-CimInstance Win32_Process` for `eval.js`.) If yes: read the tail of its log only for `[memory_guard]` lines, append one line to `docs/overnight-log.md`, end the tick. Never edit `bot/` while an eval runs (workers re-read the code per batch).
2. Idle and the last round is unanalysed: analyse it paired (McNemar/Wilcoxon on deposited diamonds, deaths; `analysis/measure/reanalysis.js` helpers), write results to the log.
3. Idle and the log shows `memory_guard lost` runs: re-queue exactly the lost slots/arms (`scripts/run_ab.sh`) before anything new.
4. Idle, nothing pending: pick the next idea, implement it behind a **default-off** env switch with a unit test (`npm test` in `bot/` must pass), one local commit (Conventional Commits, no AI attribution), then launch the A/B in the background: `bash scripts/run_ab.sh <name> <first> <last> "<arm0>;<arm1>"`.

## Idea queue (re-tests with diamonds as the endpoint first, new code second)
recovery, veinScan (check outliers first), SPAREPICK (read `sparepick.md`), then the block-budget pickaxe rule from the research report (check overlap with SPAREPICK/NOTOOLFIX), then the dig-target-keyed stuck detector.

## Guardrails
- Slots: 0-99 held-out, never run. Use 172-599, fresh range per round, record the next free slot in the log. A claimed win needs a second, independent slot set.
- Do not change any default on your own; report candidate winners (paired p<0.05 after Holm, replicated) in the log for the user to adopt.
- No push, no branches, no force; do not touch `.env*`, `.github/`, lockfiles. Scan the diff for secrets before each commit.
- Memory: eval already uses up to 4 instances and its guard sacrifices one instance on a RAM spike; if RAM stays low, run later rounds with `FORCE_INSTANCES=1` until `free` > 11 GB.
- A subagent (sonnet) may write code; a fresh reviewer is needed if the diff is over ~100 lines. Keep the main thread lean.

## Performance track (user-approved 2026-10-21: try different methods to speed up servers and bots; commit everything, no push)
Alternate with the bot-quality ideas above: when an eval is idle and no analysis is pending, a perf experiment is a valid next step. Goal: more servers/bots per GB of RAM and per CPU without changing what is measured.
- Ideas, cheapest first: heap 2 GB per server (`MC_HEAP_GB=2`) and watch TPS plus any GC pressure; view-distance 4 (never below 3: findVisible needs 32 blocks, veinScan 48); Paper/spigot tuning that does not change gameplay (chunk loading rates, async chunk threads, `entity-activation-range` only if mob behaviour near the bot stays equal); Node worker `--max-old-space-size`; fewer bots per worker or fewer chunks cached per bot; world copy cost (symlink/hardlink the shared region files if the harness only reads them, check first).
- Fidelity rule: do not change simulation-distance, spawn limits, difficulty or mob rules as a "speedup". Prove a speedup keeps the bot's results: run the control arm both ways on the same fresh slots and compare deposits, deaths and TPS before adopting.
- Measure each experiment as: instances that fit, free RAM at steady state, TPS at start/mid/end, runs per hour. Record in `docs/overnight-log.md`.
- Adopt a perf setting only if it holds across two runs with no drop in the control arm's results. Commit each experiment separately; adopted settings go behind env vars first (default unchanged) and the user flips defaults.

### Perf item 0 (user request 2026-10-21: "cannot run more than 4, improve this") - do first, when no eval is running
Today 4 is a hard constant, not a measured limit: `MAX_INSTANCES = 4` in `bot/eval.js:26` and `bot/server.js`, plus the `fit` table in `pickInstances` (`eval.js:162`, 4 at >= 16 GB free) and `TOTAL_HEAP_GB = 24` in `maxInstances`. Real costs per instance: ~3 GB heap + ~1.3 GB of bot workers + a ~14 GB world copy on disk. Change:
1. Make the cap and the table derive from the machine: `MAX_INSTANCES` from env (`MAX_INSTANCES`, default 4 so nothing changes), and `fit = floor((freeGb - 3) / perInstanceGb)` with `perInstanceGb = heapGb + 1.5`.
2. Check CPU before raising it: log `Win32_Processor` load at the steady state of a 4-instance round and TPS at start/mid/end. More instances only help while TPS stays near 20 and load < ~85%; otherwise the extra instances just slow every run (and bias results, since runs are wall-clock). Test 5 and 6 instances on a short batch (5-10 min) before any A/B round, with `MC_HEAP_GB=2` and view-distance 4 to make room.
3. Keep the memory guard, and extend the unit tests (`npm test`) for the new `pickInstances`/`maxInstances` values. Disk: 342 GB free, 6 x 14 GB is fine.
Adopt only with TPS and the control arm unchanged vs the 4-instance numbers (same fidelity rule).

## Morning report (user: "tell me how much the bot improved and what the servers gained in training time, consumption, etc.")
Final tick (or any tick after a result changes it) keeps `docs/overnight-log.md` top section current with, in this order:
1. **Bot improvement**: per switch/arm, paired deltas vs control with 95% CI and p (deposited diamonds per run, share of runs with >= 1 deposit, deaths, stuck), flagged "replicated" or "single set". State plainly when nothing is distinguishable from noise. Baselines: phase 2 gate 71/100 at 60 min; round 1 batch 1 (slots 100-111): 69% of runs with >= 1 deposit, 1.60 diamonds per run, 0.33 deaths per run at 30 min.
2. **Server gains**: baseline = 1 instance, 60 min runs, view/sim 10, ~8-10 h for a 4-arm x 24-slot round, TPS 5-18. Now = 4 instances, 30 min, view/sim 6, ~1 h per 12-slot batch of all 4 arms, TPS ~20 after startup. Report for each experiment: instances that fit, runs per hour (completed rows / wall hours from the logs), steady-state free RAM and CPU load, TPS start/mid/end, heap used. Express the gain as a multiple (runs/hour now vs baseline) and in GB per instance.
3. **Commits** made (hash + subject) and what is adopted vs left behind a default-off switch.
4. Anything that failed or was lost (memory guard, harness errors).
At the stop time also send a PushNotification ("overnight loop done, see docs/overnight-log.md").
