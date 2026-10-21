#!/bin/bash
# Round 2 A/B (slots 124-171, 48 pairs per arm) on normal difficulty: control vs NOTOOLFIX, NIGHTDEEP, FIGHTFIX on paired slots 124-171, 30-min runs, instances auto (4 max) (view/sim distance 6).
# Waits for any running eval, then runs. Marker: scripts/.ab_round2_done
cd "$(dirname "$0")/../bot"
while powershell -NoProfile -Command "if (Get-CimInstance Win32_Process | Where-Object { \$_.Name -eq 'node.exe' -and \$_.CommandLine -match 'eval\.js' }) { exit 0 } else { exit 1 }"; do sleep 60; done
git checkout -- ../server/diamonds.properties ../server/server.properties ../server/ops.json
export LONGRUN=1 TELEMETRY=1 MC_HEAP_GB=3
ARMS="NOTOOLFIX=0;NOTOOLFIX=1;NIGHTDEEP=1;FIGHTFIX=1" node eval.js 124 171 12 30 auto > ../ab_round2.log 2>&1
git checkout -- ../server/diamonds.properties ../server/server.properties ../server/ops.json
date > ../scripts/.ab_round2_done
