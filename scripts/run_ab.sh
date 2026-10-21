#!/bin/bash
# Generic A/B round: scripts/run_ab.sh <name> <firstSlot> <lastSlot> "<ARMS>" [minutes=30]
# Waits for any running eval, runs on up to 4 instances (eval's auto picks what fits the free RAM), logs to ../<name>.log, marker scripts/.<name>_done
name=$1 first=$2 last=$3 arms=$4 minutes=${5:-30}
cd "$(dirname "$0")/../bot"
while powershell -NoProfile -Command "if (Get-CimInstance Win32_Process | Where-Object { \$_.Name -eq 'node.exe' -and \$_.CommandLine -match 'eval\.js' }) { exit 0 } else { exit 1 }"; do sleep 60; done
git checkout -- ../server/diamonds.properties ../server/server.properties ../server/ops.json
export LONGRUN=1 TELEMETRY=1 MC_HEAP_GB=3
ARMS="$arms" node eval.js "$first" "$last" 12 "$minutes" auto > "../$name.log" 2>&1
git checkout -- ../server/diamonds.properties ../server/server.properties ../server/ops.json
date > "../scripts/.${name}_done"
