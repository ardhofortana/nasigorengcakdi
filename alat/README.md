# Alat pembuat aset

Dipakai sekali untuk membuat isi `public/assets`; game tidak membutuhkannya saat berjalan.
Butuh Python 3 dengan `numpy`, `Pillow`, dan `bpy` (Blender sebagai modul).

- `tangan/`: lengan anatomi MakeHuman (CC0) dipose menggenggam gagang, dihaluskan, kulitnya dilukis, lalu diekspor.
  Data MakeHuman tidak ikut disimpan; tunjuk foldernya lewat variabel `MAKEHUMAN`.
  Urutan: `genggam.py` → `halus.py <nama> 1|2` → `kulit.py <nama> 2048` → `bake.py <nama> ao` → `jadi.py <nama> 2048` → `ekspor.py <nama>`.
- `makanan/model.py <keluaran.json>`: gumpalan nasi, telur, sawi, kol, ayam, dengan bayangan sela dari Cycles.
- `botol/`: `label.cjs` mencetak label, `usang.py` membuatnya tampak lama dipakai. Bentuk botolnya ada di `src/botol.js`.
  Pose tambahan (menggenggam botol, telur, dan tangan terbuka) dibuat dengan `genggam.py` dan `pose_buka.py`, lalu ikut diekspor: `ekspor.py kanan botol`, `ekspor.py kiri telur buka keran sendok`.
  `pose_keran.py .032` membuat genggaman roda keran LPG, `pose_sendok.py` menjepit sendok teh.
- `suara/`: `daftar.tsv` berisi kalimat permintaan untuk ElevenLabs Sound Effects; `olah.py <folder mentah>` memotong, meratakan, dan membuat putarannya mulus.
