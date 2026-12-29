#!/usr/bin/env bash
# Menjalankan uji di uji/daftar.txt: bash uji/semua.sh aturan|main|jadi
#   JALUR=3 berapa uji sekaligus, BATAS=100 detik paling lama tiap uji, BAGI=1/4 hanya seperempat pertama (untuk dibagi ke beberapa mesin),
#   LAMBAT=3 semua batas tunggu di dalam uji dikali tiga, untuk mesin yang lambat
set -u; cd "$(dirname "$0")/.."; kelompok=${1:-aturan}; JALUR=${JALUR:-3}; BATAS=${BATAS:-100}; IFS=/ read -r ke dari <<< "${BAGI:-1/1}"; export BATAS HASIL; HASIL=$(mktemp -d "${TMPDIR:-/tmp}/ujiXXXXXX")
[ "$kelompok" = jadi ] && JALUR=1 # hasil build diuji dengan waktu sungguhan, jadi tidak boleh berebut prosesor
mapfile -t P < <(grep "^$kelompok |" uji/daftar.txt | cut -d'|' -f2- | awk -v k="$ke" -v d="$dari" '(NR - 1) % d == k - 1'); server=
[ "${LAMBAT:-1}" -gt 1 ] && export LAMBAT NODE_OPTIONS="--require $PWD/uji/lambat.cjs"
nyala() { curl -s -o /dev/null "http://localhost:$1/"; }
hidupkan() { nyala "$1" && return; node node_modules/vite/bin/vite.js "${@:2}" --port "$1" --strictPort > "$HASIL/server.log" 2>&1 & server=$!; for _ in $(seq 60); do nyala "$1" && return; sleep 0.5; done; cat "$HASIL/server.log"; exit 1; }
case $kelompok in main) hidupkan 5199 ;; jadi) [ -f dist/index.html ] || node node_modules/vite/bin/vite.js build > /dev/null; hidupkan 5188 preview ;; esac; trap '[ -n "$server" ] && kill "$server" 2>/dev/null' EXIT
for i in "${!P[@]}"; do echo "${P[$i]}" > "$HASIL/$i.cmd"; done
seq 0 $((${#P[@]} - 1)) | xargs -P"$JALUR" -I{} bash -c 'a=$(date +%s); timeout "$BATAS" bash -c "$(cat "$HASIL/{}.cmd")" > "$HASIL/{}.out" 2>&1; echo "$? $(($(date +%s) - a))" > "$HASIL/{}.rc"'
gagal=0; for i in "${!P[@]}"; do read -r rc lama < "$HASIL/$i.rc"; [ "$rc" = 0 ] && echo "lolos ${lama}s ${P[$i]}" || { gagal=$((gagal + 1)); echo "GAGAL ${lama}s (keluar $rc) ${P[$i]}"; grep -v '^OK\|^ok' "$HASIL/$i.out" | cut -c1-400 | head -12; }; done
echo "$((${#P[@]} - gagal)) dari ${#P[@]} uji $kelompok lolos"; [ $gagal = 0 ]
