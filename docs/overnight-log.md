# Overnight log

## Ticks
- 2026-10-21 12:21 round 2 (slots 124-171, 4 instances, 30 min) running; batch 1 done, TPS 5-14 at start then ~20; free RAM 5.3 GB, CPU 27%; no memory_guard events.
- 2026-10-21 12:49 round 2 crashed after 2 batches (all 4 arms complete on slots 124-147; 7 batch lines): `Error: timeout waiting for save-off reply` at batch start killed eval. Fixed (retry x3, then continue), tests pass (`fix(eval)` commit). Re-launched slots 148-171 as `ab_round2b` (same 4 arms). Next free slot: 172.
- 2026-10-21 13:21 ab_round2b (slots 148-171) running on 4 instances, no batch finished yet; free RAM 4.6 GB, CPU 45%, no guard events.
