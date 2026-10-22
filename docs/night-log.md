# Night log (2026-10-21/22)

## Offline simulator (analysis/sim/tunnels.js, real diamonds of slots 100-159, 1x2 tunnels, ore found if it touches a dug cell)
- H1 (Y): found per 100 dug blocks peaks at Y -59 (0.96) and -58 (0.94); -54 gives 0.84, -60 0.84. So -58/-59 beats -54 by ~12-14% in ore touched per block dug. Small, below what a live 30-min run can see; S1 will tell if it shows up in practice.
- H3 (spacing): spacing 3 gives the best ore per dug block (0.96) and finds 89% of what spacing 2 finds with ~25% less digging per area; spacing 4 finds 66%, spacing 6 only 42% with no gain in efficiency. Spacing 3 (current default) is already about right.
- Model limits: no caves/air exposure, no vision beyond faces, no walking or hazards.
