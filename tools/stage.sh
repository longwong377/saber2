#!/usr/bin/env bash
# Lays one build of Wolfnote out for the web: tools/stage.sh <tree> <version> <site folder> [front]
# Every build has its own folder, so a page never runs with half of one build and half of the next.
# "front" makes it the one the link opens.
set -euo pipefail
tree=$1; ver=$2; out=$3/wolfnote; b=$out/b/$ver
mkdir -p "$b" "$out/assets/menu"
cp -r "$tree/src" "$b/"
[ -d "$tree/assets/voices" ] && mkdir -p "$out/assets/voices" && cp "$tree"/assets/voices/* "$out/assets/voices/"
grep -rlE "\.\./(vendor|assets)/" "$b/src" | xargs -r sed -i -E "s#\.\./(vendor|assets)/#../../../\1/#g"
if [ "${4:-}" = front ]; then
  cp -r "$tree/vendor" "$out/"; cp -r "$tree/assets/fonts" "$out/assets/"; cp "$tree"/assets/menu/wolfnote*.webp "$out/assets/menu/"
  sed "s#\./src/#./b/$ver/src/#g" "$tree/index.play.html" > "$out/index.html"
  # shapes that came cut (tools/cutweb.mjs), if there are any: the page asks for the ones it needs instead of carving them
  if [ -n "${CUT:-}" ] && [ -d "$CUT" ]; then
    n=$(ls "$CUT" | head -1); mkdir -p "$out/cut"; cp -r "$CUT/$n" "$out/cut/"
    sed -i "s#<script type=\"module\" src=#<script>globalThis.WOLF_CUT = './cut/$n/';</script>\n&#" "$out/index.html"
    grep -q WOLF_CUT "$out/index.html"
  fi
  # a page someone already has open from before builds had folders
  cp -r "$tree/src" "$out/"
fi
