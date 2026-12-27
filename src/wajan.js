// Wajan, kompor, dan sutil.
import * as THREE from 'three';
import { WAJAN, BILAH } from './fisika.js';
import { bajaWajan, bajaSutil, besiKompor, kayuGagang } from './bahan.js';

const V = THREE.Vector3;
export const DASAR = new V(0, -0.045, -0.02);
const ARAH = new V(-0.78, 0.26, 0.57).normalize(); // gagang menuju tangan kiri

export function buatWajan() {
  const grup = new THREE.Group(), { R, D, Rs } = WAJAN, dalam = [], luar = [], n = 40, tebal = 0.0024;
  for (let i = 0; i <= n; i++) { const x = R * i / n; dalam.push(new THREE.Vector2(Math.max(x, 1e-4), Rs - Math.sqrt(Rs * Rs - x * x))); }
  luar.push(new THREE.Vector2(R + 0.003, D + 0.0012), new THREE.Vector2(R + 0.0045, D - 0.0012), new THREE.Vector2(R + 0.002, D - 0.003));
  for (let i = n; i >= 0; i--) { const x = R * i / n; luar.push(new THREE.Vector2(Math.max(x, 1e-4), Rs - Math.sqrt(Rs * Rs - x * x) - tebal)); }
  const m = new THREE.Mesh(new THREE.LatheGeometry([...dalam, ...luar], 96), bajaWajan()); m.castShadow = m.receiveShadow = true; grup.add(m);
  const q = new THREE.Quaternion().setFromUnitVectors(new V(0, 1, 0), ARAH), pangkal = new V(ARAH.x, 0, ARAH.z).normalize().multiplyScalar(R - 0.012).setY(D - 0.02);
  const taruh = (geo, mat, jarak) => { const x = new THREE.Mesh(geo, mat); x.quaternion.copy(q); x.position.copy(pangkal).addScaledVector(ARAH, jarak); x.castShadow = x.receiveShadow = true; grup.add(x); return x; };
  taruh(new THREE.CylinderGeometry(0.0175, 0.026, 0.085, 28), bajaSutil(), 0.035);
  taruh(new THREE.TorusGeometry(0.0185, 0.0028, 10, 28).rotateX(Math.PI / 2), bajaSutil(), 0.078);
  const pr = [[0, 0], [0.0165, 0.002], [0.0172, 0.03], [0.0185, 0.09], [0.0195, 0.15], [0.0188, 0.176], [0.014, 0.187], [0, 0.19]].map(([a, b]) => new THREE.Vector2(a, b));
  const kayu = new THREE.LatheGeometry(pr, 32); { const U = kayu.attributes.uv; for (let i = 0; i < U.count; i++) U.setXY(i, U.getY(i) * 0.6, U.getX(i) * 0.5); }
  taruh(kayu, kayuGagang(), 0.075);
  [[-0.35, 0], [Math.PI - 0.35, 0]].slice(0, 0);
  for (const a of [0.42, -0.42]) { const p = new THREE.Mesh(new THREE.SphereGeometry(0.006, 12, 8), bajaSutil()); const t = Math.atan2(ARAH.z, ARAH.x) + a * 0.18; p.position.set(Math.cos(t) * (R - 0.02), D - 0.012, Math.sin(t) * (R - 0.02)); grup.add(p); }
  return { grup, genggam: pangkal.clone().addScaledVector(ARAH, 0.158), arah: ARAH.clone() };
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
  g.position.copy(DASAR).setY(0); return g;
}

// Ruang sutil: bilah di titik asal, menghadap +Y, ujung ke -Z, gagang naik ke +Z
export const GAGANG = { naik: 0.44, panjang: 0.3 };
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
