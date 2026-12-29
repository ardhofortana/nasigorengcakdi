// Urutan belajar: memasak dulu, lalu membungkus. `teks` menunjuk kalimatnya di teks/ (belajar.langkah).
//   bahan   bahan yang harus dimasukkan, `kali` = berapa sentuhan
//   aduk    lama mengaduk (detik), `rata` = sampai nasinya oranye merata
//   api     besar api yang harus dipilih      lempar  berapa kali melempar wajan
//   bungkus tahap membungkus di meja
export const LANGKAH = [
  { bahan: ['minyak'] },
  { bahan: ['telur'] },
  { aduk: 2.2, teks: 'aduk_telur', cara: true },
  { bahan: ['bumbu'] },
  { aduk: 1.8, teks: 'aduk_bumbu' },
  { bahan: ['nasi'], kali: 2 },
  { aduk: 3, teks: 'aduk_nasi' },
  { bahan: ['ayam'] },
  { bahan: ['sawi', 'kol', 'tauge'] },
  { bahan: ['sambal'] },
  { bahan: ['kecap'] },
  { bahan: ['asin', 'ikan', 'tomat'] },
  { api: 2, teks: 'besarkan_api' },
  { lempar: 2, teks: 'lempar' },
  { aduk: 3.5, rata: true, teks: 'aduk_oranye' },
  { bungkus: 'kertas' },
  { bungkus: 'porsi' },
  { bungkus: 'timun' },
  { bungkus: 'cabai' },
  { bungkus: 'bawah' },
  { bungkus: 'atas' },
  { bungkus: 'kanan' },
  { bungkus: 'kiri' },
  { bungkus: 'tutup' },
  { bungkus: 'karet' },
  { bungkus: 'kresek' },
  { bungkus: 'isi' },
  { bungkus: 'ikat' },
];
