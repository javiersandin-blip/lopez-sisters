#!/bin/bash
# Regenera els models: Blender (sense finestra) -> GLB -> tools/assets.mjs (compressio meshopt i pressupost).
# Us: npm run models [-- carpeta-de-captures]
set -e
cd "$(dirname "$0")/.."
BLENDER="${BLENDER:-/Applications/Blender.app/Contents/MacOS/Blender}"
TMP="${TMP_MODELS:-/tmp/lopez-models}"
mkdir -p "$TMP" public/models
build() {
  "$BLENDER" -b --factory-startup --python-exit-code 1 --python "tools/blender/$1.py" -- "$TMP/$1.glb" ${2:+"$2"} > "$TMP/$1.log" 2>&1 || { grep -E "Error|Traceback|line " "$TMP/$1.log"; return 1; }
  grep -E "^TRI" "$TMP/$1.log" | tail -1 || true
}
build personatges "$1" & a=$!
build mon "$1" & b=$!
# the other worlds come out of mon.py too, with GLB=
altre() {
  GLB="$1" "$BLENDER" -b --factory-startup --python-exit-code 1 --python tools/blender/mon.py -- "$TMP/$1.glb" > "$TMP/$1.log" 2>&1 || { grep -E "Error|Traceback|line " "$TMP/$1.log"; return 1; }
}
wait $a; wait $b
altre terres & a=$!
altre girona & b=$!
altre colla & c=$!
wait $a; wait $b; wait $c
node tools/assets.mjs models "$TMP"
