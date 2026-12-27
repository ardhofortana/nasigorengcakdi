// Tampilan nasi goreng: tiap bola fisika menggambar satu gumpalan nasi yang saling menempel,
// sebagian menjadi potongan telur, sawi, kol, atau ayam.
import * as THREE from 'three';
import { Butiran } from './fisika.js';
import { bentuk, bahanMakanan } from './makanan.js';

export class Nasi {
  constructor(ringan) {
    const n = ringan ? 850 : 1700, r = ringan ? 0.0074 : 0.0059, g = r / 0.0059, acak = Math.random, warna = new THREE.Color();
    this.f = new Butiran(n, r); this.grup = new THREE.Group(); this.lapis = []; this.hitung = 0;
    const hsl = (h, s, l) => { warna.setHSL(h, s, l); return [warna.r, warna.g, warna.b]; };
    const qAcak = () => { const q = [acak() - 0.5, acak() - 0.5, acak() - 0.5, acak() - 0.5], l = Math.hypot(...q); return q.map((v) => v / l); };
    // daftar: {i, q, s, c}; `sembunyi` = tidak digambar bila tertimbun sedalam ini
    const buat = (geo, mat, daftar, bayang, sembunyi = 9) => {
      if (!daftar.length) return; const m = new THREE.InstancedMesh(geo, mat, daftar.length); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.castShadow = bayang; m.receiveShadow = true; m.frustumCulled = false;
      m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(daftar.length * 3), 3); m.instanceColor.setUsage(THREE.DynamicDrawUsage);
      const c = new Float32Array(daftar.length * 3), d = new Float32Array(daftar.length * 5), id = new Uint16Array(daftar.length);
      daftar.forEach((e, k) => { id[k] = e.i; d.set([...e.q, e.s], k * 5); c.set(e.c, k * 3); }); this.lapis.push({ m, d, id, c, sembunyi }); this.grup.add(m);
    };
    const kelompok = { nasi: [], telur: [], sawi: [], kol: [], ayam: [] }, isi = [];
    for (let i = 0; i < n; i++) {
      const a = acak(), j = a < 0.075 ? 'telur' : a < 0.125 ? 'sawi' : a < 0.155 ? 'kol' : a < 0.19 ? 'ayam' : 'nasi', e = { i, q: qAcak() };
      if (j === 'nasi') { const t = acak(); e.s = g * (0.92 + acak() * acak() * 0.62); e.c = hsl(0.053 + acak() * 0.013, 0.95 - t * 0.08, 0.36 + t * 0.09); }
      if (j === 'telur') { e.s = g * (0.75 + acak() * 0.5); e.c = hsl(0.094 + acak() * 0.022, 0.88, 0.5 + acak() * 0.1); }
      if (j === 'sawi') { e.s = g * (0.7 + acak() * 0.5); e.c = hsl(0.27 + acak() * 0.05, 0.85, 0.07 + acak() * 0.06); }
      if (j === 'kol') { e.s = g * (0.7 + acak() * 0.4); e.c = hsl(0.1 + acak() * 0.035, 0.75, 0.52 + acak() * 0.12); }
      if (j === 'ayam') { e.s = g * (0.7 + acak() * 0.4); e.c = hsl(0.07 + acak() * 0.012, 0.55, 0.5 + acak() * 0.14); }
      kelompok[j].push(e); if (j === 'nasi') isi.push({ i, q: [0, 0, 0, 1], s: r * 1.02, c: hsl(0.045, 0.95, 0.2) });
    }
    // minyak dan saus: butir di puncak lebih mengilap, sela-selanya merah tua pekat
    const saus = { warna: 'float t = s.y; diffuseColor.rgb *= mix(vec3(.90,.82,.72), vec3(1.1,1.14,1.2), t); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.88,.50,.16), step(.94, t) * .5);', kasar: 'roughnessFactor *= mix(.75, 1.2, fract(s.y * 7.3));', sela: [0.5, 0.74, 0.88], tembus: [0.42, 0.26, 0.12] };
    const bahan = {
      nasi: bahanMakanan({ ...saus, roughness: 0.46, specularIntensity: 0.4 }),
      telur: bahanMakanan({ warna: 'diffuseColor.rgb = mix(diffuseColor.rgb * vec3(.86,.70,.55), diffuseColor.rgb * vec3(1.1,1.12,1.3), s.z);', roughness: 0.42, tembus: [0.4, 0.3, 0.16] }),
      sawi: bahanMakanan({ warna: 'diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.34,.42,.13), s.z * .55);', roughness: 0.3, side: THREE.DoubleSide, sela: [0.6, 0.5, 0.6], tembus: [0.4, 0.5, 0.2] }),
      kol: bahanMakanan({ warna: 'diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.86,.72,.42), s.z * .4);', roughness: 0.32, side: THREE.DoubleSide, tembus: [0.5, 0.45, 0.3] }),
      ayam: bahanMakanan({ warna: 'diffuseColor.rgb *= .78 + .4 * s.y;', roughness: 0.5 }),
    };
    for (const [j, daftar] of Object.entries(kelompok)) { const G = bentuk[j === 'nasi' ? (ringan ? 'gumpalR' : 'gumpal') : j]; G.forEach((geo, k) => buat(geo, bahan[j], daftar.filter((_, i) => i % G.length === k), j !== 'nasi', j === 'nasi' ? 0.88 : 9)); }
    buat(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshStandardMaterial({ roughness: 0.7, envMapIntensity: 0.4 }), isi, true); // pengisi sela dan pemberi bayangan
  }

  gambar() {
    const { x, q, gelap } = this.f; this.hitung++;
    for (const { m, d, id, c, sembunyi } of this.lapis) {
      const M = m.instanceMatrix.array, C = m.instanceColor.array; let b = 0, w = 0, tampak = 0;
      for (let k = 0; k < id.length; k++) {
        const i = id[k], gl = gelap[i]; if (gl > sembunyi) continue;
        const j = i * 3, h = i * 4, a = k * 5, X = q[h], Y = q[h + 1], Z = q[h + 2], W = q[h + 3], e = d[a], f = d[a + 1], g = d[a + 2], l = d[a + 3], s = d[a + 4];
        const qx = W * e + X * l + Y * g - Z * f, qy = W * f - X * g + Y * l + Z * e, qz = W * g + X * f - Y * e + Z * l, qw = W * l - X * e - Y * f - Z * g;
        const x2 = qx + qx, y2 = qy + qy, z2 = qz + qz, xx = qx * x2, xy = qx * y2, xz = qx * z2, yy = qy * y2, yz = qy * z2, zz = qz * z2, wx = qw * x2, wy = qw * y2, wz = qw * z2;
        M[b] = (1 - yy - zz) * s; M[b + 1] = (xy + wz) * s; M[b + 2] = (xz - wy) * s; M[b + 4] = (xy - wz) * s; M[b + 5] = (1 - xx - zz) * s; M[b + 6] = (yz + wx) * s; M[b + 8] = (xz + wy) * s; M[b + 9] = (yz - wx) * s; M[b + 10] = (1 - xx - yy) * s;
        M[b + 12] = x[j]; M[b + 13] = x[j + 1]; M[b + 14] = x[j + 2]; M[b + 15] = 1;
        const t = 1 - 0.5 * gl, u = k * 3; C[w] = c[u] * t; C[w + 1] = c[u + 1] * t * (1 - 0.14 * gl); C[w + 2] = c[u + 2] * t;
        b += 16; w += 3; tampak++;
      }
      m.count = tampak; m.instanceMatrix.needsUpdate = m.instanceColor.needsUpdate = true;
    }
  }
}
