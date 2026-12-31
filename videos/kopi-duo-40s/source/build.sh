#!/bin/bash
# build.sh RENDERS_DIR WORK_DIR : canvas frames (4 workers) -> encode with audio.wav in WORK_DIR
set -e; cd "$(dirname "$0")"; export NODE_PATH=$(npm root -g); rm -rf $2/f; mkdir -p $2/f
for i in 0 1 2 3; do node render.js $1 $2/f range $((i*300)) $((i*300+300)) & P="$P $!"; done; for p in $P; do wait $p; done
ls $2/f | wc -l
