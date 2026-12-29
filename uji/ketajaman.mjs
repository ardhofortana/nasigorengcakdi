// Penurun ketajaman pada perangkat tiruan: node uji/ketajaman.mjs
import { Ketajaman } from '../src/perangkat/ketajaman.js';
let gagal = 0; const cek = (n, ok, d) => { if (!ok) gagal++; console.log(ok ? 'ok  ' : 'SALAH', n, ok ? '' : JSON.stringify(d)); };
// tetap = ms yang tidak bergantung pada piksel, piksel = ms per satuan luas
const main = (K, detik, alat) => { const r = [], f = []; for (let i = 0; i < detik; i++) { const { tetap, piksel } = alat(i), q = Math.min(60, 1000 / (tetap + piksel * K.r * K.r)); K.catat(q); r.push(K.r); f.push(q); } return { r, f, ganti: r.filter((x, i) => i && x !== r[i - 1]).length }; };
{ const q = main(new Ketajaman(1.75, 1), 300, () => ({ tetap: 30, piksel: 0.3 })); cek('yang berat bukan piksel: tetap tajam', q.r.at(-1) === 1.75 && q.r.filter((r) => r < 1.75).length < 20 && q.ganti <= 10, [q.ganti, q.r.filter((r) => r < 1.75).length]); }
{ const q = main(new Ketajaman(1.75, 1), 60, () => ({ tetap: 6, piksel: 9 })); cek('yang berat pikselnya: diturunkan sampai lancar', q.r.at(-1) < 1.5 && q.f.at(-1) >= 42, [q.r.at(-1), q.f.at(-1)]); cek('tidak pernah di bawah batasnya', Math.min(...q.r) >= 1); }
{ const q = main(new Ketajaman(1.75, 1), 200, (i) => (i < 60 ? { tetap: 6, piksel: 9 } : { tetap: 4, piksel: 2 })); cek('sudah lega: tajam lagi', q.r.at(-1) === 1.75, q.r.at(-1)); }
{ const q = main(new Ketajaman(1.75, 1), 900, () => ({ tetap: 5, piksel: 7 })); cek('tidak bolak-balik terus', q.ganti <= 16, q.ganti); }
{ const q = main(new Ketajaman(1.75, 1), 120, () => ({ tetap: 8, piksel: 1 })); cek('lancar: tidak disentuh', q.ganti === 0 && q.r.at(-1) === 1.75); }
{ const q = main(new Ketajaman(1, 1), 60, () => ({ tetap: 40, piksel: 9 })); cek('layar biasa tidak diturunkan', q.ganti === 0); }
process.exit(gagal ? 1 : 0);
