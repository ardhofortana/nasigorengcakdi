// Tampilan isi wajan: tiap bola fisika menggambar belasan butir nasi lepas, atau sepotong telur, sayur, atau ayam.
// Warnanya mengikuti proses masak: putih, lalu berbumbu, lalu oranye oleh saus dan cokelat oleh kecap.
import * as THREE from 'three';
import { Butiran, WAJAN } from '../inti/fisika.js';
import { Masakan, JENIS } from '../inti/masak.js';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { bentuk, bahanMakanan } from './makanan.js';

const NAMA = Object.keys(JENIS), jepit = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);

export function bentukTauge() {
  const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[-0.02, 0, 0], [-0.008, 0.005, 0.002], [0.007, 0.002, -0.003], [0.018, 0.006, 0.002]].map((p) => new THREE.Vector3(...p))), 9, 0.0015, 6), P = g.attributes.position, s = new Float32Array(P.count * 3);
  for (let i = 0; i < P.count; i++) { const t = Math.floor(i / 7) / 9; s.set([1, 0.5, t], i * 3); const k = t > 0.85 ? 1.7 : t < 0.12 ? 0.5 : 1, c = new THREE.Vector3(); g.parameters.path.getPointAt(t, c); P.setXYZ(i, c.x + (P.getX(i) - c.x) * k, c.y + (P.getY(i) - c.y) * k, c.z + (P.getZ(i) - c.z) * k); }
  g.setAttribute('sifat', new THREE.BufferAttribute(s, 3)); return g;
}
const oranye = 'clamp(1. - diffuseColor.b / max(diffuseColor.r, .001) * 1.3, 0., 1.)', oranyeB = oranye.replaceAll('diffuseColor', 'material.diffuseContribution');
// bahan makanan dipakai bersama: di wajan, di tangan, dan di centong
let simpan; export const bahanIsi = () => simpan ??= {
  // minyak dan saus: butir di puncak lebih mengilap; sela-selanya abu dingin saat putih, merah tua saat bersaus
  nasi: bahanMakanan({ butir: true, warna: `float t = s.y, or = ${oranye}; diffuseColor.rgb *= mix(vec3(.93), mix(vec3(.90,.82,.72), vec3(1.1,1.14,1.2), t), or); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.88,.50,.16), step(.94, t) * .5 * or);`, kasar: 'roughnessFactor *= mix(.75, 1.2, fract(s.y * 7.3));', sela: 'mix(vec3(.42,.47,.55), vec3(.5,.74,.88), or)', tembus: `mix(vec3(.5,.45,.4), vec3(.42,.26,.12), ${oranyeB})`, roughness: 0.45, specularIntensity: 0.42 }),
  telur: bahanMakanan({ warna: 'diffuseColor.rgb = mix(diffuseColor.rgb * vec3(.86,.70,.55), diffuseColor.rgb * vec3(1.1,1.12,1.3), s.z);', roughness: 0.42, tembus: [0.4, 0.3, 0.16] }),
  sawi: bahanMakanan({ warna: 'diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.34,.42,.13), s.z * .55);', roughness: 0.3, side: THREE.DoubleSide, sela: [0.6, 0.5, 0.6], tembus: [0.4, 0.5, 0.2] }),
  kol: bahanMakanan({ warna: 'diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.15,1.05,.8), s.z * .4);', roughness: 0.32, side: THREE.DoubleSide, tembus: [0.5, 0.45, 0.3] }),
  tauge: bahanMakanan({ warna: 'diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.72,.58,.16), smoothstep(.8, .9, s.z) * .7);', roughness: 0.28, tembus: [0.5, 0.48, 0.38] }),
  ayam: bahanMakanan({ warna: 'diffuseColor.rgb *= .78 + .4 * s.y;', roughness: 0.5 }),
  mi: bahanMakanan({ helai: true, warna: 'diffuseColor.rgb *= .86 + .28 * s.y;', roughness: 0.34, tembus: [0.45, 0.32, 0.14] }),
};
export const geoIsi = (j, ringan) => (j === 'nasi' ? bentuk[ringan ? 'butirR' : 'butir'] : j === 'mi' ? bentuk[ringan ? 'miR' : 'mi'] : j === 'tauge' ? (bentuk.tauge ??= [bentukTauge()]) : bentuk[j]);

// salinan bentuk nasi atau mi dengan `dasar` per benda: arah alas tempatnya merebah, dan renggangnya
export function denganDasar(geo, maks) { const g = new THREE.BufferGeometry(); for (const k in geo.attributes) g.setAttribute(k, geo.attributes[k]); g.setIndex(geo.index); const D = new THREE.InstancedBufferAttribute(new Float32Array(maks * 4), 4); D.setUsage(THREE.DynamicDrawUsage); g.setAttribute('dasar', D); return [g, D]; }

export class Nasi {
  constructor(ringan) {
    const n = ringan ? 850 : 1700, r = ringan ? 0.0074 : 0.0059, g = r / 0.0059, acak = Math.random, c = new THREE.Color();
    this.f = new Butiran(n, r, Math.random); this.masak = new Masakan(this.f, ringan ? 48 : 64); this.grup = new THREE.Group(); this.r = r; const bahan = bahanIsi();
    const buat = (geo, mat, maks, bayang) => { const m = new THREE.InstancedMesh(geo, mat, maks); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.castShadow = bayang; m.receiveShadow = true; m.frustumCulled = false; m.count = 0; m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(maks * 3), 3); m.instanceColor.setUsage(THREE.DynamicDrawUsage); this.grup.add(m); return { m, M: m.instanceMatrix.array, C: m.instanceColor.array, maks, k: 0 }; };
    this.lapis = NAMA.map((j) => { const G = geoIsi(j, ringan), maks = j === 'nasi' ? Math.ceil(n / G.length) : Math.ceil(n * 0.32 / G.length) + 8; return G.map((geo) => { if (j !== 'nasi' && j !== 'mi') return buat(geo, bahan[j], maks, true); const [g, D] = denganDasar(geo, maks); return { ...buat(g, bahan[j], maks, false), D }; }); });
    const bola = new THREE.IcosahedronGeometry(1.08, 0); bola.deleteAttribute('uv'); bola.deleteAttribute('normal'); const isi = mergeVertices(bola); isi.computeVertexNormals(); // hampir seluruhnya tertutup butir, jadi 20 segitiga cukup
    this.pengisi = buat(isi, new THREE.MeshStandardMaterial({ roughness: 0.7, envMapIntensity: 0.4 }), n, true); // pengisi sela dan pemberi bayangan
    // sifat acak tiap butir, dipakai apa pun jenisnya nanti
    this.d = new Float32Array(n * 4); this.a = new Float32Array(n); this.b = new Float32Array(n); this.or = new Float32Array(n * 3); this.g = g; this.rebah = new Float32Array(n); this.renggang = new Float32Array(n); this.tetangga = new Uint8Array(n); this.W = { p: [0, 0, 0] };
    for (let i = 0; i < n; i++) { const q = [acak() - 0.5, acak() - 0.5, acak() - 0.5, acak() - 0.5], l = Math.hypot(...q); this.d.set(q.map((v) => v / l), i * 4); this.a[i] = acak(); const t = this.b[i] = acak(); c.setHSL(0.053 + this.a[i] * 0.013, 0.95 - t * 0.08, 0.36 + t * 0.09); c.toArray(this.or, i * 3); }
  }

  // Butir merebah kalau cuma selapis di dasar wajan, dan merenggang saat terbang, terdorong, atau sendirian
  maju(dt, W) {
    const { x, v, kena, gelap, pasang, np, n, r } = this.f, T = this.tetangga, Rs = WAJAN.Rs, c = 1 - Math.exp(-dt * 12); this.W = W; T.fill(0); for (let k = 0; k < np; k++) T[pasang[k]]++;
    for (let i = 0, j = 0; i < n; i++, j += 3) {
      const dx = x[j] - W.p[0], dy = x[j + 1] - W.p[1] - Rs, dz = x[j + 2] - W.p[2], tinggi = Rs - Math.sqrt(dx * dx + dy * dy + dz * dz), sepi = Math.max(0, 1 - T[i] / 4), laju = Math.min(1, Math.hypot(v[j], v[j + 1], v[j + 2]) / 0.7), terbang = !kena[i] && tinggi > r * 1.6;
      const selapis = terbang ? 0 : jepit(2.4 - tinggi / r) * jepit(1 - gelap[i] * 2.5), re = selapis * (0.45 + 0.55 * sepi), rg = terbang ? 1.15 : 0.28 * laju + selapis * (0.18 + 0.75 * sepi);
      this.rebah[i] += (re - this.rebah[i]) * c; this.renggang[i] += (rg - this.renggang[i]) * c;
    }
  }

  // Ambil butir ke-i dari wajan. Hasilnya rupanya, untuk digambar lagi di sutil dan di kertas bungkus
  buang(i) {
    const y = this.masak.jenis[i], gl = this.f.gelap[i], l = this.f.n - 1; this.rupa(i, y); const t = 1 - 0.3 * gl, r = { y, c: [this._c[0] * t, this._c[1] * t, this._c[2] * t], s: this._s }; this.masak.buang(i);
    if (i !== l) { this.d.copyWithin(i * 4, l * 4, l * 4 + 4); this.or.copyWithin(i * 3, l * 3, l * 3 + 3); for (const a of [this.a, this.b, this.rebah, this.renggang]) a[i] = a[l]; } return r;
  }

  // warna dan ukuran butir ke-i -> this._c, this._s
  rupa(i, y) {
    const m = this.masak, a = this.a[i], b = this.b[i], s = m.saus[i], k = m.kecap[i], u = m.bumbu[i], t = m.matang[i], g = this.g; let R, G, B, z, serapan = 1;
    if (y === 0) { const w = 0.9 + 0.14 * a, my = jepit(m.minyak[i]) * 0.5; R = 0.5 * w; G = (0.445 - 0.02 * my) * w; B = (0.345 - 0.11 * my) * w; G *= 1 - 0.05 * t; B *= 1 - 0.2 * t; z = g * (0.94 + 0.14 * b); }
    else if (y === 1) { const q = 0.5 + 0.5 * jepit(t * 1.4); R = 0.66 * q + 0.02; G = (0.375 + 0.06 * a) * q; B = (0.06 + 0.05 * b) * q; const c = jepit((t - 0.7) * 2.2) * b * 0.5; G *= 1 - 0.35 * c; B *= 1 - 0.6 * c; R *= 1 - 0.18 * c; z = g * (0.78 + a * 0.5); serapan = 0.42; }
    else if (y === 2) { const l = jepit(t * 1.15); R = 0.035 - 0.012 * l + a * 0.03; G = 0.15 - 0.085 * l + a * 0.06; B = 0.012 - 0.008 * l + b * 0.008; z = g * (0.75 + b * 0.5) * (1.42 - 0.5 * l); serapan = 0.2; }
    else if (y === 3) { const l = jepit(t); R = 0.44 + a * 0.1 - 0.03 * l; G = 0.47 + a * 0.06 - 0.13 * l; B = 0.24 + b * 0.08 - 0.14 * l; z = g * (0.75 + b * 0.4) * (1.4 - 0.4 * l); serapan = 0.5; }
    else if (y === 4) { const l = jepit(t); R = 0.54 - 0.06 * l; G = 0.48 - 0.09 * l; B = 0.31 - 0.11 * l; z = g * (0.72 + b * 0.35) * (1.05 - 0.18 * l); serapan = 0.45; }
    else if (y === 6) { const w = 0.92 + 0.16 * a, l = jepit(t); R = (0.6 - 0.04 * l) * w; G = (0.34 - 0.05 * l) * w; B = (0.045 + 0.015 * b) * w; z = g * (0.86 + 0.24 * b); serapan = 0.82; }
    else { const q = 0.8 + 0.3 * b, l = jepit(t * 1.3); R = (0.5 - 0.08 * l) * q; G = (0.33 - 0.1 * l) * q; B = (0.18 - 0.09 * l) * q; z = g * (0.75 + a * 0.4); serapan = 0.55; }
    let f = (1 - Math.exp(-u * 1.7)) * 0.55 * serapan; R += (0.56 - R) * f; G += (0.36 - G) * f; B += (0.11 - B) * f;
    f = (1 - Math.exp(-s * 4.2)) * serapan; const p = s > 1.1 ? Math.min(0.35, (s - 1.1) * 0.35) : 0, o = this.or, j = i * 3; R += (o[j] * (1 - p * 0.5) - R) * f; G += (o[j + 1] * (1 - p) - G) * f; B += (o[j + 2] - B) * f;
    f = (1 - Math.exp(-k * 1.35)) * 0.78 * (0.45 + 0.55 * serapan); R += (0.17 - R) * f; G += (0.05 - G) * f; B += (0.012 - B) * f;
    // hangus: bercak hitam dulu di sebagian butir, lalu menyebar
    const hg = m.hangus[i]; if (hg > 0.02) { f = jepit((hg - 0.34 * a) / 0.2) * 0.95; R += (0.022 - R) * f; G += (0.011 - G) * f; B += (0.006 - B) * f; }
    const c = this._c ??= [0, 0, 0]; c[0] = R; c[1] = G; c[2] = B; const u2 = Math.min(1, m.umur[i] * 9); this._s = z * (0.6 + 0.4 * u2);
  }

  gambar() {
    const { x, q, gelap, n } = this.f, { jenis } = this.masak, D = this.d, P = this.pengisi, rp = this.r * 1.02; for (const l of this.lapis) for (const e of l) e.k = 0; P.k = 0;
    for (let i = 0; i < n; i++) {
      const y = jenis[i], gl = gelap[i], j = i * 3, nasi = y === 0 || y === 6; this.rupa(i, y); const c = this._c;
      if (nasi) { const b = P.k * 16, w = P.k++ * 3; const rk = rp * (0.42 + 0.42 * Math.min(1, gl * 2)) * Math.max(0.05, 1 - this.renggang[i] * 0.8) * (1 - 0.35 * this.rebah[i]); P.M[b] = P.M[b + 5] = P.M[b + 10] = rk; P.M[b + 12] = x[j]; P.M[b + 13] = x[j + 1]; P.M[b + 14] = x[j + 2]; P.M[b + 15] = 1; const t = 0.42 - 0.2 * gl; P.C[w] = c[0] * t; P.C[w + 1] = c[1] * t * 0.75; P.C[w + 2] = c[2] * t * 0.7; if (gl > 0.88) continue; }
      const L = this.lapis[y], e_ = L[i % L.length]; if (e_.k >= e_.maks) continue; const b = e_.k * 16, w = e_.k++ * 3, { M, C } = e_, h = i * 4, s = this._s;
      const X = q[h], Y = q[h + 1], Z = q[h + 2], W = q[h + 3], e = D[h], f = D[h + 1], g = D[h + 2], l = D[h + 3];
      const qx = W * e + X * l + Y * g - Z * f, qy = W * f - X * g + Y * l + Z * e, qz = W * g + X * f - Y * e + Z * l, qw = W * l - X * e - Y * f - Z * g;
      const x2 = qx + qx, y2 = qy + qy, z2 = qz + qz, xx = qx * x2, xy = qx * y2, xz = qx * z2, yy = qy * y2, yz = qy * z2, zz = qz * z2, wx = qw * x2, wy = qw * y2, wz = qw * z2;
      M[b] = (1 - yy - zz) * s; M[b + 1] = (xy + wz) * s; M[b + 2] = (xz - wy) * s; M[b + 4] = (xy - wz) * s; M[b + 5] = (1 - xx - zz) * s; M[b + 6] = (yz + wx) * s; M[b + 8] = (xz + wy) * s; M[b + 9] = (yz - wx) * s; M[b + 10] = (1 - xx - yy) * s;
      M[b + 12] = x[j]; M[b + 13] = x[j + 1]; M[b + 14] = x[j + 2]; M[b + 15] = 1;
      if (nasi) { const N = e_.D.array, o = e_.k * 4 - 4, u = y ? 1 - 0.6 * Math.min(1, this.renggang[i]) : this.rebah[i]; let nx = this.W.p[0] - x[j], ny = this.W.p[1] + WAJAN.Rs - x[j + 1], nz = this.W.p[2] - x[j + 2]; const p = u / Math.max(1e-4, Math.hypot(nx, ny, nz)); nx *= p; ny *= p; nz *= p; N[o] = (1 - yy - zz) * nx + (xy + wz) * ny + (xz - wy) * nz; N[o + 1] = (xy - wz) * nx + (1 - xx - zz) * ny + (yz + wx) * nz; N[o + 2] = (xz + wy) * nx + (yz - wx) * ny + (1 - xx - yy) * nz; N[o + 3] = this.renggang[i]; }
      const t = 1 - 0.5 * gl; C[w] = c[0] * t; C[w + 1] = c[1] * t * (1 - 0.14 * gl); C[w + 2] = c[2] * t;
    }
    for (const l of [...this.lapis, [P]]) for (const e of l) { e.m.count = e.k; e.m.visible = e.k > 0; if (e.k) { if (e.D) e.D.needsUpdate = true; e.m.instanceMatrix.needsUpdate = e.m.instanceColor.needsUpdate = true; } }
  }

  // Untuk uji: wajan langsung berisi nasi goreng jadi
  siapSaji(W) {
    const m = this.masak, k = this.f.kapasitas; m.kosongkan(); for (let i = 0; i < k; i++) { const a = Math.random() * 6.283, d = 0.14 * Math.sqrt(Math.random()), h = Math.random(), j = h < 0.075 ? 'telur' : h < 0.125 ? 'sawi' : h < 0.155 ? 'kol' : h < 0.19 ? 'ayam' : 'nasi'; m.tambah(j, [W[0] + Math.cos(a) * d, W[1] + 0.04 + Math.random() * 0.16, W[2] + Math.sin(a) * d], [0, 0, 0], { saus: 0.9 + Math.random() * 0.4, kecap: 0.12, bumbu: 0.3, matang: 0.8, panas: 0.6 }); } for (const b in m.takar) m.takar[b] = m.porsi;
  }
}
