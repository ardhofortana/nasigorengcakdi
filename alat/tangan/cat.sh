#!/usr/bin/env bash
# Warna, tonjolan, dan bayangan sela kulit satu tangan, lalu disimpan sebagai webp. Pakai (variabelnya sama dengan susun.sh):
#   bash alat/tangan/cat.sh kanan|kiri
set -eu; n=$1; T=$(cd "$(dirname "$0")" && pwd); export PYTHONPATH=$T; cd "$KERJA"
$BP "$T/halus.py" $n 2; $PY "$T/kulit.py" $n 2048; $BP "$T/bake.py" $n ao; $PY "$T/jadi.py" $n 2048
$PY - $n "$T/../../public/assets" <<'P'
import sys
from PIL import Image
n,tujuan=sys.argv[1:]
for k,U,q in(('warna',(1024,2048),88),('normal',(1024,2048),90),('orm',(1024,),88)):
    a=Image.open(f'{n}_{k}.png').convert('RGB')
    for u in U: a.resize((u,u),Image.LANCZOS).save(f'{tujuan}/kulit_{n}_{k}_{u}.webp',quality=q,method=5)
P
