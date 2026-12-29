// Batas antar bagian: aturan (inti), data, dan jaringan harus bisa jalan di server, jadi tidak boleh menyentuh layar atau three.
// Juga memeriksa berkas bahasa: node uji/batas.mjs
import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { BAHASA, t, kalimatNilai } from '../src/data/teks.js';
import { BAHAN, KATEGORI, PELENGKAP } from '../src/data/bahan.js';
import { RESEP, MENU, MUAT, PORSI } from '../src/data/resep.js';
import { LANGKAH } from '../src/data/tutorial.js';
let gagal = 0; const cek = (n, salah) => { const ok = !salah.length; if (!ok) gagal++; console.log(ok ? 'ok  ' : 'SALAH', n, ok ? '' : salah.slice(0, 8)); };
const AKAR = new URL('../src/', import.meta.url).pathname, semua = readdirSync(AKAR, { recursive: true }).filter((f) => f.endsWith('.js')), isi = Object.fromEntries(semua.map((f) => [f, readFileSync(join(AKAR, f), 'utf8')])), bagian = (f) => (f.includes('/') ? f.split('/')[0] : 'main');
const impor = (f) => [...isi[f].matchAll(/(?:from|import)\s*\(?\s*'([^']+)'/g)].map(([, m]) => (m.startsWith('.') ? relative(AKAR, join(AKAR, dirname(f), m)) : m));

// siapa boleh memakai siapa
const BOLEH = { data: ['data'], inti: ['inti', 'data'], jaringan: ['jaringan', 'inti', 'data'], perangkat: ['perangkat'], tampilan: ['tampilan', 'inti', 'data', 'three'] };
cek('tiap bagian hanya memakai bagian yang dibolehkan', semua.filter((f) => BOLEH[bagian(f)]).flatMap((f) => impor(f).filter((m) => !BOLEH[bagian(f)].includes(m.split('/')[0])).map((m) => `${f} -> ${m}`)));
cek('semua berkas ada di bagiannya', semua.filter((f) => f !== 'main.js' && !BOLEH[bagian(f)]));
const tanpaKomentar = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"])\/\/.*$/gm, '$1'), LARANG = /\b(document|window|localStorage|navigator|location|innerWidth|requestAnimationFrame|performance)\b|Math\.random|Date\.now|new Date\b/;
cek('inti, data, dan jaringan tidak memakai layar, jam, atau acak sendiri', semua.filter((f) => ['inti', 'data', 'jaringan'].includes(bagian(f))).flatMap((f) => { const m = tanpaKomentar(isi[f]).match(LARANG); return m ? [`${f}: ${m[0]}`] : []; }));

// setiap kunci yang dipakai harus ada, dan setiap bahasa harus lengkap
const daun = (o, p = '') => Object.entries(o).flatMap(([k, v]) => (v && typeof v === 'object' && !Array.isArray(v) ? daun(v, `${p}${k}.`) : [p + k])), kunci = new Set(daun(BAHASA.id)), html = readFileSync(join(AKAR, '../index.html'), 'utf8');
const dipakai = semua.filter((f) => bagian(f) !== 'data').flatMap((f) => [...isi[f].matchAll(/\b(?:t|teks|kata)\((?:[\w.!]+ \? )?'([a-z_0-9]+\.[a-z_.0-9]+)'(?: : '([a-z_0-9.]+)')?/g)].flatMap(([, a, b]) => [a, b]).filter(Boolean).map((k) => [f, k])).concat([...html.matchAll(/data-(?:teks|nama)="([^"]+)"/g)].map(([, k]) => ['index.html', k]));
cek(`${dipakai.length} pemakaian teks menunjuk kalimat yang ada`, dipakai.filter(([, k]) => !kunci.has(k)).map((x) => x.join(' ')));
for (const [kode, B] of Object.entries(BAHASA)) { const k = new Set(daun(B)); cek(`bahasa ${kode} lengkap`, [...kunci].filter((x) => !k.has(x)).concat([...k].filter((x) => !kunci.has(x)))); }
cek('tidak ada kalimat yang tertinggal di kode tampilan', semua.filter((f) => ['tampilan', 'main'].includes(bagian(f))).flatMap((f) => [...tanpaKomentar(isi[f]).matchAll(/['"`>]((?:[A-Z][a-z]+)(?: [a-z]+)+)[^'"`<]*['"`<]/g)].map((m) => `${f}: ${m[1]}`)).filter((s) => !/Barlow/.test(s)));

// data saling cocok
const bahan = Object.keys(BAHAN); cek('tiap bahan punya nama, dan ada di tepat satu kategori', bahan.filter((b) => t(`bahan.${b}`) === `bahan.${b}` || Object.values(KATEGORI).flat().filter((x) => x === b).length !== 1).concat(Object.values(KATEGORI).flat().filter((b) => !BAHAN[b])));
cek('nama kategori dan pelengkap lengkap', [...Object.keys(KATEGORI).map((a) => `kategori.${a}`), ...Object.keys(PELENGKAP).map((a) => `pelengkap.${a}`), ...Object.keys(MENU).map((a) => `menu_masakan.${a}`)].filter((k) => !kunci.has(k)));
cek('resep, menu, dan tutorial hanya menyebut bahan yang ada', [...Object.values(RESEP).flat(), ...Object.values(MENU).flatMap((m) => [...(m.perlu ?? []), ...(m.tanpa ?? [])]), ...LANGKAH.flatMap((l) => l.bahan ?? [])].filter((b) => !BAHAN[b]));
cek('tiap langkah tutorial punya kalimat', LANGKAH.filter((l) => !l.bahan && !kunci.has(`belajar.langkah.${l.teks ?? l.bungkus}`)).map((l) => JSON.stringify(l)));
cek('tiap jenis bahan punya cara memasukkan', bahan.map((b) => BAHAN[b].jenis).filter((j) => !kunci.has(`belajar.masukkan.${j}`) || !kunci.has(`ambil.untuk.${j}`)));
cek('harga rupiah bulat dan ukuran porsi masuk akal', Object.entries(MENU).filter(([, m]) => !Number.isInteger(m.harga) || m.harga <= 0).map(([k]) => k).concat(MUAT > 0 && PORSI > 0 ? [] : ['ukuran']));
cek('tiap sebab nilai punya kalimat', ['mentah', 'gosong', 'tanpa_bumbu', 'belum_rata', ...Object.keys(RESEP).flatMap((r) => [`kurang_${r}`, `lebih_${r}`])].filter((s) => /nilai\.sebab/.test(kalimatNilai([s]))));
process.exit(gagal ? 1 : 0);
