# Alat pembuat aset

Dipakai sekali untuk membuat isi `public/assets`; game tidak membutuhkannya saat berjalan.
Butuh Python 3 dengan `numpy`, `Pillow`, dan `bpy` (Blender sebagai modul).

- `tangan/`: lengan anatomi MakeHuman (CC0) dipose menggenggam gagang, dihaluskan, kulitnya dilukis, lalu diekspor.
  Data MakeHuman tidak ikut disimpan; tunjuk foldernya lewat variabel `MAKEHUMAN`.
  Lengannya satu bentuk utuh dari tangan sampai atas siku; tulang dan batas gerak sendinya diatur di `src/tampilan/tangan.js`.
  Genggamannya ditulis di `pose.py` (tekukan tiap jari, letak gagang) dan dihitung oleh `pegang.py`: semua ruas jari menyentuh bendanya tanpa menembus. Hasilnya `genggaman_<nama>.json`.
  Sesudah itu `susun.sh` menghaluskan semua pose dan mengekspornya, lalu `cat.sh kanan` dan `cat.sh kiri` melukis kulitnya. Nama yang dipakai game: `kanan` (sutil), `saji`, `botol`, `telur` (juga menjumput), `jepit`, `sendok`, `datar`, `buka`; untuk tangan kiri `kiri` (gagang wajan), `keran`, `buka`.
- `pembeli/`: badan pembeli (leher ke bawah, tanpa kepala) dari MakeHuman (CC0). Bajunya dipotong dari permukaan badan, dilonggarkan, lalu disimulasikan jatuh di Blender.
  Siapkan `MAKEHUMAN`, `KERJA=<folder kerja>` untuk hasil sementaranya, dan `PYTHONPATH=alat/pembeli:alat/tangan`. Pose kuncinya ditulis di `orang.py`, gerak di antaranya disambung `src/tampilan/orang.js`.
  Urutan: `jahit.py kaus|hijab 46` → `kerudung.py 46` (hijab saja) → `ekspor.py <nama> public/assets/orang` → `rapikan_tepi.py hijab public/assets/orang` → `sambung_leher.py kaus public/assets/orang` → `halus_dada.py kaus public/assets/orang`.
  `ganti_pose.py <nama> public/assets/orang <pose> L|R` mengganti pose satu lengan saja tanpa menjahit ulang bajunya.
- `makanan/model.py <keluaran.json>`: gumpalan nasi, telur, sawi, kol, ayam, dengan bayangan sela dari Cycles.
- `botol/`: `label.cjs` mencetak label, `usang.py` membuatnya tampak lama dipakai. Bentuk botolnya ada di `src/tampilan/botol.js`.
  Pose tambahan (menggenggam botol, telur, dan tangan terbuka) dibuat dengan `genggam.py` dan `pose_buka.py`, lalu ikut diekspor: `ekspor.py kanan botol telur buka sendok datar saji`, `ekspor.py kiri keran`.
  `pose_keran.py .032` membuat genggaman roda keran LPG, `pose_sendok.py` menjepit sendok teh dan tepi kertas, `pose_datar.py` telapak rata menekan kertas, `pose_saji.py` memegang sutil dengan telunjuk di atas gagang.
- `suara/`: `daftar.tsv` berisi kalimat permintaan untuk ElevenLabs Sound Effects; `olah.py <folder mentah>` memotong, meratakan, dan membuat putarannya mulus.
- `api/`: api dan asap dari simulasi Blender, diputar di game oleh `src/tampilan/semburan.js`. Butuh Blender resmi 5.3 (modul `bpy` dari pip gagal menghitung gas). Untuk tiap nama `sambar`, `lidah`, `asap`, `kepul`:
  1. `blender -b --factory-startup -t 1 -P simulasi.py -- <nama> <petak> <folder>` (petak yang dipakai: sambar 112, lidah 100, asap 80, kepul 84);
  2. `python3 lembar.py <nama> <folder> ../../public/assets/api` memproyeksikan dari sudut kamera game, menyambung putarannya, dan menulis lembar gambar, versi kecil untuk HP, serta data arah gerak.
- `jalan/`: latar jalan malam (ruko, gapura gang, tiang listrik) yang dimodelkan di Blender lalu dirender jadi satu panorama dari mata penjual. Nama dan tulisan di papan semuanya karangan. Foto acuannya tidak ikut disimpan.
  1. Unduh tekstur 2k (`_diff.jpg`) dan model 1k (glTF) dari Poly Haven; namanya tertulis di `bangun.py`.
  2. `python3 papan.py <huruf.ttf> <folder papan> <folder tekstur>` mencetak papan, spanduk, stiker, dan paving.
  3. `blender -b --factory-startup -P bangun.py -- <tekstur> <papan> <model> <keluar.exr> pano 3072 48` merender panorama (sekitar 15 menit tanpa kartu grafis). Mode `sudut` dan `foto` untuk pratinjau cepat, dilihat dengan `lihat.py`.
  4. `python3 jadi.py <keluar.exr> ../../public/assets` menulis `jalan.webp` dan `jalan_kecil.webp` (detail Ringan). Sudut dan letak mata harus sama dengan `src/tampilan/jalan.js`.
