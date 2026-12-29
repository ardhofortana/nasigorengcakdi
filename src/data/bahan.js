// Semua bahan dan takarannya. Menambah bahan baru dimulai dari sini, lalu namanya di teks/, bendanya di tampilan/benda.js.
// Berkas di folder data hanya berisi data: tidak menggambar, tidak membaca layar, jadi server pun boleh memakainya.

// kategori = daftar yang muncul saat benda di rombong disentuh, menurut letaknya
export const KATEGORI = {
  botol: ['minyak', 'bumbu', 'sambal', 'tomat', 'kecap', 'asin', 'ikan'],
  sayur: ['sawi', 'kol', 'tauge'],
  lauk: ['telur', 'ayam'],
  pokok: ['nasi', 'mi'],
};
export const kategoriDari = Object.fromEntries(Object.entries(KATEGORI).flatMap(([a, isi]) => isi.map((i) => [i, a])));

// botol: `cair` jenis cairannya di wajan, `laju` ml per detik, `kuat` pekatnya, `sekali` lama satu kucuran untuk satu sentuhan (detik)
// sendok: `ml` bumbu, atau `butir` nasi dan `waktu` menuangnya. jumput: `butir` sekali ambil
export const BAHAN = {
  minyak: { jenis: 'botol', cair: 'minyak', laju: 14, kuat: 1, sekali: 1.1 },
  sambal: { jenis: 'botol', cair: 'saus', laju: 20, kuat: 1.05, sekali: 1.8 },
  tomat: { jenis: 'botol', cair: 'saus', laju: 20, kuat: 0.95, sekali: 1.8 },
  kecap: { jenis: 'botol', cair: 'kecap', laju: 9, kuat: 1, sekali: 1.15 },
  asin: { jenis: 'botol', cair: 'kecap', laju: 6, kuat: 0.45, sekali: 0.85 },
  ikan: { jenis: 'botol', cair: 'kecap', laju: 6, kuat: 0.22, sekali: 0.85 },
  bumbu: { jenis: 'sendok', ml: 4.5 },
  nasi: { jenis: 'sendok', butir: 320, waktu: 0.75 },
  mi: { jenis: 'jumput', butir: 90 },
  telur: { jenis: 'telur' },
  ayam: { jenis: 'jumput', butir: 45 },
  sawi: { jenis: 'jumput', butir: 60 },
  kol: { jenis: 'jumput', butir: 50 },
  tauge: { jenis: 'jumput', butir: 50 },
};

// ditaruh di atas nasi yang sudah di kertas: `sekali` = banyaknya tiap sentuhan, `maks` = paling banyak untuk satu bungkus
export const PELENGKAP = { timun: { sekali: 2, maks: 6 }, cabai: { sekali: 3, maks: 9 } };
