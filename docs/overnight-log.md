# Overnight log

## Ticks
- 2026-10-21 12:21 round 2 (slots 124-171, 4 instances, 30 min) running; batch 1 done, TPS 5-14 at start then ~20; free RAM 5.3 GB, CPU 27%; no memory_guard events.
- 2026-10-21 12:49 round 2 crashed after 2 batches (all 4 arms complete on slots 124-147; 7 batch lines): `Error: timeout waiting for save-off reply` at batch start killed eval. Fixed (retry x3, then continue), tests pass (`fix(eval)` commit). Re-launched slots 148-171 as `ab_round2b` (same 4 arms). Next free slot: 172.
- 2026-10-21 13:21 ab_round2b (slots 148-171) running on 4 instances, no batch finished yet; free RAM 4.6 GB, CPU 45%, no guard events.
- 2026-10-21 13:58 ROUND 1+2 RESULT (slots 100-111 + 124-171, 30-min runs, 4 arms in parallel, ~1 h per 12-slot batch of all arms; `analysis/measure/ab_arms.js`, output in `analysis/measure/round1_2_arms.out.txt`). Control NOTOOLFIX=0: 60 runs, 1.75 diamonds/run, 38/60 with >= 1 deposit.
  - NIGHTDEEP=1: -0.18 dep/run [-0.83, +0.48], sign p=0.43, any-dep +13/-12, deaths -0.23/run. No effect.
  - NOTOOLFIX=1: -0.82 dep/run [-1.55, -0.12], sign p=0.08 (not significant after Holm), any-dep +9/-17. Looks worse, not better.
  - FIGHTFIX=1: -0.55 dep/run [-1.24, +0.14], sign p=0.16, any-dep +14/-17. No effect.
  - Verdict: none of the three switches helps at 30 min; defaults stay OFF. 30-min runs cannot show the pickaxe wear-out (`stuck`), which is what NOTOOLFIX targets: it needs a 60-min follow-up before it is dropped.
  - Perf: 4 instances x 12 bots, TPS 5-17 at start then 20/20, no memory_guard events, 2 eval crashes (one on a save-off timeout, fixed; ECONNRESET noise in 2b without lost rows).
- 2026-10-21 ~14:40 PERF item 0: 5 instances x 12 bots, heap 2 GB, view 4 / sim 6, 10-min runs (slots 172-243, `perf6.log`; asked for 6, free RAM 21 GB picked 5). All 6 batches ok, TPS 9-16 at start then 20/20 (one 19.7), no memory_guard events, no errors. Free RAM with 5 running: 15.7 GB (so ~1 GB per instance used beyond the baseline: room for 6+). Next: fit table is heap-blind; try 6 forced with the same settings, then adopt heap 2 + view 4 only after a control arm matches the view 6 runs.
- 2026-10-21 ~19:00 perf6b: heap-aware fit gave 5 again (20.8 GB free, (free-3)/3 = 5.9). Second 5-instance run (slots 244-315) clean: TPS 8-15 at start, 20/20 after, no guard events. Next: relax to (free-2.5)/3 to reach 6 and test.
- 2026-10-21 ~19:50 perf6c: 6 instances (20.9 GB free, heap 2, view 4) hit memory_guard (free 2.4 GB, lost slots 364-375); TPS fine on the other 5. Ceiling on this box is 5 instances; fit formula reverted to (free-3)/3. Lost slots are perf-only, not re-run. Perf summary: 4->5 instances = +25% runs/hour at TPS 20.

## STOPPED BY USER (2026-10-21 ~18:30) - resume notes
- Cron deleted, `ab_r3` killed (slots 388-411 NOT run, still free; its partial `ab_r3.log` has no finished rows). All servers/workers killed, server config files restored. Next free slot: 388 (slots 172-387 were perf-only tests, can be reused for A/B if wanted).
- Done today (all committed, local only): view/sim 6 + 30-min runs + 4 parallel instances (~1 h per 12-slot batch of 4 arms); `MAX_INSTANCES` env (default 4); heap-aware fit for `MC_HEAP_GB<=2` = floor((free-3)/3); save-off retry fix; `scripts/run_ab.sh`; `analysis/measure/ab_arms.js`.
- Result: NIGHTDEEP, NOTOOLFIX, FIGHTFIX do not help at 30 min (defaults stay OFF); NOTOOLFIX needs a 60-min test.
- Perf: heap 2 GB + view 4 + MAX_INSTANCES=8 MC_HEAP_GB=2 runs 5 instances at TPS 20 (perf6, perf6b clean); 6 instances hit memory_guard at 2.4 GB free. Not adopted as default: needs a control arm comparison vs view 6.
- To resume the 60-min test: `bash scripts/run_ab.sh ab_r3 388 411 "NOTOOLFIX=0;NOTOOLFIX=1" 60` (only with PC free). Other ideas queued in docs/overnight-loop.md (recovery, veinScan, SPAREPICK, block-budget pickaxe rule, dig-target stuck detector).

- Baseline repeat 5 instances heap 2, 100-123, 21/11/2026: only 1 instance survived. FORCE_INSTANCES=5 was capped to 2 batches (24 slots / 12 bots), then the memory guard stopped instance 2 at 2.4 GB free; FORCE_INSTANCES=4 fallback used, not 5. Slots 112-123 lost to the guard (must re-run). Free RAM 5.9 GB. Control (4af07cc, heap 2, 1 instance, slots 100-111): 12/12 success, 5.1 diamonds/h, 1.59 deaths/h, stuck 16.7%, 60.5 min. Paired vs arm A (3a4a1d3, heap 6, slots 100-110, 11 pairs): success 100% vs 81.8%, discordant 2/11, McNemar p=0.50; diamonds/h 5.39 vs 7.51 (control 5.36/run vs 7.00/run). Tick mean 20 in both; control tickRate min 0 in some runs (check before trusting). Not a 5-instance equivalence test. Script: analysis/measure/baseline_repeat_5inst_heap2.js.
