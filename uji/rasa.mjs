// Penilaian rasa dan kematangan, tanpa grafis.
import { nilaiRasa, nilaiMatang, nilai, takarKosong, BUMBU, HANGUS } from '../src/inti/rasa.js';
import { Butiran } from '../src/inti/fisika.js';
import { Masakan } from '../src/inti/masak.js';
import { kalimatNilai } from '../src/data/teks.js';
let gagal = 0; const cek = (n, ok, d = '') => { if (!ok) gagal++; console.log(ok ? 'ok  ' : 'SALAH', n, d); };
const semua = (x) => Object.fromEntries(BUMBU.map((b) => [b, x])), r = (t, p = 1) => nilaiRasa(t, p);
cek('satu sentuhan tiap bumbu untuk satu bungkus: istimewa', r(semua(1)).tingkat === 5);
cek('nasi dobel, bumbu dobel: istimewa', r(semua(2), 2).tingkat === 5);
cek('dua sentuhan tiap bumbu untuk satu bungkus: tidak enak', r(semua(2)).tingkat === 1, r(semua(2)).sebab);
cek('tanpa bumbu: belum dibumbui', r(takarKosong()).tingkat === 0);
for (const [b, s] of [['asin', 'kurang_asin'], ['sambal', 'kurang_pedas']]) { const q = r({ ...semua(1), [b]: 0 }); cek(`${b} dilewati: biasa saja`, q.tingkat === 3 && q.sebab === s, q.sebab); }
for (const [b, s] of [['asin', 'lebih_asin'], ['sambal', 'lebih_pedas']]) { const q = r({ ...semua(1), [b]: 2 }); cek(`${b} dobel: biasa saja`, q.tingkat === 3 && q.sebab === s, q.sebab); }
for (const [b, s] of [['ikan', 'kurang_gurih'], ['tomat', 'kurang_manis'], ['bumbu', 'kurang_gurih'], ['kecap', 'kurang_manis']]) { const q = r({ ...semua(1), [b]: 0 }); cek(`${b} dilewati: tidak istimewa dan sebabnya disebut`, q.tingkat < 5 && q.sebab === s, `${q.tingkat} ${q.sebab}`); }
cek('minyak ikan dilewati lalu bumbu halus didobel: tetap kurang gurih', r({ ...semua(1), ikan: 0, bumbu: 2 }).kurang.includes('gurih'));
cek('dua rasa meleset: kurang enak', r({ ...semua(1), asin: 0, sambal: 0 }).tingkat === 2);
cek('tiga rasa meleset: tidak enak', r({ ...semua(1), asin: 0, sambal: 0, kecap: 0, tomat: 0 }).tingkat === 1);
cek('meleset sedikit: enak', r({ ...semua(1), asin: 1.4 }).tingkat === 4 && r({ ...semua(1), asin: 0.6 }).tingkat === 4);
cek('kebanyakan bumbu ditolong dengan menambah nasi', r(semua(2), 1).tingkat < 5 && r(semua(2), 2).tingkat === 5);
cek('mentah, matang, gosong', nilaiMatang(0, 0).tingkat === 0 && nilaiMatang(0.6, 0).tingkat === 1 && nilaiMatang(1, HANGUS, true).tingkat === 2);
{ let p = -1, naik = true; for (let i = 0; i <= 200; i++) { const x = i / 100, m = Math.min(1, x), h = Math.max(0, x - 1), q = nilaiMatang(m, h, h >= HANGUS).penanda; if (q < p - 1e-9 || q > 1) naik = false; p = q; } cek('penanda selalu bergeser ke kanan', naik); }
{ const q = (o) => kalimatNilai(nilai({ matang: 0.7, hangus: 0, gosong: false, takar: semua(1), porsi: 1, ...o }).sebab); cek('pengingat menyebut keduanya', q({ matang: 0.1, takar: { ...semua(1), asin: 0 } }) === 'Masih belum matang dan kurang asin', q({ matang: 0.1, takar: { ...semua(1), asin: 0 } })); cek('pengingat kelebihan', q({ takar: { ...semua(1), sambal: 2 } }) === 'Terlalu pedas' && q({ hangus: 1, gosong: true }) === 'Gosong', q({ takar: { ...semua(1), sambal: 2 } })); cek('masakan pas tidak diingatkan', q({}) === ''); }
{ const n = 850, f = new Butiran(n, 0.0074, Math.random), m = new Masakan(f, 48), W = { p: [0, 0, 0], q: [0, 0, 0, 1] }; const isi = (k) => { for (let i = 0; i < k; i++) m.tambah('nasi', [0, 0.1, 0], [0, 0, 0]); };
  for (const b of BUMBU) m.bumbuMasuk(b, 1); isi(m.satu); cek('bumbu pas tapi belum rata: baru enak', m.nilai.rasa === 4 && m.nilai.sebab.includes('belum_rata'), m.nilai.sebab); m.rata = 1; cek('bumbu masuk sebelum nasi pun terhitung', m.nilai.rasa === 5);
  { const o = new Masakan(new Butiran(n, 0.0074, Math.random), 48); for (let i = 0; i < o.satu; i++) o.tambah(i % 3 ? 'nasi' : 'mi', [0, 0.1, 0], [0, 0, 0]); for (const b of BUMBU) o.bumbuMasuk(b, 1); o.rata = 1; cek('mawut: takarannya sama, mi dihitung seperti nasi', o.nilai.rasa === 5 && Math.abs(o.porsi - 1) < 0.02, [o.porsi, o.nilai.rasa]); }
  isi(m.satu); cek('nasi ditambah: rasanya turun', m.nilai.rasa < 5, m.nilai.sebab.join()); for (const b of BUMBU) m.bumbuMasuk(b, 1); cek('bumbunya ditambah: istimewa lagi', m.nilai.rasa === 5);
  const a = JSON.stringify(Object.values(m.nilai.kadar).map((x) => x.toFixed(2))); for (let i = 0; i < m.satu * 1.6; i++) m.buang(0); const b = JSON.stringify(Object.values(m.nilai.kadar).map((x) => x.toFixed(2))); cek('mengambil nasi tidak mengubah rasa sisanya', a === b, `${a} ${b}`);
  { const o = new Masakan(new Butiran(850, 0.0074, Math.random), 48); for (let i = 0; i < 5; i++) o.tambah('nasi', [0, 0.1, 0], [0, 0, 0]); o.bumbuMasuk('asin', 1); for (let i = 0; i < 5; i++) o.buang(0); cek('nasi habis satu-satu: hitungan kembali bersih', o.porsi === 1 && o.takar.asin === 0 && o.nilai.rasa === 0, [o.porsi, o.takar.asin]); } m.bumbuMasuk('nasi', 1); cek('bahan bukan bumbu tidak dihitung', !('nasi' in m.takar)); m.kosongkan(); cek('wajan kosong mulai dari nol', m.nilai.rasa === 0 && !m.gosong && m.porsi === 1); void W; }
process.exit(gagal ? 1 : 0);
