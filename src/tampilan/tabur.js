// Nasi goreng yang sudah keluar dari wajan: muatan di sutil, yang berjatuhan, dan gundukan di atas kertas bungkus.
// Butirnya memakai bentuk dan bahan yang sama dengan isi wajan; warnanya disalin dari butir yang diambil.
import * as THREE from 'three';
import { geoIsi, bahanIsi, denganDasar } from './nasi.js';
import { NAMA } from '../inti/masak.js';
import { LEMBAR, TUMPUK } from './kertas.js';
const V = THREE.Vector3, acak = Math.random, jepit = THREE.MathUtils.clamp, lunak = (t) => t * t * (3 - 2 * t);

class Tabur {
  constructor(ringan, maks, bayang = false) {
    this.grup = new THREE.Group(); this.L = NAMA.map((j, y) => { const G = geoIsi(j, ringan), m = Math.ceil(maks * (y ? 0.3 : 1) / G.length) + 3; return G.map((geo) => { let D = null; if (j === 'mi') [geo, D] = denganDasar(geo, m); const e = new THREE.InstancedMesh(geo, bahanIsi()[j], m); e.instanceMatrix.setUsage(THREE.DynamicDrawUsage); e.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(m * 3), 3); e.frustumCulled = false; e.receiveShadow = true; e.castShadow = bayang && y > 0; e.count = 0; e.visible = false; this.grup.add(e); return { e, m, k: 0, D }; }); });
    this.M = new THREE.Matrix4(); this.S = new V(); this.C = new THREE.Color(); this.A = new V(); this.Q = new THREE.Quaternion();
  }
  mulai() { for (const l of this.L) for (const e of l) e.k = 0; }
  taruh(r, no, p, q, s, gelap = 1) { const L = this.L[r.y], e = L[no % L.length]; if (e.k >= e.m) return; if (e.D) { const { A } = this; A.set(0, 1, 0).applyQuaternion(this.Q.copy(q).conjugate()); e.D.setXYZW(e.k, A.x, A.y, A.z, 0); } e.e.setMatrixAt(e.k, this.M.compose(p, q, this.S.setScalar(r.s * s))); e.e.setColorAt(e.k++, this.C.setRGB(r.c[0] * gelap, r.c[1] * gelap, r.c[2] * gelap, THREE.LinearSRGBColorSpace)); }
  selesai() { for (const l of this.L) for (const e of l) { e.e.count = e.k; e.e.visible = e.k > 0; if (e.k) { e.e.instanceMatrix.needsUpdate = e.e.instanceColor.needsUpdate = true; if (e.D) e.D.needsUpdate = true; } } }
}
const putarAcak = () => new THREE.Quaternion(acak() - 0.5, acak() - 0.5, acak() - 0.5, acak() - 0.5).normalize();

// Gundukan di tengah kertas; `k` 0..1 = penuhnya satu porsi
export class Gundukan {
  constructor(ringan) {
    this.T = new Tabur(ringan, ringan ? 420 : 1050, true); this.grup = new THREE.Group(); this.N = ringan ? 400 : 1000; this.k = -1; this.tekan = 0;
    // pengisi di dalam: menutup sela-sela dan memberi bayangan
    this.isi = new THREE.Mesh(new THREE.SphereGeometry(1, 36, 14, 0, 6.2832, 0, 1.5708), new THREE.MeshStandardMaterial({ color: 0x7a3208, roughness: 0.7, envMapIntensity: 0.4 })); this.isi.castShadow = this.isi.receiveShadow = true; this.grup.add(this.isi, this.T.grup); this.grup.position.copy(LEMBAR.p);
    this.slot = Array.from({ length: this.N }, () => { const t = acak() * 6.283, d = Math.sqrt(acak()) * (acak() < 0.06 ? 1.13 : 1.02), x = Math.cos(t) * d, z = Math.sin(t) * d; return { x, z, h: d < 1 ? (1 - d * d) ** 0.55 : 0, b: d < 0.9 ? 0.004 * Math.sin(x * 9 + 1) * Math.cos(z * 8) : 0, dalam: d < 1 ? acak() * 0.004 : 0, g: 0.84 + 0.2 * acak(), q: putarAcak(), r: null }; }); this.p = new V(); this.susun(0, []);
  }
  // `butir` = butir yang sudah diambil dari wajan; tiap tempat memilih satu rupa, lalu tidak berganti lagi
  // `tekan` 0..1 = kertas di atasnya menekan, jadi tidak ada butir yang menembus lipatan
  susun(k, butir, tekan = 0) {
    if (Math.abs(k - this.k) < 1e-4 && Math.abs(tekan - this.tekan) < 0.01) return; this.k = k; this.tekan = tekan; const { T, p, slot } = this, { a, b, h } = TUMPUK, ka = Math.max(0.01, k) ** 0.35, n = Math.round(this.N * Math.min(1, k ** 0.75)); this.grup.visible = k > 0.002; T.mulai();
    this.isi.scale.set(a * 0.9 * ka, h * 0.86 * k + 1e-4, b * 0.9 * ka); this.isi.position.y = 0.002;
    for (let i = 0; i < n; i++) { const s = slot[i]; s.r ??= butir[Math.floor(acak() * butir.length)]; if (!s.r) break; T.taruh(s.r, i, p.set(s.x * a * ka, 0.0035 + Math.max(0, h * k * s.h * (1 - 0.14 * tekan) + s.b * k * (1 - tekan) - 0.0035 * tekan) - s.dalam * k, s.z * b * ka), s.q, 1, s.g); } T.selesai();
  }
  puncak(u, o) { const t = acak() * 6.283, d = Math.sqrt(acak()) * u, ka = Math.max(0.05, this.k) ** 0.35; return o.set(Math.cos(t) * d * TUMPUK.a * ka, 0.004 + TUMPUK.h * Math.max(0, this.k) * (1 - d * d) ** 0.55, Math.sin(t) * d * TUMPUK.b * ka).add(LEMBAR.p); }
  bersihkan() { for (const s of this.slot) s.r = null; this.k = -1; this.susun(0, []); }
}

// Sesutil nasi: menumpuk di bilah, lalu meluncur dari tepinya dan jatuh ke gundukan
export class Muatan {
  constructor(ringan) { this.N = ringan ? 110 : 240; this.T = new Tabur(ringan, this.N + 10); this.grup = this.T.grup; this.aktif = false; this.p = new V(); this.b = []; }
  isi(butir) { this.b = Array.from({ length: Math.min(this.N, Math.ceil(butir.length * 1.45)) }, (_, i) => { const t = acak() * 6.283, d = Math.sqrt(acak()); return { r: butir[i % butir.length], x: Math.cos(t) * d * 0.036, z: Math.sin(t) * d * 0.041 - 0.006, y: 0.004 + 0.023 * (1 - d * d) * acak() ** 0.4, g: 0.86 + 0.2 * acak(), q: putarAcak(), lepas: 0, a: new V(), c: new V(), t: 0, T: 0.15 + 0.08 * acak() }; }); for (const e of this.b) e.lepas = jepit(0.1 + (e.x + 0.036) / 0.072 * 0.62 + (acak() - 0.5) * 0.3, 0.02, 0.96); this.aktif = true; this.n = this.b.length; }
  // `muat` 0..1 = terangkatnya nasi ke bilah, `tuang` 0..1 = kemajuan menuang
  maju(dt, alat, muat, tuang, gundukan) {
    if (!this.aktif) return 0; const { T, p } = this; T.mulai(); let sisa = 0, tiba = 0;
    for (let i = 0; i < this.b.length; i++) {
      const e = this.b[i]; if (e.usai) { tiba++; continue; } sisa++;
      if (!e.jatuh) { p.set(e.x - 0.03 * tuang, e.y * (0.35 + 0.65 * muat) + 0.001, e.z).applyQuaternion(alat.q).add(alat.p); if (tuang > e.lepas) { e.jatuh = true; p.set(-0.036 + 0.01 * acak(), e.y * 0.4, e.z * 0.8 - 0.012).applyQuaternion(alat.q).add(alat.p); e.a.copy(p); gundukan.puncak(0.85, e.c); } else { T.taruh(e.r, i, p, e.q, muat, e.g); continue; } }
      e.t += dt; const u = e.t / e.T; if (u >= 1) { e.usai = true; tiba++; continue; } p.lerpVectors(e.a, e.c, u); p.y = e.a.y + (e.c.y - e.a.y) * (0.35 * u + 0.65 * u * u); T.taruh(e.r, i, p, e.q, 1, e.g);
    }
    T.selesai(); if (!sisa) this.aktif = false; return tiba / Math.max(1, this.n);
  }
  bersihkan() { this.b = []; this.aktif = false; this.T.mulai(); this.T.selesai(); }
}
export { lunak };
