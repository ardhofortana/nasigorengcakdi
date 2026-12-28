// Pelengkap di atas nasi yang sudah di kertas: irisan timun dan cabai rawit hijau. Boleh ditambah, boleh tidak.
//   timun   satu sentuhan = tangan kiri mengambil timun kupas, tangan kanan pisau, dua irisan bulat jatuh ke nasi
//   cabai   satu sentuhan = sejumput, tiga biji
// Talenan, pisau, dan mangkuk cabainya di meja, di antara kertas dan botol.
import * as THREE from 'three';
import * as B from './bahan.js';
import { LETAK } from './letak.js';
import { LEMBAR, TUMPUK } from './kertas.js';
const V = THREE.Vector3, Q4 = THREE.Quaternion, v = (...a) => new V(...a), jepit = THREE.MathUtils.clamp, campur = THREE.MathUtils.lerp, lunak = (t) => { t = jepit(t, 0, 1); return t * t * (3 - 2 * t); }, Y = v(0, 1, 0), P = LEMBAR.p;
const R = 0.0213, L0 = 0.165, TEBAL = 0.0085, PENDEK = 0.12, PEGANG = 0.04, PAPAN = 0.014; // timun: jari-jari, panjang utuh, tebal irisan, panjang yang diganti baru, letak genggaman dari pangkal
export const PELENGKAP = { timun: { nama: 'Timun', sekali: 2, maks: 6 }, cabai: { nama: 'Cabai rawit', sekali: 3, maks: 9 } };
const IRIS = v(0.992, 0.087, 0.087).normalize(), MATA = v(-0.082, 0.342, -0.936).normalize(), UJUNG = v(P.x + 0.012, 0.142, P.z - 0.006), REBAH_PISAU = v(-0.927, 0, -0.375).normalize(); // arah timun dan pisau saat memotong, dan pisau di talenan
// bahu saat meraih ke talenan (badan condong ke depan) dan saat bekerja di atas nasi; dipilih supaya pergelangannya nyaman
const RAIH = { pisau: v(0.82, 0.17, 0.4), timun: v(0.36, 0.17, 0.42), cabai: v(0.72, 0.17, 0.42) }, KERJA = { pisau: v(0.69, 0.43, 0.78), timun: v(0.35, 0.38, 0.7), cabai: v(0.76, 0.42, 0.62) };
// belokan arah tangan (h, a) dan bahu (b) di tengah ayunan pisau, supaya pergelangannya tidak tertekuk melewati batas
const AYUN = { maju: [v(2, -1.5, -0.3), v(-0.45, -0.56, 0.64), v(0, 0.18, 0.24)], balik: [v(1.9, 0.2, 0.8), v(0.6, 0.25, -0.5), v(-0.03, 0.23, 0.25)] };
// letak di gundukan (x, z dalam satuan jari-jarinya): timun di sisi kiri depan, cabai di sisi kanan
const TEMPAT = { timun: [[-0.7, 0.36], [-0.32, 0.68], [-0.84, -0.12], [0.1, 0.84], [-0.62, -0.52], [-0.36, 0.14]], cabai: [[0.62, 0.16], [0.42, -0.28], [0.72, -0.2], [0.44, 0.46], [0.2, -0.56], [0.78, 0.4], [0.3, 0.1], [0.56, -0.56], [0.08, -0.24]] };
let bb = 5; const acak = () => ((bb = (bb * 16807) % 2147483647) / 2147483647);

// ---- bahan dan bentuk
function gambarIrisan() { // penampang timun: pinggir hijau pucat, daging hampir putih, tiga ruang biji yang lebih bening
  return B.kanvas(256, 256, (x, w) => {
    const c = w / 2, g = x.createRadialGradient(c, c, 0, c, c, c); for (const [t, f] of [[0, '#dfe7b6'], [0.5, '#e4ebbf'], [0.78, '#edf1cf'], [0.93, '#dbe6a9'], [1, '#c3d584']]) g.addColorStop(t, f); x.fillStyle = g; x.fillRect(0, 0, w, w);
    for (let i = 0; i < 3; i++) { const a = i * 2.094 + 0.4; x.save(); x.translate(c, c); x.rotate(a); const h = x.createRadialGradient(w * 0.17, 0, 2, w * 0.17, 0, w * 0.2); h.addColorStop(0, 'rgba(178,198,112,.95)'); h.addColorStop(0.75, 'rgba(192,210,130,.7)'); h.addColorStop(1, 'rgba(200,216,140,0)'); x.fillStyle = h; x.beginPath(); x.ellipse(w * 0.17, 0, w * 0.16, w * 0.125, 0, 0, 7); x.fill();
      for (const s of [-1, 1]) for (let j = 0; j < 4; j++) { x.save(); x.translate(w * (0.09 + 0.055 * j), s * w * (0.03 + 0.012 * j)); x.rotate(s * (0.5 - 0.12 * j)); x.fillStyle = '#f6f4da'; x.strokeStyle = 'rgba(140,160,80,.75)'; x.lineWidth = 1.6; x.beginPath(); x.ellipse(0, 0, w * 0.03, w * 0.0125, 0, 0, 7); x.fill(); x.stroke(); x.restore(); } x.restore(); }
    x.strokeStyle = 'rgba(246,247,224,.6)'; x.lineWidth = 3; for (let i = 0; i < 3; i++) { const a = i * 2.094 + 1.447; x.beginPath(); x.moveTo(c, c); x.lineTo(c + Math.cos(a) * w * 0.34, c + Math.sin(a) * w * 0.34); x.stroke(); }
  });
}
const gambarKupas = () => B.kanvas(256, 128, (x, w, h) => { x.fillStyle = '#d3e0a0'; x.fillRect(0, 0, w, h); for (let i = 0; i < 60; i++) { const a = acak() * w, l = 1 + acak() * 7; x.fillStyle = acak() < 0.3 ? `rgba(140,176,78,${0.12 + acak() * 0.2})` : `rgba(236,242,204,${0.12 + acak() * 0.25})`; x.fillRect(a, 0, l, h); } }); // bekas alat pengupas memanjang
function badanTimun(ruas) { const a = []; for (let i = 0; i <= 10; i++) { const t = i / 10; a.push(new THREE.Vector2(Math.max(1e-4, R * 0.99 * Math.sqrt(1 - (1 - t) ** 2.4)), 0.017 * t)); } for (let i = 1; i <= 24; i++) { const y = 0.017 + (L0 - 0.017) * i / 24; a.push(new THREE.Vector2(R * (0.99 + 0.014 * Math.sin(y * 34)), y)); } const g = new THREE.LatheGeometry(a, ruas), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const f = Math.atan2(p.getZ(i), p.getX(i)), k = 1 + 0.009 * Math.cos(f * 9); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); } g.computeVertexNormals(); return g; }
function bentukCabai(n) { // cabai rawit: gemuk di pangkal, runcing di ujung, sedikit melengkung, bertangkai. Tengahnya di titik asal, membujur di sumbu X
  const L = 0.035, g = new THREE.CylinderGeometry(1, 1, 1, n, 16, false), p = g.attributes.position, C = new Float32Array(p.count * 3), hijau = new THREE.Color().setRGB(0.12, 0.3, 0.022, THREE.LinearSRGBColorSpace), muda = new THREE.Color().setRGB(0.3, 0.46, 0.09, THREE.LinearSRGBColorSpace), tangkai = new THREE.Color().setRGB(0.2, 0.31, 0.06, THREE.LinearSRGBColorSpace), c = new THREE.Color();
  for (let i = 0; i < p.count; i++) { const t = p.getY(i) + 0.5, u = t * 1.34 - 0.34, bt = u < 0, r = bt ? 0.00085 + 0.0022 * Math.max(0, 1 + u / 0.05) : 0.0037 * Math.sqrt(Math.min(1, 0.55 + u * 9)) * (1 - u ** 2.6) ** 0.62 + 0.0002, x = p.getX(i) * r, z = p.getZ(i) * r, l = bt ? 0.004 * (u / 0.34) ** 2 : -0.005 * u * u; p.setXYZ(i, (u - 0.42) * L, x + l, z); c.copy(hijau).lerp(muda, Math.max(0, 0.75 - u * 3.2)); if (bt) c.copy(tangkai); c.toArray(C, i * 3); }
  g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.computeVertexNormals(); return g;
}
function buatPisau() { // gagang di titik asal, mata pisau ke +Y, punggungnya di +Z, tajamnya di -Z
  const g = new THREE.Group(), s = new THREE.Shape(); s.moveTo(0.007, 0.05); s.lineTo(0.0075, 0.14); s.quadraticCurveTo(0.004, 0.168, -0.012, 0.178); s.quadraticCurveTo(-0.0255, 0.155, -0.027, 0.115); s.lineTo(-0.0268, 0.057); s.lineTo(-0.012, 0.05); s.closePath();
  const m = new THREE.ExtrudeGeometry(s, { depth: 0.0013, bevelEnabled: true, bevelThickness: 0.0003, bevelSize: 0.0004, bevelSegments: 1, curveSegments: 14 }); m.translate(0, 0, -0.00065); m.rotateY(-Math.PI / 2); // x bentuk -> +Z, tebal -> X
  const baja = new THREE.MeshStandardMaterial({ color: 0xb9bcbd, metalness: 1, roughness: 0.3, side: THREE.DoubleSide }), a = new THREE.Mesh(m, baja), k = new THREE.CapsuleGeometry(0.0118, 0.078, 6, 20); k.scale(0.76, 1, 1); const b = new THREE.Mesh(k, new THREE.MeshPhysicalMaterial({ color: 0x3a1d10, roughness: 0.42, clearcoat: 0.25 })), c = new THREE.Mesh(new THREE.CylinderGeometry(0.0095, 0.0112, 0.009, 20).scale(0.74, 1, 1), baja); c.position.y = 0.05; g.add(a, b, c);
  for (const y of [-0.022, 0.024]) { const q = new THREE.Mesh(new THREE.CylinderGeometry(0.0022, 0.0022, 0.0186, 12).rotateZ(Math.PI / 2), baja); q.position.y = y; g.add(q); } for (const o of g.children) o.castShadow = o.receiveShadow = true; return g;
}

export class Pelengkap {
  constructor(bk, ringan, adegan) {
    this.bk = bk; this.sentuh = false; this.isi = { timun: 0, cabai: 0 }; this.antre = []; this.apa = null; this.fase = 0; this.t = 0; this.jatuh = []; const g = this.grup = new THREE.Group(); adegan.add(g); const mesh = (geo, m, p) => { const o = new THREE.Mesh(geo, m); if (p) o.position.set(...p); o.castShadow = o.receiveShadow = true; g.add(o); return o; };
    const [tx, , tz] = LETAK.timun, [cx, , cz] = LETAK.cabai, kupas = gambarKupas(), muka = new THREE.MeshPhysicalMaterial({ map: gambarIrisan(), roughness: 0.3, clearcoat: 0.35, clearcoatRoughness: 0.3 }), kulit = new THREE.MeshPhysicalMaterial({ map: kupas, roughness: 0.36, clearcoat: 0.3, clearcoatRoughness: 0.35 }); kupas.wrapS = THREE.RepeatWrapping;
    this.papan = mesh(B.kotak(0.192, PAPAN, 0.152, 0.5), B.kayuGagang(), [tx, PAPAN / 2 + 0.0006, tz]);
    // dua timun kupas; yang sedang dipakai makin pendek tiap kali diiris
    const geoT = badanTimun(ringan ? 26 : 44), geoM = new THREE.CircleGeometry(R * 0.995, ringan ? 26 : 44).rotateX(-Math.PI / 2); this.timun = [0.06, 0.015].map((dz, i) => { const o = new THREE.Group(), b = new THREE.Mesh(geoT.clone(), kulit), m = new THREE.Mesh(geoM, muka); b.castShadow = b.receiveShadow = m.receiveShadow = true; o.add(b, m); g.add(o); const e = { o, b, m, y0: Float32Array.from(geoT.attributes.position.array), l: 0, p: v(tx - L0 / 2 + 0.002 * i, PAPAN + R + 0.0008, tz - dz - 0.0), q: new Q4().setFromUnitVectors(Y, v(1, 0, 0.02 * (i ? 1 : -1)).normalize()).multiply(new Q4().setFromAxisAngle(Y, 1 + i * 2)) }; this.panjang(e, L0); o.position.copy(e.p); o.quaternion.copy(e.q); return e; }); this.no = 0;
    this.pisau = buatPisau(); g.add(this.pisau); this.pP = v(tx + 0.07, PAPAN + 0.0105, tz + 0.066); this.pQ = this.arahPisau(REBAH_PISAU, v(-REBAH_PISAU.z, 0.03, REBAH_PISAU.x), new Q4()); this.pisau.position.copy(this.pP); this.pisau.quaternion.copy(this.pQ); this.wP = 0;
    // mangkuk cabai rawit
    const mk = [[0, 0.0006], [0.02, 0.0006], [0.0215, 0.004], [0.031, 0.013], [0.0372, 0.028], [0.0385, 0.034], [0.0368, 0.0342], [0.0352, 0.028], [0.029, 0.0145], [0.019, 0.007], [0, 0.0062]].map(([a, b]) => new THREE.Vector2(a, b)); this.mangkuk = mesh(new THREE.LatheGeometry(mk, ringan ? 30 : 48), new THREE.MeshPhysicalMaterial({ color: 0xe8dfcb, roughness: 0.3, clearcoat: 0.4 }), [cx, 0, cz]);
    const geoC = bentukCabai(ringan ? 7 : 10), bahanC = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.27, clearcoat: 0.55, clearcoatRoughness: 0.2 }), n = ringan ? 34 : 52, M = new THREE.Matrix4(), q = new Q4(), e = new THREE.Euler(), s = v(), c = new THREE.Color(); const tk = this.tumpukan = new THREE.InstancedMesh(geoC, bahanC, n); for (let i = 0; i < n; i++) { const f = i / n, a = acak() * 6.283, d = Math.sqrt(acak()) * campur(0.012, 0.024, Math.sin(f * 2.4)), y = 0.014 + 0.027 * f - 0.3 * d * f; e.set((acak() - 0.5) * 0.5, acak() * 6.283, (acak() - 0.5) * 0.7); M.compose(v(Math.cos(a) * d, y, Math.sin(a) * d), q.setFromEuler(e), s.setScalar(0.88 + acak() * 0.3)); tk.setMatrixAt(i, M); tk.setColorAt(i, this.warna(c)); } tk.position.set(cx, 0, cz); tk.castShadow = tk.receiveShadow = true; g.add(tk);
    // yang di atas nasi dan yang sedang dibawa
    const geoI = new THREE.CylinderGeometry(R * 0.985, R * 0.985, TEBAL, ringan ? 26 : 40); this.atas = new THREE.Group(); adegan.add(this.atas); const buat = (o) => { o.castShadow = o.receiveShadow = true; o.visible = false; this.atas.add(o); return o; };
    this.ada = { timun: TEMPAT.timun.map(() => buat(new THREE.Mesh(geoI, [kulit, muka, muka]))), cabai: TEMPAT.cabai.map(() => { const m = bahanC.clone(); this.warna(m.color); const o = buat(new THREE.Mesh(geoC, m)); o.scale.setScalar(0.92 + acak() * 0.22); return o; }) };
    // letak tiap potong di lereng gundukan
    this.letak = {}; for (const j in TEMPAT) this.letak[j] = TEMPAT[j].map(([x, z], i) => { const d2 = Math.min(0.98, x * x + z * z), h = TUMPUK.h * (1 - d2) ** 0.55, k = 1.1 * TUMPUK.h * (1 - d2) ** -0.45, nn = v(k * x / TUMPUK.a, 1, k * z / TUMPUK.b).normalize().lerp(Y, j === 'timun' ? 0.3 : 0.12).normalize(), t = j === 'timun' ? TEBAL / 2 + 0.0045 : 0.0138, q0 = new Q4().setFromUnitVectors(Y, nn).multiply(new Q4().setFromAxisAngle(Y, j === 'timun' ? i * 1.7 : [0.5, -0.4, 1.2, 0.1, 2.3, -0.9, 1.7, 0.4, 2.8][i])); return { p: v(P.x + x * TUMPUK.a, P.y + 0.002 + h, P.z + z * TUMPUK.b).addScaledVector(nn, t), q: q0 }; });
    this.kotak = { timun: new THREE.Box3(v(tx - 0.098, 0, tz - 0.078), v(tx + 0.125, 0.06, tz + 0.082)), cabai: new THREE.Box3(v(cx - 0.041, 0, cz - 0.041), v(cx + 0.041, 0.055, cz + 0.041)) }; this.bidik = { timun: v(tx, 0.035, tz - 0.024), cabai: v(cx, 0.036, cz) };
    this._a = v(); this._b = v(); this._c = v(); this._q = new Q4(); this._m = new THREE.Matrix4(); this.pg = v(); this.sG = [v(-0.004, -0.007, 0.003), v(0.005, -0.009, -0.002), v(0.0, -0.013, 0.004)]; this.qG = [[0.3, 0.4, -1.1], [0.2, 2.2, -1.25], [-0.3, 4.2, -1.0]].map((a) => new Q4().setFromEuler(new THREE.Euler(...a)));
  }
  warna(c) { const k = 0.8 + acak() * 0.45; return c.setRGB(k * (0.9 + acak() * 0.35), k, k * 0.95, THREE.LinearSRGBColorSpace); }
  panjang(e, l) { e.l = l; const p = e.b.geometry.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, Math.min(e.y0[i * 3 + 1], l)); p.needsUpdate = true; e.m.position.y = l + 0.0001; }
  arahPisau(a, h, q) { const y = (this._ya ??= v()).copy(a).normalize(), z = (this._za ??= v()).copy(h).addScaledVector(y, -h.dot(y)).normalize(), x = (this._xa ??= v()).crossVectors(y, z); return q.setFromRotationMatrix((this._mp ??= new THREE.Matrix4()).makeBasis(x, y, z)); }

  // ---- yang disentuh di titik layar itu; jari yang meleset sedikit tetap dihitung
  di(x, y) {
    const { bk } = this, { ray } = bk.sinarDari(x, y); for (const j in this.kotak) if (ray.intersectBox(this.kotak[j], this._a)) return j; if (!bk.k.sentuh) return null;
    let id = null, jauh = 13; for (const j in this.kotak) { const { min, max } = this.kotak[j], o = [1e9, 1e9, -1e9, -1e9]; for (let i = 0; i < 8; i++) { const [a, b] = bk.layar(this._b.set(i & 1 ? max.x : min.x, i & 2 ? max.y : min.y, i & 4 ? max.z : min.z)); o[0] = Math.min(o[0], a); o[1] = Math.min(o[1], b); o[2] = Math.max(o[2], a); o[3] = Math.max(o[3], b); } const d = Math.hypot(Math.max(o[0] - x, 0, x - o[2]), Math.max(o[1] - y, 0, y - o[3])); if (d < jauh) { jauh = d; id = j; } } return id;
  }
  minta(apa) { const { sekali, maks, nama } = PELENGKAP[apa], nanti = this.antre.filter((j) => j === apa).length + (this.apa === apa && !this.dihitung ? 1 : 0); if (this.isi[apa] + (nanti + 1) * sekali > maks) { this.bk.pesan(`${nama}nya sudah cukup`); return; } if (this.antre.length < 2) this.antre.push(apa); }
  mulai(apa) {
    this.bk.lihat('raihL');
    const { R: kn, L: kr } = this.bk; this.apa = apa; this.fase = 0; this.t = 0; this.dihitung = false; this.nPotong = 0;
    if (apa === 'timun') {
      if (this.timun[this.no].l < PENDEK) this.no = 1 - this.no; const e = this.e = this.timun[this.no]; if (e.l < PENDEK) this.panjang(e, L0); this.lAwal = e.l;
      kn.ke((g) => this.diPisau(g), 0.4, 0.05); kr.ke((g) => this.diTimun(g), 0.42, 0.05);
    } else kn.ke((g) => { g.p.copy(this.bidik.cabai); g.p.y += 0.04; this.arahJumput(g); g.pose = 'sendok'; }, 0.36, 0.04);
  }
  // ---- sasaran tangan
  diPisau(g) { g.p.copy(this.pP); g.p.y += 0.012; g.a.copy(REBAH_PISAU); g.h.set(0.35, 0.9, -0.2); g.b.copy(RAIH.pisau); g.pose = 'saji'; }
  diTimun(g) { const { e } = this; g.p.copy(e.p).addScaledVector(this._c.set(1, 0, 0), PEGANG); g.p.y += 0.004; g.a.set(1, 0, 0); g.h.set(0, 0.98, -0.2); g.b.copy(RAIH.timun); g.pose = 'telur'; }
  arahJumput(g, b = RAIH.cabai) { g.a.set(-0.853, -0.5, -0.15); g.h.set(0.45, 0.86, -0.2); g.b.copy(b); }
  // ujung timun tetap di atas nasi; pisau turun dua kali di dekat ujungnya. `y` = tinggi gagang pisau di atas sumbu timun
  memotong(g, y, maju) { g.p.copy(UJUNG).addScaledVector(IRIS, -(this.nPotong + 1) * TEBAL - 0.001 + (this.nPotong >= 2 ? TEBAL : 0)).addScaledVector(MATA, -0.112 + maju); g.p.y += y; g.a.copy(MATA); g.h.set(0.95, 0.18, 0.18); g.b.copy(KERJA.pisau); g.pose = 'saji'; }
  berayun(g, [h, a, b]) { const { t, T } = this.bk.R, u = Math.sin(Math.min(1, t / T) * Math.PI); g.h.addScaledVector(h, u); g.a.addScaledVector(a, u); g.b.addScaledVector(b, u); }
  memegangTimun(g) { g.p.copy(UJUNG).addScaledVector(IRIS, PEGANG - this.lAwal); g.a.copy(IRIS); g.h.set(-0.18, 0.98, 0.05); g.b.copy(KERJA.timun); g.pose = 'telur'; }

  // ---- tiap frame selama tangannya bekerja; hasilnya true kalau sudah selesai
  maju(dt) { this.t += dt; return this.apa === 'timun' ? this.mengiris() : this.menjumput(); }
  mengiris() {
    const { R: kn, L: kr, suara } = this.bk, { t, fase } = this;
    if (fase === 0) { if (kn.sampai && kr.sampai && t > 0.44) { this.ke(1); this.bk.lihat('lengkap'); suara.main('sutil_angkat', { volume: 0.6 }); kn.ke((g) => { this.memotong(g, 0.07, 0); this.berayun(g, AYUN.maju); }, 0.4, 0.03); kr.ke((g) => this.memegangTimun(g), 0.42, 0.03); } }
    else if (fase === 1) { if (kn.sampai && kr.sampai) { this.ke(2); kn.ke((g) => { const u = this.t / 0.34, b = u < 0.46 ? lunak(u / 0.46) : 1 - lunak((u - 0.5) / 0.5); this.memotong(g, campur(0.066, 0.002, b), 0.022 * b); }, 0.001, 0); } }
    else if (fase === 2) { // satu irisan lepas begitu pisaunya sampai di bawah
      if (t >= 0.155 && !this.lepas) { this.lepas = true; this.panjang(this.e, this.e.l - TEBAL); this.jatuhkan('timun', this._a.copy(UJUNG).addScaledVector(IRIS, -(this.nPotong + 0.5) * TEBAL), this._q.setFromUnitVectors(Y, IRIS), 0); suara.main('iris', { laju: 0.96 + 0.1 * this.nPotong }); if (this.nPotong) this.catat(); }
      if (t >= 0.34) { this.lepas = false; this.t -= 0.34; if (++this.nPotong >= 2) { this.ke(3); this.bk.lihat('raihL'); kn.ke((g) => { this.diPisau(g); this.berayun(g, AYUN.balik); }, 0.42, 0.045); kr.ke((g) => this.diTimun(g), 0.42, 0.045); } }
    } else if (kn.sampai && kr.sampai && t > 0.46) { suara.main('taruh_plastik'); return true; }
    return false;
  }
  menjumput() {
    const { R: kn, suara } = this.bk, { t, fase } = this;
    if (fase === 0) { if (kn.sampai) { this.ke(1); kn.ke((g) => { g.p.copy(this.bidik.cabai); g.p.y += 0.002 + 0.01 * lunak((this.t - 0.16) / 0.1); this.arahJumput(g); g.pose = 'sendok'; }, 0.14, 0); suara.main('jumput', { volume: 0.7, laju: 1.25 }); } }
    else if (fase === 1) { if (t > 0.26) { this.ke(2); this.bk.lihat('lengkap'); this.bawa = [0, 1, 2].map((i) => this.isi.cabai + i); kn.ke((g) => { g.p.copy(P).add(this._b.set(0.036, 0.1, -0.006)); this.arahJumput(g, KERJA.cabai); g.pose = 'sendok'; }, 0.38, 0.05); } }
    else if (fase === 2) { if (kn.sampai) { this.ke(3); this.lepaskan(kn); for (const i of this.bawa) { const o = this.ada.cabai[i]; this.jatuhkan('cabai', this._a.copy(o.position), this._q.copy(o.quaternion), 0.03 * (i % 3)); } this.bawa = null; this.catat(); } }
    else return t > 0.24;
    return false;
  }
  // jari membuka tanpa memutar tangannya: arah genggaman pose `buka` dihitung dari letak tangan saat ini
  lepaskan(G) {
    const { X, Y: y, Z, W } = G.L, i = G.L.nama.indexOf('buka'), t = G.L.rangka[i].t, a = X.clone().negate(), h = y.clone(), p = W.clone().addScaledVector(X, t.x).addScaledVector(y, t.y).addScaledVector(Z, t.z);
    G.ke((g) => { g.p.copy(p); g.p.y += 0.012 * lunak(this.t / 0.2); g.a.copy(a); g.h.copy(h); g.b.copy(KERJA.cabai); g.pose = 'buka'; }, 0.12, 0);
  }
  ke(f) { this.fase = f; this.t = 0; }
  catat() { this.dihitung = true; this.isi[this.apa] += PELENGKAP[this.apa].sekali; this.bk.mutu[this.apa] = this.isi[this.apa]; this.bk.catat(this.apa); }
  jatuhkan(j, p, q, tunda) { const i = j === 'timun' ? this.isi.timun + this.nPotong : this.jatuh.filter((e) => e.j === j).length + this.isi.cabai, o = this.ada[j][i], tuju = this.letak[j][i]; if (!o) return; o.visible = true; o.position.copy(p); o.quaternion.copy(q); this.jatuh.push({ j, o, i, p0: p.clone(), q0: q.clone(), tuju, t: -tunda, T: Math.sqrt(2 * Math.max(0.01, p.y - tuju.p.y) / 9.81) * 1.1 }); }

  // ---- tiap frame setelah tangan: benda yang dipegang, yang jatuh, dan yang di atas nasi
  susul(dt) {
    const { R: kn, L: kr } = this.bk, { pisau } = this, timun = this.apa === 'timun', f = this.fase, pegang = timun && (f === 1 || f === 2 || f === 3);
    // berpindah halus antara letaknya di talenan dan di tangan
    const w = !pegang ? 0 : f === 1 ? lunak(this.t / 0.2) : f === 3 ? 1 - lunak((this.t - 0.2) / 0.22) : 1; if (pegang) { this.arahPisau(kn.a, Y, this._q); pisau.position.lerpVectors(this.pP, kn.p, w); pisau.quaternion.slerpQuaternions(this.pQ, this._q, w); } else if (this.wP) { pisau.position.copy(this.pP); pisau.quaternion.copy(this.pQ); } this.wP = w;
    for (const e of this.timun) if (pegang && e === this.e) { this._q.setFromUnitVectors(Y, kr.a).multiply(this._qe ??= new Q4().setFromAxisAngle(Y, 1)); e.o.quaternion.slerpQuaternions(e.q, this._q, w); e.o.position.lerpVectors(e.p, this._a.copy(kr.p).addScaledVector(kr.a, -PEGANG), w); } else { e.o.position.copy(e.p); e.o.quaternion.copy(e.q); }
    if (this.bawa) this.bawa.forEach((i, n) => { const o = this.ada.cabai[i]; if (o) { o.visible = true; o.position.copy(kn.p).add(this.sG[n]); o.quaternion.copy(this.qG[n]); } });
    const { gundukan } = this.bk, tk = gundukan.tekan; this.atas.visible = !!this.bawa || this.jatuh.length > 0 || gundukan.grup.visible;
    for (const e of this.jatuh) { e.t += dt; const u = jepit(e.t / e.T, 0, 1); e.o.position.lerpVectors(e.p0, e.tuju.p, u); e.o.position.y = campur(e.p0.y, e.tuju.p.y, u * u); e.o.quaternion.slerpQuaternions(e.q0, e.tuju.q, lunak(u)); if (u >= 1) { e.usai = true; this.bk.suara.main('jumput', { volume: 0.25, laju: e.j === 'timun' ? 0.8 : 1.4 }); } } if (this.jatuh.some((e) => e.usai)) this.jatuh = this.jatuh.filter((e) => !e.usai);
    // kertas yang dilipat menekan nasinya; irisannya ikut turun supaya tidak menembus kertas
    if (tk !== this.tk && !this.jatuh.length) { this.tk = tk; for (const j in this.ada) this.ada[j].forEach((o, i) => { if (o.visible) { const { p } = this.letak[j][i]; o.position.set(p.x, P.y + (p.y - P.y) * (1 - 0.14 * tk) - 0.0075 * tk, p.z); } }); }
  }
  kosongkan() { this.isi.timun = this.isi.cabai = 0; for (const j in this.ada) for (const o of this.ada[j]) o.visible = false; this.jatuh = []; this.bawa = null; this.tk = 0; for (const e of this.timun) if (e !== this.e || !this.apa) if (e.l < PENDEK) this.panjang(e, L0); }
  batal() { this.apa = null; this.antre = []; this.bawa = null; this.fase = 0; this.lepas = false; }
}
