// Wajan, kompor, dan sutil.
import * as THREE from 'three';
import { WAJAN, BILAH } from '../inti/fisika.js';
import { gabung } from './gabung.js';
import { bajaWajan, bajaSutil, besiKompor, kayuGagang } from './bahan.js';

const V = THREE.Vector3;
export const DASAR = new V(0, -0.058, -0.02);
// Gagang tegak di bibir kiri, condong sedikit keluar; tangan kiri menggenggamnya seperti memegang botol
const SISI = new V(-0.86, 0, 0.51).normalize(), ARAH = SISI.clone().multiplyScalar(0.19).setY(1).normalize();

// Batang yang penampangnya berubah sepanjang jalur: `lebar` searah `sumbu`, `tebal` tegak lurusnya
function batang(jalur, lebar, tebal, sumbu, n = 40, m = 28) {
  const pos = [], uv = [], idx = [], T = new V(), A = new V(), B = new V(), C = new V();
  for (let j = 0; j <= n; j++) { const t = j / n; jalur.getPointAt(t, C); jalur.getTangentAt(t, T); sumbu(t, A); A.addScaledVector(T, -A.dot(T)).normalize(); B.crossVectors(T, A); const a = lebar(t), b = tebal(t);
    for (let i = 0; i <= m; i++) { const f = i / m * Math.PI * 2, c = Math.cos(f), s = Math.sin(f), e = 0.8; pos.push(...C.clone().addScaledVector(A, a * Math.sign(c) * Math.abs(c) ** e).addScaledVector(B, b * Math.sign(s) * Math.abs(s) ** e).toArray()); uv.push(i / m, t); } }
  for (let j = 0; j < n; j++) for (let i = 0; i < m; i++) { const a = j * (m + 1) + i, b = a + 1, c = a + m + 1, d = c + 1; idx.push(a, b, c, b, d, c); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}

export function buatWajan() {
  const grup = new THREE.Group(), { R, D, Rs } = WAJAN, dalam = [], luar = [], n = 48, tebal = 0.0024, lunak = THREE.MathUtils.smoothstep, campur = THREE.MathUtils.lerp;
  for (let i = 0; i <= n; i++) { const x = R * i / n; dalam.push(new THREE.Vector2(Math.max(x, 1e-4), Rs - Math.sqrt(Rs * Rs - x * x))); }
  luar.push(new THREE.Vector2(R + 0.0026, D + 0.0016), new THREE.Vector2(R + 0.0044, D - 0.0004), new THREE.Vector2(R + 0.0028, D - 0.0032));
  for (let i = n; i >= 0; i--) { const x = R * i / n; luar.push(new THREE.Vector2(Math.max(x, 1e-4), Rs - Math.sqrt(Rs * Rs - x * x) - tebal)); }
  const pasang = (geo, mat) => { const x = new THREE.Mesh(geo, mat); x.castShadow = x.receiveShadow = true; grup.add(x); return x; }; pasang(new THREE.LatheGeometry([...dalam, ...luar], 128), bajaWajan());
  // titik di sekeliling wajan: sudut dari arah gagang, jarak dari dinding luar, tinggi dari dasar
  const dinding = (y) => Math.sqrt(Math.max(0, Rs * Rs - (Rs - y) ** 2)) + tebal, a0 = Math.atan2(SISI.z, SISI.x), di = (sudut, jari, y) => new V(Math.cos(a0 + sudut) * jari, y, Math.sin(a0 + sudut) * jari), baja = bajaSutil();
  const paku = (sudut, y, keluar) => { const p = pasang(new THREE.SphereGeometry(0.0052, 16, 10).scale(1, 0.42, 1), baja), jari = keluar ? dinding(y) + keluar : dinding(y) - tebal * 1.5; p.position.copy(di(sudut, jari, y)); p.quaternion.setFromUnitVectors(new V(0, 1, 0), di(sudut, 1, 0).multiplyScalar(dinding(y) / Rs).setY((y - Rs) / Rs).normalize().multiplyScalar(keluar ? 1 : -1)); };
  // selongsong gagang: pelat pipih yang dipaku di dinding luar, membulat menjadi pipa ke atas
  const pipa = 0.092, ujung = di(0, R + 0.0165, D + 0.02), arahS = new V(-SISI.z, 0, SISI.x), jalur = new THREE.CatmullRomCurve3([di(0, dinding(D - 0.04) + 0.0026, D - 0.04), di(0, dinding(D - 0.02) + 0.0032, D - 0.02), di(0, R + 0.0095, D + 0.001), ujung, ujung.clone().addScaledVector(ARAH, 0.035), ujung.clone().addScaledVector(ARAH, pipa - 0.02)]);
  pasang(batang(jalur, (t) => (t < 0.06 ? campur(0.016, 0.027, Math.sqrt(t / 0.06)) : campur(0.027, 0.0176, lunak(t, 0.12, 0.62))), (t) => campur(0.0019, 0.0176, lunak(t, 0.24, 0.66)), (t, v) => v.copy(arahS), 56, 36), baja); for (const s of [-0.052, 0.052]) { paku(s, D - 0.024, 0.0052); paku(s, D - 0.024, 0); }
  // gagang kayu lurus, sebesar leher botol, ujungnya tumpul
  const q = new THREE.Quaternion().setFromUnitVectors(new V(0, 1, 0), ARAH), r = 0.0192, h = 0.148, pr = [[0, 0], [r - 0.0014, 0], [r, 0.0016], [r, 0.05], [r + 0.0004, 0.09], [r, h - 0.007], [r - 0.0022, h - 0.002], [r - 0.006, h], [0, h + 0.0004]].map(([a, b]) => new THREE.Vector2(a, b));
  const kayu = new THREE.LatheGeometry(pr, 40); { const U = kayu.attributes.uv; for (let i = 0; i < U.count; i++) U.setXY(i, U.getY(i) * 0.6, U.getX(i) * 0.5); }
  const k = pasang(kayu, kayuGagang()), bawah = ujung.clone().addScaledVector(ARAH, pipa - 0.024); k.quaternion.copy(q); k.position.copy(bawah);
  // kuping kecil di seberang gagang: pelat dilipat, kedua kakinya dipaku ke dinding luar
  const K = Math.PI, kuping = new THREE.CatmullRomCurve3([[-0.226, dinding(D - 0.044) + 0.0062, D - 0.044], [-0.216, dinding(D - 0.024) + 0.0068, D - 0.024], [-0.165, R + 0.02, D + 0.004], [-0.085, R + 0.041, D + 0.021], [0, R + 0.047, D + 0.026], [0.085, R + 0.041, D + 0.021], [0.165, R + 0.02, D + 0.004], [0.216, dinding(D - 0.024) + 0.0068, D - 0.024], [0.226, dinding(D - 0.044) + 0.0062, D - 0.044]].map(([s, j, y]) => di(K + s, j, y)));
  pasang(batang(kuping, (t) => 0.0125 + 0.0035 * Math.sin(t * Math.PI), (t) => campur(0.0021, 0.0052, Math.sin(t * Math.PI) ** 1.5), (t, v) => { kuping.getPointAt(t, v); const j = Math.hypot(v.x, v.z), m = new V(v.x / j * 0.75, -0.66, v.z / j * 0.75); return kuping.getTangentAt(t, v).cross(m); }, 72, 24), baja); for (const s of [-0.222, 0.222]) { paku(K + s, D - 0.031, 0.0096); paku(K + s, D - 0.031, 0); }
  gabung(grup); return { grup, genggam: bawah.clone().addScaledVector(ARAH, 0.077), arah: ARAH.clone(), sisi: SISI.clone() };
}

export function buatKompor() {
  const g = new THREE.Group(), b = besiKompor(), y = -0.14;
  const tambah = (geo, x, yy, z, rx = 0, ry = 0, rz = 0) => { const m = new THREE.Mesh(geo, b); m.position.set(x, yy, z); m.rotation.set(rx, ry, rz); m.castShadow = m.receiveShadow = true; g.add(m); return m; };
  tambah(new THREE.TorusGeometry(0.15, 0.011, 14, 64), 0, y + 0.062, 0, Math.PI / 2);
  tambah(new THREE.TorusGeometry(0.165, 0.009, 12, 64), 0, y + 0.012, 0, Math.PI / 2);
  for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2 + 0.3; tambah(new THREE.BoxGeometry(0.075, 0.03, 0.014), Math.cos(a) * 0.142, y + 0.074, Math.sin(a) * 0.142, 0, -a, 0.32); tambah(new THREE.BoxGeometry(0.014, 0.065, 0.014), Math.cos(a) * 0.158, y + 0.034, Math.sin(a) * 0.158, 0, -a); }
  tambah(new THREE.CylinderGeometry(0.052, 0.06, 0.028, 36), 0, y + 0.034, 0); tambah(new THREE.TorusGeometry(0.078, 0.008, 10, 48), 0, y + 0.042, 0, Math.PI / 2);
  tambah(new THREE.CylinderGeometry(0.013, 0.013, 0.34, 18), 0.03, y + 0.02, 0.2, Math.PI / 2); tambah(new THREE.CylinderGeometry(0.013, 0.013, 0.34, 18), -0.012, y + 0.02, 0.2, Math.PI / 2);
  tambah(new THREE.CylinderGeometry(0.028, 0.028, 0.05, 24), 0.01, y + 0.024, 0.34, Math.PI / 2); tambah(new THREE.TorusGeometry(0.02, 0.005, 10, 24), 0.062, y + 0.03, 0.34, 0, Math.PI / 2);
  g.position.copy(DASAR).setY(0); return gabung(g);
}

// Ruang sutil: bilah di titik asal, menghadap +Y, ujung ke -Z, gagang naik ke +Z
export const GAGANG = { naik: 0.55, panjang: 0.335 }; // cukup tegak dan panjang untuk melewati bibir wajan yang tinggi
export function buatSutil() {
  const g = new THREE.Group(), { lebar: L, panjang: P } = BILAH, baja = bajaSutil(), nx = 16, nz = 16;
  const pos = [], idx = [];
  for (let k = 0; k < 2; k++) for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
    const u = i / nx * 2 - 1, v = j / nz * 2 - 1; const w = L * (v < -0.55 ? Math.sqrt(1 - ((-v - 0.55) / 0.45) ** 2 * 0.42) : v > 0.2 ? 1 - ((v - 0.2) / 0.8) ** 2 * 0.62 : 1);
    pos.push(u * w, 0.0035 * u * u * 2 + 0.006 * Math.max(0, v) ** 2 - k * 0.0016 - 0.001, v * P + (v < -0.5 ? u * u * 0.006 : 0));
  }
  const m = (nx + 1) * (nz + 1); for (let k = 0; k < 2; k++) for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = k * m + j * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1; k ? idx.push(a, b, c, b, d, c) : idx.push(a, c, b, b, c, d); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals();
  const bilah = new THREE.Mesh(geo, baja); g.add(bilah);
  const { naik, panjang } = GAGANG, arah = new V(0, Math.sin(naik), Math.cos(naik)), awal = new V(0, 0.005, P - 0.006);
  const kurva = new THREE.CatmullRomCurve3([new V(0, 0.003, P - 0.03), awal, awal.clone().addScaledVector(arah, 0.035), awal.clone().addScaledVector(arah, panjang)]);
  g.add(new THREE.Mesh(new THREE.TubeGeometry(kurva, 40, 0.0056, 12), baja));
  const pusat = awal.clone().addScaledVector(arah, panjang), pr = [[0, -0.075], [0.0095, -0.074], [0.0128, -0.05], [0.0135, 0], [0.0138, 0.05], [0.0115, 0.066], [0, 0.07]].map(([a, b]) => new THREE.Vector2(a, b));
  const kayu = new THREE.LatheGeometry(pr, 28); { const U = kayu.attributes.uv; for (let i = 0; i < U.count; i++) U.setXY(i, U.getY(i) * 0.5, U.getX(i) * 0.4); }
  const w = new THREE.Mesh(kayu, kayuGagang()); w.quaternion.setFromUnitVectors(new V(0, 1, 0), arah); w.position.copy(pusat); g.add(w);
  g.traverse((o) => { if (o.isMesh) o.castShadow = o.receiveShadow = true; });
  return { grup: g, pusat, arah };
}
