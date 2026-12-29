// Uji proses masak tanpa grafis: node uji/masak.mjs
import { Butiran, WAJAN } from '../src/inti/fisika.js';
import { Masakan, JENIS } from '../src/inti/masak.js';
let seed = 1; const acak = () => ((seed = (seed * 16807) % 2147483647) / 2147483647); Math.random = acak;
const cek = (nama, ok, info) => { console.log(ok ? 'OK  ' : 'GAGAL', nama, JSON.stringify(info)); if (!ok) process.exitCode = 1; };
const W = { p: [0, 0, 0], q: [0, 0, 0, 1] }, diam = { p: [9, 9, 9], q: [0, 0, 0, 1], aktif: false };
for (const [n, r, N] of process.argv[2] === 'ringan' ? [[850, 0.0074, 48]] : [[1700, 0.0059, 64]]) {
  const f = new Butiran(n, r, acak), m = new Masakan(f, N), k = n / 1700; let S0 = diam, w = 0, ms = 0, hit = 0;
  const jalan = (s, aduk = false, tiap) => { const M = Math.round(s * 60); for (let i = 0; i < M; i++) { const t = performance.now(); let S = diam, v = [0, 0, 0]; if (aduk) { w += 1 / 60; const a = w * 4.2, R = 0.045 + 0.075 * (0.5 + 0.5 * Math.sin(w * 1.7)), p = [Math.cos(a) * R, 0, Math.sin(a) * R]; p[1] = 0.034 + (R * R) / (2 * WAJAN.Rs); const y = -a, h = 0.7071; S = { p, q: [h * Math.cos(y / 2), h * Math.sin(y / 2), -h * Math.sin(y / 2), h * Math.cos(y / 2)], aktif: true }; if (S0.aktif) v = p.map((e, d) => (e - S0.p[d]) * 60); } f.maju(1 / 60, W, W, S0.aktif ? S0 : S, S); m.maju(1 / 60, W, S, v); tiap?.(i); S0 = S; ms += performance.now() - t; hit++; } };
  jalan(3); cek('wajan panas', m.suhu > 0.6, m.ringkas());
  jalan(2, false, () => m.tuang('minyak', 0.06, 0.03, 15 / 60, W)); jalan(1.5); let c = m.ringkas(), t = m.c_minyak[(N / 2) * N + N / 2]; const luas = m.daftar.filter((i) => m.c_minyak[i] > 0.3).length * m.sel ** 2; cek('minyak menggenang di tengah', Math.abs(c.ml_minyak - 30) < 0.5 && t > 1.5 && luas > 0.004 && luas < 0.03, { ...c, tebal: +t.toFixed(2), jari: +Math.sqrt(luas / Math.PI).toFixed(3) });
  m.telur(-0.02, 0.01); jalan(0.4); m.telur(0.03, 0.0); jalan(0.5); cek('dua telur mentah', m.ringkas().ml_telur > 85 && m.utuh.length === 2 && f.n === 0, m.ringkas());
  jalan(7, true); c = m.ringkas(); cek('telur jadi gumpalan', m.jumlah.telur > 40 * k && c.ml_telur < 25, { ...c, gumpalan: m.jumlah.telur });
  m.sebar('bumbu', 0.02, 0, 22000, 0.022); jalan(3, true); let b = 0; for (let i = 0; i < f.n; i++) b += m.bumbu[i] / f.n; cek('bumbu menempel ke telur', b > 0.1, { rata: +b.toFixed(2), ...m.ringkas() });
  const isi = (jenis, jml) => { let i = 0; jalan(1.2, false, () => { for (let q = 0; q < Math.ceil(jml / 60) && i < jml; q++, i++) m.tambah(jenis, [0.05 * (acak() - 0.5), 0.2 + 0.03 * acak(), 0.05 * (acak() - 0.5)], [0, -0.5, 0]); }); };
  isi('nasi', 430 * k); isi('nasi', 430 * k); jalan(2, true); c = m.ringkas(); cek('nasi masih putih', c.nasi === Math.round(430 * k) * 2 && c.saus === 0, c);
  isi('sawi', 60 * k); isi('kol', 50 * k); isi('ayam', 45 * k); cek('sayur dan ayam masuk', f.n > 950 * k, { ...m.jumlah, n: f.n });
  jalan(4.5, false, () => m.tuang('saus', 0.03, 0.02, 13 / 60, W)); jalan(0.5); c = m.ringkas(); cek('saus dituang, yang jauh tetap putih', c.putih > 0.4, c);
  jalan(3, true); const c1 = m.ringkas(); jalan(9, true); const c2 = m.ringkas(); cek('saus merata karena diaduk', c2.putih < 0.06 && c2.rataan < 0.45 && c2.rataan < c1.rataan && c2.saus > 0.4, { tigaDetik: c1, duabelasDetik: c2 });
  let wl = 0, nw = 0; for (let i = 0; i < f.n; i++) if (m.jenis[i] === JENIS.sawi) { wl += m.matang[i]; nw++; } let rusak = 0; for (let i = 0; i < f.n * 3; i++) if (!Number.isFinite(f.x[i])) rusak++; let luar = 0; for (let i = 0; i < f.n; i++) if (Math.hypot(f.x[i * 3], f.x[i * 3 + 2]) > WAJAN.R + 0.02) luar++;
  cek('sawi layu, tidak ada yang rusak', wl / nw > 0.25 && !rusak && luar < 4, { layu: +(wl / nw).toFixed(2), rusak, luar }); cek('ringan dihitung', ms / hit < 14, { msPerFrame: +(ms / hit).toFixed(2) });
  // nasi goreng mawut: mi ikut matang dan ikut berubah warna, dan dihitung sebagai bagian dari porsinya
  m.kosongkan(); jalan(0.3); isi('nasi', 300 * k); const p0 = m.porsi; isi('mi', 180 * k); cek('mi menambah porsinya', m.jumlah.mi > 150 * k && Math.abs(m.pokok - m.jumlah.nasi - m.jumlah.mi) < 1 && m.porsi >= p0, { ...m.jumlah, porsi: +m.porsi.toFixed(2) }); jalan(2, false, () => m.tuang('saus', 0.02, 0.01, 13 / 60, W)); jalan(9, true); let sm = 0, mm = 0, q = 0; for (let i = 0; i < f.n; i++) if (m.jenis[i] === JENIS.mi) { sm += m.saus[i]; mm += m.matang[i]; q++; } cek('mi ikut bersaus dan matang', q > 150 * k && sm / q > 0.12 && mm / q > 0.25, { saus: +(sm / q).toFixed(2), matang: +(mm / q).toFixed(2), n: q });
  m.kosongkan(); jalan(0.2); cek('wajan kosong lagi', f.n === 0 && m.ringkas().ml_saus === 0, m.ringkas());
}
