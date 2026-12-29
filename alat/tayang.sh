#!/usr/bin/env bash
# Menaruh hasil build ke salinan branch gh-pages: bash alat/tayang.sh coba|resmi <folder gh-pages>
# resmi = akar situs, coba = folder coba/. Yang satu tidak pernah menyentuh yang lain. Menyimpan dan mendorongnya dilakukan pemanggilnya.
set -euo pipefail; saluran=$1; tujuan=$(cd "$2" && pwd); cd "$(dirname "$0")/.."; [ -e "$tujuan/.git" ] || { echo "$tujuan bukan salinan git"; exit 1; }
case $saluran in coba | resmi) ;; *) echo "pakai: coba atau resmi"; exit 1 ;; esac
VITE_SALURAN=$saluran node node_modules/vite/bin/vite.js build --outDir "dist-$saluran" --emptyOutDir; touch "$tujuan/.nojekyll"
if [ "$saluran" = coba ]; then rm -rf "${tujuan:?}/coba"; cp -r dist-coba "$tujuan/coba"; else find "$tujuan" -mindepth 1 -maxdepth 1 ! -name .git ! -name .nojekyll ! -name coba -exec rm -rf {} +; cp -r dist-resmi/. "$tujuan/"; fi
