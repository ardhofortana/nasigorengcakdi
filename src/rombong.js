// Rombong, bahan-bahan di meja, lampu, dan jalan malam di belakangnya.
import * as THREE from 'three';
import * as B from './bahan.js';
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

function sayur(jenis, w, d, h, x, z, putar, ringan) {
  const g = wadah(w, d, h, 0xdfeae4), kali = ringan ? 0.45 : 1; let isi;
  if (jenis === 'kol') isi = tumpuk(serpih(0.0042, 0.034, 0.005), doff(), 330 * kali, gundukan(w, d, h, 0.03), (c) => c.setHSL(0.21 + acak() * 0.05, 0.42 + acak() * 0.25, 0.5 + acak() * 0.28));
  if (jenis === 'tauge') { const t = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new V(-0.018, 0, 0), new V(-0.005, 0.005, 0.002), new V(0.01, 0.002, -0.002), new V(0.02, 0.006, 0.002)]), 8, 0.0014, 5); isi = tumpuk(t, doff({ roughness: 0.35 }), 260 * kali, gundukan(w, d, h, 0.028), (c) => c.setHSL(0.13 + acak() * 0.03, 0.25 + acak() * 0.2, 0.62 + acak() * 0.2)); }
  if (jenis === 'ayam') isi = tumpuk(new THREE.CapsuleGeometry(0.0034, 0.022, 3, 6), doff({ roughness: 0.6 }), 210 * kali, (p, e, s) => { gundukan(w, d, h, 0.03)(p, e, s); s.set(0.8 + acak(), 0.7 + acak() * 0.6, 0.6 + acak() * 0.5); }, (c) => c.setHSL(0.055 + acak() * 0.03, 0.32 + acak() * 0.2, 0.42 + acak() * 0.25));
  if (jenis === 'sawi') { const s0 = serpih(0.026, 0.044, 0.01, 6), P = s0.attributes.position, C = []; for (let i = 0; i < P.count; i++) { const t = P.getY(i) / 0.044 + 0.5; P.setX(i, P.getX(i) * (0.35 + 1.1 * Math.sin(Math.min(1, t * 1.05) * 2.6))); C.push(t < 0.25 ? 1.8 : 1, t < 0.25 ? 1.5 : 1, t < 0.25 ? 1.9 : 1); } s0.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); isi = tumpuk(s0, doff({ roughness: 0.42, vertexColors: true }), 105 * kali, gundukan(w, d, h, 0.034), (c) => c.setHSL(0.28 + acak() * 0.03, 0.6 + acak() * 0.2, 0.08 + acak() * 0.09)); }
  g.add(isi); g.position.set(x, 0, z); g.rotation.y = putar; return g;
}

function label(gambar, dasar) {
  return B.kanvas(512, 256, (c, w, h) => { c.fillStyle = dasar; c.fillRect(0, 0, w, h); for (const x of [128, 384]) { c.fillStyle = '#fff7e6'; c.beginPath(); c.arc(x, 128, 88, 0, 7); c.fill(); c.save(); c.translate(x, 128); gambar(c); c.restore(); } c.fillStyle = 'rgba(255,240,200,.55)'; c.fillRect(0, 10, w, 7); c.fillRect(0, 239, w, 7); });
}
const gCabai = (c) => { c.rotate(-0.5); c.fillStyle = '#c3241b'; c.beginPath(); c.moveTo(-52, -16); c.quadraticCurveTo(-10, -44, 56, 14); c.quadraticCurveTo(0, 10, -44, 20); c.quadraticCurveTo(-62, 8, -52, -16); c.fill(); c.strokeStyle = '#2f7a34'; c.lineWidth = 11; c.lineCap = 'round'; c.beginPath(); c.moveTo(-52, 0); c.quadraticCurveTo(-68, -8, -70, -28); c.stroke(); };
const gIkan = (c) => { c.fillStyle = '#1d4f8c'; c.beginPath(); c.ellipse(-6, 0, 48, 25, 0, 0, 7); c.fill(); c.beginPath(); c.moveTo(34, 0); c.lineTo(68, -26); c.lineTo(60, 0); c.lineTo(68, 26); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(-34, -6, 6, 0, 7); c.fill(); };
const gKedelai = (c) => { c.fillStyle = '#8a5a26'; for (const [x, y] of [[-24, -18], [22, -22], [0, 12], [-34, 26], [34, 22]]) { c.beginPath(); c.ellipse(x, y, 21, 16, 0.4, 0, 7); c.fill(); c.fillStyle = '#5f3a14'; c.fillRect(x - 5, y - 2, 10, 4); c.fillStyle = '#8a5a26'; } };
function botol(x, z, y, { isi, kaca = 0x9fb8a8, tutup, gambar, dasar, penuh = 0.8, s = 1, putar = 0 }) {
  const g = new THREE.Group(), p = [[0, 0.001], [0.026, 0], [0.03, 0.006], [0.03, 0.118], [0.026, 0.142], [0.0135, 0.172], [0.0115, 0.2], [0.0125, 0.216]];
  if (isi !== undefined) g.add(mesh(lingkar([[0, 0.003], [0.0275, 0.004], [0.0275, Math.min(0.118, 0.2 * penuh)], ...(penuh > 0.62 ? [[0.0235, 0.142], [0.011, 0.171], [0.0095, 0.2 * Math.min(penuh, 1)]] : []), [0, 0.2 * penuh]], 28), new THREE.MeshStandardMaterial({ color: isi, roughness: 0.3 })));
  const k = mesh(lingkar(p, 32), new THREE.MeshPhysicalMaterial({ color: kaca, transparent: true, opacity: 0.14, roughness: 0.08, specularIntensity: 1, depthWrite: false }), 0, 0, 0, false); k.renderOrder = 2; g.add(k);
  const l = mesh(new THREE.CylinderGeometry(0.0304, 0.0304, 0.062, 40, 1, true), new THREE.MeshStandardMaterial({ map: label(gambar, dasar), roughness: 0.6 }), 0, 0.066, 0, false); l.rotation.y = putar; g.add(l);
  g.add(mesh(new THREE.CylinderGeometry(0.0145, 0.015, 0.026, 28), B.plastik(tutup), 0, 0.222, 0)); g.position.set(x, y, z); g.scale.setScalar(s); return g;
}

export function buatRombong(ringan) {
  const g = new THREE.Group(), kk = B.kayuKuning(), seng = B.mejaSeng(), tambah = (...a) => { g.add(...a); };
  const box = (w, h, d, x, y, z, m = kk, s = 0.6, p = false) => { const q = mesh(B.kotak(w, h, d, s, p), m, x, y, z); g.add(q); return q; };
  // meja kiri, meja kanan, dudukan kompor
  box(0.66, 0.02, 0.86, -0.69, -0.01, -0.03, seng); box(0.68, 0.02, 0.86, 0.7, -0.01, -0.03, seng); box(0.74, 0.02, 0.86, 0, -0.15, -0.03, seng);
  box(0.018, 0.15, 0.86, -0.364, -0.075, -0.03, seng); box(0.018, 0.15, 0.86, 0.364, -0.075, -0.03, seng);
  box(0.66, 0.012, 0.012, -0.69, 0.004, 0.402, B.bajaSutil()); box(0.68, 0.012, 0.012, 0.7, 0.004, 0.402, B.bajaSutil());
  // badan depan (sisi penjual) dan bibir belakang
  box(0.68, 0.72, 0.03, -0.69, -0.385, 0.385); box(0.7, 0.72, 0.03, 0.7, -0.385, 0.385); box(0.72, 0.58, 0.03, 0, -0.455, 0.385);
  box(2.1, 0.075, 0.028, 0, 0.022, -0.474); box(2.1, 0.7, 0.02, 0, -0.38, -0.475);
  box(0.03, 0.06, 0.84, -1.03, 0.015, -0.03); box(0.03, 0.06, 0.84, 1.05, 0.015, -0.03);
  for (const x of [-0.7, 0.7]) { const t = mesh(new THREE.TorusGeometry(0.03, 0.004, 8, 24, Math.PI), B.bajaSutil(), x, -0.1, 0.404); t.rotation.x = Math.PI; g.add(t); }
  // tiang dan atap
  box(0.05, 1.3, 0.05, -0.78, 0.63, -0.46, kk, 0.6, true); box(0.05, 1.3, 0.05, 0.8, 0.63, -0.46, kk, 0.6, true); box(0.045, 1.3, 0.045, 1.02, 0.63, -0.2, kk, 0.6, true);
  box(2.2, 0.05, 0.05, 0, 0.95, -0.46); box(2.2, 0.02, 1, 0, 1.0, 0); box(0.05, 0.05, 1, 0.35, 0.96, 0, kk, 0.6, true);
  // rak kaca kanan
  box(0.24, 0.02, 0.3, 0.92, 0.3, -0.32); const kaca = mesh(new THREE.PlaneGeometry(0.2, 0.7), new THREE.MeshPhysicalMaterial({ color: 0xbfd4cc, transparent: true, opacity: 0.12, roughness: 0.12, side: THREE.DoubleSide, depthWrite: false }), 0.91, 0.62, -0.445, false); g.add(kaca);

  // baskom nasi putih
  const bas = new THREE.Group(); bas.add(mesh(lingkar([[0, 0.002], [0.1, 0], [0.13, 0.03], [0.162, 0.085], [0.168, 0.088], [0.167, 0.084], [0.159, 0.082], [0.127, 0.029], [0.098, 0.004], [0, 0.005]], 64), B.aluminium()));
  const kubah = (r) => 0.066 + 0.036 * (1 - (r / 0.15) ** 2) + 0.007 * Math.sin(r * 90);
  const alas = lingkar(Array.from({ length: 12 }, (_, i) => [0.15 * (1 - i / 11), kubah(0.15 * (1 - i / 11)) - 0.004]), 48); bas.add(mesh(alas, new THREE.MeshStandardMaterial({ color: 0xd8cfbd, roughness: 0.9, side: THREE.DoubleSide }), 0, 0, 0, false));
  bas.add(tumpuk(new THREE.SphereGeometry(1, 6, 4), doff({ roughness: 0.5, emissive: 0x2a2620 }), ringan ? 2200 : 6500, (p, e, s) => { const r = 0.152 * Math.sqrt(acak()), a = acak() * 6.28; p.set(Math.cos(a) * r, kubah(r) + (acak() - 0.35) * 0.006 + 0.008 * Math.sin(a * 5 + r * 60) * (r / 0.15), Math.sin(a) * r); e.set(acak() * 6, acak() * 6, acak() * 6); const k = ringan ? 1.75 : 1.2; s.set(0.0018 * k, 0.0017 * k, 0.0042 * k); }, (c) => c.setHSL(0.11, 0.2, 0.76 + acak() * 0.18))); bas.position.set(-0.7, 0, 0.04); g.add(bas);

  g.add(sayur('sawi', 0.125, 0.115, 0.05, -0.475, -0.27, 0.12, ringan), sayur('tauge', 0.115, 0.11, 0.05, -0.335, -0.31, 0.02, ringan), sayur('kol', 0.13, 0.115, 0.055, -0.475, -0.135, 0.08, ringan), sayur('ayam', 0.12, 0.115, 0.055, -0.345, -0.18, -0.03, ringan));
  // bumbu halus
  const bh = new THREE.Group(), tb = mesh(lingkar([[0.044, 0], [0.047, 0.003], [0.055, 0.078], [0.058, 0.079], [0.058, 0.074]], 44), B.plastikBening(0xe8e6da, 0.36)); tb.renderOrder = 2; bh.add(tb);
  const gb = new THREE.SphereGeometry(0.052, 48, 24, 0, 6.2832, 0, 1.45), GP = gb.attributes.position; for (let i = 0; i < GP.count; i++) { const x = GP.getX(i), y = GP.getY(i), z = GP.getZ(i), r = Math.hypot(x, z); GP.setY(i, 0.058 + y * 0.32 + 0.004 * Math.sin(x * 190 + z * 60) * Math.cos(z * 170) * (1 - r / 0.06) + 0.0022 * Math.sin(x * 330) * Math.sin(z * 290 + 1)); } gb.computeVertexNormals();
  bh.add(mesh(gb, B.permukaan(new THREE.MeshStandardMaterial({ color: 0xb79a5e, roughness: 0.5 }), { warna: `diffuseColor.rgb*=.7+.6*fb(p*160.);`, tonjol: `fb(p*210.)*.0016` }))); bh.add(mesh(new THREE.CylinderGeometry(0.048, 0.0455, 0.056, 40), doff({ color: 0xa88b52 }), 0, 0.03, 0, false)); bh.position.set(-0.455, 0, 0.02); g.add(bh);
  // telur
  const tray = B.permukaan(new THREE.MeshStandardMaterial({ color: 0x7e705f, roughness: 1 }), { tonjol: `fb(p*130.)*.0015` }), eg = new THREE.SphereGeometry(0.0215, 24, 18); { const P = eg.attributes.position; for (let i = 0; i < P.count; i++) { const y = P.getY(i); P.setY(i, y * 1.24); const k = 1 - y * 4.2; P.setX(i, P.getX(i) * k); P.setZ(i, P.getZ(i) * k); } eg.computeVertexNormals(); }
  const rak = new THREE.Group(); { const b = new THREE.PlaneGeometry(0.29, 0.245, 60, 50).rotateX(-Math.PI / 2), P = b.attributes.position; for (let i = 0; i < P.count; i++) P.setY(i, 0.014 + 0.009 * Math.cos(P.getX(i) / 0.048 * 6.2832) * Math.cos(P.getZ(i) / 0.048 * 6.2832)); b.computeVertexNormals(); rak.add(mesh(b, tray)); }
  const te = tumpuk(eg, new THREE.MeshPhysicalMaterial({ roughness: 0.48, sheen: 0.2 }), 28, (p, e, s, i) => { p.set((i % 6 - 2.5) * 0.047 + (acak() - 0.5) * 0.003, 0.036, (Math.floor(i / 6) - 2) * 0.047); e.set((acak() - 0.5) * 0.35, acak() * 6, (acak() - 0.5) * 0.35); s.setScalar(0.95 + acak() * 0.1); }, (c) => c.setHSL(0.052 + acak() * 0.014, 0.52 + acak() * 0.1, 0.44 + acak() * 0.12)); te.castShadow = true; rak.add(te); rak.position.set(-0.72, 0, -0.29); rak.rotation.y = 0.06; g.add(rak);

  // sisi kanan: panci, acar, minyak, peti botol, kertas, piring
  const pc = new THREE.Group(); pc.add(mesh(lingkar([[0, 0.002], [0.078, 0], [0.083, 0.006], [0.083, 0.13], [0.087, 0.131], [0.087, 0.127]], 56), B.aluminium()), mesh(lingkar([[0.09, 0.131], [0.091, 0.136], [0.02, 0.196], [0, 0.199]], 56), B.aluminium())); { const t = mesh(new THREE.TorusGeometry(0.018, 0.0032, 10, 28), B.bajaSutil(), 0, 0.216, 0); pc.add(t); } pc.position.set(0.265, -0.14, -0.38); g.add(pc);
  const ac = new THREE.Group(), ta = mesh(lingkar([[0.052, 0], [0.055, 0.004], [0.066, 0.115], [0.07, 0.116], [0.07, 0.108]], 44), B.plastikBening(0xe6ece2, 0.4)); ta.renderOrder = 2; ac.add(ta, mesh(new THREE.CylinderGeometry(0.06, 0.053, 0.082, 36), new THREE.MeshPhysicalMaterial({ color: 0xc9cba0, transparent: true, opacity: 0.75, roughness: 0.2 }), 0, 0.044, 0, false));
  ac.add(tumpuk(new THREE.BoxGeometry(0.008, 0.008, 0.014), doff({ roughness: 0.3 }), 90, (p, e, s) => { const r = 0.055 * Math.sqrt(acak()), a = acak() * 6.28; p.set(Math.cos(a) * r, 0.076 + acak() * 0.016, Math.sin(a) * r); e.set(acak() * 6, acak() * 6, acak() * 6); s.setScalar(0.7 + acak() * 0.6); }, (c) => (acak() < 0.55 ? c.setHSL(0.25, 0.42, 0.36 + acak() * 0.25) : acak() < 0.6 ? c.setHSL(0.06, 0.85, 0.42) : c.setHSL(0.93, 0.3, 0.66)))); ac.position.set(0.455, 0, -0.33); g.add(ac);
  const kl = mesh(lingkar([[0, 0.002], [0.052, 0], [0.052, 0.15], [0.054, 0.152], [0.05, 0.151], [0.049, 0.03]], 48), new THREE.MeshStandardMaterial({ map: B.kanvas(512, 256, (c, w, h) => { c.fillStyle = '#6b2f16'; c.fillRect(0, 0, w, h); c.fillStyle = '#d99a2b'; c.fillRect(0, 26, w, 14); c.fillRect(0, 214, w, 14); for (let x = 0; x < w; x += 64) { c.fillStyle = '#e9c27a'; c.save(); c.translate(x + 32, 128); c.rotate(0.35); c.fillRect(-15, -44, 30, 88); c.fillStyle = '#a56a2a'; for (let y = -36; y < 40; y += 15) c.fillRect(-15, y, 30, 3); c.restore(); } }), roughness: 0.42, metalness: 0.35, side: THREE.DoubleSide }), 0.42, 0, -0.42); g.add(kl);
  const mi = new THREE.Group(); mi.add(mesh(lingkar([[0, 0.003], [0.0215, 0.003], [0.0215, 0.05], [0, 0.05]], 28), new THREE.MeshStandardMaterial({ color: 0xc98a2a, roughness: 0.25 }), 0, 0, 0, false)); { const b = mesh(lingkar([[0, 0.001], [0.023, 0], [0.0255, 0.004], [0.0255, 0.1], [0.021, 0.115], [0.017, 0.118]], 36), new THREE.MeshPhysicalMaterial({ color: 0xf0eadc, transparent: true, opacity: 0.62, roughness: 0.4, depthWrite: false })); b.renderOrder = 2; mi.add(b); } const tu = B.plastik(0x1c56b8, 0.35); mi.add(mesh(new THREE.CylinderGeometry(0.0195, 0.0205, 0.024, 32), tu, 0, 0.128, 0), mesh(new THREE.CylinderGeometry(0.0028, 0.0095, 0.05, 20), tu, 0, 0.164, 0)); mi.position.set(0.47, 0, -0.17); g.add(mi);
  const pt = B.kayuPeti(), px = 0.645, pz = -0.29; for (const [w, h, d, x, y, z] of [[0.25, 0.075, 0.01, 0, 0.0375, 0.07], [0.25, 0.075, 0.01, 0, 0.0375, -0.07], [0.01, 0.075, 0.14, -0.12, 0.0375, 0], [0.01, 0.075, 0.14, 0.12, 0.0375, 0], [0.25, 0.008, 0.14, 0, 0.004, 0]]) box(w, h, d, px + x, y, pz + z, pt, 0.4);
  tambah(botol(px - 0.08, pz + 0.03, 0.008, { isi: 0xa81c10, tutup: 0xb3221b, gambar: gCabai, dasar: '#a51c20', penuh: 0.62, putar: -1.4 }), botol(px - 0.01, pz + 0.032, 0.008, { isi: 0x6b4a1e, kaca: 0xa9c0a4, tutup: 0xd9a514, gambar: gIkan, dasar: '#1f7a3a', penuh: 0.42, putar: -1.55 }), botol(px + 0.065, pz + 0.03, 0.008, { isi: 0xb8330f, tutup: 0xc42a1c, gambar: gKedelai, dasar: '#dda018', penuh: 0.95, s: 1.06, putar: -1.75 }), botol(px - 0.045, pz - 0.034, 0.008, { isi: 0x170a05, kaca: 0x5a3520, tutup: 0xd9a514, gambar: gKedelai, dasar: '#8f1f1c', penuh: 0.9, s: 1.05, putar: -1.5 }), botol(px + 0.03, pz - 0.034, 0.008, { isi: 0x120805, kaca: 0x4a2a18, tutup: 0xe8e2d6, gambar: gIkan, dasar: '#22335c', penuh: 0.85, s: 1.14, putar: -1.6 }));
  for (let i = 0; i < 4; i++) { const k = new THREE.PlaneGeometry(0.36, 0.3, 20, 16).rotateX(-Math.PI / 2), P = k.attributes.position; for (let j = 0; j < P.count; j++) { const x = P.getX(j) / 0.18, z = P.getZ(j) / 0.15; P.setY(j, 0.002 + i * 0.0022 + 0.012 * Math.max(0, x * z - 0.55) + 0.003 * Math.sin(x * 2.2 + i)); } k.computeVertexNormals(); const m = mesh(k, B.kertas(), 0.6 + i * 0.004, 0, 0.0 - i * 0.003); m.rotation.y = 0.07 - i * 0.035; g.add(m); }
  const motif = B.kanvas(1024, 1024, (c, w) => { c.fillStyle = '#eee9dd'; c.fillRect(0, 0, w, w); c.translate(w / 2, w / 2); c.strokeStyle = '#2b57a5'; c.lineWidth = 9; c.beginPath(); c.arc(0, 0, 494, 0, 7); c.stroke(); const bunga = (x, y, s, w1) => { c.save(); c.translate(x, y); c.scale(s, s); c.fillStyle = '#2d8a3f'; for (const a of [0.4, 2.2, 4.4]) { c.beginPath(); c.ellipse(Math.cos(a) * 44, Math.sin(a) * 44, 30, 12, a, 0, 7); c.fill(); } c.fillStyle = w1; for (let i = 0; i < 6; i++) { const a = i / 6 * 6.28; c.beginPath(); c.arc(Math.cos(a) * 19, Math.sin(a) * 19, 17, 0, 7); c.fill(); } c.fillStyle = '#f4c430'; c.beginPath(); c.arc(0, 0, 10, 0, 7); c.fill(); c.restore(); }; for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283; bunga(Math.cos(a) * 420, Math.sin(a) * 420, 1, i % 2 ? '#d7322c' : '#2f62b8'); } bunga(0, 0, 2.3, '#d7322c'); bunga(-95, 40, 1.1, '#e88b2a'); bunga(90, 50, 1.2, '#2f62b8'); });
  for (let i = 0; i < 6; i++) { const p = lingkar([[0, 0.003], [0.06, 0.002], [0.075, 0.006], [0.112, 0.018], [0.115, 0.0185], [0.114, 0.0165], [0.076, 0.0035], [0.055, 0], [0, 0]], 64), P = p.attributes.position, U = p.attributes.uv; for (let j = 0; j < P.count; j++) U.setXY(j, 0.5 + P.getX(j) / 0.232, 0.5 + P.getZ(j) / 0.232); const m = mesh(p, new THREE.MeshPhysicalMaterial({ map: motif, roughness: 0.3, clearcoat: 0.6, clearcoatRoughness: 0.2, side: THREE.DoubleSide }), 0.925 + (acak() - 0.5) * 0.004, i * 0.0062, -0.06); m.rotation.y = i * 0.7; g.add(m); }
  { const tumpukan = new THREE.Group(); for (let i = 0; i < 5; i++) { const p = mesh(lingkar([[0, 0.004], [0.045, 0.003], [0.085, 0.022], [0.087, 0.021], [0.048, 0], [0, 0]], 48), new THREE.MeshPhysicalMaterial({ color: 0xe9e4d8, roughness: 0.3, clearcoat: 0.5, side: THREE.DoubleSide }), 0, i * 0.008, 0); tumpukan.add(p); } tumpukan.position.set(0.92, 0.311, -0.3); g.add(tumpukan); }
  // kantong karet gelang tergantung di tiang
  const kr = new THREE.Group(); kr.add(tumpuk(new THREE.TorusGeometry(0.02, 0.0013, 5, 22), new THREE.MeshStandardMaterial({ roughness: 0.6 }), ringan ? 60 : 130, (p, e, s) => { const a = acak() * 6.28, t = acak(), r = 0.036 * Math.sqrt(acak()) * Math.sin(0.5 + t * 2.1); p.set(Math.cos(a) * r, -0.17 + t * 0.085, Math.sin(a) * r * 0.75); e.set(acak() * 6, acak() * 6, acak() * 6); s.set(0.8 + acak() * 0.4, 0.8 + acak() * 0.4, 1); }, (c) => (acak() < 0.8 ? c.setHSL(0.03 + acak() * 0.02, 0.85, 0.5) : c.setHSL(0.3, 0.4, 0.45))));
  const kg = lingkar([[0.004, 0.02], [0.007, -0.01], [0.028, -0.05], [0.054, -0.1], [0.06, -0.15], [0.048, -0.185], [0, -0.196]], 36), KP = kg.attributes.position; for (let i = 0; i < KP.count; i++) { const a = Math.atan2(KP.getZ(i), KP.getX(i)), k = 1 + 0.09 * Math.sin(a * 5 + KP.getY(i) * 50) + 0.05 * Math.sin(a * 11); KP.setX(i, KP.getX(i) * k); KP.setZ(i, KP.getZ(i) * k * 0.8); } kg.computeVertexNormals(); const plk = mesh(kg, new THREE.MeshPhysicalMaterial({ color: 0xeef2f0, transparent: true, opacity: 0.2, roughness: 0.16, side: THREE.DoubleSide, depthWrite: false }), 0, 0, 0, false); plk.renderOrder = 3; kr.add(plk); kr.position.set(0.8, 0.3, -0.385); g.add(kr);
  return g;
}

// Bohlam dan kabelnya; cahaya utama permainan
export function buatLampu(ringan) {
  const g = new THREE.Group(), p = new V(0.07, 0.5, -0.33);
  const kawat = new THREE.CatmullRomCurve3([new V(-0.02, 0.97, -0.44), new V(0.05, 0.84, -0.36), new V(0.07, 0.66, -0.33), new V(0.07, 0.56, -0.33)]); g.add(mesh(new THREE.TubeGeometry(kawat, 30, 0.0028, 8), new THREE.MeshStandardMaterial({ color: 0x16120e, roughness: 0.6 }), 0, 0, 0, false));
  g.add(mesh(new THREE.CylinderGeometry(0.0155, 0.0175, 0.042, 24), new THREE.MeshStandardMaterial({ color: 0x1a1613, roughness: 0.45 }), p.x, p.y + 0.052, p.z, false));
  const b = mesh(lingkar([[0, -0.036], [0.017, -0.031], [0.0285, -0.012], [0.0285, 0.004], [0.017, 0.028], [0.0135, 0.036]], 32), new THREE.MeshBasicMaterial({ color: new THREE.Color(5.5, 4, 2.2) }), p.x, p.y, p.z, false); b.receiveShadow = false; g.add(b);
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: B.kanvas(128, 128, (c) => { const r = c.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(255,214,150,.75)'); r.addColorStop(0.2, 'rgba(255,190,110,.26)'); r.addColorStop(1, 'rgba(255,170,90,0)'); c.fillStyle = r; c.fillRect(0, 0, 128, 128); }), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true })); halo.position.copy(p); halo.scale.setScalar(ringan ? 0.55 : 0.42); g.add(halo);
  const s = new THREE.SpotLight(0xffd29c, 2.6, 0, 1.28, 0.5, 2); s.position.copy(p); s.target.position.set(p.x - 0.05, -1, p.z + 0.22); s.castShadow = true; const n = ringan ? 1024 : 2048; s.shadow.mapSize.set(n, n); s.shadow.camera.near = 0.14; s.shadow.camera.far = 1.9; s.shadow.bias = ringan ? -0.005 : -0.0022; s.shadow.normalBias = ringan ? 0.018 : 0.0075; s.shadow.radius = 2.2; g.add(s, s.target);
  const l = new THREE.PointLight(0xffc88a, 0.5, 9, 2); l.position.set(p.x, p.y - 0.05, p.z); g.add(l); return { grup: g, spot: s, titik: l };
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
