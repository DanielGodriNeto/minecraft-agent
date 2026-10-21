# Overnight improvement loop (user-approved 2026-10-21, runs 24 h)

An hourly cron tick reads this file. Hard stop: **2026-10-22 ~09:00** (check `date`); after it, delete the cron (CronList/CronDelete), write a final summary at the top of `docs/overnight-log.md`, and stop.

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
