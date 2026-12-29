# Alat pembuat aset

Dipakai sekali untuk membuat isi `public/assets`; game tidak membutuhkannya saat berjalan.
Butuh Python 3 dengan `numpy`, `Pillow`, dan `bpy` (Blender sebagai modul).

- `tangan/`: lengan anatomi MakeHuman (CC0) dipose menggenggam gagang, dihaluskan, kulitnya dilukis, lalu diekspor.
  Data MakeHuman tidak ikut disimpan; tunjuk foldernya lewat variabel `MAKEHUMAN`.
  Lengannya satu bentuk utuh dari tangan sampai atas siku; tulang dan batas gerak sendinya diatur di `src/tampilan/tangan.js`.
  Urutan: `pose_genggam.py` atau `ulang.py` (mencari genggaman) → `halus.py <nama> 1|2` → `kulit.py <nama> 2048` → `bake.py <nama> ao` → `jadi.py <nama> 2048` → `ekspor.py <nama>`.
- `makanan/model.py <keluaran.json>`: gumpalan nasi, telur, sawi, kol, ayam, dengan bayangan sela dari Cycles.
- `botol/`: `label.cjs` mencetak label, `usang.py` membuatnya tampak lama dipakai. Bentuk botolnya ada di `src/tampilan/botol.js`.
  Pose tambahan (menggenggam botol, telur, dan tangan terbuka) dibuat dengan `genggam.py` dan `pose_buka.py`, lalu ikut diekspor: `ekspor.py kanan botol telur buka sendok datar saji`, `ekspor.py kiri keran`.
  `pose_keran.py .032` membuat genggaman roda keran LPG, `pose_sendok.py` menjepit sendok teh dan tepi kertas, `pose_datar.py` telapak rata menekan kertas, `pose_saji.py` memegang sutil dengan telunjuk di atas gagang.
- `suara/`: `daftar.tsv` berisi kalimat permintaan untuk ElevenLabs Sound Effects; `olah.py <folder mentah>` memotong, meratakan, dan membuat putarannya mulus.
- `api/`: api dan asap dari simulasi Blender, diputar di game oleh `src/tampilan/semburan.js`. Butuh Blender resmi 5.3 (modul `bpy` dari pip gagal menghitung gas). Untuk tiap nama `sambar`, `lidah`, `asap`, `kepul`:
  1. `blender -b --factory-startup -t 1 -P simulasi.py -- <nama> <petak> <folder>` (petak yang dipakai: sambar 112, lidah 100, asap 80, kepul 84);
  2. `python3 lembar.py <nama> <folder> ../../public/assets/api` memproyeksikan dari sudut kamera game, menyambung putarannya, dan menulis lembar gambar, versi kecil untuk HP, serta data arah gerak.
