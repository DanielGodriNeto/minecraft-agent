#!/bin/bash
# Runs the next waiting experiment of docs/night-queue.md. Safe to call from cron: does nothing if a run is active or the queue is empty.
cd "$(dirname "$0")/.." || exit 1
Q=docs/night-queue.md
LOCK=logs/night/.lock
mkdir -p logs/night
while [ -e logs/night/PAUSE ]; do sleep 30; done
[ -e "$LOCK" ] && tasklist 2>/dev/null | grep -qi java && { echo "busy"; exit 0; }
rm -f "$LOCK"
line=$(grep -m1 '^- \[ \]' "$Q") || { echo "queue empty"; exit 0; }
IFS='|' read -r head cfg arms <<<"$line"
name=$(echo "$head" | sed 's/^- \[ \] *//; s/ *$//')
read -r first last bots minutes inst <<<"$cfg"
arms=$(echo "$arms" | sed 's/^ *//; s/ *$//')
sed -i "s/^- \[ \] $name |/- [~] $name |/" "$Q"
touch "$LOCK"
log="logs/night/$name.log"
(cd bot && MC_HEAP_GB=2 MAX_INSTANCES=8 ARMS="$arms" node eval.js "$first" "$last" "$bots" "$minutes" "$inst") > "$log" 2>&1
git checkout -- server/diamonds.properties server/server.properties server/ops.json 2>/dev/null
control=${arms%%;*}
{ echo; echo "## $name ($(date '+%F %H:%M')) arms: $arms"; node analysis/measure/scenario_arms.js "$control" "$log"; } >> docs/night-log.md
sed -i "s/^- \[~\] $name |/- [x] $name |/" "$Q"
rm -f "$LOCK"
echo "finished $name"
