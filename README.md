# Nasi Goreng Cak Di

Game masak nasi goreng kaki lima dari sudut pandang penjualnya. Dimainkan di browser, laptop dan HP.

## Tahap 1, bagian 2: proses masak

Pemain memasak sendiri dari wajan kosong: minyak, telur, bumbu halus, nasi putih, sayur dan ayam, lalu saus dan kecap. Urutannya bebas. Nasi berubah oranye hanya di bagian yang teraduk dengan saus. Belum ada pesanan, uang, nilai, atau gagal.

| Aksi | Laptop | HP |
|---|---|---|
| Ambil bahan atau botol | Klik bendanya | Ketuk bendanya; untuk peti botol, pilih dari daftar |
| Tuang | Tahan klik di wajan, lepas untuk berhenti | Tahan jari di wajan |
| Aduk | Tahan klik lalu gerakkan. Klik sekali membuat sutil menempel terus | Geser jari |
| Lempar wajan | Spasi | Tombol Lempar |
| Atur api | Gulir, atau tombol 1, 2, 3 | Tombol Api |
| Ulang dari kosong | R | Tombol Ulang |

### Menjalankan

```
npm install
npm run dev
npm run build
```

### Isi `src/`

- `fisika.js`: butiran nasi, wajan, dan sutil
- `nasi.js`: gambar butir nasi dan potongan bahan
- `masak.js`: panas, cairan, kematangan, dan rasa yang menempel di tiap butir (tanpa gambar)
- `cairan.js`: genangan minyak, telur, dan saus, serta kucuran dari botol
- `benda.js`, `ambil.js`: benda yang bisa diambil; tangan kanan mengambil dan menuang, tangan kiri memegang wajan dan memutar keran
- `suara.js`: suara berlapis yang mengikuti keadaan wajan
- `wajan.js`, `rombong.js`, `api.js`, `tangan.js`, `bahan.js`: benda, api, tangan, dan bahannya
- `makanan.js`, `botol.js`: bentuk nasi dan bahan, serta botol kecap, saus, dan minyak ikan
- `alat/`: skrip pembuat aset (tangan, makanan, label botol), lihat `alat/README.md`
- `kontrol.js`: mouse, trackpad, sentuhan, dan papan tombol
- `main.js`: menyatukan semuanya

### Uji

- `node uji/fisika.mjs`: fisika nasi
- `node uji/masak.mjs [ringan]`: resep lengkap tanpa gambar
- `npx vite --port 5199`, lalu `node uji/hp.cjs <folder>` untuk kontrol sentuh, `node uji/mouse.cjs` untuk mouse, `node uji/ikon.cjs` untuk letak ikon dan pengatur api, `node uji/bunyi.cjs [mouse|sentuh]` untuk bunyi pukulan dan adukan, `node uji/lengan.cjs [aduk|bahan|botol]` untuk memeriksa sendi lengan di tiap frame, `node uji/ambil.cjs mouse|sentuh|acak` untuk mengambil dan menuang, `node uji/masak.cjs <folder>` untuk foto tiap langkah masak, `node uji/suara.cjs <berkas.wav>` untuk merekam suaranya, `node uji/jadi.cjs <folder> <port> masak|tombol` untuk hasil build, dan `node uji/adegan.cjs <folder>` untuk foto adegan (perlu Playwright)

Lisensi aset dan pustaka ada di `public/lisensi.txt`.
