# Night queue (read by scripts/night.sh; one line per experiment, run top to bottom)
Format: `- [ ] name | firstSlot lastSlot botsPerServer minutes instances | ARMS (first arm is the control)`
Marks: `[ ]` waiting, `[~]` running, `[x]` done (results in docs/night-log.md and logs/night/<name>.log). Slots 100-199 only.

- [x] s4-base | 100 159 12 8 5 | gift=s4;gift=s4,returnAt=3
- [x] s1-y | 100 159 12 6 5 | gift=s1,branchY=-54;gift=s1,branchY=-58;gift=s1,branchY=-59
- [x] s1-spacing | 100 159 12 6 5 | gift=s1,spacing=3;gift=s1,spacing=2;gift=s1,spacing=4;gift=s1,spacing=6
- [x] s1-tunnel | 100 159 12 6 5 | gift=s1,tunnelLength=33;gift=s1,tunnelLength=12;gift=s1,tunnelLength=70
- [x] s1-extreme | 100 159 12 6 5 | gift=s1;gift=s1,branchY=-45;gift=s1,spacing=1;gift=s1,spacing=8
- [x] s1-picks | 100 159 12 6 5 | gift=s1;gift=s1,sparePick=true;gift=s1,noToolFix=true;gift=s1,sparePick=true,noToolFix=true
- [x] s1-trace | 100 105 6 5 1 | gift=s1,traceLog=true
- [x] s4-flee | 100 159 12 6 5 | gift=s4;gift=s4,fleeHealth=4;gift=s4,fleeHealth=20;gift=s4,hazardGrace=true,drownCap=true
- [x] s3-picks | 100 159 12 6 5 | gift=s1;gift=s3;gift=s3x
- [x] s1-sidestep | 100 159 12 6 5 | gift=s1;gift=s1,hazardSidestep=true
- [x] s1-sidestep-r | 160 199 12 6 5 | gift=s1;gift=s1,hazardSidestep=true
- [x] s1-sidestep-c | 200 271 12 6 5 | gift=s1;gift=s1,hazardSidestep=true
- [x] s4-switches | 100 159 12 6 5 | gift=s4;gift=s4,localSurface=true;gift=s4,stationAbove=true;gift=s4,recovery=true;gift=s4,earlyBank=true
- [x] s2-switches | 100 159 12 6 5 | gift=s2;gift=s2,shaft=true;gift=s2,spawnEscape=true;gift=s2,spawnWalk=true;gift=s2,nightDeep=true
- [~] s1-vein | 100 159 12 6 5 | gift=s1;gift=s1,veinScan=true
