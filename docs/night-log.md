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
