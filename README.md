# Nasi Goreng Cak Di

Game masak nasi goreng kaki lima dari sudut pandang penjualnya. Dimainkan di browser, laptop dan HP.

## Tahap 1, bagian 1: wajan dan tangan

Game 3D masak nasi goreng kaki lima dari sudut pandang penjual. Di bagian ini baru ada rombong, wajan, tangan, api, dan nasi yang bisa diaduk dan dilempar. Belum ada pesanan, uang, atau tantangan.

| Aksi | Laptop | HP |
|---|---|---|
| Aduk | Tahan klik lalu gerakkan. Klik sekali membuat sutil menempel terus | Geser jari |
| Lempar wajan | Spasi | Tombol Lempar |
| Atur api | Gulir, atau tombol 1, 2, 3 | Tombol Api |

### Menjalankan

```
npm install
npm run dev
npm run build
```

### Isi `src/`

- `fisika.js`: butiran nasi, wajan, dan sutil
- `nasi.js`: gambar butir nasi dan potongan bahan
- `wajan.js`, `rombong.js`, `api.js`, `tangan.js`, `bahan.js`: benda, api, tangan, dan bahannya
- `makanan.js`, `botol.js`: bentuk nasi dan bahan, serta botol kecap, saus, dan minyak ikan
- `alat/`: skrip pembuat aset (tangan, makanan, label botol), lihat `alat/README.md`
- `kontrol.js`: mouse, trackpad, sentuhan, dan papan tombol
- `main.js`: menyatukan semuanya

### Uji

- `node uji/fisika.mjs`: fisika nasi
- `npx vite --port 5199`, lalu `node uji/hp.cjs <folder>` untuk kontrol sentuh, `node uji/mouse.cjs` untuk mouse, dan `node uji/adegan.cjs <folder>` untuk foto adegan (perlu Playwright)

Lisensi aset dan pustaka ada di `public/lisensi.txt`.
