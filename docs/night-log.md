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
