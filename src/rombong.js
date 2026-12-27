// Rombong, bahan-bahan di meja, lampu, dan jalan malam di belakangnya.
// Letaknya seperti di video acuan: wajan di ujung kiri, meja kosong untuk membungkus di tengah, rak tegak bersusun tiga di kanan.
import * as THREE from 'three';
import { bentuk, bahanMakanan } from './makanan.js';
import { botol, botolPencet } from './botol.js';
import * as B from './bahan.js';
import { LETAK, RAK } from './letak.js';
const V = THREE.Vector3, V2 = THREE.Vector2;
let benih = 7; const acak = () => ((benih = (benih * 16807) % 2147483647) / 2147483647);
const lingkar = (p, s = 40) => new THREE.LatheGeometry(p.map(([a, b]) => new V2(Math.max(a, 1e-4), b)), s);

function mesh(geo, mat, x = 0, y = 0, z = 0, bayang = true) { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = bayang; m.receiveShadow = true; return m; }
// Tumpukan benda kecil di atas gundukan
function tumpuk(geo, mat, n, bentuk, warna) {
  const m = new THREE.InstancedMesh(geo, mat, n), M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), s = new V(), p = new V(), c = new THREE.Color();
  for (let i = 0; i < n; i++) { const r = bentuk(p, e, s, i); q.setFromEuler(e); M.compose(p, q, s); m.setMatrixAt(i, M); if (warna) m.setColorAt(i, warna(c, i, r)); }
  m.castShadow = false; m.receiveShadow = true; m.instanceMatrix.needsUpdate = true; return m;
}
const serpih = (w, l, lengkung, n = 5) => { const g = new THREE.PlaneGeometry(w, l, 1, n); const P = g.attributes.position; for (let i = 0; i < P.count; i++) { const t = P.getY(i) / l; P.setZ(i, lengkung * (1 - 4 * t * t)); } g.computeVertexNormals(); return g; };
const doff = (o = {}) => new THREE.MeshStandardMaterial({ roughness: 0.55, side: THREE.DoubleSide, ...o });

function wadah(w, d, h, warna) { // kotak plastik bening bersudut bulat
  const g = new THREE.Group(), r = 0.014, bentuk = (a, b) => { const s = new THREE.Shape(); s.moveTo(-a + r, -b); s.lineTo(a - r, -b); s.quadraticCurveTo(a, -b, a, -b + r); s.lineTo(a, b - r); s.quadraticCurveTo(a, b, a - r, b); s.lineTo(-a + r, b); s.quadraticCurveTo(-a, b, -a, b - r); s.lineTo(-a, -b + r); s.quadraticCurveTo(-a, -b, -a + r, -b); return s; };
  const titik = bentuk(w / 2, d / 2).getPoints(6), pos = [], idx = [], n = titik.length;
  [[0.9, 0], [0.93, 0.004], [1, h], [1.045, h + 0.0005], [1.05, h - 0.004]].forEach(([k, y]) => titik.forEach((t) => pos.push(t.x * k, y, t.y * k)));
  for (let j = 0; j < 4; j++) for (let i = 0; i < n; i++) { const a = j * n + i, b = j * n + (i + 1) % n; idx.push(a, a + n, b, b, a + n, b + n); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals();
  const m = mesh(geo, B.plastikBening(warna, 0.34), 0, 0, 0, true); m.renderOrder = 2; g.add(m); return g;
}
const gundukan = (w, d, h, tinggi) => (p, e, s) => { const a = acak() * 2 - 1, b = acak() * 2 - 1, k = Math.max(0, 1 - (a * a + b * b) * 0.62); p.set(a * w * 0.45, h * 0.35 + (h * 0.55 + tinggi * k) * Math.pow(acak(), 0.35), b * d * 0.45); e.set(-Math.PI / 2 + (acak() - 0.5) * 1.5, (acak() - 0.5) * 1.5, acak() * 6.28); s.setScalar(0.75 + acak() * 0.6); return k; };

function sayur(jenis, w, d, h, [x, y, z], putar, ringan) {
  const g = wadah(w, d, h, 0xdfeae4), kali = ringan ? 0.45 : 1; let isi;
  if (jenis === 'kol') isi = tumpuk(serpih(0.0042, 0.034, 0.005), doff(), 330 * kali, gundukan(w, d, h, 0.03), (c) => c.setHSL(0.21 + acak() * 0.05, 0.42 + acak() * 0.25, 0.5 + acak() * 0.28));
  if (jenis === 'tauge') { const t = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new V(-0.018, 0, 0), new V(-0.005, 0.005, 0.002), new V(0.01, 0.002, -0.002), new V(0.02, 0.006, 0.002)]), 8, 0.0014, 5); isi = tumpuk(t, doff({ roughness: 0.35 }), 260 * kali, gundukan(w, d, h, 0.028), (c) => c.setHSL(0.13 + acak() * 0.03, 0.25 + acak() * 0.2, 0.62 + acak() * 0.2)); }
  if (jenis === 'ayam') isi = tumpuk(new THREE.CapsuleGeometry(0.0034, 0.022, 3, 6), doff({ roughness: 0.6 }), 210 * kali, (p, e, s) => { gundukan(w, d, h, 0.03)(p, e, s); s.set(0.8 + acak(), 0.7 + acak() * 0.6, 0.6 + acak() * 0.5); }, (c) => c.setHSL(0.055 + acak() * 0.03, 0.32 + acak() * 0.2, 0.42 + acak() * 0.25));
  if (jenis === 'sawi') { const s0 = serpih(0.026, 0.044, 0.01, 6), P = s0.attributes.position, C = []; for (let i = 0; i < P.count; i++) { const t = P.getY(i) / 0.044 + 0.5; P.setX(i, P.getX(i) * (0.35 + 1.1 * Math.sin(Math.min(1, t * 1.05) * 2.6))); C.push(t < 0.25 ? 1.8 : 1, t < 0.25 ? 1.5 : 1, t < 0.25 ? 1.9 : 1); } s0.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); isi = tumpuk(s0, doff({ roughness: 0.42, vertexColors: true }), 105 * kali, gundukan(w, d, h, 0.034), (c) => c.setHSL(0.28 + acak() * 0.03, 0.6 + acak() * 0.2, 0.08 + acak() * 0.09)); }
  if (jenis === 'mi') { // mi telur basah: helai panjang yang menggulung
    const G = [0, 1, 2].map((n) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 9 }, (_, i) => { const a = i * (0.75 + 0.15 * n) + n; return new V(Math.cos(a) * (0.012 + 0.0022 * i), 0.003 * Math.sin(i * 1.9 + n), Math.sin(a) * (0.01 + 0.0028 * i)); })), 34, 0.00155, 5)), m = new THREE.MeshPhysicalMaterial({ roughness: 0.38, clearcoat: 0.25, clearcoatRoughness: 0.4 }); isi = new THREE.Group();
    for (const t of G) isi.add(tumpuk(t, m, Math.round(95 * (ringan ? 0.6 : 1)), (p, e, s) => { gundukan(w * 0.72, d * 0.8, h, 0.034)(p, e, s); e.set((acak() - 0.5) * 0.9, acak() * 6.28, (acak() - 0.5) * 0.9); s.setScalar(0.85 + acak() * 0.45); }, (c) => c.setHSL(0.115 + acak() * 0.012, 0.78, 0.44 + acak() * 0.12)));
  }
  g.add(isi); g.position.set(x, y, z); g.rotation.y = putar; return g;
}

export function buatRombong(ringan) {
  const g = new THREE.Group(), kk = B.kayuKuning(), seng = B.mejaSeng(), tambah = (...a) => { g.add(...a); };
  const box = (w, h, d, x, y, z, m = kk, s = 0.6, p = false) => { const q = mesh(B.kotak(w, h, d, s, p), m, x, y, z); g.add(q); return q; };
  // dudukan kompor di ujung kiri, lalu meja panjang di kanannya
  const KI = -0.415, KA = RAK.kanan + 0.045, T = (KI + KA) / 2, L = KA - KI;
  box(KA - 0.355, 0.02, 0.86, (KA + 0.355) / 2, -0.01, -0.03, seng); box(0.77, 0.02, 0.86, -0.02, -0.15, -0.03, seng); box(0.018, 0.15, 0.86, 0.364, -0.075, -0.03, seng);
  box(KA - 0.355, 0.012, 0.012, (KA + 0.355) / 2, 0.004, 0.402, B.bajaSutil());
  // badan depan (sisi penjual) dan bibir belakang
  box(KA - 0.355, 0.72, 0.03, (KA + 0.355) / 2, -0.385, 0.385); box(0.77, 0.58, 0.03, -0.02, -0.455, 0.385);
  box(L, 0.075, 0.028, T, 0.022, -0.474); box(L, 0.7, 0.02, T, -0.38, -0.475);
  box(0.024, 0.2, 0.89, KI, -0.06, -0.035); box(0.02, 0.6, 0.86, KI, -0.45, -0.035); box(0.034, 0.014, 0.9, KI, 0.044, -0.035); box(0.03, 0.06, 0.84, KA, 0.015, -0.03);
  for (const x of [0.58, 1.05]) { const t = mesh(new THREE.TorusGeometry(0.03, 0.004, 8, 24, Math.PI), B.bajaSutil(), x, -0.1, 0.404); t.rotation.x = Math.PI; g.add(t); }
  // tiang dan atap
  box(0.05, 1.3, 0.05, KI + 0.005, 0.63, -0.46, kk, 0.6, true); box(0.045, 1.3, 0.045, RAK.kiri - 0.012, 0.63, -0.455, kk, 0.6, true); box(0.045, 1.3, 0.045, RAK.kanan + 0.022, 0.63, -0.455, kk, 0.6, true);
  box(L + 0.24, 0.05, 0.05, T, 0.95, -0.46); box(L + 0.24, 0.02, 1, T, 1.0, 0); box(0.05, 0.05, 1, 0.35, 0.96, 0, kk, 0.6, true);
  // rak tegak di kanan: tiga papan lurus bertumpuk di antara empat tiang. Bawah bakul nasi, tengah sayur, ayam, dan telur, atas sisanya
  { const { kiri, kanan, depan, belakang, y2, y3 } = RAK, w = kanan - kiri, x = (kanan + kiri) / 2, d = depan - belakang, z = (depan + belakang) / 2;
    for (const y of [y2, y3]) { box(w + 0.028, 0.016, d, x, y - 0.008, z); box(w + 0.02, 0.03, 0.012, x, y - 0.005, depan + 0.004); }
    for (const k of [kiri - 0.011, kanan + 0.011]) { box(0.024, y3 + 0.045, 0.024, k, (y3 + 0.045) / 2, depan - 0.012, kk, 0.6, true); box(0.024, 0.96, 0.024, k, 0.48, belakang + 0.012, kk, 0.6, true); for (const y of [y3 + 0.036]) box(0.014, 0.016, d - 0.03, k, y, z, kk, 0.6, true); }
    box(w, 0.016, 0.014, x, y3 + 0.036, belakang + 0.012);
    const kaca = mesh(new THREE.PlaneGeometry(w, y3 - 0.03), new THREE.MeshPhysicalMaterial({ color: 0xbfd4cc, transparent: true, opacity: 0.12, roughness: 0.12, side: THREE.DoubleSide, depthWrite: false }), x, y3 / 2, belakang + 0.004, false); g.add(kaca);
    const lr = new THREE.PointLight(0xffcf98, 0.24, 1.1, 2); lr.position.set(x - 0.08, 0.5, 0.24); g.add(lr); g.userData.lampuRak = lr; }

  // bakul nasi: keranjang plastik berlubang dengan alas putih di dalamnya
  const bas = new THREE.Group(), hijau = { color: 0x1f8a45, roughness: 0.42, side: THREE.DoubleSide }, TB = 0.118;
  { const lubang = B.kanvas(1024, 256, (c, w, h) => { c.fillStyle = '#fff'; c.fillRect(0, 0, w, h); c.fillStyle = '#000'; for (let j = 0; j < 4; j++) for (let i = 0; i < 44; i++) { const x = (i + 0.5 * (j % 2)) * w / 44; c.beginPath(); c.roundRect(x + 5, 34 + j * 50, w / 44 - 10, 34, 6); c.fill(); } }); lubang.colorSpace = THREE.NoColorSpace; lubang.wrapS = THREE.RepeatWrapping;
    const dinding = new THREE.CylinderGeometry(0.162, 0.122, TB - 0.006, 88, 1, true); bas.add(mesh(dinding, new THREE.MeshStandardMaterial({ ...hijau, alphaMap: lubang, alphaTest: 0.5 }), 0, TB / 2, 0), mesh(new THREE.CylinderGeometry(0.1575, 0.118, TB - 0.012, 64, 1, true), new THREE.MeshStandardMaterial({ color: 0xcfc9ba, roughness: 0.85, side: THREE.DoubleSide }), 0, TB / 2 + 0.002, 0, false));
    const polos = new THREE.MeshPhysicalMaterial({ ...hijau, clearcoat: 0.3, clearcoatRoughness: 0.35 }); for (const [r, y, t] of [[0.1625, TB, 0.0052], [0.1605, TB - 0.011, 0.003], [0.1225, 0.004, 0.004]]) bas.add(mesh(new THREE.TorusGeometry(r, t, 10, 88).rotateX(Math.PI / 2), polos, 0, y, 0));
    for (const s of [-1, 1]) { const t = mesh(new THREE.TorusGeometry(0.034, 0.0055, 10, 28, Math.PI).rotateX(-Math.PI / 2), polos, s * 0.163, TB - 0.002, 0); t.rotation.y = -s * Math.PI / 2; bas.add(t); } }
  const kubah = (r) => TB - 0.022 + 0.036 * (1 - (r / 0.15) ** 2) + 0.007 * Math.sin(r * 90);
  const alas = lingkar(Array.from({ length: 12 }, (_, i) => [0.15 * (1 - i / 11), kubah(0.15 * (1 - i / 11)) - 0.004]), 48); bas.add(mesh(alas, new THREE.MeshStandardMaterial({ color: 0xbdb5a6, roughness: 0.9, side: THREE.DoubleSide }), 0, 0, 0, false));
  // nasi putih: butir lepas yang sama dengan di wajan, tanpa saus
  { const G = bentuk.butirR, bahan = bahanMakanan({ butir: true, warna: 'diffuseColor.rgb *= .93 + .1 * s.y;', roughness: 0.42, sela: [0.42, 0.47, 0.55], tembus: [0.5, 0.45, 0.4] }), per = Math.round((ringan ? 400 : 720) / G.length);
    G.forEach((geo) => { const m = tumpuk(geo, bahan, per, (p, e, s) => { const r = 0.137 * Math.sqrt(acak()), a = acak() * 6.28; p.set(Math.cos(a) * r, kubah(r) + (acak() - 0.35) * 0.008 + 0.009 * Math.sin(a * 3 + r * 45) * Math.sin(a * 2 - r * 30), Math.sin(a) * r); e.set(acak() * 6, acak() * 6, acak() * 6); s.setScalar((ringan ? 1.35 : 1.1) * (0.95 + acak() * 0.45)); }, (c) => c.setHSL(0.1, 0.2, 0.6 + acak() * 0.09)); m.castShadow = false; bas.add(m); }); }
  bas.position.set(...LETAK.nasi); g.add(bas);

  ['sawi', 'kol', 'tauge', 'ayam'].forEach((j, i) => g.add(sayur(j, 0.084, 0.15, 0.048, LETAK[j], [-0.03, 0.02, 0.01, -0.02][i], ringan))); g.add(sayur('mi', 0.34, 0.15, 0.05, LETAK.mi, 0.01, ringan));
  // bumbu halus
  const bh = new THREE.Group(), tb = mesh(lingkar([[0.044, 0], [0.047, 0.003], [0.055, 0.078], [0.058, 0.079], [0.058, 0.074]], 44), B.plastikBening(0xe8e6da, 0.36)); tb.renderOrder = 2; bh.add(tb);
  // permukaannya landai dan bekas disendok; minyak menggenang di bagian yang rendah
  const gb = new THREE.BufferGeometry(), GP = []; { const n = 26, m = 60, I = []; for (let a = 0; a <= n; a++) for (let b = 0; b < m; b++) { const r = 0.0525 * a / n, t = b / m * 6.2832, x = Math.cos(t) * r, z = Math.sin(t) * r, d = Math.hypot((x - 0.012) / 0.024, (z - 0.012) / 0.017); GP.push(x, 0.0655 + 0.0035 * Math.sin(x * 70 + 1.2) * Math.cos(z * 62) + 0.0014 * Math.sin(x * 210 + z * 90) * Math.sin(z * 240) - 0.0085 * Math.exp(-d * d) - 0.003 * (r / 0.052) ** 4, z); } for (let a = 0; a < n; a++) for (let b = 0; b < m; b++) { const p = a * m + b, q = a * m + (b + 1) % m; I.push(p, q, p + m, q, q + m, p + m); } gb.setAttribute('position', new THREE.Float32BufferAttribute(GP, 3)); gb.setIndex(I); gb.computeVertexNormals(); }
  bh.add(mesh(gb, B.bahanBumbu(), 0, 0, 0, false), mesh(new THREE.CircleGeometry(0.0525, 48).rotateX(-Math.PI / 2), B.minyakBumbu(), 0, 0.0628, 0, false), mesh(new THREE.CylinderGeometry(0.0515, 0.0455, 0.061, 40, 1, true), B.bahanBumbu(), 0, 0.0318, 0, false)); bh.position.set(...LETAK.bumbu); g.add(bh);
  // telur
  const tray = B.permukaan(new THREE.MeshStandardMaterial({ color: 0x7e705f, roughness: 1 }), { tonjol: `fb(p*130.)*.0015` }), eg = new THREE.SphereGeometry(0.0215, 24, 18); { const P = eg.attributes.position; for (let i = 0; i < P.count; i++) { const y = P.getY(i); P.setY(i, y * 1.24); const k = 1 - y * 4.2; P.setX(i, P.getX(i) * k); P.setZ(i, P.getZ(i) * k); } eg.computeVertexNormals(); }
  const rak = new THREE.Group(); { const b = new THREE.PlaneGeometry(0.148, 0.334, 32, 68).rotateX(-Math.PI / 2), P = b.attributes.position; for (let i = 0; i < P.count; i++) P.setY(i, 0.014 + 0.009 * Math.cos(P.getX(i) / 0.048 * 6.2832) * Math.cos(P.getZ(i) / 0.048 * 6.2832)); b.computeVertexNormals(); rak.add(mesh(b, tray)); }
  const te = tumpuk(eg, new THREE.MeshPhysicalMaterial({ roughness: 0.48, sheen: 0.2 }), 21, (p, e, s, i) => { p.set((i % 3 - 1) * 0.0465 + (acak() - 0.5) * 0.003, 0.036, (Math.floor(i / 3) - 3) * 0.0465); e.set((acak() - 0.5) * 0.35, acak() * 6, (acak() - 0.5) * 0.35); s.setScalar(0.95 + acak() * 0.1); }, (c) => c.setHSL(0.052 + acak() * 0.014, 0.52 + acak() * 0.1, 0.44 + acak() * 0.12)); te.castShadow = true; te.frustumCulled = false; rak.add(te); rak.userData.telur = te; rak.position.set(...LETAK.telur); rak.rotation.y = 0; g.add(rak);

  // sisi kanan: panci, acar, minyak, peti botol, kertas, piring
  const pc = new THREE.Group(); pc.add(mesh(lingkar([[0, 0.002], [0.078, 0], [0.083, 0.006], [0.083, 0.13], [0.087, 0.131], [0.087, 0.127]], 56), B.aluminium()), mesh(lingkar([[0.09, 0.131], [0.091, 0.136], [0.02, 0.196], [0, 0.199]], 56), B.aluminium())); { const t = mesh(new THREE.TorusGeometry(0.018, 0.0032, 10, 28), B.bajaSutil(), 0, 0.216, 0); pc.add(t); } pc.position.set(0.265, -0.14, -0.38); g.add(pc);
  const ac = new THREE.Group(), ta = mesh(lingkar([[0.052, 0], [0.055, 0.004], [0.066, 0.115], [0.07, 0.116], [0.07, 0.108]], 44), B.plastikBening(0xe6ece2, 0.4)); ta.renderOrder = 2; ac.add(ta, mesh(new THREE.CylinderGeometry(0.06, 0.053, 0.082, 36), new THREE.MeshPhysicalMaterial({ color: 0xc9cba0, transparent: true, opacity: 0.75, roughness: 0.2 }), 0, 0.044, 0, false));
  ac.add(tumpuk(new THREE.BoxGeometry(0.008, 0.008, 0.014), doff({ roughness: 0.3 }), 90, (p, e, s) => { const r = 0.055 * Math.sqrt(acak()), a = acak() * 6.28; p.set(Math.cos(a) * r, 0.076 + acak() * 0.016, Math.sin(a) * r); e.set(acak() * 6, acak() * 6, acak() * 6); s.setScalar(0.7 + acak() * 0.6); }, (c) => (acak() < 0.55 ? c.setHSL(0.25, 0.42, 0.36 + acak() * 0.25) : acak() < 0.6 ? c.setHSL(0.06, 0.85, 0.42) : c.setHSL(0.93, 0.3, 0.66)))); ac.position.set(...LETAK.acar); g.add(ac);
  const kl = mesh(lingkar([[0, 0.002], [0.052, 0], [0.052, 0.15], [0.054, 0.152], [0.05, 0.151], [0.049, 0.03]], 48), new THREE.MeshStandardMaterial({ map: B.kanvas(512, 256, (c, w, h) => { c.fillStyle = '#6b2f16'; c.fillRect(0, 0, w, h); c.fillStyle = '#d99a2b'; c.fillRect(0, 26, w, 14); c.fillRect(0, 214, w, 14); for (let x = 0; x < w; x += 64) { c.fillStyle = '#e9c27a'; c.save(); c.translate(x + 32, 128); c.rotate(0.35); c.fillRect(-15, -44, 30, 88); c.fillStyle = '#a56a2a'; for (let y = -36; y < 40; y += 15) c.fillRect(-15, y, 30, 3); c.restore(); } }), roughness: 0.42, metalness: 0.35, side: THREE.DoubleSide }), ...LETAK.kaleng); g.add(kl);
  const mi = botolPencet(ringan); mi.position.set(...LETAK.minyak); g.add(mi);
  const pt = B.kayuPeti(), [px, , pz] = LETAK.peti; for (const [w, h, d, x, y, z] of [[0.25, 0.05, 0.01, 0, 0.025, 0.074], [0.25, 0.05, 0.01, 0, 0.025, -0.074], [0.01, 0.05, 0.15, -0.12, 0.025, 0], [0.01, 0.05, 0.15, 0.12, 0.025, 0], [0.25, 0.008, 0.14, 0, 0.004, 0]]) box(w, h, d, px + x, y, pz + z, pt, 0.4);
  { const h = Math.atan2(0.69 - pz, 0.12 - px), b = {}, botol2 = (j, ...a) => (b[j] = botol(j, ...a)); g.userData.benda = Object.assign(b, { minyak: mi, telur: rak }); tambah(botol2('sambal', px - 0.076, pz + 0.033, 0.008, h + 0.08, ringan), botol2('ikan', px - 0.006, pz + 0.031, 0.008, h - 0.1, ringan), botol2('kecap', px + 0.064, pz + 0.033, 0.008, h + 0.12, ringan), botol2('tomat', px - 0.04, pz - 0.034, 0.008, h - 0.2, ringan), botol2('asin', px + 0.038, pz - 0.033, 0.008, h + 0.3, ringan)); }
  for (let i = 0; i < 4; i++) { const k = new THREE.PlaneGeometry(0.36, 0.3, 20, 16).rotateX(-Math.PI / 2), P = k.attributes.position; for (let j = 0; j < P.count; j++) { const x = P.getX(j) / 0.18, z = P.getZ(j) / 0.15; P.setY(j, 0.002 + i * 0.0022 + 0.012 * Math.max(0, x * z - 0.55) + 0.003 * Math.sin(x * 2.2 + i)); } k.computeVertexNormals(); const m = mesh(k, B.kertas(), LETAK.kertas[0] + i * 0.004, 0, LETAK.kertas[2] - i * 0.003); m.rotation.y = 0.05 - i * 0.03; g.add(m); }
  const motif = B.kanvas(1024, 1024, (c, w) => { c.fillStyle = '#eee9dd'; c.fillRect(0, 0, w, w); c.translate(w / 2, w / 2); c.strokeStyle = '#2b57a5'; c.lineWidth = 9; c.beginPath(); c.arc(0, 0, 494, 0, 7); c.stroke(); const bunga = (x, y, s, w1) => { c.save(); c.translate(x, y); c.scale(s, s); c.fillStyle = '#2d8a3f'; for (const a of [0.4, 2.2, 4.4]) { c.beginPath(); c.ellipse(Math.cos(a) * 44, Math.sin(a) * 44, 30, 12, a, 0, 7); c.fill(); } c.fillStyle = w1; for (let i = 0; i < 6; i++) { const a = i / 6 * 6.28; c.beginPath(); c.arc(Math.cos(a) * 19, Math.sin(a) * 19, 17, 0, 7); c.fill(); } c.fillStyle = '#f4c430'; c.beginPath(); c.arc(0, 0, 10, 0, 7); c.fill(); c.restore(); }; for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283; bunga(Math.cos(a) * 420, Math.sin(a) * 420, 1, i % 2 ? '#d7322c' : '#2f62b8'); } bunga(0, 0, 2.3, '#d7322c'); bunga(-95, 40, 1.1, '#e88b2a'); bunga(90, 50, 1.2, '#2f62b8'); });
  for (let i = 0; i < 6; i++) { const p = lingkar([[0, 0.003], [0.06, 0.002], [0.075, 0.006], [0.112, 0.018], [0.115, 0.0185], [0.114, 0.0165], [0.076, 0.0035], [0.055, 0], [0, 0]], 64), P = p.attributes.position, U = p.attributes.uv; for (let j = 0; j < P.count; j++) U.setXY(j, 0.5 + P.getX(j) / 0.232, 0.5 + P.getZ(j) / 0.232); const m = mesh(p, new THREE.MeshPhysicalMaterial({ map: motif, roughness: 0.3, clearcoat: 0.6, clearcoatRoughness: 0.2, side: THREE.DoubleSide }), LETAK.piring[0] + (acak() - 0.5) * 0.004, LETAK.piring[1] + i * 0.0062, LETAK.piring[2]); m.scale.setScalar(0.88); m.rotation.y = i * 0.7; g.add(m); }
  { const tumpukan = new THREE.Group(); for (let i = 0; i < 5; i++) { const p = mesh(lingkar([[0, 0.004], [0.045, 0.003], [0.085, 0.022], [0.087, 0.021], [0.048, 0], [0, 0]], 48), new THREE.MeshPhysicalMaterial({ color: 0xe9e4d8, roughness: 0.3, clearcoat: 0.5, side: THREE.DoubleSide }), 0, i * 0.008, 0); tumpukan.add(p); } tumpukan.position.set(...LETAK.piringPutih); g.add(tumpukan); }
  { const gl = mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.34, 40).rotateZ(Math.PI / 2), B.kertas(), LETAK.gulungan[0], LETAK.gulungan[1] + 0.03, LETAK.gulungan[2]); gl.rotation.y = 0.05; g.add(gl); } // persediaan kertas bungkus
  // kantong karet gelang tergantung di tiang
  const kr = new THREE.Group(); kr.add(tumpuk(new THREE.TorusGeometry(0.02, 0.0013, 5, 22), new THREE.MeshStandardMaterial({ roughness: 0.6 }), ringan ? 60 : 130, (p, e, s) => { const a = acak() * 6.28, t = acak(), r = 0.036 * Math.sqrt(acak()) * Math.sin(0.5 + t * 2.1); p.set(Math.cos(a) * r, -0.17 + t * 0.085, Math.sin(a) * r * 0.75); e.set(acak() * 6, acak() * 6, acak() * 6); s.set(0.8 + acak() * 0.4, 0.8 + acak() * 0.4, 1); }, (c) => (acak() < 0.8 ? c.setHSL(0.03 + acak() * 0.02, 0.85, 0.5) : c.setHSL(0.3, 0.4, 0.45))));
  const kg = lingkar([[0.004, 0.02], [0.007, -0.01], [0.028, -0.05], [0.054, -0.1], [0.06, -0.15], [0.048, -0.185], [0, -0.196]], 36), KP = kg.attributes.position; for (let i = 0; i < KP.count; i++) { const a = Math.atan2(KP.getZ(i), KP.getX(i)), k = 1 + 0.09 * Math.sin(a * 5 + KP.getY(i) * 50) + 0.05 * Math.sin(a * 11); KP.setX(i, KP.getX(i) * k); KP.setZ(i, KP.getZ(i) * k * 0.8); } kg.computeVertexNormals(); const plk = mesh(kg, new THREE.MeshPhysicalMaterial({ color: 0xeef2f0, transparent: true, opacity: 0.2, roughness: 0.16, side: THREE.DoubleSide, depthWrite: false }), 0, 0, 0, false); plk.renderOrder = 3; kr.add(plk); kr.position.set(RAK.kiri - 0.03, 0.62, -0.41); g.add(kr);
  return g;
}

// Bohlam dan kabelnya; cahaya utama permainan
export function buatLampu(ringan) {
  const g = new THREE.Group(), p = new V(0.2, 0.5, -0.33);
  const kawat = new THREE.CatmullRomCurve3([new V(0.11, 0.97, -0.44), new V(0.18, 0.84, -0.36), new V(0.2, 0.66, -0.33), new V(0.2, 0.56, -0.33)]); g.add(mesh(new THREE.TubeGeometry(kawat, 30, 0.0028, 8), new THREE.MeshStandardMaterial({ color: 0x16120e, roughness: 0.6 }), 0, 0, 0, false));
  g.add(mesh(new THREE.CylinderGeometry(0.0155, 0.0175, 0.042, 24), new THREE.MeshStandardMaterial({ color: 0x1a1613, roughness: 0.45 }), p.x, p.y + 0.052, p.z, false));
  const b = mesh(lingkar([[0, -0.036], [0.017, -0.031], [0.0285, -0.012], [0.0285, 0.004], [0.017, 0.028], [0.0135, 0.036]], 32), new THREE.MeshBasicMaterial({ color: new THREE.Color(5.5, 4, 2.2) }), p.x, p.y, p.z, false); b.receiveShadow = false; g.add(b);
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: B.kanvas(128, 128, (c) => { const r = c.createRadialGradient(64, 64, 0, 64, 64, 64); for (const [t, w] of ringan ? [[0, '255,226,170,1'], [0.13, '255,206,136,.8'], [0.3, '255,180,100,.42'], [0.6, '255,170,90,.13']] : [[0, '255,214,150,.75'], [0.2, '255,190,110,.26']]) r.addColorStop(t, `rgba(${w})`); r.addColorStop(1, 'rgba(255,170,90,0)'); c.fillStyle = r; c.fillRect(0, 0, 128, 128); }), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, toneMapped: !ringan })); halo.position.copy(p); halo.scale.setScalar(ringan ? 0.55 : 0.42); g.add(halo);
  const s = new THREE.SpotLight(0xffd29c, 2.6, 0, 1.28, 0.5, 2); s.position.copy(p); s.target.position.set(p.x + 0.02, -1, p.z + 0.22); s.castShadow = true; const n = ringan ? 1024 : 2048; s.shadow.mapSize.set(n, n); s.shadow.camera.near = 0.14; s.shadow.camera.far = 1.9; s.shadow.bias = ringan ? -0.005 : -0.0022; s.shadow.normalBias = ringan ? 0.018 : 0.0075; s.shadow.radius = 2.2; g.add(s, s.target);
  const l = new THREE.PointLight(0xffc88a, 0.5, 9, 2); l.position.set(p.x, p.y - 0.05, p.z); g.add(l); return { grup: g, spot: s, titik: l, halo, lebar: halo.scale.x };
}

export function buatJalan(ringan) {
  const g = new THREE.Group(), y = -0.95;
  const am = B.T.aspal, an = B.T.aspal_normal; am.repeat.set(16, 12); an.repeat.set(16, 12);
  const aspal = B.permukaan(new THREE.MeshStandardMaterial({ map: am, normalMap: an, color: 0x8d8a88, roughness: 0.8, normalScale: new V2(0.8, 0.8), envMapIntensity: 0.45 }), { warna: `float g1=smoothstep(.44,.6,fb(p*.75));diffuseColor.rgb*=mix(1.,.42,g1);`, kasar: `float g1=smoothstep(.44,.6,fb(p*.75));roughnessFactor=mix(.72,.13,g1);` });
  const jl = mesh(new THREE.PlaneGeometry(40, 30).rotateX(-Math.PI / 2), aspal, 0, y, -8, false); jl.receiveShadow = false; g.add(jl);
  g.add(mesh(new THREE.BoxGeometry(40, 0.14, 1.6), new THREE.MeshStandardMaterial({ color: 0x4b4845, roughness: 0.9 }), 0, y + 0.05, -8.6, false));
  for (let i = -3; i < 4; i++) g.add(mesh(new THREE.BoxGeometry(1.6, 0.004, 0.11), new THREE.MeshStandardMaterial({ color: 0x8f8b80, roughness: 0.8 }), i * 3.4 + 0.6, y + 0.003, -4.9, false));
  // deretan ruko
  const rm = B.T.rolling, rn = B.T.rolling_normal; rm.repeat.set(1, 1.4); rn.repeat.set(1, 1.4);
  const warna = [0x355a58, 0x6d6257, 0x2c4a63, 0x5c5046, 0x3b5b4a, 0x6b4d3c];
  for (let i = -4; i <= 4; i++) {
    const x = i * 3.05, buka = i === -1 || i === 2;
    g.add(mesh(new THREE.BoxGeometry(0.32, 4, 0.5), new THREE.MeshStandardMaterial({ color: 0x57504a, roughness: 0.95 }), x - 1.52, y + 2, -9.4, false));
    if (!buka) { g.add(mesh(new THREE.PlaneGeometry(2.75, 3), new THREE.MeshStandardMaterial({ map: rm, normalMap: rn, color: warna[(i + 4) % 6], roughness: 0.7, metalness: 0.2 }), x, y + 1.6, -9.35, false)); continue; }
    const etalase = B.kanvas(512, 512, (c, w, h) => { const q = c.createLinearGradient(0, 0, 0, h); q.addColorStop(0, '#ffdf9e'); q.addColorStop(0.55, '#e09a4a'); q.addColorStop(1, '#6a3a17'); c.fillStyle = q; c.fillRect(0, 0, w, h); c.filter = 'blur(3px)'; const W = ['#b33a24', '#2e6b45', '#e7c23c', '#2b5a94', '#d9d2c0', '#7a3b1e', '#cc7a2a']; for (let r = 0; r < 5; r++) { c.fillStyle = '#4a2a14'; c.fillRect(0, 88 + r * 88, w, 8); for (let k = 0; k < 26; k++) { c.fillStyle = W[Math.floor(acak() * 7)]; const t = 28 + acak() * 38; c.globalAlpha = 0.8; c.fillRect(k * 20 + acak() * 5, 88 + r * 88 - t, 13, t); c.globalAlpha = 1; } } });
    g.add(mesh(new THREE.PlaneGeometry(2.75, 3), new THREE.MeshBasicMaterial({ map: etalase, color: new THREE.Color(1.15, 1, 0.85) }), x, y + 1.6, -9.6, false));
    const lm = new THREE.PointLight(0xffb565, 9, 9, 2); lm.position.set(x, y + 1.7, -8.4); g.add(lm);
    const pantul = new THREE.Mesh(new THREE.PlaneGeometry(3, 5.4).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: B.kanvas(128, 256, (c, w, h) => { c.scale(1, 2); const q = c.createRadialGradient(64, 50, 2, 64, 62, 60); q.addColorStop(0, 'rgba(255,176,92,.34)'); q.addColorStop(0.4, 'rgba(255,150,70,.13)'); q.addColorStop(1, 'rgba(255,140,60,0)'); c.fillStyle = q; c.fillRect(0, 0, w, h); }), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); pantul.position.set(x, y + 0.008, -5.1); g.add(pantul);
  }
  // titik lampu jauh
  const bk = B.kanvas(64, 64, (c) => { const r = c.createRadialGradient(32, 32, 2, 32, 32, 30); r.addColorStop(0, 'rgba(255,255,255,.9)'); r.addColorStop(0.75, 'rgba(255,255,255,.5)'); r.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = r; c.fillRect(0, 0, 64, 64); });
  for (const [x, yy, z, s, w] of [[-5.5, 0.2, -8.9, 0.26, 0xffb060], [-2.2, 0.35, -9, 0.2, 0xffd9a0], [0.9, 0.28, -9.1, 0.18, 0xff6a3a], [4.2, 0.3, -9, 0.24, 0x9fd0ff], [6.8, 0.12, -8.8, 0.22, 0xffc070]]) { const p = new THREE.Sprite(new THREE.SpriteMaterial({ map: bk, color: w, blending: THREE.AdditiveBlending, transparent: true, opacity: 0.7, depthWrite: false })); p.position.set(x, yy, z); p.scale.setScalar(s); g.add(p); }
  return g;
}
