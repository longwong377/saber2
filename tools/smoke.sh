#!/bin/bash
# Every kind of field, giant and last fight, played for a few seconds without a browser. It looks for crashes, nothing else.
#   LAB_CACHE=/tmp/shapes bash tools/smoke.sh [seconds each]        about ten minutes on four cores
cd "$(dirname "$0")/.."; export LAB_CACHE=${LAB_CACHE:-/tmp/wolf-shapes}; T=${1:-20}; O=$(mktemp -d); J=(
  "good:cull:saffron:0 good:hold:canyon:3 good:hunt:ribs:4 good:fires:firs:3 good:spires:nave:4 good:front:bells:4 good:rival:coast:4"
  "good:giant+giant:ashen:5 good:giant+bore:canyon:5 good:giant+king:firs:5 good:giant+organG:wheat:5 good:giant+queen:marsh:5"
  "good:duel+baton:coast:9 good:duel+pair:nave:9 good:duel+ride:saffron:9 good:duel+choir:bells:9 good:duel+mirror:firs:9"
  "good:l_cart:saffron:3 good:l_kite:saffron:3 good:l_beam:glass:3 good:l_glass:glass:3 good:l_vent:ashen:3 good:l_ember:ashen:3 good:l_track:firs:3 good:l_tree:firs:3"
  "good:l_shaft:nave:3 good:l_plate:nave:3 good:l_boat:tide:3 good:l_lamps:tide:3 good:l_feather:canyon:3 good:l_gale:canyon:3 good:l_lamp:marsh:3 good:l_sleep:marsh:3"
  "good:l_song:ribs:3 good:l_worm:ribs:3 good:l_roll:bells:3 good:l_peal:bells:3 good:l_stack:wheat:3 good:l_blaze:wheat:3 good:l_oil:coast:3 good:l_land:coast:3")
i=0; for j in "${J[@]}"; do echo "$i|$j"; i=$((i+1)); done | xargs -P 3 -d '\n' -I{} bash -c 'x="{}"; for k in ${x#*|}; do timeout 200 node --import ./tools/lab-hook.mjs tools/lab-fight.mjs $k --n 1 --sec '$T' --real 120 --god --pack > '$O'/${k//:/_} 2>&1 || true; if grep -qE "[A-Za-z]*Error" '$O'/${k//:/_} || ! grep -q "life left" '$O'/${k//:/_}; then echo "BROKEN $k"; grep -m1 -A3 -E "Error" '$O'/${k//:/_} | cut -c1-220; else echo "ok $k"; fi; done' | tee $O/all; echo; grep -c "^ok" $O/all; ! grep -q BROKEN $O/all && echo "all fields run"
