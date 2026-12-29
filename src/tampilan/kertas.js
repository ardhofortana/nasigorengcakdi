// Kertas bungkus: lembar di meja, lima lipatannya, kantong jadi, karet gelang, dan tumpukan kertas minyak di rak atas.
// Semua bentuk dihitung dari satu angka kemajuan tiap lipatan (0..1), jadi bisa mengikuti jari pemain ke depan maupun mundur.
import * as THREE from 'three';
import { nilaiBungkus } from '../inti/bungkusan.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import * as B from './bahan.js';
import { LETAK, RAK } from './letak.js';
import { SOROT } from './pendar.js';

const V = THREE.Vector3, jepit = THREE.MathUtils.clamp, ss = THREE.MathUtils.smoothstep, campur = THREE.MathUtils.lerp, lunak = (t) => t * t * (3 - 2 * t), smax = (a, b, k) => 0.5 * (a + b + Math.sqrt((a - b) ** 2 + k * k)), Y = new V(0, 1, 0);
export const LEMBAR = { W: 0.37, D: 0.38, p: new V(LETAK.kertas[0] - 0.007, 0.002, LETAK.kertas[2] + 0.02), ry: 0.04 };
const WARNA = new THREE.Color(0xd4aa7c), GELAP = new THREE.Color(0x7d5937), { W, D } = LEMBAR;

// kerut bersudut seperti kertas: derau pada segitiga datar
const hs = (i, j) => { const q = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return q - Math.floor(q); };
const bising = (x, y) => { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j; return f + g < 1 ? hs(i, j) * (1 - f - g) + hs(i + 1, j) * f + hs(i, j + 1) * g : hs(i + 1, j + 1) * (f + g - 1) + hs(i + 1, j) * (1 - g) + hs(i, j + 1) * (1 - f); };
const kisut = (u, v) => 0.0042 * (bising(u * 21 + v * 6 + 9, v * 19 - u * 5 + 4) - 0.5) + 0.002 * (bising(u * 55 - v * 20 + 3, v * 48 + 7) - 0.5) + 0.0021;
// melipat lembar sejauh `s` dari garis lipat, sudut `th`, jari-jari `r` -> [maju, naik, sudut di titik itu]
const _l = [0, 0, 0], lip = (s, th, r) => { if (s <= 0 || th < 1e-3) { _l[0] = s; _l[1] = _l[2] = 0; return _l; } const a = r * th; if (s < a) { const f = s / r; _l[0] = r * Math.sin(f); _l[1] = r * (1 - Math.cos(f)); _l[2] = f; } else { _l[0] = r * Math.sin(th) + (s - a) * Math.cos(th); _l[1] = r * (1 - Math.cos(th)) + (s - a) * Math.sin(th); _l[2] = th; } return _l; };
export const TUMPUK = { a: 0.068, b: 0.056, h: 0.043 };
const Hn = (x, z) => { const p = 1 - Math.abs(x / 0.088) ** 2.6, q = 1 - Math.abs(z / 0.074) ** 2.6; return p > 0 && q > 0 ? TUMPUK.h * (p * q) ** 0.62 : 0; }; // tinggi nasi di bawah kertas

// Kisi (nu x nv) yang titiknya dihitung ulang tiap berubah; normalnya dari beda tetangga, jauh lebih cepat dari menghitung per segitiga
class Kisi {
  constructor(nu, nv, bahan, { us, depan = 1, warna } = {}) {
    this.nu = nu; this.nv = nv; const n = (nu + 1) * (nv + 1), g = this.geo = new THREE.BufferGeometry(), I = new Uint16Array(nu * nv * 6), at = (k, e) => { const a = new THREE.BufferAttribute(new Float32Array(n * e), e); g.setAttribute(k, a); return a.array; }; this.U = Float32Array.from({ length: nu + 1 }, (_, i) => (us ? us(i / nu) : i / nu)); this.depan = depan;
    this.P = at('position', 3); this.N = at('normal', 3); this.A = at('asal', 3); this.C = at('color', 3); g.attributes.position.setUsage(THREE.DynamicDrawUsage); g.attributes.normal.setUsage(THREE.DynamicDrawUsage);
    for (let j = 0, k = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + 1, c = a + nu + 1, d = c + 1; if (depan > 0) { I[k++] = a; I[k++] = c; I[k++] = b; I[k++] = b; I[k++] = c; I[k++] = d; } else { I[k++] = a; I[k++] = b; I[k++] = c; I[k++] = b; I[k++] = d; I[k++] = c; } }
    g.setIndex(new THREE.BufferAttribute(I, 1)); const w = warna ?? WARNA; for (let i = 0; i < n; i++) w.toArray(this.C, i * 3);
    this.mesh = new THREE.Mesh(g, bahan); this.mesh.castShadow = this.mesh.receiveShadow = true; this.mesh.frustumCulled = false; this.mesh.visible = false; this.o = new V();
  }
  susun(f) {
    const { P, N, U, nu, nv, o, depan } = this, m = nu + 1; for (let j = 0, k = 0; j <= nv; j++) for (let i = 0; i < m; i++, k += 3) { f(U[i], j / nv, o, i, j); P[k] = o.x; P[k + 1] = o.y; P[k + 2] = o.z; }
    for (let j = 0, k = 0; j <= nv; j++) for (let i = 0; i < m; i++, k += 3) { const a = (i < nu ? k + 3 : k), b = (i ? k - 3 : k), c = (j < nv ? k + m * 3 : k), d = (j ? k - m * 3 : k), ux = P[a] - P[b], uy = P[a + 1] - P[b + 1], uz = P[a + 2] - P[b + 2], vx = P[c] - P[d], vy = P[c + 1] - P[d + 1], vz = P[c + 2] - P[d + 2]; let x = vy * uz - vz * uy, y = vz * ux - vx * uz, z = vx * uy - vy * ux; const l = depan / Math.max(1e-12, Math.hypot(x, y, z)); N[k] = x * l; N[k + 1] = y * l; N[k + 2] = z * l; }
    this.geo.attributes.position.needsUpdate = this.geo.attributes.normal.needsUpdate = true; return this;
  }
  titik(u, v, o) { const { P, nu, nv } = this, k = (Math.round(v * nv) * (nu + 1) + Math.round(u * nu)) * 3; return o.set(P[k], P[k + 1], P[k + 2]); }
}
const baris = (P, n) => { const c = new THREE.CatmullRomCurve3(P.map(([x, y]) => new V(x, y, 0)), false, 'catmullrom', 0.22); return Array.from({ length: n + 1 }, (_, i) => c.getPoint(i / n)); };
const tangga = (P, t) => { let i = 0; while (i < P.length - 2 && t > P[i + 1][0]) i++; const [a, x] = P[i], [b, y] = P[i + 1], f = jepit((t - a) / (b - a), 0, 1), g = f * f * (3 - 2 * f); return x + (y - x) * g; };

// ---------- lembar di meja: tepi jauh dilipat ke bawah (`b`), lalu tepi dekat ke atas (`d`)
const F1 = 0.068, F2 = -0.068;
export function titikLembar(u, v, b, d, ks, o) {
  const rapat = Math.max(b, d); let y = 0.0018 + ks * (0.35 + 0.65 * rapat), z = v; const datar = 1 - jepit((b + d) / 0.06, 0, 1);
  if (datar > 0) { const q = u * v / (W * D / 4); y += datar * (0.022 * ss(-v, 0.12, 0.19) ** 1.4 + 0.012 * Math.max(0, q - 0.5) + 0.01 * Math.max(0, -q - 0.6)); }
  let [s, h, f] = lip(F2 - v, b * Math.PI, 0.012); if (f > 0) { z = F2 - s + y * Math.sin(f); y = h + y * Math.cos(f); if (b > 0.75) y = campur(y, smax(y, Hn(u, z) + 0.009, 0.006), ss(b, 0.75, 0.86)); }
  [s, h, f] = lip(v - F1, d * Math.PI, 0.013); if (f > 0) { z = F1 + s - y * Math.sin(f); y = h + y * Math.cos(f); if (d > 0.75) y = campur(y, smax(y, Hn(u, z) + 0.0118, 0.006), ss(d, 0.75, 0.86)); }
  return o.set(u, Math.max(y, 0.0012), z);
}

// ---------- bungkusan: mulai terbaring di meja, lalu diangkat, lalu mulutnya ditutup.
// Ruangnya: x ke kanan, y ke arah mulut bungkusan, z keluar ke arah pemain. Saat terbaring y = 0,0715 - z lembar.
const DASAR = 0.0715, TK = 0.158;
const La = (t) => tangga([[0, 0.058], [0.08, 0.0635], [0.35, 0.064], [0.75, 0.0565], [1, 0.0575]], t), Lb = (t) => tangga([[0, 0.026], [0.1, 0.033], [0.3, 0.035], [0.6, 0.024], [0.84, 0.0075], [1, 0.0032]], t), naik = (x) => 0.005 * (x / 0.058) + 0.003 * Math.abs(x / 0.058) ** 2;
const kerut = (x, y, k) => 0.0085 * (bising(x * 34 + y * 15 + k, y * 27 - x * 9 + k) - 0.5) + 0.0036 * (bising(x * 80 - y * 34 + k, y * 66 + 5) - 0.5) + 0.0028 * Math.max(0, 1 - Math.abs(((x + 0.055) * 0.72 - (0.132 - y) * 0.5) % 0.017) / 0.0035) * Math.max(0, 1 - Math.hypot(x + 0.05, y - 0.125) / 0.085);
const mukaZ = (x, y) => { const t = jepit(y / TK, 0, 1), q = Math.max(0, 1 - (x / La(t)) ** 2); return Lb(t) * q ** 0.42 + kerut(x, y, 3) * (0.35 + 0.65 * Math.min(1, Lb(t) / 0.02)); };
export const muka = (x, y, o = 0) => { const t = jepit(y / TK, 0, 1); return new V(x, y + naik(x) * t * t, mukaZ(x, y) + o); };
const Ls = (t) => tangga([[0, 0.05], [0.07, 0.069], [0.13, 0.08], [0.24, 0.086]], t), Mb = (x, y) => { const q = Math.max(0, 1 - (x / (Ls(y) * 1.01)) ** 2); return tangga([[0, 0.022], [0.06, 0.034], [0.2, 0.035], [0.45, 0.02], [0.75, 0.009], [1, 0.006]], y / 0.24) * q ** 0.42; };
const kasarL = (x, z) => 0.0055 * (bising(x * 30 + z * 12 + 4, z * 24 - x * 8) - 0.5) + 0.0022 * (bising(x * 75, z * 70 + 3) - 0.5);
const TUTUPAN = 0.0135, TUTUP = [[-0.058, 0], [-0.0635, 0.06], [-0.0605, 0.11], [-0.0575, TK], [-0.0585, 0.186]], cermin = (P) => P.map(([x, y]) => [-x, y]);

export class Bungkusan {
  constructor(ringan, bahan) {
    const [nu, nv] = ringan ? [32, 42] : [54, 68], rapat = (t) => (t < 0.03 ? t * 0.4 : t); this.grup = new THREE.Group(); this.grup.visible = false; this.nv = nv;
    const buat = (us, w) => { const k = new Kisi(nu, nv, bahan, { us, depan: -1, warna: w }); this.grup.add(k.mesh); return k; };
    this.belakang = buat(); this.kiri = buat(); this.kanan = buat();
    // tepi yang menindih diberi garis bayangan tipis
    const garis = (k, i0, i1) => { for (let j = 0; j <= nv; j++) for (const i of [i0, i1]) GELAP.toArray(k.C, (j * (nu + 1) + i) * 3); }; this.kiri.U[nu - 1] = 1 - 0.011; garis(this.kiri, nu, nu); this.kanan.U[1] = 0.011; garis(this.kanan, 0, 0);
    for (const k of [this.belakang, this.kiri, this.kanan]) for (let j = 0, q = 0; j <= nv; j++) for (let i = 0; i <= nu; i++, q += 3) { k.A[q] = (k.U[i] - 0.5) * 0.17; k.A[q + 1] = j / nv * 0.2; k.A[q + 2] = k === this.belakang ? 0.4 : k === this.kiri ? 0.8 : 1.3; }
    const b = (P) => baris(P, nv), balikZ = (P) => P.map(([x, z]) => [x, DASAR - z]);
    this.T = {
      belakang: [[b([[-0.0815, 0.002], [-0.081, 0.07], [-0.083, 0.13], [-0.0875, 0.215]]), b([[0.084, 0.002], [0.084, 0.07], [0.084, 0.136], [0.012, 0.228]])], [b([[-0.049, 0], [-0.068, 0.07], [-0.08, 0.13], [-0.084, 0.164]]), b([[0.049, 0], [0.069, 0.07], [0.08, 0.13], [0.084, 0.164]])], [b(TUTUP), b(cermin(TUTUP))]],
      kiri: [[b(balikZ([[-0.081, 0.071], [-0.082, 0], [-0.086, -0.07], [-0.0895, -0.15]])), b(balikZ([[0.066, 0.0735], [0.05, 0], [0.034, -0.075], [0.014, -0.178]]))], [b([[-0.049, 0], [-0.068, 0.07], [-0.08, 0.13], [-0.088, 0.19], [-0.06, 0.24]]), b([[0.049, 0], [0.062, 0.05], [0.044, 0.12], [0.004, 0.172], [-0.054, 0.236]])], [b(TUTUP), b(cermin(TUTUP))]],
      kanan: [null, [b([[0.03, 0.012], [-0.012, 0.055], [-0.066, 0.104], [-0.046, 0.136], [-0.006, 0.176], [0.052, 0.252]]), b([[0.051, 0.004], [0.066, 0.05], [0.076, 0.1], [0.083, 0.15], [0.088, 0.2], [0.091, 0.246]])], [b([[0.03, 0.034], [-0.012, 0.064], [-0.054, 0.094], [-0.0565, 0.125], [-0.0575, TK], [-0.0585, 0.186]]), b([[0.057, 0.004], [0.0635, 0.05], [0.063, 0.09], [0.059, 0.13], [0.0575, TK], [0.0585, 0.186]])]],
    };
    const P = LEMBAR.p; this.letak = { baring: { p: new V(0, 0, DASAR).applyAxisAngle(Y, LEMBAR.ry).add(P), x: -Math.PI / 2, y: LEMBAR.ry }, angkat: { p: new V(P.x - 0.005, 0.03, P.z + 0.07), x: -0.62, y: -0.04 }, tegak: { p: new V(P.x - 0.01, 0.002, P.z + 0.02), x: -0.16, y: -0.05 } };
    this._a = new V(); this._b = new V(); this._c = new V(); this.lalu = '';
  }
  // t = sisi kiri menyeberang ke kanan, s = diangkat dan sisi kanan menyilang ke kiri, q = mulutnya digulung ke depan
  susun(t, s, q) {
    const kunci = `${t.toFixed(4)},${s.toFixed(4)},${q.toFixed(4)}`; if (kunci === this.lalu) return; this.lalu = kunci; const { T, _a: a, _b: b, letak: { baring, angkat, tegak } } = this;
    const e1 = lunak(jepit(s * 1.2, 0, 1)), e2 = lunak(jepit((s - 0.06) / 0.94, 0, 1)), c1 = lunak(jepit(q / 0.62, 0, 1)), gulung = Math.PI * lunak(jepit((q - 0.18) / 0.82, 0, 1)), et = Math.PI * lunak(t), tumbuh = lunak(jepit((t - 0.35) / 0.65, 0, 1));
    const dua = (k, i, j, u, o) => { const [L, R] = T[k][i], A = L[j], C = R[j]; o.x = A.x + (C.x - A.x) * u; o.y = A.y + (C.y - A.y) * u; return o; };
    // mulut digulung ke depan: lapis yang di belakang memutar di luar
    const tutup = (o, z) => { o.z = z; const n = o.y - TK; if (n > 0 && gulung > 0) { const r = Math.max(0.0028, (TUTUPAN - z) / 2), [m, h] = lip(n, gulung, r); o.y = TK + m; o.z = z + h; } o.y += naik(o.x) * c1 * jepit(o.y / TK, 0, 1) ** 2; return o; };
    this.belakang.susun((u, v, o, i, j) => { dua('belakang', 0, j, u, o); const z = DASAR - o.y, luar = Math.max(0, -z - 0.066); if (luar && t < 1) o.y = DASAR + 0.066 + luar * tumbuh; const h0 = s > 0 ? smax(Hn(o.x, DASAR - o.y) + 0.0112, 0.0035 + 0.14 * luar, 0.006) : 0.0024 + 0.12 * luar * tumbuh; if (!s) { o.z = h0; return; } dua('belakang', 1, j, u, a); const h1 = -Mb(a.x, a.y) * 0.75 - 0.0035 - 0.004 * ss(a.y, 0.12, 0.23); o.x += (a.x - o.x) * e1; o.y += (a.y - o.y) * e1; let h = h0 + (h1 - h0) * e1; if (c1) { dua('belakang', 2, j, u, a); o.x += (a.x - o.x) * c1; o.y += (a.y - o.y) * c1; h += (-Lb(jepit(a.y / TK, 0, 1)) * Math.max(0, 1 - (a.x / La(jepit(a.y / TK, 0, 1))) ** 2) ** 0.42 - 0.001 - h) * c1; tutup(o, h); } else o.z = h; });
    this.kiri.susun((u, v, o, i, j) => {
      dua('kiri', 0, j, u, o); { const g = Math.min(1, u / 0.07), lk = Math.sqrt(1 - (1 - g) ** 2), x = o.x, z = DASAR - o.y, luar = Math.max(0, -z - 0.066); o.x = x - 0.004 * (1 - g) * lk; const cuat = Math.max(0, u - 0.8) * 5; o.z = 0.0035 + (smax(Hn(x, z) + 0.0135, 0.0135 + 0.17 * luar + 0.5 * luar * luar, 0.01) + 0.005 + kasarL(x, z) - 0.0035) * lk + 0.006 * cuat * cuat * (z < -0.03 ? 1 : 0.35); }
      if (t < 1) { const x = -0.08 - 0.105 * u, y = 0.0035 + 0.136 * v, z = 0.0085 + 0.35 * kisut(x, v * 0.3), cx = (x + o.x) / 2, cy = (y + o.y) / 2, cz = (z + o.z) / 2, hx = (x - o.x) / 2, hy = (y - o.y) / 2, hz = (z - o.z) / 2, l = Math.hypot(hx, hy, hz), c = Math.cos(et), n = Math.sin(et) * l * Math.min(1, u * 6) ** 0.5; o.set(cx + hx * c, cy + hy * c, cz + hz * c + n); return; }
      if (!s) return; dua('kiri', 1, j, u, a); let h = Mb(a.x, a.y) + kerut(a.x, a.y, 5) * 0.48 + 0.004 * ss(a.y, 0.12, 0.22); o.lerp(a.setZ(h), e1); if (c1) { h = o.z; dua('kiri', 2, j, u, a); o.x += (a.x - o.x) * c1; o.y += (a.y - o.y) * c1; tutup(o, h + (mukaZ(a.x, Math.min(a.y, TK)) + 0.0016 - h) * c1); }
    });
    this.kanan.mesh.visible = s > 0; if (s > 0) this.kanan.susun((u, v, o, i, j) => {
      dua('kanan', 1, j, u, o); { const x = o.x, y = o.y, tepi = Math.exp(-(((x + 0.066) / 0.03) ** 2 + ((y - 0.108) / 0.03) ** 2)), g = Math.min(1, (1 - u) / 0.05), lk = Math.sqrt(1 - (1 - g) ** 2); o.z = (Mb(x, y) + 0.0085 + kerut(x, y, 5) * 0.8 + 0.017 * tepi * (1 - c1) + 0.012 * ss(y, 0.15, 0.25)) * (0.15 + 0.85 * lk); }
      if (e2 < 1) { const E = this.belakang.titik(1, v * 0.667, b), x = E.x + 0.101 * (1 - u), y = E.y + 0.0015, z = E.z + 0.005 + 0.35 * kisut(x, v * 0.3), cx = (x + o.x) / 2, cy = (y + o.y) / 2, cz = (z + o.z) / 2, hx = (x - o.x) / 2, hy = (y - o.y) / 2, hz = (z - o.z) / 2, l = Math.hypot(hx, hy, hz), f = Math.PI * e2, c = Math.cos(f), n = Math.sin(f) * l * Math.min(1, (1 - u) * 5) ** 0.5; o.set(cx + hx * c, cy + hy * c, cz + hz * c + n); return; }
      if (c1) { const h = o.z; dua('kanan', 2, j, u, a); o.x += (a.x - o.x) * c1; o.y += (a.y - o.y) * c1; tutup(o, h + (mukaZ(a.x, Math.min(a.y, TK)) + 0.0048 - h) * c1); }
    });
    const G = this.grup; G.position.lerpVectors(baring.p, angkat.p, e1).lerp(tegak.p, c1); G.position.y += 0.03 * Math.sin(Math.PI * c1); G.rotation.set(campur(campur(baring.x, angkat.x, e1), tegak.x, c1), campur(campur(baring.y, angkat.y, e1), tegak.y, c1), 0, 'YXZ'); G.updateMatrixWorld(true);
  }
  // titik di permukaan sisi tertentu, di ruang dunia
  dunia(sisi, u, v, o) { return this.grup.localToWorld(this[sisi].titik(u, v, o)); }
}

// ---------- kantong jadi: satu bentuk untuk semua bungkusan, warnanya ikut di tiap titik
function geoKantong(m) {
  const L = [], terang = new THREE.Color(0xe6c598), bayang = new THREE.Color(0x86603c);
  const jaring = (f, nu, nv, w, no) => { nu = Math.round(nu * m); nv = Math.round(nv * m); const g = new THREE.PlaneGeometry(1, 1, nu, nv), P = g.attributes.position, C = new Float32Array(P.count * 3), A = new Float32Array(P.count * 3); for (let i = 0; i < P.count; i++) { const u = P.getX(i) + 0.5, t = P.getY(i) + 0.5, v = f(u, t); P.setXYZ(i, v.x, v.y, v.z); w.toArray(C, i * 3); A.set([v.x + no, v.y * 0.4, v.z], i * 3); } g.computeVertexNormals(); g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.setAttribute('asal', new THREE.BufferAttribute(A, 3)); g.deleteAttribute('uv'); L.push(g); };
  jaring((u, v) => { const th = u * 6.28318, t = Math.max(0, (v - 0.12) / 0.88), al = v < 0.12 ? v / 0.12 : 1, y = t * TK, a = La(t) * al, b = Lb(t) * al, c = Math.cos(th), s = Math.sin(th), x = a * c, z = b * Math.sign(s) * Math.abs(s) ** 0.84; return new V(x, y + naik(x) * t * t, z + Math.sign(s) * kerut(x, y, s > 0 ? 3 : 8) * al * (0.35 + 0.65 * Math.min(1, b / 0.02)) * Math.min(1, Math.abs(s) * 4)); }, 120, 80, WARNA, 0);
  const garis = (x) => 0.098 - 0.086 * ((x + 0.06) / 0.12) + 0.004 * Math.sin(x * 60);
  jaring((u, v) => { const x = -0.0625 + 0.125 * u, y0 = garis(x), y = y0 + (0.147 - y0) * v, a = La(y / TK) * 0.985; return muka(jepit(x, -a, a), y, 0.0052 - 0.0036 * Math.min(1, v * 1.4)); }, 72, 48, WARNA, 1);
  const quad = (A, o, w, no) => jaring((u, v) => { const [a, b, c, d] = A; return muka((a[0] * (1 - u) + b[0] * u) * (1 - v) + (d[0] * (1 - u) + c[0] * u) * v, (a[1] * (1 - u) + b[1] * u) * (1 - v) + (d[1] * (1 - u) + c[1] * u) * v, o); }, 20, 12, w, no);
  quad([[-0.058, 0.121], [-0.013, 0.1], [-0.007, 0.142], [-0.057, 0.146]], 0.0068, terang, 2); quad([[-0.055, 0.106], [-0.02, 0.09], [-0.016, 0.104], [-0.057, 0.124]], 0.0056, WARNA, 3); quad([[0.036, 0.008], [0.059, 0.003], [0.06, 0.02], [0.04, 0.03]], 0.0078, WARNA, 4);
  jaring((u, v) => { const x = -0.0585 + 0.117 * u, tp = TK + naik(x), dl = 0.0225 + 0.006 * u + 0.0015 * Math.sin(u * 9), w = v * (dl + 0.012); if (w < 0.012) { const f = w / 0.012 * Math.PI; return new V(x, tp + 0.0035 * Math.sin(f) - 0.0005, 0.0015 - 0.0062 * Math.cos(f) + 0.001); } const y = tp - (w - 0.012), q = muka(x * 0.985, Math.max(0, y - naik(x)), 0.0082); q.y = y; q.x = x; q.z = Math.max(q.z, 0.0105); return q; }, 50, 26, WARNA, 5);
  const tepi = (F, r) => { const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(F), Math.round(60 * m), r, 4), n = g.attributes.position.count, C = new Float32Array(n * 3); for (let i = 0; i < n; i++) bayang.toArray(C, i * 3); g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.setAttribute('asal', new THREE.BufferAttribute(g.attributes.position.array.slice(), 3)); g.deleteAttribute('uv'); L.push(g); };
  { const A = [], A2 = []; for (let i = 0; i <= 30; i++) { const u = i / 30, x = -0.0605 + 0.121 * u; A.push(muka(x * 0.985, garis(x) - 0.0004, 0.0036)); const xx = -0.0575 + 0.115 * u, yb = TK + naik(xx) - (0.0225 + 0.006 * u + 0.0015 * Math.sin(u * 9)), w = muka(xx * 0.985, yb - naik(xx), 0.0068); A2.push(new V(xx, yb - 0.0003, Math.max(w.z, 0.0092))); } tepi(A, 0.0008); tepi(A2, 0.0007); }
  tepi([[-0.055, 0.1215], [-0.036, 0.1105], [-0.0135, 0.0995], [-0.0105, 0.115], [-0.0075, 0.133]].map(([x, y]) => muka(x, y, 0.0058)), 0.0005); return mergeGeometries(L);
}
// badan bungkusan digembungkan 3,6 mm; yang digambar sisi dalamnya saja, jadi tampak seperti garis tepi
function geoNyala(gk, m) { const g = new THREE.BufferGeometry(), P = gk.attributes.position.clone(), N = gk.attributes.normal; let arah = 0; for (let i = 0; i < 4000; i++) arah += P.getX(i) * N.getX(i) + P.getZ(i) * N.getZ(i); arah = Math.sign(arah); for (let i = 0; i < P.count; i++) P.setXYZ(i, P.getX(i) + N.getX(i) * 0.0036 * arah, P.getY(i) + N.getY(i) * 0.0036 * arah, P.getZ(i) + N.getZ(i) * 0.0036 * arah); g.setAttribute('position', P); g.setIndex(gk.index); g.setDrawRange(0, Math.round(120 * m) * Math.round(80 * m) * 6); g.userData.sisi = arah > 0 ? THREE.BackSide : THREE.FrontSide; return g; }
// titik-titik karet yang sudah melingkari kantong dari atas ke bawah
function lingkarKaret() { const a = [], x = 0.004; for (let i = 0; i <= 22; i++) { const y = 0.004 + (TK - 0.004) * i / 22, q = muka(x, y); a.push(new V(x + 0.0012 * Math.sin(i * 0.5), y, y > TK - 0.028 ? Math.max(q.z + 0.0105, 0.0125) : q.z + 0.0075)); } a.push(new V(x, TK + 0.0045, 0.002)); for (let i = 22; i >= 0; i -= 2) { const y = 0.004 + (TK - 0.004) * i / 22; a.push(new V(x, y, -Lb(y / TK) - 0.0035)); } a.push(new V(x, 0.0008, -0.015), new V(x, 0.0008, 0.015)); return a; }

// Karet yang sedang dipegang: tabung tipis mengikuti kurva tertutup yang titiknya berubah tiap frame
class Karet {
  constructor(bahan, n = 84, m = 6) { this.n = n; this.m = m; const g = this.geo = new THREE.BufferGeometry(), I = []; for (const k of ['position', 'normal']) g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(n * m * 3), 3).setUsage(THREE.DynamicDrawUsage)); for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = i * m + j, b = i * m + (j + 1) % m, c = ((i + 1) % n) * m + j, d = ((i + 1) % n) * m + (j + 1) % m; I.push(a, c, b, b, c, d); } g.setIndex(I); this.mesh = new THREE.Mesh(g, bahan); this.mesh.castShadow = true; this.mesh.frustumCulled = false; this.mesh.visible = false; this.kurva = new THREE.CatmullRomCurve3([], true, 'centripetal'); this._t = new V(); this._n = new V(); this._b = new V(); this._p = new V(); this._q = new V(); }
  susun(titik, r = 0.0014) { const { n, m, geo, kurva, _t: t, _n: a, _b: b, _p: p, _q: q } = this, P = geo.attributes.position.array, N = geo.attributes.normal.array; kurva.points = titik; for (let i = 0; i < n; i++) { kurva.getPoint(i / n, p); kurva.getPoint((i + 0.5) / n % 1, q); t.subVectors(q, p).normalize(); a.set(0.31, 0.2, 0.93).cross(t).normalize(); b.crossVectors(t, a); for (let j = 0; j < m; j++) { const f = j / m * 6.2832, c = Math.cos(f), s = Math.sin(f), k = (i * m + j) * 3; for (let e = 0; e < 3; e++) { const w = a.getComponent(e) * c + b.getComponent(e) * s; N[k + e] = w; P[k + e] = p.getComponent(e) + w * r; } } } geo.attributes.position.needsUpdate = geo.attributes.normal.needsUpdate = true; this.mesh.visible = true; }
}

// Tempat bungkusan jadi: dua kolom di kanan kertas. Ujung kanan meja disisakan untuk kresek yang sudah diikat
export const TEMPAT = [[0.92, 0.2, -0.14], [1.037, 0.205, 0.1], [0.923, 0.302, 0.12], [1.036, 0.306, -0.1], [0.924, 0.104, 0.08], [1.038, 0.108, -0.12]];

export class Kertas {
  constructor(ringan) {
    this.grup = new THREE.Group(); const bahan = this.bahan = B.kertasLipat(), jingga = this.jingga = new THREE.MeshPhysicalMaterial({ color: 0xf07a22, roughness: 0.45, clearcoat: 0.2 }), P = LEMBAR.p, [nu, nv] = ringan ? [58, 60] : [104, 106];
    // lembar yang sedang dipakai
    const l = this.lembar = new Kisi(nu, nv, bahan); l.mesh.position.copy(P); l.mesh.rotation.y = LEMBAR.ry; l.mesh.visible = true; this.ks = new Float32Array((nu + 1) * (nv + 1)); for (let j = 0, k = 0; j <= nv; j++) for (let i = 0; i <= nu; i++, k++) { const u = (i / nu - 0.5) * W, v = (j / nv - 0.5) * D; this.ks[k] = kisut(u, v); l.A.set([u, 1, v], k * 3); }
    this.bungkus = new Bungkusan(ringan, bahan); this.grup.add(l.mesh, this.bungkus.grup);
    // kantong yang sedang dipegang dan yang sudah jadi; karetnya bentuk tetap. `gn` = kulit tipis di luarnya yang menyala kalau boleh disentuh
    this.geoKecil = geoKantong(ringan ? 0.4 : 0.5);
    const gk = geoKantong(ringan ? 0.62 : 1), gr = this.geoKaret = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(lingkarKaret(), true, 'centripetal'), ringan ? 90 : 150, 0.0015, 6, true), gn = geoNyala(gk, ringan ? 0.62 : 1); this.nyalaB = new THREE.MeshBasicMaterial({ color: new THREE.Color(SOROT).multiplyScalar(ringan ? 1 : 1.9), transparent: true, opacity: 0, depthWrite: false, fog: false, side: gn.userData.sisi }); const kantong = () => { const g = new THREE.Group(), a = new THREE.Mesh(gk, bahan), b = new THREE.Mesh(gr, jingga), c = new THREE.Mesh(gn, this.nyalaB); a.castShadow = a.receiveShadow = b.castShadow = true; c.visible = false; g.add(a, b, c); g.userData.karet = b; g.userData.nyala = c; g.visible = false; this.grup.add(g); return g; };
    this.kantong = kantong(); this.jadi = TEMPAT.map(() => kantong()); this.urut = []; this.karet = new Karet(jingga); this.grup.add(this.karet.mesh);
    // tepi kertas menyala selama nasinya siap dibungkus
    { const a = [], w = W / 2 + 0.004, d = D / 2 + 0.004, n = 24, o = new V(); for (const [x0, z0, x1, z1] of [[-w, d, w, d], [w, d, w, -d], [w, -d, -w, -d], [-w, -d, -w, d]]) for (let i = 0; i < n; i++) { const u = x0 + (x1 - x0) * i / n, v = z0 + (z1 - z0) * i / n; titikLembar(u, v, 0, 0, kisut(u, v), o); a.push(o.clone().setY(o.y + 0.003)); }
      const m = this.nyala = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(a, true, 'catmullrom', 0.02), 240, 0.0031, 6, true), new THREE.MeshBasicMaterial({ color: new THREE.Color(SOROT).multiplyScalar(ringan ? 1 : 1.9), transparent: true, opacity: 0, depthWrite: false, fog: false })); m.position.copy(P); m.rotation.y = LEMBAR.ry; m.visible = false; this.grup.add(m); }
    this.paku(ringan, jingga); this.tumpukan(ringan);
    // kertas baru yang sedang ditarik dari rak lalu digelar
    this.terbang = new Kisi(ringan ? 26 : 40, ringan ? 32 : 48, B.kertasLipat(0.42)); { const { U, A, nv: m, nu: n } = this.terbang; for (let j = 0, k = 0; j <= m; j++) for (let i = 0; i <= n; i++, k += 3) A.set([(U[i] - 0.5) * W, 1, (j / m - 0.5) * D], k); } this.grup.add(this.terbang.mesh);
    this.b = this.d = -1; this.lipat(0, 0); this._o = new V();
  }

  // ---- lembar di meja
  lipat(b, d, potong = 0) {
    if (b === this.b && d === this.d && potong === this.potong) return; this.b = b; this.d = d; this.potong = potong; const { ks } = this, m = this.lembar.nu + 1; let k = 0; void m;
    this.lembar.susun((u, v, o, i, j) => { k = j * m + i; let x = (u - 0.5) * W; if (potong && x < -potong) x = -potong; titikLembar(x, (v - 0.5) * D, b, d, ks[k], o); });
  }
  dunia(u, v, o = new V()) { titikLembar(u, v, this.b, this.d, kisut(u, v), o); return o.applyAxisAngle(Y, LEMBAR.ry).add(LEMBAR.p); }

  // ---- paku di kaki rak depan kiri, penuh karet gelang
  paku(ringan, jingga) {
    const g = this.gPaku = new THREE.Group(), besi = new THREE.MeshStandardMaterial({ color: 0x7d6a58, metalness: 0.55, roughness: 0.45 }), bt = new THREE.Mesh(new THREE.CylinderGeometry(0.0024, 0.0024, 0.03, 12).rotateX(Math.PI / 2 - 0.42), besi), kp = new THREE.Mesh(new THREE.CylinderGeometry(0.0062, 0.0056, 0.0024, 24).rotateX(Math.PI / 2 - 0.42), besi); bt.position.set(0, 0.006, 0.0135); kp.position.set(0, 0.0121, 0.0272); g.add(bt, kp); void jingga;
    const W3 = [0xd8431c, 0xd8431c, 0xe06a1c, 0xe06a1c, 0xc93a22, 0xe0a52c, 0x4f9a4a].map((c) => new THREE.Color(c)), L = []; let bb = 11; const ac = () => ((bb = (bb * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < (ringan ? 26 : 46); i++) { const z = 0.003 + 0.018 * ac(), l = 0.05 + 0.02 * ac(), w = 0.007 + 0.011 * ac(), yw = (ac() - 0.5) * 2.4, ay = (ac() - 0.5) * 0.5, a = []; for (let j = 0; j < 14; j++) { const f = j / 14 * 6.283, s = Math.sin(f), yy = -l / 2 + l / 2 * Math.cos(f), q = w * s * (0.35 + 0.65 * Math.min(1, -yy / (l * 0.5))); a.push(new V(q + yy * -ay * 0.5, yy, 0.003 * Math.sin(f * 2 + i)).applyAxisAngle(Y, yw).add(new V(0, 0.003 + z * 0.44, z))); } const t = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(a, true), ringan ? 26 : 44, 0.00105, ringan ? 4 : 6, true), c = W3[Math.floor(ac() * W3.length)], n = t.attributes.position.count, C = new Float32Array(n * 3); for (let j = 0; j < n; j++) c.toArray(C, j * 3); t.setAttribute('color', new THREE.BufferAttribute(C, 3)); L.push(t); }
    const k = this.ikat = new THREE.Mesh(mergeGeometries(L), new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.5, clearcoat: 0.15 })); k.castShadow = k.receiveShadow = true; g.add(k); this.pPaku = new V(RAK.kiri - 0.011, 0.172, RAK.depan); g.position.copy(this.pPaku); this.grup.add(g);
  }

  // ---- tumpukan kertas minyak di rak atas, dan lembar yang ditarik dari sana
  tumpukan() {
    const L = [], [x0, y0, z0] = LETAK.minyakan; for (let i = 0; i < 14; i++) { const a = hs(i, 3) - 0.5, b = hs(i, 7) - 0.5, g = new THREE.PlaneGeometry(1, 1, 12, 12), P = g.attributes.position, C = new Float32Array(P.count * 3), A = new Float32Array(P.count * 3), c = Math.cos(a * 0.05), s = Math.sin(a * 0.05); for (let k = 0; k < P.count; k++) { const u = P.getX(k), v = -P.getY(k), x = u * 0.23, z = v * 0.31; P.setXYZ(k, x0 + a * 0.008 + x * c + z * s, y0 + 0.0012 + i * 0.0021 + 0.006 * Math.max(0, Math.abs(u * v) * 4 - 0.55) * (i / 14) + 0.0012 * Math.sin(u * 6 + i), z0 + b * 0.008 - x * s + z * c); (i % 3 ? WARNA : TERANG).toArray(C, k * 3); A.set([x + i, 0, z], k * 3); } g.computeVertexNormals(); g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.setAttribute('asal', new THREE.BufferAttribute(A, 3)); g.deleteAttribute('uv'); L.push(g); }
    const m = new THREE.Mesh(mergeGeometries(L), B.kertasLipat(0.3)); m.castShadow = m.receiveShadow = true; this.grup.add(m); this.puncak = y0 + 0.033;
  }
  // tarik 0..1: ditarik keluar dari tumpukan mengikuti tangan di `p`; gelar 0..1: turun menjadi lembar di meja
  tarik(p, tarik, gelar) {
    const [x0, , z0] = LETAK.minyakan, yt = this.puncak, belakang = z0 - 0.15, m = this.terbang.mesh, { _o: a } = this; m.visible = true; m.material.emissiveIntensity = 0.42 * (1 - gelar); const lebar = campur(0.23, W * 0.9, lunak(jepit(gelar * 1.6 - 0.2, 0, 1)));
    this.terbang.susun((u, v, o) => {
      // bentuk di rak: rata di atas tumpukan, ujung depannya terangkat tangan dan sudutnya menggantung
      const ujung = campur(z0 + 0.155, p.z, 1), z = belakang + (campur(0, 0.14, tarik) + v * (1 - campur(0, 0.14, tarik) / (ujung - belakang + 1e-6))) * (ujung - belakang), f = ss(z, Math.min(0.034, p.z - 0.05), p.z), w = Math.abs(u - 0.5) * 2; o.set(campur(x0, p.x, 0.35 + 0.65 * f) + (u - 0.5) * lebar + 0.01 * f * Math.sin(u * 4), yt - 0.0025 + (p.y - yt + 0.0025) * f * f * (1 - 0.75 * w * w) - 0.05 * f * w * w * tarik + campur(0.0012, 0.003, f) * Math.sin(u * 9 + v * 5), z + 0.012 * f * w * w);
      if (gelar > 0) { const g = jepit(gelar * 1.35 - 0.35 * (1 - v), 0, 1), x = (u - 0.5) * W, q = (v - 0.5) * D; titikLembar(x, q, 0, 0.13, kisut(x, q), a); a.applyAxisAngle(Y, LEMBAR.ry).add(LEMBAR.p);
        // diangkat melewati bibir rak, ditarik maju, bergeser di depan tiang, turun, baru mundur ke tempatnya di meja
        const lewat = (d, l) => lunak(jepit((g - d) / l, 0, 1)); o.x += (a.x - o.x) * lewat(0.26, 0.42); o.z += (a.z + 0.15 * (1 - v * 0.6) * (1 - lewat(0.7, 0.3)) - o.z) * lewat(0, 0.45); o.y += 0.065 * Math.sin(Math.PI * jepit(g / 0.62, 0, 1)) * ss(o.z, 0.02, 0.08); o.y += (a.y - o.y) * lewat(0.34, 0.52); }
    });
  }

  // ---- bungkusan jadi pindah ke jajaran di kanan meja; kalau penuh, yang paling lama diambil dulu
  tempatBaru() { const i = this.jadi.findIndex((_, i) => !this.urut.includes(i)); return i < 0 ? this.urut[0] : i; }
  simpan(i, p, q, catatan = null) { const k = this.jadi[i]; k.userData.catatan = catatan; k.userData.mutu = catatan && nilaiBungkus(catatan); k.position.copy(p); k.quaternion.copy(q); k.visible = true; this.urut = [...this.urut.filter((j) => j !== i), i]; }
  ambil(i) { this.jadi[i].visible = false; this.urut = this.urut.filter((j) => j !== i); }
  bersihkan() { for (const k of this.jadi) k.visible = false; this.urut = []; }
}
const TERANG = new THREE.Color(0xe6c598);
