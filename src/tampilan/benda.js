// Semua yang bisa diambil dengan tangan kanan: bahan dan botol di sebelah kanan wajan. Letak, cara memegang, dan yang keluar saat dituang.
import * as THREE from 'three';
import { BAHAN } from '../data/bahan.js';
import { t } from '../data/teks.js';
import * as B from './bahan.js';
import { bahanIsi, geoIsi } from './nasi.js';
import { juntaiMi } from './makanan.js';
import { LETAK, RAK } from './letak.js';
const campur = THREE.MathUtils.lerp, V = THREE.Vector3, V2 = THREE.Vector2, acak = Math.random, Y = new V(0, 1, 0);

const pusatkan = (m) => { m.castShadow = m.receiveShadow = true; return m; };
const lathe = (p, s = 32) => new THREE.LatheGeometry(p.map(([a, b]) => new V2(Math.max(a, 1e-4), b)), s);
// kumpulan bahan kecil di tangan atau di centong; jumlah yang tampak mengikuti sisa muatan
function gumpalan(jenis, n, ringan, letak, warna, bentuk = null) {
  const G = bentuk ?? geoIsi(jenis, ringan), g = new THREE.Group(), M = new THREE.Matrix4(), p = new V(), q = new THREE.Quaternion(), s = new V(), c = new THREE.Color(), per = Math.ceil(n / G.length);
  const L = G.map((geo) => { const m = pusatkan(new THREE.InstancedMesh(geo, bahanIsi()[jenis], per)); for (let i = 0; i < per; i++) { const u = letak(p); if (bentuk) q.identity(); else q.set(acak() - 0.5, acak() - 0.5, acak() - 0.5, acak() - 0.5).normalize(); M.compose(p, q, s.setScalar(u)); m.setMatrixAt(i, M); m.setColorAt(i, warna(c)); } m.frustumCulled = false; g.add(m); return m; });
  g.userData.muatan = (t) => { for (const m of L) m.count = Math.ceil(per * t); g.visible = t > 0.01; }; return g;
}
const rgb = (r, g, b, v = 0.12) => (c) => { const k = 1 - v + acak() * 2 * v; return c.setRGB(r * k, g * k, b * k, THREE.LinearSRGBColorSpace); };

export function gumpalBumbu(a, b, c) { const g = new THREE.SphereGeometry(1, 40, 28), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), u = 1 + 0.07 * Math.sin(x * 5 + y * 3) * Math.cos(z * 4 + y * 5) + 0.03 * Math.sin(x * 13 + z * 9) * Math.sin(y * 11); P.setXYZ(i, x * u * a, y * u * b, z * u * c); } g.computeVertexNormals(); return g; }
function sendok() { // sendok teh: cekungan di titik asal, gagang ke +Y, isi menghadap +Z; panjang sekitar 14 cm
  const g = new THREE.Group(), nx = 18, ny = 70, pos = [], idx = [], A = 0.0148, C = 0.0225, halus = THREE.MathUtils.smoothstep;
  const lebar = (y) => { const c = Math.abs(y) < C ? A * Math.sqrt(1 - (y / C) ** 2) * (1 - 0.1 * y / C) : 0, l = y > 0 ? campur(0.0021, 0.0056, halus(y, 0.05, 0.112)) * Math.sqrt(Math.max(0, 1 - Math.max(0, (y - 0.108) / 0.007) ** 2)) : 0; return Math.max(c, l, 1e-5); };
  const tinggi = (x, y) => { const r = (x / A) ** 2 + (y / C) ** 2; return -0.0078 * Math.max(0, 1 - r) ** 0.8 + 0.0062 * halus(y, 0.018, 0.045) - 0.0075 * halus(y, 0.05, 0.115) + (y > 0.03 ? 8 * x * x : 0); };
  for (let k = 0; k < 2; k++) for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const f = j / ny, y = f < 0.5 ? -C * Math.cos(f * 2 * Math.PI) * 1 : campur(C, 0.115, (f - 0.5) * 2), u = i / nx * 2 - 1, x = u * lebar(y), tb = 0.0011 * (1 - u ** 8 * 0.7); pos.push(x, y, tinggi(x, y) - k * tb); }
  const m = (nx + 1) * (ny + 1); for (let k = 0; k < 2; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = k * m + j * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1; k ? idx.push(a, c, b, b, c, d) : idx.push(a, b, c, b, d, c); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals();
  g.add(pusatkan(new THREE.Mesh(geo, B.permukaan(new THREE.MeshStandardMaterial({ color: 0xe4e2da, metalness: 0.4, roughness: 0.3, side: THREE.DoubleSide }), { warna: 'diffuseColor.rgb*=.8+.3*fb(p*60.);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.42,.28,.1),smoothstep(.035,.012,p.y)*smoothstep(.42,.6,fb(p*190.))*.7);', kasar: 'roughnessFactor=.2+.28*fb(p*vec3(260.,40.,60.));' }))));
  // sesendok tipis: bubur bawang yang nyaris rata dengan bibir sendok
  const b = pusatkan(new THREE.Mesh(gumpalBumbu(0.0118, 0.0178, 0.0046), B.bahanBumbu())); b.position.z = -0.0016; g.add(b); g.userData.muatan = (t) => { b.visible = t > 0.03; b.scale.setScalar(Math.cbrt(Math.max(0.001, t))); }; return g;
}
function centong(ringan) {
  const g = new THREE.Group(), k = B.kayuGagang(), d = new THREE.SphereGeometry(1, 36, 20), P = d.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i); P.setXYZ(i, x * 0.044 * (1 - 0.12 * y), y * 0.062, z * 0.0045 + 0.011 * (x * x + y * y * 0.6)); } d.computeVertexNormals();
  g.add(pusatkan(new THREE.Mesh(d, k)), pusatkan(new THREE.Mesh(lathe([[0, 0.045], [0.0085, 0.05], [0.0095, 0.09], [0.0135, 0.14], [0.0155, 0.2], [0.0145, 0.25], [0, 0.262]]), k)));
  const isi = gumpalan('nasi', ringan ? 34 : 60, ringan, (p) => { const a = acak() * 6.283, r = Math.sqrt(acak()); p.set(Math.cos(a) * r * 0.036, Math.sin(a) * r * 0.052, 0.012 + (1 - r * r) * 0.03 * acak()); return (ringan ? 1.3 : 1.1) * (0.9 + acak() * 0.4); }, rgb(0.52, 0.465, 0.365, 0.06)); g.add(isi); g.userData.muatan = isi.userData.muatan; return g;
}
function telur() { // dua belahan cangkang; sumbu panjang di Y
  const g = new THREE.Group(), prof = (a, b) => Array.from({ length: 15 }, (_, i) => { const f = a + (b - a) * i / 14, y = 0.0215 * Math.cos(f); return [0.0215 * Math.sin(f) * (1 - y * 4.2), y * 1.24]; }), m = new THREE.MeshPhysicalMaterial({ color: 0xc98a5e, roughness: 0.5, side: THREE.DoubleSide });
  const A = pusatkan(new THREE.Mesh(lathe(prof(Math.PI / 2, 0.001)), m)), C = pusatkan(new THREE.Mesh(lathe(prof(Math.PI - 0.001, Math.PI / 2)), m)); g.add(A, C);
  g.userData.buka = (t) => { A.position.set(0, 0.017 * t, -0.004 * t); C.position.set(0, -0.017 * t, -0.004 * t); A.rotation.x = -0.75 * t; C.rotation.x = 0.75 * t; }; return g;
}

export function buatBenda(rombong, ringan) {
  const R = rombong.userData.benda, luar = new THREE.Group(), D = {}, kotak = (x, y, z, w, h, d) => new THREE.Box3(new V(x - w / 2, y, z - d / 2), new V(x + w / 2, y + h, z + d / 2));
  const kuah = (warna, bening, jari, gelombang) => ({ warna, bening, jari, gelombang });
  // ---- botol. `pegang` = tinggi genggaman, `mulut` = tinggi lubang, `kuat` = pekatnya dibanding saus biasa
  const botol = (id, k, o = {}) => { const b = R[id], p = b.position; D[id] = { id, nama: t(`bahan.${id}`), ...BAHAN[id], obj: b, rumah: p.clone(), pegang: 0.178, mulut: 0.263, kucur: k, miring: 1.95, pose: 'botol', kotak: kotak(p.x, 0, p.z, 0.075, 0.275, 0.075), ...o }; };
  botol('minyak', kuah(0xe0a030, 0.72, 0.0021, 0.06), { pegang: 0.12, mulut: 0.185, miring: 2.25, kotak: kotak(LETAK.minyak[0], 0, LETAK.minyak[2], 0.08, 0.2, 0.08) });
  botol('sambal', kuah(0xb51a07, 0.98, 0.0036, 0.2)); botol('tomat', kuah(0xc92f0b, 0.98, 0.0038, 0.22));
  botol('kecap', kuah(0x120603, 0.99, 0.0031, 0.1)); botol('asin', kuah(0x2a0f04, 0.9, 0.0022, 0.08)); botol('ikan', kuah(0x8a4208, 0.7, 0.0022, 0.08));
  // ---- sendok bumbu, centong nasi, telur, dan segenggam sayur
  const alat = (id, obj, rumah, u, o) => { obj.position.copy(rumah); luar.add(obj); obj.userData.muatan(0); putarSendok(obj.quaternion, u.normalize()); D[id] = { id, nama: t(`bahan.${id}`), ...BAHAN[id], obj, rumah, u, pegang: 0.195, pose: 'dasar', ...o }; };
  alat('bumbu', sendok(), new V(LETAK.bumbu[0] - 0.003, 0.072, LETAK.bumbu[2] + 0.004), new V(0.32, 0.8, 0.5), { kecil: true, pegang: 0.066, pose: 'sendok', kotak: kotak(LETAK.bumbu[0], 0, LETAK.bumbu[2], 0.13, 0.13, 0.13) });
  alat('nasi', centong(ringan), new V(LETAK.nasi[0] - 0.037, 0.136, LETAK.nasi[2] + 0.046), new V(0.496, 0.45, 0.709), { sikap: { siku: 0.45, raih: 0.55 }, kotak: kotak(LETAK.nasi[0], 0, LETAK.nasi[2], 0.36, 0.17, 0.33) });
  const jumput = (id, n, ukur, warna, sebar, bentuk) => { const [x, y, z] = LETAK[id], obj = gumpalan(id, n, ringan, (p) => { const a = acak() * 6.283, r = Math.sqrt(acak()); p.set(Math.cos(a) * r * sebar, (acak() - 0.72) * sebar * 1.25, Math.sin(a) * r * sebar); return ukur * (0.8 + acak() * 0.4); }, warna, bentuk); luar.add(obj); obj.visible = false; obj.userData.muatan(0); D[id] = { id, nama: t(`bahan.${id}`), ...BAHAN[id], obj, rumah: new V(x, y + 0.078, z), pose: 'telur', kotak: kotak(x, y, z, 0.088, 0.1, 0.165) }; };
  jumput('sawi', 14, 1.75, rgb(0.05, 0.17, 0.014, 0.25), 0.032);
  jumput('kol', 22, 1.5, rgb(0.66, 0.69, 0.4, 0.15), 0.03);
  jumput('tauge', 30, 1.1, rgb(0.72, 0.66, 0.46, 0.1), 0.03);
  jumput('ayam', 24, 1.15, rgb(0.58, 0.39, 0.22, 0.2), 0.028);
  // mi: wadahnya lebih besar dan membujur ke dalam rak, jadi diambil dari bagian depannya
  jumput('mi', 20, 1, rgb(0.6, 0.34, 0.045, 0.14), 0.016, [3, 14, 27, 58, 91].map((b) => juntaiMi(b, ringan))); D.mi.obj.userData.juntai = new V(0, -9, 0); { const [x, y, z] = LETAK.mi; Object.assign(D.mi, { rumah: new V(x, y + 0.08, z + 0.07), kotak: kotak(x, y, z, 0.16, 0.1, 0.35) }); }
  // telur diambil satu per satu dari rak
  const rak = R.telur, baki = rak.userData.telur, M = new THREE.Matrix4(), nol = new THREE.Matrix4().makeScale(0, 0, 0), asli = []; rak.updateMatrixWorld(true); for (let i = 0; i < baki.count; i++) { baki.getMatrixAt(i, M); asli.push(M.clone()); } const urut = asli.map((m, i) => i).sort((a, b) => asli[b].elements[14] - asli[b].elements[12] * 0.6 - asli[a].elements[14] + asli[a].elements[12] * 0.6); let ke = 0;
  const ob = telur(); ob.visible = false; luar.add(ob); const isi = new THREE.Group(), kn = pusatkan(new THREE.Mesh(new THREE.SphereGeometry(0.0155, 24, 18), new THREE.MeshPhysicalMaterial({ color: 0xe88407, roughness: 0.14, clearcoat: 0.7 }))), pt = new THREE.Mesh(new THREE.SphereGeometry(0.021, 24, 18).scale(1, 1.5, 1), new THREE.MeshPhysicalMaterial({ color: 0xe9d9a8, transparent: true, opacity: 0.42, roughness: 0.05, depthWrite: false })); isi.add(kn, pt); isi.visible = false; luar.add(isi);
  D.telur = { id: 'telur', nama: t('bahan.telur'), ...BAHAN.telur, obj: ob, isi, pose: 'telur', rumah: new V(), kotak: kotak(LETAK.telur[0], RAK.y2, LETAK.telur[2], 0.155, 0.08, 0.34),
    siapkan() { if (ke >= urut.length) this.penuhi(); this.no = urut[ke++]; this.rumah.setFromMatrixPosition(asli[this.no]).applyMatrix4(rak.matrixWorld); }, angkat() { baki.setMatrixAt(this.no, nol); baki.instanceMatrix.needsUpdate = true; ob.visible = true; ob.userData.buka(0); }, taruh() { baki.setMatrixAt(this.no, asli[this.no]); baki.instanceMatrix.needsUpdate = true; ke--; ob.visible = false; }, penuhi() { asli.forEach((m, i) => baki.setMatrixAt(i, m)); baki.instanceMatrix.needsUpdate = true; ke = 0; } };
  // sikap badan saat mengambil benda yang sempit jalannya: geser = badan ke kiri supaya siku tidak menyentuh tiang rak, bahu = diangkat supaya lengan lewat di atas sutil dan wadah bumbu, naik = pegangan lebih tinggi
  D.kecap.sikap = D.ikan.sikap = { geser: -0.16, siku: 0.45, raih: 0.57 }; D.asin.sikap = { geser: -0.16, siku: 0.45, bahu: 0.08, raih: 0.52 }; D.minyak.sikap = { geser: 0.18, siku: 0.45, naik: 0.05, bahu: 0.1, raih: 0.55 }; if (D.mi) D.mi.sikap = { geser: -0.05, siku: 0.45, bahu: 0.05 };
  // bentuk yang benar-benar terlihat; dicoba dulu sebelum kotak longgarnya
  for (const e of Object.values(D)) { const { x, z } = e.kotak.getCenter(new V()), u = e.kotak.getSize(new V()), y = e.kotak.min.y; e.badan = e.jenis === 'botol' ? (e.id === 'minyak' ? [kotak(x, 0, z, 0.062, 0.13, 0.062), kotak(x, 0.13, z, 0.024, 0.055, 0.024)] : [kotak(x, 0, z, 0.06, 0.17, 0.06), kotak(x, 0.17, z, 0.034, 0.1, 0.034)]) : [kotak(x, y, z, u.x - 0.008, e.id === 'nasi' ? 0.13 : Math.min(u.y, 0.075), u.z - 0.015)]; e.bidik = new V(x, y + (e.id === 'nasi' ? 0.12 : 0) || (e.id === 'minyak' ? 0.15 : e.id === 'tomat' || e.id === 'asin' ? 0.252 : e.jenis === 'botol' ? 0.2 : 0.07), z); if (y) e.bidik.y = y + 0.055; }
  const gumpal = D.bumbu.gumpal = pusatkan(new THREE.Mesh(gumpalBumbu(0.0115, 0.0135, 0.0115), B.bahanBumbu())); gumpal.visible = false; luar.add(gumpal); // sesendok yang sedang jatuh ke wajan
  return { D, luar, daftar: Object.values(D) };
}

// Putaran sendok dari arah gagangnya: cekungan selalu mengarah ke atas sebisanya
const _x = new V(), _z = new V(), _m = new THREE.Matrix4();
export const putarSendok = (q, u) => { _z.set(0, 1, 0).addScaledVector(u, -u.y).normalize(); _x.crossVectors(u, _z); return q.setFromRotationMatrix(_m.makeBasis(_x, u, _z)); };
export const putarBotol = (q, u) => q.setFromUnitVectors(Y, u);
