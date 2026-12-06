# Night log (2026-10-21/22)

## Offline simulator (analysis/sim/tunnels.js, real diamonds of slots 100-159, 1x2 tunnels, ore found if it touches a dug cell)
- H1 (Y): found per 100 dug blocks peaks at Y -59 (0.96) and -58 (0.94); -54 gives 0.84, -60 0.84. So -58/-59 beats -54 by ~12-14% in ore touched per block dug. Small, below what a live 30-min run can see; S1 will tell if it shows up in practice.
- H3 (spacing): spacing 3 gives the best ore per dug block (0.96) and finds 89% of what spacing 2 finds with ~25% less digging per area; spacing 4 finds 66%, spacing 6 only 42% with no gain in efficiency. Spacing 3 (current default) is already about right.
- Model limits: no caves/air exposure, no vision beyond faces, no walking or hazards.

## s4-base (2026-10-21 23:31) arms: gift=s4;gift=s4,returnAt=3
control gift=s4: n=48, scenarios s4
minedPer100: control mean 0.33
  gift=s4,returnAt=3: 36 pairs, diff 0.08 [0.00, 0.24] holm p=1.000
firstSec: control mean 449.72
  gift=s4,returnAt=3: 36 pairs, diff -11.03 [-50.39, 21.45] holm p=0.618
bankSec: control mean 297.60
  gift=s4,returnAt=3: 36 pairs, diff -16.43 [-66.74, 32.00] holm p=0.868
banked: control mean 0.60
  gift=s4,returnAt=3: 36 pairs, diff 0.00 [-0.17, 0.17] holm p=1.000
deaths: control mean 0.54
  gift=s4,returnAt=3: 36 pairs, diff -0.33 [-0.67, -0.03] holm p=0.143

## s4-base verdict (returnAt=3 vs default)
36 pairs (12 lost to the memory guard). Bank rate diff 0.00 (control 0.60), bankSec -16 s [-67, 32], deaths -0.33 [-0.67, -0.03] with Holm p=0.143. Discarded as a banking improvement; the deaths signal is not significant, revisit only if s4 is re-run with more pairs.

## s1-y (2026-10-22 00:06) arms: gift=s1,branchY=-54;gift=s1,branchY=-58;gift=s1,branchY=-59
control gift=s1,branchY=-54: n=48, scenarios s1
minedPer100: control mean 0.68
  gift=s1,branchY=-58: 48 pairs, diff -0.24 [-0.68, 0.11] holm p=1.000
  gift=s1,branchY=-59: 48 pairs, diff 0.15 [-0.33, 0.61] holm p=0.534
firstSec: control mean 267.24
  gift=s1,branchY=-58: 48 pairs, diff -13.08 [-34.28, 8.34] holm p=0.059
  gift=s1,branchY=-59: 48 pairs, diff -20.44 [-42.05, 1.34] holm p=0.000
bankSec: control mean 329.60
  gift=s1,branchY=-58: 48 pairs, diff -8.64 [-25.73, 4.65] holm p=0.223
  gift=s1,branchY=-59: 48 pairs, diff -3.53 [-20.20, 9.45] holm p=0.223
banked: control mean 0.15
  gift=s1,branchY=-58: 48 pairs, diff -0.02 [-0.10, 0.06] holm p=1.000
  gift=s1,branchY=-59: 48 pairs, diff -0.02 [-0.08, 0.04] holm p=1.000
deaths: control mean 0.15
  gift=s1,branchY=-58: 48 pairs, diff 0.02 [-0.04, 0.08] holm p=1.000
  gift=s1,branchY=-59: 48 pairs, diff -0.02 [-0.10, 0.06] holm p=1.000

## s1-y verdict (branchY -54 control vs -58 / -59)
48 pairs. Mined per 100 s: -58 diff -0.24 [-0.68, 0.11], -59 diff +0.15 [-0.33, 0.61] (no effect). Time to first diamond: -59 is 20 s faster (CI [-42, 1], sign-test p small but the bootstrap CI touches 0), -58 13 s faster (not significant). Bank rate and deaths unchanged. Verdict: Y level does not move yield in a 6 min box; -59 is a weak hint on time-to-first, worth one confirmation on slots 200+ only if s1-extreme shows depth matters (branchY=-45 arm). Not adopted.

## s1-spacing (2026-10-22 00:47) arms: gift=s1,spacing=3;gift=s1,spacing=2;gift=s1,spacing=4;gift=s1,spacing=6
control gift=s1,spacing=3: n=60, scenarios s1
minedPer100: control mean 0.51
  gift=s1,spacing=6: 53 pairs, diff -0.06 [-0.33, 0.22] holm p=1.000
  gift=s1,spacing=2: 60 pairs, diff 0.15 [-0.03, 0.35] holm p=1.000
  gift=s1,spacing=4: 60 pairs, diff 0.06 [-0.32, 0.48] holm p=1.000
firstSec: control mean 251.53
  gift=s1,spacing=6: 53 pairs, diff 12.91 [-15.43, 43.75] holm p=0.820
  gift=s1,spacing=2: 60 pairs, diff 12.63 [-11.02, 38.73] holm p=0.277
  gift=s1,spacing=4: 60 pairs, diff 8.56 [-20.50, 37.67] holm p=1.000
bankSec: control mean 323.07
  gift=s1,spacing=6: 53 pairs, diff -3.83 [-24.61, 19.06] holm p=0.507
  gift=s1,spacing=2: 60 pairs, diff 8.79 [-4.00, 24.73] holm p=1.000
  gift=s1,spacing=4: 60 pairs, diff 5.52 [-10.52, 22.84] holm p=1.000
banked: control mean 0.17
  gift=s1,spacing=6: 53 pairs, diff -0.04 [-0.13, 0.06] holm p=1.000
  gift=s1,spacing=2: 60 pairs, diff 0.02 [-0.07, 0.10] holm p=1.000
  gift=s1,spacing=4: 60 pairs, diff -0.05 [-0.15, 0.05] holm p=1.000
deaths: control mean 0.13
  gift=s1,spacing=6: 53 pairs, diff -0.02 [-0.11, 0.08] holm p=1.000
  gift=s1,spacing=2: 60 pairs, diff 0.02 [-0.08, 0.13] holm p=1.000
  gift=s1,spacing=4: 60 pairs, diff 0.18 [0.03, 0.35] holm p=0.147

## s1-spacing verdict (control spacing=3 vs 2 / 4 / 6)
60 pairs (53 for 6). No arm moves mined/100 s, bank rate or time-to-first (all CIs span 0, Holm p>=0.28). spacing=4 has more deaths (+0.18 [0.03, 0.35], Holm p=0.147, not significant). The offline simulator predicted spacing 6 finds far less ore; the live 6 min box cannot show it. Verdict: spacing does not matter at this scale, keep 3.

## s1-tunnel (2026-10-22 01:14) arms: gift=s1,tunnelLength=33;gift=s1,tunnelLength=12;gift=s1,tunnelLength=70
control gift=s1,tunnelLength=33: n=60, scenarios s1
minedPer100: control mean 0.65
  gift=s1,tunnelLength=12: 60 pairs, diff -0.24 [-0.63, 0.09] holm p=0.884
  gift=s1,tunnelLength=70: 60 pairs, diff -0.18 [-0.55, 0.13] holm p=0.884
firstSec: control mean 252.61
  gift=s1,tunnelLength=12: 60 pairs, diff -36.25 [-66.39, -5.42] holm p=0.055
  gift=s1,tunnelLength=70: 60 pairs, diff -4.44 [-32.61, 23.12] holm p=0.897
bankSec: control mean 330.01
  gift=s1,tunnelLength=12: 60 pairs, diff -51.65 [-74.73, -29.64] holm p=0.012
  gift=s1,tunnelLength=70: 60 pairs, diff -0.76 [-12.05, 12.99] holm p=0.366
banked: control mean 0.17
  gift=s1,tunnelLength=12: 60 pairs, diff -0.03 [-0.13, 0.07] holm p=1.000
  gift=s1,tunnelLength=70: 60 pairs, diff 0.00 [-0.08, 0.08] holm p=1.000
deaths: control mean 0.17
  gift=s1,tunnelLength=12: 60 pairs, diff 0.02 [-0.12, 0.15] holm p=1.000
  gift=s1,tunnelLength=70: 60 pairs, diff -0.02 [-0.13, 0.10] holm p=1.000

## s1-tunnel verdict (control tunnelLength=33 vs 12 / 70)
60 pairs. tunnelLength=12: time to first diamond -36 s [-66, -5] (Holm p=0.055), bankSec -52 s [-75, -30] (Holm p=0.012), but mined/100 s is lower (-0.24, ns) and bank rate not higher (-0.03). bankSec is censored at the 360 s run length (control mean 330 with only 17% banking), so a faster mean mostly reflects a few early banks. tunnelLength=70: no effect. Verdict: no yield gain; short tunnels reach the first diamond sooner but mine no more. Discarded; s1-extreme (spacing=1/8, branchY=-45) is the amplified follow-up.

## s1-extreme (2026-10-22 01:56) arms: gift=s1;gift=s1,branchY=-45;gift=s1,spacing=1;gift=s1,spacing=8
control gift=s1: n=60, scenarios s1
minedPer100: control mean 0.62
  gift=s1,spacing=1: 60 pairs, diff -0.16 [-0.60, 0.24] holm p=0.714
  gift=s1,branchY=-45: 60 pairs, diff 0.06 [-0.06, 0.21] holm p=1.000
  gift=s1,spacing=8: 53 pairs, diff 0.07 [-0.24, 0.31] holm p=0.714
firstSec: control mean 252.80
  gift=s1,spacing=1: 60 pairs, diff 8.22 [-9.19, 25.44] holm p=1.000
  gift=s1,branchY=-45: 60 pairs, diff 8.83 [-16.30, 33.35] holm p=1.000
  gift=s1,spacing=8: 53 pairs, diff -8.17 [-31.75, 17.10] holm p=1.000
bankSec: control mean 318.66
  gift=s1,spacing=1: 60 pairs, diff -2.39 [-12.59, 8.13] holm p=1.000
  gift=s1,branchY=-45: 60 pairs, diff 10.78 [-4.77, 31.04] holm p=0.735
  gift=s1,spacing=8: 53 pairs, diff -2.94 [-16.37, 10.16] holm p=1.000
banked: control mean 0.18
  gift=s1,spacing=1: 60 pairs, diff -0.07 [-0.15, 0.00] holm p=0.656
  gift=s1,branchY=-45: 60 pairs, diff -0.03 [-0.12, 0.05] holm p=0.750
  gift=s1,spacing=8: 53 pairs, diff -0.06 [-0.13, 0.02] holm p=0.750
deaths: control mean 0.27
  gift=s1,spacing=1: 60 pairs, diff -0.12 [-0.28, 0.03] holm p=0.438
  gift=s1,branchY=-45: 60 pairs, diff -0.08 [-0.23, 0.07] holm p=0.581
  gift=s1,spacing=8: 53 pairs, diff -0.15 [-0.32, 0.00] holm p=0.438

## s1-extreme verdict (control vs branchY=-45 / spacing=1 / spacing=8)
60 pairs (53 for spacing=8). Even extreme geometry changes nothing: mined/100 s diffs -0.16 / +0.06 / +0.07 (all CIs span 0), first diamond, bank rate and deaths ns (Holm p>=0.44). Combined with s1-y, s1-spacing and s1-tunnel (all null on 180+ pairs): the s1 scenario is insensitive to mining geometry. Diagnosis: 132 of 233 control-style runs end "stuck" (median 5.4 of 6 min), only 89 mined anything (mean 0.72 diamonds of ~127 available). The bot is not mining for most of the run, so geometry params cannot show. Next: s1-trace (traceLog, no behaviour change) to see what the planner does instead of mining.

## s1-picks (2026-10-22 02:38) arms: gift=s1;gift=s1,sparePick=true;gift=s1,noToolFix=true;gift=s1,sparePick=true,noToolFix=true
control gift=s1: n=52, scenarios s1
minedPer100: control mean 0.85
  gift=s1,sparePick=true: 52 pairs, diff -0.10 [-0.45, 0.20] holm p=1.000
  gift=s1,noToolFix=true: 52 pairs, diff -0.00 [-0.31, 0.30] holm p=1.000
  gift=s1,sparePick=true,noToolFix=true: 52 pairs, diff -0.14 [-0.47, 0.17] holm p=1.000
firstSec: control mean 252.07
  gift=s1,sparePick=true: 52 pairs, diff -4.60 [-21.60, 10.91] holm p=1.000
  gift=s1,noToolFix=true: 52 pairs, diff 8.91 [-8.60, 28.92] holm p=0.995
  gift=s1,sparePick=true,noToolFix=true: 52 pairs, diff 10.26 [-8.39, 30.52] holm p=1.000
bankSec: control mean 314.45
  gift=s1,sparePick=true: 52 pairs, diff 1.50 [-11.98, 15.04] holm p=0.635
  gift=s1,noToolFix=true: 52 pairs, diff 8.51 [-7.10, 26.50] holm p=0.678
  gift=s1,sparePick=true,noToolFix=true: 52 pairs, diff 3.45 [-10.29, 17.24] holm p=0.663
banked: control mean 0.12
  gift=s1,sparePick=true: 52 pairs, diff 0.06 [0.00, 0.13] holm p=0.750
  gift=s1,noToolFix=true: 52 pairs, diff 0.06 [-0.02, 0.15] holm p=0.750
  gift=s1,sparePick=true,noToolFix=true: 52 pairs, diff 0.04 [-0.04, 0.12] holm p=0.750
deaths: control mean 0.15
  gift=s1,sparePick=true: 52 pairs, diff 0.10 [-0.04, 0.23] holm p=1.000
  gift=s1,noToolFix=true: 52 pairs, diff 0.00 [-0.10, 0.10] holm p=1.000
  gift=s1,sparePick=true,noToolFix=true: 52 pairs, diff 0.02 [-0.06, 0.10] holm p=1.000

## s1-trace (2026-10-22 02:44) arms: gift=s1,traceLog=true
control gift=s1,traceLog=true: n=6, scenarios s1
minedPer100: control mean 0.77
firstSec: control mean 254.34
bankSec: control mean 321.70
banked: control mean 0.00
deaths: control mean 0.17

## s1-picks verdict + s1-trace diagnosis
s1-picks (52 pairs): sparePick / noToolFix / both change nothing (mined diff -0.10 / 0.00 / -0.14, banked +0.04..+0.06 ns, Holm p>=0.66). Discarded.
s1-trace (6 runs, traceLog): in every run the bot does explore(branch) at y -58, gets `explore:hazard` (lava/water next to the tunnel cell, or a fall) within 35-50 s, climbs to -54, digs back down to -59, explores, hazard again (up to 5 times). By ~250 s the only iron pickaxe is worn out (`explore:no_tool`), then go_up:70 fails with not_reached (or a surface trip with zombie attack/shelter). So the s1 budget is one pick (~250 blocks of durability) minus hazard detours; geometry params only redistribute the same budget. Hypothesis H-picks: yield scales with number of picks given. Test: scenario s3 (s1 + 4 iron picks) and s3x (10 picks) vs s1. If yield jumps, the bot's real limit is pick supply (spare picks / durability-aware digging); if not, the limit is hazard detours.

## s4-flee (2026-10-22 03:26) arms: gift=s4;gift=s4,fleeHealth=4;gift=s4,fleeHealth=20;gift=s4,hazardGrace=true,drownCap=true
control gift=s4: n=48, scenarios s4
minedPer100: control mean 0.21
  gift=s4,fleeHealth=4: 48 pairs, diff -0.07 [-0.46, 0.34] holm p=1.000
  gift=s4,fleeHealth=20: 48 pairs, diff -0.21 [-0.54, 0.00] holm p=0.750
  gift=s4,hazardGrace=true,drownCap=true: 48 pairs, diff 0.06 [-0.38, 0.58] holm p=1.000
firstSec: control mean 342.36
  gift=s4,fleeHealth=4: 48 pairs, diff -6.93 [-44.02, 29.28] holm p=1.000
  gift=s4,fleeHealth=20: 48 pairs, diff 20.50 [-4.21, 47.22] holm p=0.334
  gift=s4,hazardGrace=true,drownCap=true: 48 pairs, diff 9.07 [-16.88, 35.32] holm p=1.000
bankSec: control mean 263.38
  gift=s4,fleeHealth=4: 48 pairs, diff -7.70 [-42.47, 25.62] holm p=0.937
  gift=s4,fleeHealth=20: 48 pairs, diff 29.68 [1.67, 60.15] holm p=0.942
  gift=s4,hazardGrace=true,drownCap=true: 48 pairs, diff 1.04 [-28.95, 29.50] holm p=0.942
banked: control mean 0.58
  gift=s4,fleeHealth=4: 48 pairs, diff -0.04 [-0.21, 0.13] holm p=1.000
  gift=s4,fleeHealth=20: 48 pairs, diff -0.15 [-0.29, 0.00] holm p=0.277
  gift=s4,hazardGrace=true,drownCap=true: 48 pairs, diff 0.04 [-0.06, 0.15] holm p=1.000
deaths: control mean 0.42
  gift=s4,fleeHealth=4: 48 pairs, diff -0.02 [-0.19, 0.15] holm p=1.000
  gift=s4,fleeHealth=20: 48 pairs, diff 0.15 [-0.04, 0.33] holm p=0.430
  gift=s4,hazardGrace=true,drownCap=true: 48 pairs, diff -0.04 [-0.19, 0.10] holm p=1.000

## s4-flee verdict (control vs fleeHealth=4 / 20 / hazardGrace+drownCap)
48 pairs. Nothing moves bank rate (-0.04 / -0.15 / +0.04, Holm p>=0.28) or deaths (Holm p>=0.43). fleeHealth=20 is nominally worse (banked -0.15 [-0.29, 0.00], bankSec +30 s). Discarded; the flee threshold and the hazard guards are not the lever for banking.

## s3-picks (2026-10-22 04:03) arms: gift=s1;gift=s3;gift=s3x
control gift=s1: n=48, scenarios s1
minedPer100: control mean 0.51
  gift=s3: 48 pairs, diff 0.32 [-0.08, 0.69] holm p=0.005
  gift=s3x: 48 pairs, diff -0.05 [-0.40, 0.20] holm p=0.180
firstSec: control mean 269.13
  gift=s3: 48 pairs, diff -9.13 [-28.16, 6.92] holm p=0.387
  gift=s3x: 48 pairs, diff 4.94 [-14.57, 26.81] holm p=0.387
bankSec: control mean 335.70
  gift=s3: 48 pairs, diff 9.49 [-9.51, 25.21] holm p=0.029
  gift=s3x: 48 pairs, diff 28.22 [11.15, 44.00] holm p=0.011
banked: control mean 0.17
  gift=s3: 48 pairs, diff -0.02 [-0.10, 0.04] holm p=1.000
  gift=s3x: 48 pairs, diff -0.08 [-0.17, -0.02] holm p=0.250
deaths: control mean 0.23
  gift=s3: 48 pairs, diff -0.06 [-0.19, 0.06] holm p=1.000
  gift=s3x: 48 pairs, diff -0.04 [-0.17, 0.06] holm p=1.000

**Verdict s3-picks: DISCARD H-picks.** 4 extra iron picks (s3) leave firstSec/banked/deaths unchanged (CIs span 0; the minedPer100 Holm p=0.005 has a CI that includes 0, so not trusted). 10 extra picks (s3x) is worse on bankSec (+28 s, CI [11,44]) and banked (-0.08). Pick supply is not the limit; the 6-min s1 window is spent on hazard detours and walking, not on pick wear. 12 control runs lost to memory_guard (slots 112-123), not re-run.

## s1-sidestep (2026-10-22 04:35) arms: gift=s1;gift=s1,hazardSidestep=true
control gift=s1: n=48, scenarios s1
minedPer100: control mean 0.75
  gift=s1,hazardSidestep=true: 48 pairs, diff 0.18 [-0.05, 0.46] holm p=0.549
firstSec: control mean 247.83
  gift=s1,hazardSidestep=true: 48 pairs, diff -12.96 [-34.93, 7.15] holm p=0.193
bankSec: control mean 312.97
  gift=s1,hazardSidestep=true: 48 pairs, diff -8.07 [-20.94, 3.02] holm p=0.471
banked: control mean 0.19
  gift=s1,hazardSidestep=true: 48 pairs, diff 0.00 [-0.06, 0.06] holm p=1.000
deaths: control mean 0.13
  gift=s1,hazardSidestep=true: 48 pairs, diff 0.08 [-0.02, 0.21] holm p=0.289

**Verdict s1-sidestep: weak positive trend, not significant.** mined/100s +0.18 [-0.05,0.46], firstSec -13 s [-35,7], bankSec -8 s, banked 0.00, deaths +0.08 [-0.02,0.21]. Direction is right on time metrics but nothing clears 0 and deaths tick up. Replicating on fresh dev slots 160-199 (s1-sidestep-r) before deciding; if null again, discard.

## s1-sidestep-r (2026-10-22 05:06) arms: gift=s1;gift=s1,hazardSidestep=true
control gift=s1: n=40, scenarios s1
minedPer100: control mean 0.86
  gift=s1,hazardSidestep=true: 40 pairs, diff 0.04 [-0.84, 0.93] holm p=1.000
firstSec: control mean 274.99
  gift=s1,hazardSidestep=true: 40 pairs, diff -22.37 [-56.16, 8.30] holm p=0.154
bankSec: control mean 336.15
  gift=s1,hazardSidestep=true: 40 pairs, diff -6.79 [-31.67, 12.97] holm p=0.430
banked: control mean 0.10
  gift=s1,hazardSidestep=true: 40 pairs, diff 0.00 [-0.10, 0.10] holm p=1.000
deaths: control mean 0.20
  gift=s1,hazardSidestep=true: 40 pairs, diff -0.13 [-0.25, 0.00] holm p=0.125

**Verdict s1-sidestep-r: replication consistent in direction, still not significant.** firstSec -22 s [-56,8] (first set -13 s), mined +0.04, banked 0.00, deaths -0.13 [-0.25,0.00]. Pooled ~88 pairs: time-to-first-diamond about -17 s on a ~260 s base; no change in banked. Small but same sign twice, so one confirmation on fresh slots 200-271 (s1-sidestep-c). Whatever happens, banked is unchanged, so this is at best a minor speed gain; default not changed.

## s1-sidestep-c (2026-10-22 05:34) arms: gift=s1;gift=s1,hazardSidestep=true
control gift=s1: n=72, scenarios s1
minedPer100: control mean 0.60
  gift=s1,hazardSidestep=true: 60 pairs, diff 0.07 [-0.32, 0.45] holm p=1.000
firstSec: control mean 220.93
  gift=s1,hazardSidestep=true: 60 pairs, diff 3.70 [-21.02, 27.77] holm p=1.000
bankSec: control mean 315.57
  gift=s1,hazardSidestep=true: 60 pairs, diff -6.56 [-20.34, 6.54] holm p=0.155
banked: control mean 0.25
  gift=s1,hazardSidestep=true: 60 pairs, diff -0.02 [-0.13, 0.08] holm p=1.000
deaths: control mean 0.18
  gift=s1,hazardSidestep=true: 60 pairs, diff 0.02 [-0.10, 0.13] holm p=1.000

**Verdict s1-sidestep-c: DISCARD hazardSidestep.** Fresh slots 200-271: firstSec +3.7 s [-21,28], mined +0.07, banked -0.02, deaths +0.02. The earlier -13/-22 s were noise. Switch stays in code, default off. Next: the biggest funnel leak is after mining, so screen existing default-off banking/surface switches on s4 (bank trip with 3 diamonds): localSurface, stationAbove, recovery, earlyBank (s4-switches).

## s4-switches (2026-10-22 06:41) arms: gift=s4;gift=s4,localSurface=true;gift=s4,stationAbove=true;gift=s4,recovery=true;gift=s4,earlyBank=true
control gift=s4: n=60, scenarios s4
minedPer100: control mean 0.25
  gift=s4,localSurface=true: 60 pairs, diff -0.23 [-0.72, 0.03] holm p=1.000
  gift=s4,stationAbove=true: 60 pairs, diff -0.08 [-0.58, 0.36] holm p=1.000
  gift=s4,earlyBank=true: 60 pairs, diff -0.18 [-0.67, 0.15] holm p=1.000
  gift=s4,recovery=true: 48 pairs, diff -0.08 [-0.23, 0.00] holm p=1.000
firstSec: control mean 350.60
  gift=s4,localSurface=true: 60 pairs, diff -6.29 [-36.41, 23.37] holm p=1.000
  gift=s4,stationAbove=true: 60 pairs, diff -14.77 [-40.94, 9.45] holm p=1.000
  gift=s4,earlyBank=true: 60 pairs, diff 11.16 [-10.40, 34.32] holm p=1.000
  gift=s4,recovery=true: 48 pairs, diff 7.08 [-22.94, 37.89] holm p=1.000
bankSec: control mean 269.23
  gift=s4,localSurface=true: 60 pairs, diff -8.66 [-36.22, 18.56] holm p=0.980
  gift=s4,stationAbove=true: 60 pairs, diff -2.18 [-26.28, 22.59] holm p=0.980
  gift=s4,earlyBank=true: 60 pairs, diff 9.92 [-16.13, 35.06] holm p=1.000
  gift=s4,recovery=true: 48 pairs, diff -4.50 [-33.51, 26.35] holm p=1.000
banked: control mean 0.58
  gift=s4,localSurface=true: 60 pairs, diff -0.03 [-0.17, 0.10] holm p=1.000
  gift=s4,stationAbove=true: 60 pairs, diff -0.13 [-0.25, -0.02] holm p=0.229
  gift=s4,earlyBank=true: 60 pairs, diff -0.07 [-0.22, 0.08] holm p=1.000
  gift=s4,recovery=true: 48 pairs, diff 0.04 [-0.10, 0.19] holm p=1.000
deaths: control mean 0.35
  gift=s4,localSurface=true: 60 pairs, diff 0.05 [-0.10, 0.20] holm p=0.961
  gift=s4,stationAbove=true: 60 pairs, diff 0.08 [-0.03, 0.22] holm p=0.535
  gift=s4,earlyBank=true: 60 pairs, diff 0.13 [-0.03, 0.30] holm p=0.535
  gift=s4,recovery=true: 48 pairs, diff 0.04 [-0.17, 0.25] holm p=1.000

**Verdict s4-switches: DISCARD all four.** localSurface, stationAbove, recovery, earlyBank: no CI clears 0 on bankSec/banked/deaths (stationAbove banked -0.13 [-0.25,-0.02], Holm p=0.23: if anything worse). Control banks 58% of the s4 trips, 35% deaths. recovery lost 12 runs to memory_guard (48 pairs).

## s2-switches (2026-10-22 08:00) arms: gift=s2;gift=s2,shaft=true;gift=s2,spawnEscape=true;gift=s2,spawnWalk=true;gift=s2,nightDeep=true
control gift=s2: n=60, scenarios s2
firstSec: control mean 328.92
  gift=s2,shaft=true: 60 pairs, diff -11.81 [-40.75, 15.94] holm p=1.000
  gift=s2,spawnEscape=true: 60 pairs, diff -0.91 [-22.38, 20.85] holm p=1.000
  gift=s2,nightDeep=true: 49 pairs, diff -16.70 [-44.19, 8.14] holm p=1.000
  gift=s2,spawnWalk=true: 60 pairs, diff -2.54 [-24.58, 18.55] holm p=0.208
bankSec: control mean 343.71
  gift=s2,shaft=true: 60 pairs, diff -6.31 [-24.80, 11.10] holm p=1.000
  gift=s2,spawnEscape=true: 60 pairs, diff 0.18 [-13.76, 12.50] holm p=1.000
  gift=s2,nightDeep=true: 49 pairs, diff -7.61 [-27.91, 10.09] holm p=1.000
  gift=s2,spawnWalk=true: 60 pairs, diff 0.23 [-13.36, 13.20] holm p=0.208
banked: control mean 0.15
  gift=s2,shaft=true: 60 pairs, diff 0.02 [-0.10, 0.13] holm p=1.000
  gift=s2,spawnEscape=true: 60 pairs, diff 0.03 [-0.07, 0.13] holm p=1.000
  gift=s2,nightDeep=true: 49 pairs, diff 0.06 [-0.04, 0.18] holm p=1.000
  gift=s2,spawnWalk=true: 60 pairs, diff 0.02 [-0.08, 0.12] holm p=1.000
deaths: control mean 0.17
  gift=s2,shaft=true: 60 pairs, diff 0.07 [-0.05, 0.20] holm p=1.000
  gift=s2,spawnEscape=true: 60 pairs, diff 0.03 [-0.07, 0.13] holm p=1.000
  gift=s2,nightDeep=true: 49 pairs, diff 0.02 [-0.08, 0.12] holm p=1.000
  gift=s2,spawnWalk=true: 60 pairs, diff -0.07 [-0.17, 0.02] holm p=1.000

**Verdict s2-switches: DISCARD all four.** shaft, spawnEscape, spawnWalk, nightDeep on the descent scenario: no CI clears 0 on firstSec/bankSec/banked/deaths (best: nightDeep firstSec -17 s [-44,8], banked +0.06 [-0.04,0.18]). The queue is empty; no new hypothesis queued after the morning report, the user is back and decides what is next.

**Decision (user, 2026-10-22):** H4 sight-line / buried-ore search is allowed (the old "no x-ray" rule is lifted for experiments; `veinScan` was built but never measured). View 4 / heap 2 is OK as default for scenario runs only.

## s1-vein (2026-10-22 10:32) arms: gift=s1;gift=s1,veinScan=true
control gift=s1: n=60, scenarios s1
minedPer100: control mean 0.76
  gift=s1,veinScan=true: 48 pairs, diff 0.64 [-0.05, 1.33] holm p=0.000
firstSec: control mean 256.34
  gift=s1,veinScan=true: 48 pairs, diff -156.21 [-194.78, -115.11] holm p=0.000
bankSec: control mean 322.55
  gift=s1,veinScan=true: 48 pairs, diff -25.41 [-48.93, -1.38] holm p=0.111
banked: control mean 0.15
  gift=s1,veinScan=true: 48 pairs, diff 0.35 [0.19, 0.50] holm p=0.000
deaths: control mean 0.20
  gift=s1,veinScan=true: 48 pairs, diff 0.10 [-0.04, 0.25] holm p=0.267
