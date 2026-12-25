#!/bin/bash
# runs one browser script when a slot is free (2 slots): bash b.sh node hud.mjs ...
cd /tmp/claude-0/s/969735035246/scratchpad; . ./env.sh
while :; do for i in 1 2 3; do exec 9>.slot$i; if flock -n 9; then timeout ${T:-100} "$@"; exit; fi; done; sleep 2; done
