#!/usr/bin/env bash
# Bentuk halus semua pose lalu ekspor ke public/assets/tangan_*.json. Pakai:
#   MAKEHUMAN=<data MakeHuman> KERJA=<folder kerja> PY=<python: numpy, scipy, Pillow> BP=<python: bpy> bash alat/tangan/susun.sh
set -eu; T=$(cd "$(dirname "$0")" && pwd); export PYTHONPATH=$T; mkdir -p "$KERJA"; cd "$KERJA"
KANAN='kanan botol telur buka sendok datar saji jepit'; KIRI='kiri keran buka'
$PY "$T/ulang.py" $KANAN kiri keran
printf '%s\n' $KANAN kiri keran | xargs -P4 -I{} $BP "$T/halus.py" {} 1
$PY "$T/ekspor.py" $KANAN; $PY "$T/ekspor.py" $KIRI
