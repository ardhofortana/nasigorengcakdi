// Uji fisika tanpa grafis: node uji/fisika.mjs
import { Butiran, WAJAN } from '../src/inti/fisika.js';
let seed = 1; const acak = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const W = { p: [0, 0, 0], q: [0, 0, 0, 1] }, S = { p: [9, 9, 9], q: [0, 0, 0, 1], aktif: false };
const cek = (nama, ok, info) => { console.log(ok ? 'OK  ' : 'GAGAL', nama, info); if (!ok) process.exitCode = 1; };
for (const [n, r] of [[1700, 0.0059], [850, 0.0074]]) {
  const b = new Butiran(n, r, acak); b.isi([0, 0, 0]);
  const jalan = (s, f) => { const N = Math.round(s * 60); const t = performance.now(); for (let i = 0; i < N; i++) f(i); return (performance.now() - t) / N; };
  const stat = () => { let e = 0, top = 0, luar = 0, rr = 0; for (let i = 0; i < n; i++) { const [x, y, z] = b.x.subarray(i * 3, i * 3 + 3); e += Math.hypot(...b.v.subarray(i * 3, i * 3 + 3)) / n; top = Math.max(top, y); const d = Math.hypot(x, z); rr = Math.max(rr, d); if (d > WAJAN.R || y < -0.01) luar++; } return { kec: +e.toFixed(4), tinggi: +top.toFixed(3), lebar: +rr.toFixed(3), luar }; };
  const ms = jalan(2.5, () => b.maju(1 / 60, W, W, S, S)); let s = stat();
  cek(`${n} mengendap`, s.kec < 0.01 && s.luar === 0 && s.tinggi < 0.09, { ...s, msPerFrame: +ms.toFixed(2) });
  // aduk melingkar dengan bilah tegak
  const awal = b.x.slice(); let sp = { p: [0.1, 0.03, 0], q: [0, 0, 0, 1], aktif: true }, maks = 0;
  const ms2 = jalan(4, (i) => { const a = i / 60 * 5, rad = 0.09, p = [Math.cos(a) * rad, 0.035, Math.sin(a) * rad], y = -a, q = [Math.sin(y / 2) * 0.7071, 0, 0, 0]; const q1 = [0, Math.sin(y / 2), 0, Math.cos(y / 2)], q2 = [0.7071, 0, 0, 0.7071]; const Q = [q1[3] * q2[0] + q1[0] * q2[3] + q1[1] * q2[2] - q1[2] * q2[1], q1[3] * q2[1] - q1[0] * q2[2] + q1[1] * q2[3] + q1[2] * q2[0], q1[3] * q2[2] + q1[0] * q2[1] - q1[1] * q2[0] + q1[2] * q2[3], q1[3] * q2[3] - q1[0] * q2[0] - q1[1] * q2[1] - q1[2] * q2[2]]; const nx = { p, q: Q, aktif: true }; b.maju(1 / 60, W, W, sp, nx); sp = nx; maks = Math.max(maks, b.kontakSutil); });
  let pindah = 0; for (let i = 0; i < n; i++) pindah += Math.hypot(b.x[i * 3] - awal[i * 3], b.x[i * 3 + 1] - awal[i * 3 + 1], b.x[i * 3 + 2] - awal[i * 3 + 2]) / n; s = stat();
  cek(`${n} diaduk`, pindah > 0.03 && s.luar < n * 0.01, { ...s, pindah: +pindah.toFixed(3), kontak: maks, msPerFrame: +ms2.toFixed(2) });
  jalan(2.5, () => b.maju(1 / 60, W, W, S, S)); const y0 = [...b.x.slice(0, n * 3)], t0 = performance.now(); jalan(1, () => b.maju(1 / 60, W, W, S, S)); cek(`${n} diam: tidak dihitung lagi dan tidak bergeser`, b.tenang > 0 && b.v.every((q) => !q) && y0.every((q, i) => q === b.x[i]), { ms: +((performance.now() - t0) / 60).toFixed(3) });
  b.lempar(W); let puncak = 0, luar = 0; jalan(1.6, () => { b.maju(1 / 60, W, W, S, S); const q = stat(); puncak = Math.max(puncak, q.tinggi); luar = Math.max(luar, q.luar); }); s = stat();
  cek(`${n} dilempar`, puncak > 0.18 && puncak < 0.45 && s.luar < n * 0.02, { ...s, puncak, luarMaks: luar });
}
