// Semua kalimat yang dibaca pemain, dalam bahasa Indonesia. Bahasa lain = berkas baru di folder ini dengan kunci yang sama.
// {isi}, {nama}, dan seterusnya diganti saat ditampilkan. {s} = "Klik" di laptop, "Sentuh" di HP. \n = pindah baris di balon.
export default {
  kategori: { botol: 'Botol dan bumbu', sayur: 'Sayur', lauk: 'Telur dan ayam', pokok: 'Nasi dan mi' },
  bahan: { minyak: 'Minyak goreng', bumbu: 'Bumbu halus', sambal: 'Saus sambal', tomat: 'Saus tomat', kecap: 'Kecap manis', asin: 'Kecap asin', ikan: 'Minyak ikan', sawi: 'Sawi', kol: 'Kol', tauge: 'Tauge', telur: 'Telur', ayam: 'Ayam suwir', nasi: 'Nasi putih', mi: 'Mi telur' },
  pelengkap: { timun: 'Timun', cabai: 'Cabai rawit' },
  menu_masakan: { biasa: 'Nasi goreng', mawut: 'Nasi goreng mawut' },
  s: { klik: 'Klik', sentuh: 'Sentuh' },

  layar: { judul: 'Wajan nasi goreng dari sudut pandang penjual', memuat: 'Menyalakan kompor…', putar: 'Putar HP-mu ke samping', gagal: 'Game gagal dimuat. Coba buka di Chrome atau Safari versi terbaru.', pulih: 'Grafisnya sempat mati. Menyalakan lagi…' },
  tombol: { kembali: 'Kembali ke wajan', buka_lipatan: 'Buka lipatan terakhir', porsi: 'Isi satu bungkus', angka: 'Isi kresek', lempar: 'Lempar wajan', api: 'Besar api', api0: 'Api kecil', api1: 'Api sedang', api2: 'Api besar', keran: 'Keran gas' },
  menu: { nama: 'Menu', cara: 'Cara masak', ulang: 'Ulang dari kosong', suara: 'Suara', nyala: 'Nyala', mati: 'Mati', detail: 'Detail', tinggi: 'Tinggi', ringan: 'Ringan', fps: 'FPS', terendah: ', terendah {n}' },

  hud: { nama: 'Kualitas masakan', matang: 'Kematangan', rasa: 'Rasa', kosong: 'Belum ada nasi', tingkat_matang: ['Kurang matang', 'Matang', 'Gosong'], tingkat_rasa: ['Belum dibumbui', 'Tidak enak', 'Kurang enak', 'Biasa saja', 'Enak', 'Istimewa'] },
  // yang belum pas dari sebuah masakan; `masih` dipakai kalau masih bisa diperbaiki dengan menambah sesuatu
  nilai: {
    masih: 'Masih {isi}', dan: ' dan ',
    sebab: { mentah: 'belum matang', gosong: 'gosong', tanpa_bumbu: 'belum dibumbui', belum_rata: 'belum rata', kurang_asin: 'kurang asin', kurang_manis: 'kurang manis', kurang_pedas: 'kurang pedas', kurang_gurih: 'kurang gurih', lebih_asin: 'terlalu asin', lebih_manis: 'terlalu manis', lebih_pedas: 'terlalu pedas', lebih_gurih: 'terlalu gurih' },
  },

  ambil: { taruh: 'Taruh lagi', wajan_penuh: 'Wajan sudah penuh', cara: '{nama}: {s} wajan untuk {apa}', untuk: { telur: 'memecah', jumput: 'melempar', botol: 'menuang, tahan untuk lebih banyak', sendok: 'memasukkan' } },
  pembeli: {
    angka1: 'satu', angka2: 'dua', angka3: 'tiga', angka4: 'empat',
    minta1: 'Bang, {menu} {kata} ya', minta2: '{kata} {menu}, Bang. Dibungkus', minta3: 'Bang, pesan {menu} {kata}',
    ringkas: '{n} {menu}', pesanannya: 'Pesanannya {n} {menu}', beda: 'Isi kreseknya beda. Pesanannya {n} {menu}', serahkan: '{s} kreseknya untuk menyerahkan', isi_beda: 'Pesanannya {menu}', uang: 'Uang',
  },
  bungkus: { nasi_habis: 'Nasinya habis, masak lagi dulu', porsi_dulu: 'Penuhi porsinya dulu', buka_dulu: 'Buka lagi dulu: geser lipatannya ke {arah}', giliran: 'Sekarang giliran {nama} dulu', di_atas_nasi: '{nama} ditaruh di atas nasi yang sudah di kertas', sudah_cukup: '{nama}nya sudah cukup', isi_dulu: 'Masukkan bungkusannya dulu', arah: { bawah: 'bawah', atas: 'atas', kanan: 'kanan', kiri: 'kiri' } },

  ukur: {
    judul: 'Hasil ukur', sedang: 'Mengukur {i} dari {n}. Biarkan sampai selesai', pesan: 'Screenshot halaman ini. Persen = beban yang hilang kalau bagian itu dimatikan',
    ringkas: '{fps} FPS (layar {layar}) · {w}×{h} @{d} · {beban} · hitungan {fisika} ms (butir {butir}) · siap {siapkan} ms',
    baris: { semua: 'Semua menyala', bayangan: 'Bayangan tidak digambar ulang', lampu: 'Tanpa semua lampu kecil', efek: 'Tanpa efek kamera', halus: 'Tanpa penghalus tepi', separuh: 'Penghalus tepi separuh', buram: 'Ketajaman rendah', api: 'Tanpa api dan asap', nasi: 'Tanpa isi wajan', rombong: 'Tanpa rombong', tangan: 'Tanpa tangan', pembeli: 'Tanpa pembeli', gabung: 'Bayangan dan penghalus tepi', semua_akhir: 'Semua menyala, diulang' },
  },

  belajar: {
    lewati: 'Lewati tutorial', tawaran: 'Belajar masak dulu?', mulai: 'Mulai', tidak: 'Lewati', selesai: 'Satu kresek jadi!', bebas: 'Main bebas', ulangi: 'Ulangi',
    giliran: 'Sekarang giliran {nama} dulu', sekarang: 'Sekarang: {apa}', wajan: '{s} wajannya',
    bahan: '{s} {nama}', bahan_lagi: '{s} {nama} lagi', pilih: 'Pilih {nama}', masukkan: { botol: '{s} wajan\nuntuk menuang', telur: '{s} wajan untuk\nmemecah telurnya', sendok: '{s} wajan\nuntuk memasukkan', jumput: '{s} wajan\nuntuk memasukkan' },
    cara_aduk_klik: 'Tahan klik, lalu\naduk telurnya', cara_aduk_sentuh: 'Geser jari untuk\nmengaduk telurnya', cara_lempar: '{s} untuk\nmelempar wajan', lempar_lagi: 'Sekali lagi', kertas_lagi: '{s} kertasnya lagi', porsi_lagi: 'Lagi, sampai\nbarnya penuh',
    langkah: {
      aduk_telur: 'Aduk telurnya', aduk_bumbu: 'Aduk bumbunya', aduk_nasi: 'Aduk nasinya', besarkan_api: 'Besarkan apinya', lempar: 'Lempar 2 kali', aduk_oranye: 'Aduk sampai oranye',
      kertas: '{s} kertasnya\nuntuk membungkus', porsi: '{s} untuk\nmenaruh satu sutil', timun: '{s} timunnya', cabai: '{s} cabai rawitnya', bawah: 'Geser ke bawah', atas: 'Geser ke atas', kanan: 'Geser ke kanan', kiri: 'Geser ke kiri', tutup: 'Tutup, geser ke bawah', karet: 'Ambil karet',
      kresek: '{s} kreseknya', isi: '{s} bungkusannya', ikat: 'Cukup? {s} kresek',
    },
  },
};
