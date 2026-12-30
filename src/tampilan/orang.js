// Satu orang yang bisa bergerak: badan leher ke bawah, digerakkan tulang. Kepalanya memang tidak ada; pandangan pemain dijaga supaya tidak pernah melewati leher (`dagu`).
// Pose kuncinya dihitung alat/pembeli dan disambung halus di sini, terpisah untuk badan, tangan kanan, dan tangan kiri.
import * as THREE from 'three';
import { jinak } from './bahan.js';

const V = THREE.Vector3, Q4 = THREE.Quaternion, jepit = THREE.MathUtils.clamp, lunak = (t) => { t = jepit(t, 0, 1); return t * t * (3 - 2 * t); };
const LEBAR = 36; // byte tiap titik: letak 12, arah 4, uv 8, tulang 4, bobot 4, warna 4
const KULIT = 0, BAJU = 1, CELANA = 2; // kelompok titik di berkasnya; 3 = kerudung

// yang bisa berbeda antar pembeli: warna kulit, celana, kerudung, dan corak bajunya
export const GAYA = [
  { badan: 'kaus', kulit: 0x9a6243, celana: 0x1b2130, corak: ['garis', '#26344b', '#c9bfa8', '#8e3b30'] },
  { badan: 'hijab', kulit: 0xb5805f, celana: 0x2a2622, kerudung: 0xb98f86, corak: ['bunga', '#6d7a5c', '#d8cdb0', '#c7a98f'] },
  { badan: 'kaus', kulit: 0x84523a, celana: 0x2b2a27, corak: ['polos', '#7c3027', '#5d221c'] },
  { badan: 'hijab', kulit: 0xa87150, celana: 0x1d2028, kerudung: 0x3c4a63, corak: ['bunga', '#8a5a52', '#e0cdb4', '#b88a62'] },
  { badan: 'kaus', kulit: 0xa56e4c, celana: 0x262c38, corak: ['garis', '#c4bca8', '#4d6157', '#4d6157'] },
];

export async function muatOrang(nama) {
  const [j, b] = await Promise.all([fetch(`./assets/orang/${nama}.json`).then((r) => r.json()), fetch(`./assets/orang/${nama}.bin`).then((r) => r.arrayBuffer())]), n = j.titik, D = new DataView(b);
  const P = new Float32Array(n * 3), N = new Float32Array(n * 3), U = new Float32Array(n * 2), I = new Uint8Array(n * 4), W = new Uint8Array(n * 4), C = new Uint8Array(n * 4);
  for (let i = 0; i < n; i++) { const o = i * LEBAR; for (let k = 0; k < 3; k++) { P[i * 3 + k] = D.getFloat32(o + k * 4, true); N[i * 3 + k] = D.getInt8(o + 12 + k) / 127; } U[i * 2] = D.getFloat32(o + 16, true); U[i * 2 + 1] = D.getFloat32(o + 20, true); for (let k = 0; k < 4; k++) { I[i * 4 + k] = D.getUint8(o + 24 + k); W[i * 4 + k] = D.getUint8(o + 28 + k); C[i * 4 + k] = D.getUint8(o + 32 + k); } }
  return { ...j, nama, P, N, U, I, W, C, X: new Uint16Array(b, n * LEBAR, j.indeks) };
}

// corak kain digambar sendiri; ukurannya dalam meter supaya garis dan bunganya sebesar aslinya
function corak([jenis, dasar, a, b], ringan) {
  const c = document.createElement('canvas'), g = c.getContext('2d'); let u = 0.068, s = 7; const acak = () => (s = (s * 16807) % 2147483647) / 2147483647; c.width = c.height = ringan ? 128 : 256; const n = c.width; g.fillStyle = dasar; g.fillRect(0, 0, n, n);
  if (jenis === 'garis') { g.fillStyle = a; g.fillRect(0, n * 0.2, n, n * 0.125); g.fillStyle = b; g.fillRect(0, n * 0.39, n, n * 0.055); }
  else if (jenis === 'bunga') { u = 0.22; for (let i = 0; i < 26; i++) { const x = acak() * n, y = acak() * n, r = n * (0.016 + acak() * 0.018); g.fillStyle = i % 3 ? a : b; g.globalAlpha = 0.72; for (const [dx, dy] of [[0, 0], [n, 0], [-n, 0], [0, n], [0, -n]]) for (let k = 0; k < 5; k++) { g.beginPath(); g.arc(x + dx + Math.cos(k * 1.257) * r, y + dy + Math.sin(k * 1.257) * r, r * 0.6, 0, 7); g.fill(); } } g.globalAlpha = 1; }
  else { u = 0.3; for (let i = 0; i < 40; i++) { g.globalAlpha = 0.05; g.fillStyle = a; g.beginPath(); g.ellipse(acak() * n, acak() * n, n * 0.1, n * 0.06, acak() * 3, 0, 7); g.fill(); } g.globalAlpha = 1; }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1 / u, 1 / u); t.anisotropy = ringan ? 1 : 4; return t;
}

// bohlamnya tergantung tepat di depan pembeli: yang terlalu dekat diredam supaya tangan dan kainnya tidak memutih
export const redam = (m) => { m.onBeforeCompile = (s) => { jinak(s); s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', '{ float tL = max(outgoingLight.r, max(outgoingLight.g, outgoingLight.b)); if (tL > .42) outgoingLight *= (.42 + (tL - .42) / (1. + (tL - .42) * 2.1)) / tL; }\n#include <opaque_fragment>'); }; m.customProgramCacheKey = () => 'orang'; };
// kerudung digambar seolah 5 cm lebih dekat ke mata, supaya lengan baju di bawahnya tidak menyembul saat lengannya bergerak
const dahulukan = (m) => { const asli = m.onBeforeCompile; m.onBeforeCompile = (s) => { asli(s); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float kerudung;').replace('#include <project_vertex>', '#include <project_vertex>\nif (kerudung > .5) { vec4 dK = projectionMatrix * vec4(mvPosition.xyz * (1. - .05 / length(mvPosition.xyz)), 1.); gl_Position.z = dK.z / dK.w * gl_Position.w; }'); }; m.customProgramCacheKey = () => 'orang-kerudung'; };
const bagian = (a) => (/^(clavicle|upperarm|lowerarm|wrist|finger).*\.R$/.test(a) ? 'kanan' : /^(clavicle|upperarm|lowerarm|wrist|finger).*\.L$/.test(a) ? 'kiri' : 'badan');

export class Orang {
  constructor(D, gaya, ringan) {
    this.D = D; this.grup = new THREE.Group(); this.grup.name = 'pembeli'; const n = D.titik, C = new Float32Array(n * 3), w = [gaya.kulit, 0xffffff, gaya.celana, gaya.kerudung ?? 0xffffff].map((x) => new THREE.Color(x));
    for (let i = 0; i < n; i++) { const k = D.C[i * 4 + 1], a = D.C[i * 4] / 255, c = w[k]; C[i * 3] = c.r * a; C[i * 3 + 1] = c.g * (k === KULIT ? Math.pow(a, 1.25) : a); C[i * 3 + 2] = c.b * (k === KULIT ? Math.pow(a, 1.35) : a); } // celah di kulit menghangat, bukan menghitam
    const g = this.geo = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(D.P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(D.N, 3)); g.setAttribute('uv', new THREE.BufferAttribute(D.U, 2)); g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.setAttribute('skinIndex', new THREE.BufferAttribute(D.I, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(D.W, 4, true)); g.setIndex(new THREE.BufferAttribute(D.X, 1)); g.addGroup(0, D.baju, 0); g.addGroup(D.baju, D.indeks - D.baju, 1);
    this.peta = corak(gaya.corak, ringan); const kain = new THREE.MeshLambertMaterial({ map: this.peta, vertexColors: true, side: THREE.DoubleSide }), polos = ringan ? new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }) : new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, side: THREE.DoubleSide }); this.bahan = [kain, polos]; for (const b of this.bahan) redam(b); if (gaya.kerudung) { dahulukan(polos); g.setAttribute('kerudung', new THREE.BufferAttribute(Float32Array.from({ length: n }, (_, i) => +(D.C[i * 4 + 1] === 3)), 1)); }
    this.tulang = D.tulang.map((a) => { const b = new THREE.Bone(); b.name = a; return b; }); D.tulang.forEach((a, i) => { const p = D.induk[i], L = D.letak, x = this.tulang[i]; x.position.set(L[i * 3] - (p < 0 ? 0 : L[p * 3]), L[i * 3 + 1] - (p < 0 ? 0 : L[p * 3 + 1]), L[i * 3 + 2] - (p < 0 ? 0 : L[p * 3 + 2])); if (p >= 0) this.tulang[p].add(x); });
    const balik = this.tulang.map((_, i) => new THREE.Matrix4().makeTranslation(-D.letak[i * 3], -D.letak[i * 3 + 1], -D.letak[i * 3 + 2])), m = this.mesh = new THREE.SkinnedMesh(g, this.bahan); m.add(this.tulang[D.induk.indexOf(-1)]); m.bind(new THREE.Skeleton(this.tulang, balik), new THREE.Matrix4()); m.receiveShadow = !ringan; m.frustumCulled = false; this.grup.add(m);
    // gerak: tiap bagian punya pose asal, pose tujuan, dan waktunya sendiri
    this.kel = { badan: [], kanan: [], kiri: [] }; D.tulang.forEach((a, i) => this.kel[bagian(a)].push(i)); this.kini = this.tulang.map(() => new Q4()); this.dari = this.tulang.map(() => new Q4()); this.pose = {}; for (const p in D.pose) this.pose[p] = this.tulang.map((_, i) => new Q4().fromArray(D.pose[p], i * 4));
    this.G = {}; for (const b in this.kel) this.G[b] = { pose: 'tunggu', t: 1, T: 1 }; this.langkah = 0; this.jalan = 0; this.waktu = 0; this._q = new Q4(); this._e = new THREE.Euler(); this._v = new V(); this.i = Object.fromEntries(D.tulang.map((a, i) => [a, i])); this.lompat('tunggu');
  }
  lompat(p) { for (const b in this.kel) { this.G[b] = { pose: p, t: 1, T: 1 }; for (const i of this.kel[b]) this.kini[i].copy(this.pose[p][i]); } this.maju(0); }
  // menuju pose lain dalam T detik; `b` = badan, kanan, kiri, atau semuanya
  ke(p, T, b = null) { for (const n of b ? [b] : Object.keys(this.kel)) { this.G[n] = { pose: p, t: 0, T }; for (const i of this.kel[n]) this.dari[i].copy(this.kini[i]); } }
  putar(a, x, y, z) { this.tulang[this.i[a]].quaternion.multiply(this._q.setFromEuler(this._e.set(x, y, z))); }
  maju(dt) {
    this.waktu += dt; const { waktu: w, jalan: j } = this;
    for (const b in this.kel) { const G = this.G[b], P = this.pose[G.pose]; if (G.t < G.T) { G.t += dt; const u = lunak(G.t / G.T); for (const i of this.kel[b]) this.kini[i].slerpQuaternions(this.dari[i], P[i], u); } for (const i of this.kel[b]) this.tulang[i].quaternion.copy(this.kini[i]); }
    // bernapas dan berpindah tumpuan sedikit, dan ayunan saat berjalan
    const n = Math.sin(w * 1.5), g = Math.sin(w * 0.43) + 0.5 * Math.sin(w * 0.71 + 1); this.putar('spine02', -0.007 * n, 0.012 * g, 0.006 * g); this.putar('spine04', 0.004 * n, 0, -0.005 * g);
    if (j > 0.001) { const f = this.langkah * Math.PI, s = Math.sin(f); this.putar('upperarm01.R', 0.34 * s * j * (this.pegang === 'kanan' ? 0.2 : 1), 0, 0); this.putar('upperarm01.L', -0.34 * s * j * (this.pegang === 'kiri' ? 0.2 : 1), 0, 0); this.putar('spine03', 0, 0.06 * s * j, 0); this.putar('upperleg01.R', -0.42 * s * j, 0, 0); this.putar('upperleg01.L', 0.42 * s * j, 0, 0); this.putar('lowerleg01.R', 0.6 * Math.max(0, Math.cos(f)) * j, 0, 0); this.putar('lowerleg01.L', 0.6 * Math.max(0, -Math.cos(f)) * j, 0, 0); this.mesh.position.y = 0.017 * (Math.abs(Math.cos(f)) - 0.6) * j; } else this.mesh.position.y = 0;
  }
  // titik di dalam genggaman tangan itu, di ruang dunia. Benda yang dipegang mengikuti ini
  genggam(sisi, o) { const s = sisi === 'kanan' ? 'R' : 'L', a = this.tulang[this.i[`finger3-1.${s}`]], b = this.tulang[this.i[`finger3-3.${s}`]]; a.getWorldPosition(o); return o.lerp(b.getWorldPosition(this._v), 0.55); }
  buang() { this.geo.dispose(); this.peta.dispose(); this.bahan.forEach((b) => b.dispose()); this.mesh.skeleton.dispose(); this.grup.removeFromParent(); }
}
