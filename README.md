# Nasi Goreng Cak Di

Game masak nasi goreng kaki lima dari sudut pandang penjualnya. Dimainkan di browser, laptop dan HP.

## Tahap 1: memasak dan membungkus

Pemain memasak sendiri dari wajan kosong: minyak, telur, bumbu halus, nasi putih, sayur dan ayam, lalu saus dan kecap. Bahannya dibagi empat kategori menurut letaknya di rombong; menyentuh salah satunya membuka daftar nama di sebelahnya. Urutannya bebas. Mi telur boleh ditambahkan untuk nasi goreng mawut. Nasi berubah oranye hanya di bagian yang teraduk dengan saus.

Setelah nasinya jadi, tepi kertas di meja menyala. Empat sutil nasi memenuhi bar porsi. Di atasnya boleh ditaruh irisan timun dan cabai rawit, lalu kertasnya dilipat, dikaret, dan ditaruh di kanan meja. Selama belum dikaret, tiap lipatan bisa dibuka lagi, misalnya karena timunnya lupa. Kertas berikutnya diambil sendiri dari rak. Kematangan dan rasanya dinilai. Belum ada pembeli, pesanan, atau gagal; uang dan pesanan baru disiapkan aturannya.

| Aksi | Laptop | HP |
|---|---|---|
| Ambil bahan atau botol | Klik bendanya lalu pilih namanya, atau tombol B dan panah | Ketuk bendanya lalu pilih namanya |
| Tuang | Tahan klik di wajan, lepas untuk berhenti | Tahan jari di wajan |
| Aduk | Tahan klik lalu gerakkan. Klik sekali membuat sutil menempel terus | Geser jari |
| Lempar wajan | Spasi | Tombol Lempar |
| Atur api | Gulir, atau tombol 1, 2, 3 | Tombol Api |
| Mulai membungkus | Klik kertas di meja | Sentuh kertasnya |
| Isi porsi | Klik di mana saja, atau spasi | Sentuh di mana saja |
| Timun, cabai rawit | Klik bendanya setelah porsinya penuh, atau T dan C | Sentuh bendanya setelah porsinya penuh |
| Lipat | Seret ke bawah, atas, kanan, kiri, bawah, atau tombol panah | Geser dengan arah yang sama |
| Ambil karet | Klik karet di paku, atau spasi | Sentuh karetnya |
| Buka lipatan terakhir | Pegang lipatannya, seret ke arah kebalikannya; atau panah kiri atas, Hapus, Esc | Pegang lipatannya, geser ke arah kebalikannya; atau panah kiri atas |
| Kembali ke wajan | Panah kiri atas, atau Esc, saat belum ada lipatan | Panah kiri atas |
| Ulang dari kosong | R, atau ikon gear | Ikon gear |
| Cara masak, suara, detail, fps | Ikon gear di kanan atas | Ikon gear di kanan atas |

### Menjalankan

```
npm install
npm run dev
npm run build
```

### Susunan kode

- `src/data/`: bahan, takaran, resep, harga, urutan tutorial, dan semua kalimat
- `src/inti/`: aturan tanpa gambar: `fisika.js` (butiran nasi), `masak.js` (panas, cairan, kematangan), `rasa.js` (penilaian), `bungkusan.js`, `warung.js` (pesanan, kresek, uang)
- `src/jaringan/`: satu pintu ke server, dan server lokal di dalam game
- `src/perangkat/`: simpanan pemain, jeda, pemulihan grafis, mode tanpa internet
- `src/tampilan/`: gambar, suara, tangan, sentuhan, dan tombol
  - `panggung.js`: penggambar, kamera, dan efeknya; `pasangteks.js`: mengisi kalimat di halaman; `kontrol.js`: mouse, trackpad, sentuhan, papan tombol; `letak.js`: letak benda di rombong
  - `nasi.js`, `cairan.js`, `api.js`, `semburan.js`, `wajan.js`, `keran.js`: isi wajan, genangan, api, asap, dan kompornya
  - `benda.js`, `ambil.js`, `tangan.js`: benda yang bisa diambil, dan tangan yang mengambilnya
  - `kertas.js`, `bungkus.js`, `tabur.js`, `pelengkap.js`, `kresek.js`, `isikresek.js`: membungkus sampai masuk kresek
  - `area.js`, `belajar.js`, `balon.js`, `pendar.js`, `hud.js`, `menu.js`: daftar bahan, tutorial, indikator, dan menu
  - `rombong.js`, `botol.js`, `makanan.js`, `bahan.js`, `suara.js`: rombong, botol, bentuk makanan, permukaan, dan suara
- `src/main.js`: menyatukan semuanya
- `alat/`: pembuat aset (lihat `alat/README.md`), `luring.js` untuk mode tanpa internet, `tayang.sh` untuk menayangkan

Aturan antar bagian, cara pindah ke server asli, dan rencana iOS dan Android ada di [docs/arsitektur.md](docs/arsitektur.md).

### Uji

```
npm run uji         # aturan, tanpa layar
npm run uji:main    # permainan sungguhan di browser, perlu Playwright
npm run uji:jadi    # hasil build, termasuk tanpa internet
```

Daftarnya di `uji/daftar.txt`; penjelasan tiap uji ada di baris pertama berkasnya. GitHub menjalankan semuanya setiap kali kode didorong, lalu memperbarui link percobaan kalau semuanya lolos.

Untuk tahu apa yang berat di perangkat tertentu, buka link percobaan dengan tambahan `?ukur` di belakangnya: game memasak sendiri sekitar satu menit, lalu menampilkan tabel.

Lisensi aset dan pustaka ada di `public/lisensi.txt`.
