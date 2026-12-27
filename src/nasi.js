// Tampilan nasi goreng: tiap bola fisika menggambar beberapa butir nasi,
// sebagian menjadi potongan telur, sawi, kol, atau ayam.
import * as THREE from 'three';
import { Butiran } from './fisika.js';

export class Nasi {
  constructor(ringan) {
    const n = ringan ? 850 : 1700, r = ringan ? 0.0074 : 0.0059, per = ringan ? 7 : 10;
    this.f = new Butiran(n, r); this.grup = new THREE.Group();
    const acak = Math.random, warna = new THREE.Color(), jenis = new Uint8Array(n);
    for (let i = 0; i < n; i++) { const a = acak(); jenis[i] = a < 0.06 ? 1 : a < 0.105 ? 2 : a < 0.135 ? 3 : a < 0.165 ? 4 : 0; }
    this.lapis = [];
    const buat = (geo, mat, daftar, bayang = true) => { // daftar: {i, o, q, s, c}
      const m = new THREE.InstancedMesh(geo, mat, daftar.length); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.castShadow = m.receiveShadow = true; m.frustumCulled = false;
      const c = new Float32Array(daftar.length * 3); m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(c.length), 3); m.instanceColor.setUsage(THREE.DynamicDrawUsage);
      const d = new Float32Array(daftar.length * 10), id = new Uint16Array(daftar.length);
      daftar.forEach((e, k) => { id[k] = e.i; d.set([...e.o, ...e.q, ...e.s], k * 10); c.set(e.c, k * 3); }); this.lapis.push({ m, d, id, c }); m.castShadow = bayang; this.grup.add(m);
    };
    const qAcak = () => { const q = [acak() - 0.5, acak() - 0.5, acak() - 0.5, acak() - 0.5], l = Math.hypot(...q); return q.map((v) => v / l); };
    // butir rebah di permukaan gumpalan, menyebar merata
    const arahMerata = (k, m) => { const y = 1 - 2 * (k + 0.5) / m, s = Math.sqrt(1 - y * y), t = k * 2.39996 + acak() * 1.2; return [Math.cos(t) * s, y, Math.sin(t) * s]; };
    const vN = new THREE.Vector3(), vT = new THREE.Vector3(), vS = new THREE.Vector3(), mR = new THREE.Matrix4(), qR = new THREE.Quaternion();
    const qRebah = (o) => { vN.set(...o).normalize(); vT.set(acak() - 0.5, acak() - 0.5, acak() - 0.5).addScaledVector(vN, -vT.dot(vN)).addScaledVector(vN, (acak() - 0.5) * 0.35).normalize(); vS.crossVectors(vN, vT).normalize(); vN.crossVectors(vT, vS); mR.makeBasis(vS, vN, vT); return qR.setFromRotationMatrix(mR).toArray(); };
    const hsl = (h, s, l) => { warna.setHSL(h, s, l); return [warna.r, warna.g, warna.b]; };
    const isi = [], butir = [], telur = [], sawi = [], kol = [], ayam = [], g = r / 0.0059;
    for (let i = 0; i < n; i++) {
      const nol = [0, 0, 0]; if (!jenis[i]) isi.push({ i, o: nol, q: qAcak(), s: [r * 0.86, r * 0.74, r * 0.84], c: hsl(0.05 + acak() * 0.014, 0.92, 0.2 + acak() * 0.06) });
      if (jenis[i] === 1) telur.push({ i, o: nol, q: qAcak(), s: [0.0085 * g * (0.7 + acak() * 0.7), 0.0042 * g, 0.0068 * g * (0.7 + acak() * 0.6)], c: hsl(0.115 + acak() * 0.015, 0.72, 0.5 + acak() * 0.12) });
      if (jenis[i] === 2) sawi.push({ i, o: nol, q: qAcak(), s: Array(3).fill(g * (0.7 + acak() * 0.6)), c: hsl(0.27 + acak() * 0.04, 0.75, 0.09 + acak() * 0.09) });
      if (jenis[i] === 3) kol.push({ i, o: nol, q: qAcak(), s: Array(3).fill(g * (0.7 + acak() * 0.5)), c: hsl(0.13 + acak() * 0.05, 0.5, 0.5 + acak() * 0.15) });
      if (jenis[i] === 4) ayam.push({ i, o: nol, q: qAcak(), s: [g, g * (0.8 + acak() * 0.8), g], c: hsl(0.065, 0.5, 0.33 + acak() * 0.15) });
      const m = jenis[i] ? 2 : per; for (let k = 0; k < m; k++) {
        const o = arahMerata(k, m), l = 1, j = r * (0.72 + acak() * 0.42), p = (1.25 + acak() * 0.35) * (ringan ? 1.35 : 1), t = acak();
        butir.push({ i, o: o.map((v) => v / l * j), q: qRebah(o), s: [0.00128 * p, 0.0012 * p, 0.0037 * p], c: t < 0.12 ? hsl(0.092, 0.75, 0.6) : hsl(0.058 + acak() * 0.022, 0.9, 0.36 + acak() * 0.18) });
      }
    }
    const kilap = (o = {}) => new THREE.MeshPhysicalMaterial({ roughness: 0.4, specularIntensity: 0.55, envMapIntensity: 0.6, ...o });
    const telurG = new THREE.IcosahedronGeometry(1, 2), TP = telurG.attributes.position; for (let i = 0; i < TP.count; i++) { const x = TP.getX(i), y = TP.getY(i), z = TP.getZ(i), k = 1 + 0.22 * Math.sin(x * 4 + z * 3) * Math.cos(y * 5 - z * 2); TP.setXYZ(i, x * k, y * k, z * k); } telurG.computeVertexNormals();
    const daun = new THREE.PlaneGeometry(0.014, 0.02, 4, 5), DP = daun.attributes.position; for (let i = 0; i < DP.count; i++) { const x = DP.getX(i) / 0.014, y = DP.getY(i) / 0.02; DP.setXYZ(i, DP.getX(i) * (1 - y * y * 1.8), DP.getY(i), 0.004 * Math.cos(x * 5 + y * 3) - 0.004 * y * y * 3); } daun.computeVertexNormals();
    const irisan = new THREE.PlaneGeometry(0.0045, 0.022, 1, 6), IP = irisan.attributes.position; for (let i = 0; i < IP.count; i++) { const y = IP.getY(i) / 0.022; IP.setZ(i, 0.005 * (1 - 4 * y * y)); } irisan.computeVertexNormals();
    buat(new THREE.SphereGeometry(1, ringan ? 5 : 6, ringan ? 3 : 4), kilap(), butir, false);
    buat(new THREE.IcosahedronGeometry(1, 1), kilap({ roughness: 0.55 }), isi);
    buat(telurG, kilap({ roughness: 0.5 }), telur); buat(daun, kilap({ side: THREE.DoubleSide, roughness: 0.32 }), sawi); buat(irisan, kilap({ side: THREE.DoubleSide }), kol); buat(new THREE.CapsuleGeometry(0.0028, 0.011, 3, 6), kilap({ roughness: 0.55 }), ayam);
    this.hitung = 0;
  }

  gambar() {
    const { x, q, gelap } = this.f; this.hitung++;
    for (const { m, d, id, c } of this.lapis) {
      const M = m.instanceMatrix.array, C = m.instanceColor.array, n = id.length, warna = this.hitung % 2 === 1;
      for (let k = 0, a = 0, b = 0, w = 0; k < n; k++, a += 10, b += 16, w += 3) {
        const i = id[k], j = i * 3, h = i * 4, X = q[h], Y = q[h + 1], Z = q[h + 2], W = q[h + 3];
        // posisi = pusat + q * offset
        const ox = d[a], oy = d[a + 1], oz = d[a + 2], tx = 2 * (Y * oz - Z * oy), ty = 2 * (Z * ox - X * oz), tz = 2 * (X * oy - Y * ox);
        M[b + 12] = x[j] + ox + W * tx + Y * tz - Z * ty; M[b + 13] = x[j + 1] + oy + W * ty + Z * tx - X * tz; M[b + 14] = x[j + 2] + oz + W * tz + X * ty - Y * tx; M[b + 15] = 1;
        const e = d[a + 3], f = d[a + 4], g = d[a + 5], l = d[a + 6];
        const qx = W * e + X * l + Y * g - Z * f, qy = W * f - X * g + Y * l + Z * e, qz = W * g + X * f - Y * e + Z * l, qw = W * l - X * e - Y * f - Z * g;
        const sx = d[a + 7], sy = d[a + 8], sz = d[a + 9], x2 = qx + qx, y2 = qy + qy, z2 = qz + qz, xx = qx * x2, xy = qx * y2, xz = qx * z2, yy = qy * y2, yz = qy * z2, zz = qz * z2, wx = qw * x2, wy = qw * y2, wz = qw * z2;
        M[b] = (1 - yy - zz) * sx; M[b + 1] = (xy + wz) * sx; M[b + 2] = (xz - wy) * sx; M[b + 4] = (xy - wz) * sy; M[b + 5] = (1 - xx - zz) * sy; M[b + 6] = (yz + wx) * sy; M[b + 8] = (xz + wy) * sz; M[b + 9] = (yz - wx) * sz; M[b + 10] = (1 - xx - yy) * sz;
        if (warna) { const t = 1 - 0.6 * gelap[i]; C[w] = c[w] * t; C[w + 1] = c[w + 1] * t * (1 - 0.12 * gelap[i]); C[w + 2] = c[w + 2] * t; }
      }
      m.instanceMatrix.needsUpdate = true; if (warna) m.instanceColor.needsUpdate = true;
    }
  }
}
