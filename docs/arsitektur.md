# Susunan kode dan arah ke depan

Satu kode untuk web, iOS, dan Android. Yang boleh berbeda di tiap tempat hanya `perangkat/` dan saluran di `jaringan/`.

## Lima bagian

| Folder | Isi | Boleh memakai |
|---|---|---|
| `src/data/` | Bahan, takaran, resep, menu, harga, urutan tutorial, semua kalimat | data |
| `src/inti/` | Aturan: fisika nasi, memasak, nilai rasa, isi bungkusan, warung | inti, data |
| `src/jaringan/` | `pintu.js` (satu-satunya jalan ke server) dan `lokal.js` (server di dalam game) | jaringan, inti, data |
| `src/perangkat/` | Simpanan pemain, jeda, pemulihan grafis, mode tanpa internet | perangkat |
| `src/tampilan/` | Gambar, suara, tangan, sentuhan, tombol | tampilan, inti, data, three |

`src/main.js` menyatukan semuanya. `inti`, `data`, dan `jaringan` tidak boleh memakai layar, jam, atau `Math.random`, supaya bisa dijalankan apa adanya di server. `uji/batas.mjs` menggagalkan uji kalau aturan ini dilanggar.

## Pesanan, uang, dan kresek

Tampilan tidak pernah mengubah uang sendiri. Ia mengirim permintaan lewat pintu, lalu server menjawab:

```
kresek diikat -> pintu.minta('kresek_jadi', { bungkus: [catatan, ...] }) -> { ok, kresek }
```

- Yang dikirim adalah **ukuran** (banyak nasi, takaran, kematangan), bukan nilainya. Server menghitung nilainya sendiri dengan `inti/bungkusan.js`.
- Tiap permintaan punya nomor. Kalau sinyal putus, permintaan yang sama dikirim ulang dengan nomor yang sama dan hanya dihitung sekali.
- Pesanan hanya bisa dibuat server (`pesanan_masuk`), dan dibayar menurut harga di `data/resep.js`.
- Butir nasi, tangan, dan api tidak pernah dikirim. Multiplayer hanya memerlukan pesanan, hasil masakan, uang, dan reputasi.

Permintaan yang ada: `masuk`, `kresek_jadi`, `meja_kosong`, `pesanan_masuk` (server saja), `serahkan`. Sekarang game baru memakai tiga yang pertama; pembeli belum ada.

**Pindah ke server asli:** jalankan `jalankan()` dari `inti/warung.js` di server, lalu beri `Pintu` sebuah saluran dengan `kirim(teks)` dan `padaPesan(f)` lewat WebSocket. Tampilan tidak berubah.

Batasnya: server bisa menghitung ulang nilai dan uang, tetapi belum bisa membuktikan bahwa ukuran masakan yang dikirim benar-benar dimasak. Untuk papan peringkat, itu perlu pemeriksaan tambahan.

## Simpanan pemain

Satu JSON bernomor versi, kunci `nasgor` (link percobaan memakai `nasgor-coba`): `{ versi, pemain, pengaturan, warung }`. `pemain` adalah nomor acak yang nanti dihubungkan ke akun.

Mengubah bentuknya: naikkan `VERSI` di `perangkat/simpanan.js`, tambahkan satu langkah di `NAIK`, dan tambahkan ujinya di `uji/warung.mjs`. Data yang rusak disisihkan, dan data dari game yang lebih baru tidak pernah ditulis ulang.

## Menambah sesuatu

- **Bahan:** `data/bahan.js`, namanya di `data/teks/id.js`, bendanya di `tampilan/benda.js` dan `tampilan/rombong.js`.
- **Harga atau menu:** `data/resep.js`. Harga yang sekarang sementara.
- **Bahasa:** salin `data/teks/id.js`, terjemahkan, daftarkan di `data/teks.js`. `uji/batas.mjs` menyebut kunci yang tertinggal.

## Tanpa internet

`alat/luring.js` membuat `sw.js` saat build. Selama ada internet, halaman dan berkasnya selalu diambil dari server, jadi versi baru langsung muncul. Simpanannya hanya dipakai kalau internet mati atau server tidak menjawab dalam 4 detik.

## Link resmi dan link percobaan

| Link | Isi | Diperbarui |
|---|---|---|
| `/nasigorengcakdi/coba/` | Branch kerja `claude/**` | Otomatis oleh GitHub setelah semua uji lolos |
| `/nasigorengcakdi/` | Versi yang sudah disetujui | Sengaja, lewat `alat/tayang.sh resmi` |

Keduanya di branch `gh-pages`, dengan simpanan pemain dan berkas luring yang terpisah.

## iOS dan Android

Rencananya dibungkus dengan Capacitor, memakai hasil `npm run build` yang sama. Yang perlu diganti hanya `wadahBrowser()` di `perangkat/simpanan.js` (penyimpanan aplikasi). Mode tanpa internet mati sendiri di dalam aplikasi, karena semua berkasnya sudah ikut.

Yang belum ada: akun, server online, pembayaran, dan pembungkus aplikasinya.
