// Tangan dan lengan penjual.
// Bentuk dari model anatomi MakeHuman (CC0), dipose menggenggam gagang dan dilukis
// kulitnya di Blender/numpy (lihat alat/tangan). Di sini hanya dipasang dan digerakkan.
import * as THREE from 'three';
import { bahanKulit, bahanKain } from './bahan.js';

const V = THREE.Vector3, RUAS = 5, SIKU = 0.246; // tulang lengan bawah dibagi supaya puntiran menyebar
const buka = (b64, Tipe) => new Tipe(Uint8Array.from(atob(b64), (c) => c.charCodeAt(0)).buffer);

export async function muatTangan(nama, detail) {
  const L = new THREE.TextureLoader(), u = detail === 'ringan' ? 1024 : 2048;
  const tekstur = async (k, ukuran, warna) => { const t = await L.loadAsync(`./assets/kulit_${nama}_${k}_${ukuran}.webp`); t.anisotropy = 4; if (warna) t.colorSpace = THREE.SRGBColorSpace; return t; };
  const [d, warna, normal, orm] = await Promise.all([fetch(`./assets/tangan_${nama}.json`).then((r) => r.json()), tekstur('warna', u, true), tekstur('normal', u), tekstur('orm', 1024)]);
  const q = buka(d.pos, Uint16Array), P = new Float32Array(q.length), N = Float32Array.from(buka(d.nor, Int8Array), (v) => v / 127), U = Float32Array.from(buka(d.uv, Uint16Array), (v) => v / 65535);
  for (let i = 0; i < P.length; i++) P[i] = q[i] / 65535 * d.skala + d.lo[i % 3];
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.BufferAttribute(U, 2)); g.setIndex(new THREE.BufferAttribute(buka(d.idx, Uint16Array), 1));
  return { geo: g, titik: new V(...d.titik), arah: new V(...d.arah).normalize(), warna, normal, orm };
}

// Satu lengan. Tulang 0 = tangan, tulang 1..RUAS = lengan bawah. `kiri` = cermin dari model kanan.
export class Lengan {
  constructor(dasar, kiri = false) {
    const s = this.s = kiri ? -1 : 1, g = dasar.geo, P = g.attributes.position, n = P.count; this.grup = new THREE.Group();
    if (kiri) { const N = g.attributes.normal, I = g.index.array; for (let i = 0; i < n; i++) { P.setX(i, -P.getX(i)); N.setX(i, -N.getX(i)); } for (let i = 0; i < I.length; i += 3) { const t = I[i]; I[i] = I[i + 1]; I[i + 1] = t; } }
    const si = new Uint16Array(n * 4), sw = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) {
      const z = P.getZ(i), w = THREE.MathUtils.smoothstep(z, -0.026, 0.03), f = THREE.MathUtils.clamp(z / SIKU, 0, 1) * (RUAS - 1), k = Math.min(RUAS - 2, Math.floor(f)), t = f - k;
      si.set([0, 1 + k, 2 + k, 0], i * 4); sw.set([1 - w, w * (1 - t), w * t, 0], i * 4);
    }
    g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4));
    this.tulang = Array.from({ length: RUAS + 1 }, () => new THREE.Bone());
    const m = this.kulit = new THREE.SkinnedMesh(g, bahanKulit(dasar, kiri)); m.add(...this.tulang); m.bind(new THREE.Skeleton(this.tulang, this.tulang.map(() => new THREE.Matrix4())));
    m.castShadow = m.receiveShadow = true; m.frustumCulled = false; this.grup.add(m);
    // lengan kaus dengan lipatan
    const kain = new THREE.CylinderGeometry(1, 1, 1, 56, 26, true), K = kain.attributes.position, W = kain.attributes.uv;
    for (let i = 0; i < K.count; i++) {
      const a = Math.atan2(K.getZ(i), K.getX(i)), t = 0.5 - K.getY(i), z = 0.188 + t * 0.26, kelim = Math.exp(-(((t - 0.035) / 0.03) ** 2)), r = 0.051 + t * 0.021 + 0.0022 * kelim;
      const lip = (0.0042 * Math.sin(a * 2 + z * 55 + 1.1 * Math.sin(a + z * 20)) + 0.0026 * Math.sin(a * 5 - z * 85 + 0.7) + 0.0015 * Math.sin(a * 9 + z * 40)) * THREE.MathUtils.smoothstep(t, 0.03, 0.2) + 0.002 * Math.sin(a * 3 + 1);
      const rr = t < 0.012 ? r - 0.004 : r + lip; K.setXYZ(i, Math.cos(a) * rr * 1.04 - s * (0.006 + 0.05 * t), Math.sin(a) * rr, z); W.setXY(i, W.getX(i) * 6, t * 5);
    }
    kain.computeVertexNormals(); const l = new THREE.Mesh(kain, bahanKain()); l.castShadow = l.receiveShadow = true; this.tulang[RUAS].add(l);
    this.a = dasar.arah.clone(); this.a.x *= s; this.titik = dasar.titik.clone(); this.titik.x *= s;
    // kerangka genggaman di ruang tangan: a (menuju kelingking), y (punggung tangan), c (menuju siku)
    this.y = new V(0, 1, 0).addScaledVector(this.a, -this.a.y).normalize(); this.c = new V().crossVectors(this.a, this.y).multiplyScalar(s).normalize();
    this.balik = new THREE.Matrix4().makeBasis(this.a, this.y, new V().crossVectors(this.a, this.y)).invert(); this.maks = 0.75;
    Object.assign(this, { _b: new V(), _f: new V(), _y: new V(), _c: new V(), _z: new V(0, 0, 1), _v: new V(), _q: new THREE.Quaternion(), _p: new THREE.Quaternion(), _m: new THREE.Matrix4() });
  }
  // Genggam gagang di `pusat`; `arah` menuju ujung ibu jari; lengan bawah menuju `siku`.
  // Punggung tangan mengikuti letak siku terhadap gagang, dengan acuan menghadap ke atas
  // supaya tidak terbalik ketika lengan hampir segaris dengan gagang.
  atur(pusat, arah, siku) {
    const b = this._b.copy(arah).negate().normalize(), f = this._f.subVectors(siku, pusat).normalize(), y = this._y.crossVectors(f, b).multiplyScalar(this.s), m = this.kulit, h = this._c.set(0.25 * this.s, 1, 0.3);
    y.addScaledVector(h.addScaledVector(b, -h.dot(b)), 1.8).normalize();
    m.quaternion.setFromRotationMatrix(this._m.makeBasis(b, y, this._c.crossVectors(b, y)).multiply(this.balik));
    m.position.copy(this.titik).applyQuaternion(m.quaternion).negate().add(pusat);
    // tekuk pergelangan menuju siku, dibatasi seperti sendi asli
    const inv = this._q.copy(m.quaternion).invert(), lokal = this._v.copy(siku).sub(m.position).applyQuaternion(inv).normalize(); this.tekuk = Math.acos(THREE.MathUtils.clamp(lokal.z, -1, 1));
    const q = this._p.setFromUnitVectors(this._z.set(0, 0, 1), lokal); if (this.tekuk > this.maks) q.slerp(this._idn ??= new THREE.Quaternion(), 1 - this.maks / this.tekuk);
    // puntiran: siku tetap menghadap wajar, sisanya disebar sepanjang lengan
    const atas = this._c.set(0, 1, 0).applyQuaternion(inv).applyQuaternion(this._pi ??= new THREE.Quaternion()), pq = (this._r ??= new THREE.Quaternion()).copy(q).invert(); atas.applyQuaternion(pq);
    const puntir = THREE.MathUtils.clamp(Math.atan2(-atas.x, atas.y), -1.1, 1.1) * 0.75;
    for (let k = 0; k < RUAS; k++) this.tulang[k + 1].quaternion.setFromAxisAngle(this._z.set(0, 0, 1), puntir * k / (RUAS - 1)).premultiply(q);
    this.puntir = puntir;
  }
}
