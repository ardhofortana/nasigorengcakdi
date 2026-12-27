// Tangan dan lengan penjual.
// Model tangan generik (WebXR, lisensi MIT) dipose menggenggam, dihaluskan,
// lalu disambung menjadi satu kulit dengan lengan bawah.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { bahanKulit, bahanKain, bahanKuku } from './bahan.js';

const JARI = ['index-finger', 'middle-finger', 'ring-finger', 'pinky-finger'];
const RUAS = ['metacarpal', 'phalanx-proximal', 'phalanx-intermediate', 'phalanx-distal', 'tip'];
const RAD = Math.PI / 180;

// Sudut tekuk tiap ruas (derajat): [tekuk, buka samping, puntir]
export const GENGGAM = {
  thumb: [[25.4, 13.6, 16.7], [18.5, 0, 0], [51.4, 0, 0], [0, 0, 0]],
  'index-finger': [[-6, 0, 0], [40, 0, 0], [85.5, 0, 0], [34.4, 0, 0], [0, 0, 0]],
  'middle-finger': [[-2.5, 0, 0], [58.1, 0, 0], [88.7, 0, 0], [36.5, 0, 0], [0, 0, 0]],
  'ring-finger': [[-3.5, 0, 0], [63.9, 0, 0], [83.8, 0, 0], [37.6, 0, 0], [0, 0, 0]],
  'pinky-finger': [[-6, 0, 0], [63.1, 0, 0], [73.5, 0, 0], [33.3, 0, 0], [0, 0, 0]],
};
// Sumbu gagang di dalam genggaman, dalam koordinat pergelangan
export const SUMBU = { titik: new THREE.Vector3(0, -0.033, -0.081), arah: new THREE.Vector3(1, -0.05, 0.6).normalize() };

function pose(skinned) {
  const { bones, boneInverses } = skinned.skeleton;
  const bind = {}, inv = {}, baru = {};
  bones.forEach((b, i) => { bind[b.name] = boneInverses[i].clone().invert(); inv[b.name] = boneInverses[i]; });
  baru.wrist = bind.wrist.clone();
  const rantai = (nama, ruas) => {
    let induk = 'wrist';
    ruas.forEach((r, i) => {
      const n = `${nama}-${r}`;
      const [t, s, p] = GENGGAM[nama][i];
      const rel = inv[induk].clone().multiply(bind[n]);
      const rot = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(-t * RAD, s * RAD, p * RAD, 'YZX'));
      baru[n] = baru[induk].clone().multiply(rel).multiply(rot);
      induk = n;
    });
  };
  rantai('thumb', ['metacarpal', 'phalanx-proximal', 'phalanx-distal', 'tip']);
  JARI.forEach((j) => rantai(j, RUAS));
  const kePergelangan = inv.wrist;
  const mats = bones.map((b, i) => kePergelangan.clone().multiply(baru[b.name]).multiply(boneInverses[i]));
  const g = skinned.geometry, P = g.attributes.position, J = g.attributes.skinIndex, W = g.attributes.skinWeight;
  const out = new Float32Array(P.count * 3), v = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3();
  for (let i = 0; i < P.count; i++) {
    v.fromBufferAttribute(P, i); a.set(0, 0, 0);
    for (let k = 0; k < 4; k++) { const w = W.getComponent(i, k); if (w) a.addScaledVector(b.copy(v).applyMatrix4(mats[J.getComponent(i, k)]), w); }
    a.toArray(out, i * 3);
  }
  const ruang = {};
  for (const n in baru) ruang[n] = kePergelangan.clone().multiply(baru[n]);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(out, 3));
  geo.setIndex(Array.from(g.index.array));
  return { geo: mergeVertices(geo, 1e-5), ruang };
}

// Sambung lubang di pergelangan dengan tabung lengan bawah
function sambungLengan(geo, panjang) {
  const P = Array.from(geo.attributes.position.array), idx = [];
  // buang tutup di pergelangan, sisakan lubang untuk disambung
  { const I = geo.index.array; for (let t = 0; t < I.length; t += 3) if (Math.max(P[I[t] * 3 + 2], P[I[t + 1] * 3 + 2], P[I[t + 2] * 3 + 2]) < 0.012) idx.push(I[t], I[t + 1], I[t + 2]); }
  const sisi = new Map();
  for (let t = 0; t < idx.length; t += 3) for (let k = 0; k < 3; k++) {
    const a = idx[t + k], b = idx[t + (k + 1) % 3], key = a < b ? `${a}_${b}` : `${b}_${a}`;
    if (sisi.has(key)) sisi.set(key, null); else sisi.set(key, [a, b]);
  }
  const lanjut = new Map();
  for (const e of sisi.values()) if (e) lanjut.set(e[1], e[0]);
  let loop = [];
  const sudah = new Set();
  for (const mulai of lanjut.keys()) {
    if (sudah.has(mulai)) continue;
    const l = []; let c = mulai;
    while (c !== undefined && !sudah.has(c)) { sudah.add(c); l.push(c); c = lanjut.get(c); }
    if (l.length > loop.length) loop = l;
  }
  const c = new THREE.Vector3(); loop.forEach((i) => c.add(new THREE.Vector3(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]))); c.divideScalar(loop.length);
  const awal = loop.map((i) => [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]]);
  const n = 16; let lama = loop;
  // jari-jari lengan di sepanjang z: [z, lebar, tebal]
  const profil = [[0, 0.029, 0.021], [0.03, 0.0285, 0.0215], [0.08, 0.033, 0.027], [0.15, 0.041, 0.036], [0.22, 0.046, 0.042], [0.3, 0.046, 0.044], [0.5, 0.05, 0.048]];
  const jari = (z) => { let i = 0; while (i < profil.length - 2 && z > profil[i + 1][0]) i++; const [z0, a0, b0] = profil[i], [z1, a1, b1] = profil[i + 1], t = THREE.MathUtils.clamp((z - z0) / (z1 - z0), 0, 1); return [a0 + (a1 - a0) * t, b0 + (b1 - b0) * t]; };
  for (let r = 1; r <= n; r++) {
    const t = r / n, d = panjang * Math.pow(t, 1.15), baru = [], bl = THREE.MathUtils.smoothstep(d, 0, 0.06);
    awal.forEach(([x, y, z]) => {
      const dx = x - c.x, dy = y - c.y, [ra, rb] = jari(d), th = Math.atan2(dy / 0.021, dx / 0.029);
      const ex = Math.cos(th) * ra, ey = Math.sin(th) * rb;
      baru.push(P.length / 3);
      P.push(c.x * (1 - bl) + dx + (ex - dx) * bl, c.y * (1 - bl) + dy + (ey - dy) * bl - 0.004 * bl, z + (c.z + 0.0 - z) * bl + d);
    });
    for (let i = 0; i < lama.length; i++) { const j = (i + 1) % lama.length; idx.push(lama[i], lama[j], baru[j], lama[i], baru[j], baru[i]); }
    lama = baru;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(idx);
  return g;
}

// Penghalusan permukaan (Loop subdivision)
function haluskan(geo) {
  const P = geo.attributes.position.array, I = geo.index.array, nV = P.length / 3;
  const E = new Map(), tet = Array.from({ length: nV }, () => new Set());
  const kunci = (a, b) => (a < b ? a * nV + b : b * nV + a);
  for (let t = 0; t < I.length; t += 3) for (let k = 0; k < 3; k++) {
    const a = I[t + k], b = I[t + (k + 1) % 3], o = I[t + (k + 2) % 3], q = kunci(a, b);
    let e = E.get(q); if (!e) { e = { a, b, o: [], id: 0 }; E.set(q, e); } e.o.push(o); tet[a].add(b); tet[b].add(a);
  }
  const out = new Float32Array((nV + E.size) * 3), batas = Array.from({ length: nV }, () => []);
  for (const e of E.values()) if (e.o.length === 1) { batas[e.a].push(e.b); batas[e.b].push(e.a); }
  for (let i = 0; i < nV; i++) {
    const nb = batas[i].length === 2 ? batas[i] : [...tet[i]], m = nb.length;
    if (!m) { out[i * 3] = P[i * 3]; out[i * 3 + 1] = P[i * 3 + 1]; out[i * 3 + 2] = P[i * 3 + 2]; continue; }
    const be = batas[i].length === 2 ? 1 / 8 : m === 3 ? 3 / 16 : 3 / (8 * m);
    for (let k = 0; k < 3; k++) { let s = 0; for (const j of nb) s += P[j * 3 + k]; out[i * 3 + k] = P[i * 3 + k] * (1 - m * be) + s * be; }
  }
  let id = nV;
  for (const e of E.values()) {
    e.id = id;
    for (let k = 0; k < 3; k++) { const s = P[e.a * 3 + k] + P[e.b * 3 + k]; out[id * 3 + k] = e.o.length === 2 ? s * 3 / 8 + (P[e.o[0] * 3 + k] + P[e.o[1] * 3 + k]) / 8 : s / 2; }
    id++;
  }
  const J = new Uint32Array(I.length * 4); let w = 0;
  for (let t = 0; t < I.length; t += 3) {
    const [a, b, c] = [I[t], I[t + 1], I[t + 2]], ab = E.get(kunci(a, b)).id, bc = E.get(kunci(b, c)).id, ca = E.get(kunci(c, a)).id;
    J.set([a, ab, ca, b, bc, ab, c, ca, bc, ab, bc, ca], w); w += 12;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(out, 3)); g.setIndex(new THREE.BufferAttribute(J, 1));
  return g;
}

// Lipatan kulit dibuat lebih gelap, tonjolan sedikit lebih terang
function warnaLekuk(geo) {
  geo.computeVertexNormals();
  const P = geo.attributes.position.array, N = geo.attributes.normal.array, I = geo.index.array, n = P.length / 3;
  let L = new Float32Array(n); const hit = new Float32Array(n), S = new Float32Array(n * 3);
  for (let t = 0; t < I.length; t += 3) for (let k = 0; k < 3; k++) { const a = I[t + k], b = I[t + (k + 1) % 3]; for (let q = 0; q < 3; q++) S[a * 3 + q] += P[b * 3 + q] - P[a * 3 + q]; hit[a]++; }
  for (let i = 0; i < n; i++) L[i] = (S[i * 3] * N[i * 3] + S[i * 3 + 1] * N[i * 3 + 1] + S[i * 3 + 2] * N[i * 3 + 2]) / Math.max(1, hit[i]);
  for (let p = 0; p < 4; p++) { const M = new Float32Array(n), c = new Float32Array(n); for (let t = 0; t < I.length; t += 3) for (let k = 0; k < 3; k++) { const a = I[t + k], b = I[t + (k + 1) % 3]; M[a] += L[b]; c[a]++; } for (let i = 0; i < n; i++) M[i] = (M[i] / Math.max(1, c[i]) + L[i]) / 2; L = M; }
  const C = new Float32Array(n * 3);
  const skala = 1 / 0.00022;
  for (let i = 0; i < n; i++) { const v = THREE.MathUtils.clamp(1 - Math.max(0, L[i]) * skala * 0.55 + Math.max(0, -L[i]) * skala * 0.05, 0.38, 1.08); C[i * 3] = v; C[i * 3 + 1] = Math.pow(v, 1.25); C[i * 3 + 2] = Math.pow(v, 1.35); }
  geo.setAttribute('color', new THREE.BufferAttribute(C, 3));
}

export async function muatTangan(data, tingkat = 2) {
  const biner = Uint8Array.from(atob(data.glb), (c) => c.charCodeAt(0)).buffer;
  const gltf = await new GLTFLoader().parseAsync(biner, '');
  let sk; gltf.scene.traverse((o) => { if (o.isSkinnedMesh) sk = o; });
  const { geo, ruang } = pose(sk);
  let g = sambungLengan(geo, 0.4);
  for (let i = 0; i < tingkat; i++) g = haluskan(g);
  warnaLekuk(g);
  return { geo: g, ruang };
}

// Satu lengan: tulang 0 = tangan, tulang 1 = lengan bawah. `kiri` = cermin.
export class Lengan {
  constructor(dasar, kiri = false) {
    this.kiri = kiri;
    this.grup = new THREE.Group();
    let g = dasar.geo.clone();
    const s = kiri ? -1 : 1;
    if (kiri) { g.scale(-1, 1, 1); const I = g.index.array.slice(); for (let i = 0; i < I.length; i += 3) { const t = I[i]; I[i] = I[i + 1]; I[i + 1] = t; } g.setIndex(new THREE.BufferAttribute(I, 1)); g.computeVertexNormals(); }
    const P = g.attributes.position, n = P.count, si = new Uint16Array(n * 4), sw = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) { const w = THREE.MathUtils.smoothstep(P.getZ(i), -0.022, 0.05); si[i * 4 + 1] = 1; sw[i * 4] = 1 - w; sw[i * 4 + 1] = w; }
    g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4));
    this.tulangTangan = new THREE.Bone(); this.tulangLengan = new THREE.Bone();
    this.kulit = new THREE.SkinnedMesh(g, bahanKulit());
    this.kulit.add(this.tulangTangan, this.tulangLengan);
    this.kulit.bind(new THREE.Skeleton([this.tulangTangan, this.tulangLengan], [new THREE.Matrix4(), new THREE.Matrix4()]));
    this.kulit.castShadow = this.kulit.receiveShadow = true; this.kulit.frustumCulled = false;
    this.grup.add(this.kulit);
    // kuku
    const ray = new THREE.Raycaster(), uji = new THREE.Mesh(dasar.geo);
    const kuku = new THREE.SphereGeometry(1, 20, 14);
    for (const nm of ['thumb', ...JARI]) {
      const d = dasar.ruang[`${nm}-phalanx-distal`], t = dasar.ruang[`${nm}-tip`];
      const p = new THREE.Vector3().setFromMatrixPosition(d).lerp(new THREE.Vector3().setFromMatrixPosition(t), 0.66);
      const atas = new THREE.Vector3(0, 1, 0).transformDirection(d);
      ray.set(p.clone().addScaledVector(atas, 0.03), atas.clone().negate());
      const h = ray.intersectObject(uji)[0]; if (!h) continue;
      const m = new THREE.Mesh(kuku, bahanKuku()), ib = nm === 'thumb' ? 1.3 : nm === 'pinky-finger' ? 0.8 : 1;
      const q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().extractRotation(d));
      m.position.copy(h.point).addScaledVector(atas, -0.0021 * ib); m.quaternion.copy(q); m.scale.set(0.0052 * ib, 0.0031 * ib, 0.0068 * ib);
      if (kiri) { m.position.x *= -1; m.quaternion.set(q.x, -q.y, -q.z, q.w); }
      this.tulangTangan.add(m);
    }
    // lengan kaus
    const profil = [], r = [[0.27, 0.0585], [0.274, 0.0605], [0.29, 0.061], [0.33, 0.064], [0.37, 0.069], [0.46, 0.076]];
    r.forEach(([z, a]) => profil.push(new THREE.Vector2(a, z)));
    const kain = new THREE.LatheGeometry(profil, 40); kain.rotateX(Math.PI / 2);
    const K = kain.attributes.position;
    for (let i = 0; i < K.count; i++) { const x = K.getX(i), y = K.getY(i), z = -K.getZ(i), a = Math.atan2(y, x), f = 1 + 0.035 * Math.sin(a * 3 + z * 40) + 0.022 * Math.sin(a * 7 - z * 70 + 1.3); K.setXYZ(i, x * f, y * f, z); }
    kain.scale(1, 1, 1); kain.computeVertexNormals();
    const lengan = new THREE.Mesh(kain, bahanKain()); lengan.castShadow = lengan.receiveShadow = true;
    // Lathe membalik z; kembalikan supaya mengarah ke siku
    if (K.getZ(0) < 0) lengan.scale.z = -1;
    this.tulangLengan.add(lengan);
    this.sumbu = SUMBU.arah.clone(); this.sumbu.x *= s; this.titik = SUMBU.titik.clone(); this.titik.x *= s;
    this._m = new THREE.Matrix4(); this._q = new THREE.Quaternion();
  }
  // Letakkan genggaman di `pusat`, gagang searah `arah` (menuju ibu jari), siku menuju `siku`
  atur(pusat, arah, siku, tekukMaks = 0.6) {
    const X = this._x ??= new THREE.Vector3(), Y = this._y ??= new THREE.Vector3(), Z = this._z ??= new THREE.Vector3();
    const s = this.kiri ? -1 : 1;
    // sumbu genggam di ruang tangan: a; pilih orientasi supaya a -> arah dan +Z tangan sedekat mungkin ke siku
    const keSiku = (this._k ??= new THREE.Vector3()).subVectors(siku, pusat).normalize();
    const a = this.sumbu, zl = (this._zl ??= new THREE.Vector3(0, 0, 1)).set(0, 0, 1).addScaledVector(a, -a.z).normalize();
    const yl = (this._yl ??= new THREE.Vector3()).crossVectors(zl, a).multiplyScalar(s);
    X.copy(arah).negate().normalize();
    Z.copy(keSiku).addScaledVector(X, -keSiku.dot(X)).normalize(); Y.crossVectors(Z, X).multiplyScalar(s);
    const L = (this._L ??= new THREE.Matrix4()).makeBasis(a, yl, zl).invert(), W = this._m.makeBasis(X, Y, Z).multiply(L);
    this.kulit.quaternion.setFromRotationMatrix(W);
    this.kulit.position.copy(this.titik).applyQuaternion(this.kulit.quaternion).negate().add(pusat);
    // lengan bawah berbelok di pergelangan menuju siku
    const lokal = keSiku.copy(siku).sub(this.kulit.position).applyQuaternion(this._q.copy(this.kulit.quaternion).invert()).normalize();
    this.tulangLengan.quaternion.setFromUnitVectors(Z.set(0, 0, 1), lokal);
    const sud = 2 * Math.acos(Math.min(1, Math.abs(this.tulangLengan.quaternion.w)));
    if (sud > tekukMaks) this.tulangLengan.quaternion.slerp(this._q.identity(), 1 - tekukMaks / sud);
  }
}
