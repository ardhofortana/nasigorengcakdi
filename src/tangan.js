// Tangan dan lengan penjual.
// Bentuk dari model anatomi MakeHuman (CC0), dipose menggenggam gagang dan dilukis
// kulitnya di Blender/numpy (lihat alat/tangan). Di sini hanya dipasang dan digerakkan.
import * as THREE from 'three';
import { bahanKulit, bahanKain } from './bahan.js';

const V = THREE.Vector3, Q4 = THREE.Quaternion, RUAS = 5, SIKU = 0.246; // tulang lengan bawah dibagi supaya puntiran menyebar
const buka = (b64, Tipe) => new Tipe(Uint8Array.from(atob(b64), (c) => c.charCodeAt(0)).buffer);

export async function muatTangan(nama, detail) {
  const L = new THREE.TextureLoader(), u = detail === 'ringan' ? 1024 : 2048;
  const tekstur = async (k, ukuran, warna) => { const t = await L.loadAsync(`./assets/kulit_${nama}_${k}_${ukuran}.webp`); t.anisotropy = 4; if (warna) t.colorSpace = THREE.SRGBColorSpace; return t; };
  const [d, warna, normal, orm] = await Promise.all([fetch(`./assets/tangan_${nama}.json`).then((r) => r.json()), tekstur('warna', u, true), tekstur('normal', u), tekstur('orm', 1024)]);
  const titik = (e) => Float32Array.from(buka(e.pos, Uint16Array), (v, i) => v / 65535 * e.skala + e.lo[i % 3]), sisi = (e) => Float32Array.from(buka(e.nor, Int8Array), (v) => v / 127), P = titik(d), N = sisi(d), U = Float32Array.from(buka(d.uv, Uint16Array), (v) => v / 65535);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.BufferAttribute(U, 2)); g.setIndex(new THREE.BufferAttribute(buka(d.idx, Uint16Array), 1));
  return { geo: g, titik: new V(...d.titik), arah: new V(...d.arah).normalize(), pose: Object.entries(d.pose ?? {}).map(([nama, e]) => ({ nama, P: titik(e), N: sisi(e), titik: new V(...e.titik), arah: new V(...e.arah).normalize() })), warna, normal, orm };
}

// Satu lengan. Tulang 0 = tangan, tulang 1..RUAS = lengan bawah. `kiri` = cermin dari model kanan.
export class Lengan {
  // Pose lain (genggam botol, telur, jari terbuka) dicampur lewat `bobot`.
  constructor(dasar, kiri = false) {
    const s = this.s = kiri ? -1 : 1, g = dasar.geo, P = g.attributes.position, n = P.count; this.grup = new THREE.Group();
    if (kiri) { const N = g.attributes.normal, I = g.index.array; for (let i = 0; i < n; i++) { P.setX(i, -P.getX(i)); N.setX(i, -N.getX(i)); } for (let i = 0; i < I.length; i += 3) { const t = I[i]; I[i] = I[i + 1]; I[i + 1] = t; } }
    if (kiri) for (const e of dasar.pose) for (let i = 0; i < n * 3; i += 3) { e.P[i] *= -1; e.N[i] *= -1; }
    // ujung lengan bawah dirapatkan ke dalam lengan baju supaya tidak menembus kain saat siku menekuk
    for (const A of [P.array, ...dasar.pose.map((e) => e.P)]) for (let i = 0; i < n * 3; i += 3) { const z = A[i + 2]; if (z < 0.2) continue; const t = (z - 0.188) / 0.26, cx = -s * (0.006 + 0.05 * t), dx = A[i] - cx, dy = A[i + 1], r = Math.hypot(dx, dy), m = THREE.MathUtils.lerp(0.046, 0.03, Math.min(1, t * 2.4)); if (r > m) { A[i] = cx + dx * m / r; A[i + 1] = dy * m / r; } if (z > 0.27) A[i + 2] = 0.27; }
    g.morphAttributes.position = dasar.pose.map((e) => new THREE.BufferAttribute(e.P, 3)); g.morphAttributes.normal = dasar.pose.map((e) => new THREE.BufferAttribute(e.N, 3));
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
      const a = Math.atan2(K.getZ(i), K.getX(i)), t = (0.5 - K.getY(i)) * 0.36, z = 0.188 + t * 0.26, kelim = Math.exp(-(((t - 0.035) / 0.03) ** 2)), r = 0.051 + t * 0.021 + 0.0022 * kelim;
      const lip = (0.0042 * Math.sin(a * 2 + z * 55 + 1.1 * Math.sin(a + z * 20)) + 0.0026 * Math.sin(a * 5 - z * 85 + 0.7) + 0.0015 * Math.sin(a * 9 + z * 40)) * THREE.MathUtils.smoothstep(t, 0.03, 0.2) + 0.002 * Math.sin(a * 3 + 1);
      const rr = t < 0.012 ? r - 0.004 : r + lip; K.setXYZ(i, Math.cos(a) * rr * 1.04 - s * (0.006 + 0.05 * t), Math.sin(a) * rr, z); W.setXY(i, W.getX(i) * 6, t * 5);
    }
    kain.computeVertexNormals(); const l = new THREE.Mesh(kain, bahanKain()); l.castShadow = l.receiveShadow = true; this.tulang[RUAS].add(l);
    // lengan atas: kain dari siku ke bahu, terlihat saat tangan menjangkau jauh
    const at = new THREE.CylinderGeometry(0.074, 0.056, 1, 48, 30, true).rotateX(Math.PI / 2).translate(0, 0, 0.5), A = at.attributes.position; for (let i = 0; i < A.count; i++) { const a = Math.atan2(A.getY(i), A.getX(i)), z = A.getZ(i), k = 1 + 0.05 * Math.sin(a * 2 + z * 19 + Math.sin(a + z * 7)) + 0.035 * Math.sin(a * 5 - z * 31) + 0.015 * Math.sin(a * 9 + z * 17); A.setX(i, A.getX(i) * k); A.setY(i, A.getY(i) * k); }
    at.computeVertexNormals(); this.atas = new THREE.Mesh(at, bahanKain()); this.atas.castShadow = this.atas.receiveShadow = true; this.atas.frustumCulled = false; this.sendi = new THREE.Mesh(new THREE.SphereGeometry(0.0565, 36, 24), bahanKain()); this.sendi.castShadow = this.sendi.receiveShadow = true; this.grup.add(this.atas, this.sendi);
    // kerangka genggaman tiap pose di ruang tangan: a (menuju kelingking), y (punggung tangan), c (menuju siku)
    const rangka = (e) => { const a = e.arah.clone(), t = e.titik.clone(); a.x *= s; t.x *= s; const y = new V(0, 1, 0).addScaledVector(a, -a.y).normalize(); return { t, q: new Q4().setFromRotationMatrix(new THREE.Matrix4().makeBasis(a, y, new V().crossVectors(a, y)).invert()) }; };
    this.rangka = [rangka(dasar), ...dasar.pose.map(rangka)]; this.nama = ['dasar', ...dasar.pose.map((e) => e.nama)]; this.bobot = this.nama.map((_, i) => (i ? 0 : 1)); this.titik = new V(); this.balik = new Q4(); m.morphTargetInfluences = dasar.pose.map(() => 0); this.maks = 0.75;
    Object.assign(this, { _b: new V(), _f: new V(), _y: new V(), _c: new V(), _z: new V(0, 0, 1), _v: new V(), _q: new THREE.Quaternion(), _p: new THREE.Quaternion(), _m: new THREE.Matrix4() });
  }
  // Ubah genggaman pelan-pelan menuju satu pose
  pose(nama, laju) { const k = Math.max(0, this.nama.indexOf(nama)), B = this.bobot; let j = 0; for (let i = 0; i < B.length; i++) { B[i] += ((i === k ? 1 : 0) - B[i]) * laju; j += B[i]; } for (let i = 0; i < B.length; i++) { B[i] /= j; if (i) this.kulit.morphTargetInfluences[i - 1] = B[i]; } }

  // Genggam gagang di `pusat`; `arah` menuju ujung ibu jari; lengan bawah menuju `siku`.
  // Punggung tangan mengikuti letak siku terhadap gagang, dengan acuan menghadap ke atas
  // supaya tidak terbalik ketika lengan hampir segaris dengan gagang.
  // `acuan` = arah punggung tangan yang diinginkan, `kuatAcuan` = seberapa memaksa.
  atur(pusat, arah, siku, bahu, acuan, kuatAcuan = 1.8) {
    const b = this._b.copy(arah).negate().normalize(), f = this._f.subVectors(siku, pusat).normalize(), y = this._y.crossVectors(f, b).multiplyScalar(this.s), m = this.kulit, h = acuan ? this._c.copy(acuan) : this._c.set(0.25 * this.s, 1, 0.3);
    this.titik.set(0, 0, 0); this.balik.set(0, 0, 0, 0); this.rangka.forEach((e, i) => { const w = this.bobot[i], d = this.balik.dot(e.q) < 0 ? -w : w; this.titik.addScaledVector(e.t, w); this.balik.x += e.q.x * d; this.balik.y += e.q.y * d; this.balik.z += e.q.z * d; this.balik.w += e.q.w * d; }); this.balik.normalize();
    y.addScaledVector(h.addScaledVector(b, -h.dot(b)), kuatAcuan).normalize();
    m.quaternion.setFromRotationMatrix(this._m.makeBasis(b, y, this._c.crossVectors(b, y))).multiply(this.balik);
    m.position.copy(this.titik).applyQuaternion(m.quaternion).negate().add(pusat);
    // tekuk pergelangan menuju siku, dibatasi seperti sendi asli
    const inv = this._q.copy(m.quaternion).invert(), lokal = this._v.copy(siku).sub(m.position).applyQuaternion(inv).normalize(); this.tekuk = Math.acos(THREE.MathUtils.clamp(lokal.z, -1, 1));
    const q = this._p.setFromUnitVectors(this._z.set(0, 0, 1), lokal); if (this.tekuk > this.maks) q.slerp(this._idn ??= new THREE.Quaternion(), 1 - this.maks / this.tekuk);
    // puntiran: siku tetap menghadap wajar, sisanya disebar sepanjang lengan
    const atas = this._c.set(0, 1, 0).applyQuaternion(inv).applyQuaternion(this._pi ??= new THREE.Quaternion()), pq = (this._r ??= new THREE.Quaternion()).copy(q).invert(); atas.applyQuaternion(pq);
    const puntir = THREE.MathUtils.clamp(Math.atan2(-atas.x, atas.y), -1.1, 1.1) * 0.75;
    for (let k = 0; k < RUAS; k++) this.tulang[k + 1].quaternion.setFromAxisAngle(this._z.set(0, 0, 1), puntir * k / (RUAS - 1)).premultiply(q);
    this.puntir = puntir;
    if (bahu) { const e = this._v.set(-this.s * 0.021, 0, 0.266).applyQuaternion(this.tulang[RUAS].quaternion).applyQuaternion(m.quaternion).add(m.position), d = this._c.subVectors(bahu, e), l = d.length(); this.atas.position.copy(e); this.sendi.position.copy(e); this.atas.quaternion.setFromUnitVectors(this._z.set(0, 0, 1), d.normalize()); this.atas.scale.set(1, 1, Math.max(0.02, l)); }
  }
}
