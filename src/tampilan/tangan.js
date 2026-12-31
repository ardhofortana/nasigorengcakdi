// Tangan dan lengan penjual.
// Bentuk dari model anatomi MakeHuman (CC0), dipose menggenggam gagang dan dilukis
// kulitnya di Blender/numpy (lihat alat/tangan). Di sini dipasang dan digerakkan: satu mesh
// dari ujung jari sampai lengan atas, dengan siku berupa engsel dan pergelangan yang dibatasi.
import * as THREE from 'three';
import { bahanKulit, bahanKain } from './bahan.js';

const V = THREE.Vector3, Q4 = THREE.Quaternion, D = 180 / Math.PI, jepit = THREE.MathUtils.clamp;
// Ukuran asli model: lengan bawah 24,6 cm dibagi 5 ruas supaya puntiran menyebar, lengan atas 30 cm.
// Panjang tulang TIDAK PERNAH berubah; kalau sasaran terlalu jauh, bahunya yang ikut maju.
export const SIKU = 0.246, ATAS = 0.3; const RUAS = 5, L2 = SIKU, L1 = ATAS, REGANG = 0.972 * (L1 + L2), LIPAT = 0.2;
const REBAH = Math.atan2(0.722, 0.689); // tekukan siku pada posisi istirahat model
const buka = (b64, Tipe) => new Tipe(Uint8Array.from(atob(b64), (c) => c.charCodeAt(0)).buffer);

export async function muatTangan(nama, detail) {
  const L = new THREE.TextureLoader(), u = detail === 'ringan' ? 1024 : 2048;
  const tekstur = async (k, ukuran, warna) => { const t = await L.loadAsync(`./assets/kulit_${nama}_${k}_${ukuran}.webp`); t.anisotropy = 4; if (warna) t.colorSpace = THREE.SRGBColorSpace; return t; };
  const [d, warna, normal, orm] = await Promise.all([fetch(`./assets/tangan_${nama}.json`).then((r) => r.json()), tekstur('warna', u, true), tekstur('normal', u), tekstur('orm', 1024)]);
  const titik = (e) => Float32Array.from(buka(e.pos, Uint16Array), (v, i) => v / 65535 * e.skala + e.lo[i % 3]), sisi = (e) => Float32Array.from(buka(e.nor, Int8Array), (v) => v / 127), P = titik(d), N = sisi(d), U = Float32Array.from(buka(d.uv, Uint16Array), (v) => v / 65535);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.BufferAttribute(U, 2)); g.setIndex(new THREE.BufferAttribute(buka(d.idx, Uint16Array), 1));
  return { geo: g, titik: new V(...d.titik), arah: new V(...d.arah).normalize(), pose: Object.entries(d.pose ?? {}).map(([nama, e]) => ({ nama, P: titik(e), N: sisi(e), titik: new V(...e.titik), arah: new V(...e.arah).normalize() })), warna, normal, orm };
}

// Batas sendi (derajat). Pergelangan: ulnar = menekuk ke arah kelingking, tengadah = punggung tangan
// mendekati lengan. Puntir: 0 = ibu jari di atas, + = telapak ke bawah.
export const SENDI = { ulnar: [-18, 28], tengadah: [-46, 54], puntir: [-72, 84] };
const lewat = (x, [a, b], l) => { const d = x < a ? a - x : x > b ? x - b : 0; return (d / l) ** 2; };

// Satu lengan. Tulang 0 = tangan, 1..RUAS = lengan bawah, RUAS + 1 = lengan atas. `kiri` = cermin dari model kanan.
export class Lengan {
  // Pose lain (genggam botol, telur, jari terbuka) dicampur lewat `bobot`.
  constructor(dasar, kiri = false) {
    const s = this.s = kiri ? -1 : 1, g = dasar.geo, P = g.attributes.position, n = P.count, halus = THREE.MathUtils.smoothstep; this.grup = new THREE.Group();
    if (kiri) { const N = g.attributes.normal, I = g.index.array; for (let i = 0; i < n; i++) { P.setX(i, -P.getX(i)); N.setX(i, -N.getX(i)); } for (let i = 0; i < I.length; i += 3) { const t = I[i]; I[i] = I[i + 1]; I[i + 1] = t; } }
    if (kiri) for (const e of dasar.pose) for (let i = 0; i < n * 3; i += 3) { e.P[i] *= -1; e.N[i] *= -1; }
    g.morphAttributes.position = dasar.pose.map((e) => new THREE.BufferAttribute(e.P, 3)); g.morphAttributes.normal = dasar.pose.map((e) => new THREE.BufferAttribute(e.N, 3));
    // siku dibelah oleh bidang bagi antara lengan bawah dan lengan atas
    const si = new Uint16Array(n * 4), sw = new Float32Array(n * 4), sumbu = new V(-s * 0.722, 0.055, 0.689).normalize(), bagi = sumbu.clone().add(new V(0, 0, 1)).normalize();
    for (let i = 0; i < n; i++) {
      const x = P.getX(i), y = P.getY(i), z = P.getZ(i), w = halus(z, -0.026, 0.03), f = jepit(z / SIKU, 0, 1) * (RUAS - 1), k = Math.min(RUAS - 2, Math.floor(f)), t = f - k, u = halus(x * bagi.x + y * bagi.y + (z - SIKU) * bagi.z, -0.03, 0.032);
      if (u > 0) { si.set([k + 1, k + 2, RUAS + 1, 0], i * 4); sw.set([(1 - t) * (1 - u), t * (1 - u), u, 0], i * 4); } else { si.set([0, 1 + k, 2 + k, 0], i * 4); sw.set([1 - w, w * (1 - t), w * t, 0], i * 4); }
    }
    g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4));
    this.tulang = Array.from({ length: RUAS + 2 }, () => new THREE.Bone());
    const m = this.kulit = new THREE.SkinnedMesh(g, bahanKulit(dasar, kiri)); m.add(...this.tulang); m.bind(new THREE.Skeleton(this.tulang, this.tulang.map(() => new THREE.Matrix4())));
    m.castShadow = m.receiveShadow = true; m.frustumCulled = false; this.grup.add(m);
    // lengan kaus pendek: menempel di lengan atas, kelimnya sekitar 9 cm di atas siku, ujungnya membulat di bahu
    const nA = 60, nT = 44, kain = new THREE.CylinderGeometry(1, 1, 1, nA, nT, true), K = kain.attributes.position, W = kain.attributes.uv, ey = new V(0, 1, 0).addScaledVector(sumbu, -sumbu.y).normalize(), ex = new V().crossVectors(ey, sumbu), p = new V();
    for (let i = 0; i < K.count; i++) {
      const a = Math.atan2(K.getZ(i), K.getX(i)), v = 0.5 - K.getY(i), t = v < 0.06 ? 0.098 - 0.006 * Math.sin(v / 0.06 * Math.PI) - (v < 0.03 ? -0.02 * (1 - v / 0.03) : 0) : 0.098 + (v - 0.06) / 0.94 * 0.27, d = t - 0.092;
      const dalam = v < 0.03 ? 0.0035 : 0, kelim = 0.0016 * Math.exp(-(((d - 0.018) / 0.006) ** 2)), tutup = t > 0.3 ? Math.sqrt(Math.max(0, 1 - ((t - 0.3) / 0.068) ** 2)) : 1, dl = halus(d, 0.012, 0.09);
      const lip = (0.0042 * Math.sin(a * 2 + t * 46 + 1.1 * Math.sin(a + t * 22)) + 0.0026 * Math.sin(a * 5 - t * 74 + 0.7) + 0.0014 * Math.sin(a * 9 + t * 40)) * (0.25 + dl) + 0.0022 * Math.sin(a * 3 + 1) * (1 - dl);
      const r = (1 + 0.16 * dl) * tutup, ra = (0.0618 - dalam + lip - kelim) * r, rb = (0.0562 - dalam + lip - kelim) * r; p.set(0, 0, SIKU).addScaledVector(sumbu, t).addScaledVector(ex, Math.cos(a) * ra).addScaledVector(ey, Math.sin(a) * rb - 0.003); K.setXYZ(i, p.x, p.y, p.z); W.setXY(i, W.getX(i) * 6, v * 5);
    }
    kain.computeVertexNormals(); const l = this.kaus = new THREE.Mesh(kain, bahanKain()); l.castShadow = l.receiveShadow = true; l.frustumCulled = false; this.tulang[RUAS + 1].add(l);
    // bahu baju: menyambung ujung lengan kaus ke badan di bawah mata, supaya lengannya tidak tampak terputus
    const bj = new THREE.CylinderGeometry(1, 1, 1, 40, 14, true).rotateX(-Math.PI / 2), J = bj.attributes.position, UJ = bj.attributes.uv; for (let i = 0; i < J.count; i++) { const a = Math.atan2(J.getY(i), J.getX(i)), t = J.getZ(i) + 0.5, r = 0.0685 + 0.045 * t * t + 0.0034 * Math.sin(a * 2 + t * 9) + 0.0022 * Math.sin(a * 5 - t * 13 + 0.7); J.setXYZ(i, Math.cos(a) * r, Math.sin(a) * r * 0.94, t); UJ.setXY(i, UJ.getX(i) * 6, t * 6); }
    bj.computeVertexNormals(); const pd = this.pundak = new THREE.Mesh(bj, l.material); pd.receiveShadow = true; pd.frustumCulled = false; this.grup.add(pd); this.badan = new V();
    // kerangka genggaman tiap pose di ruang tangan: a (menuju kelingking), y (punggung tangan), c (menuju siku)
    const rangka = (e) => { const a = e.arah.clone(), t = e.titik.clone(); a.x *= s; t.x *= s; const y = new V(0, 1, 0).addScaledVector(a, -a.y).normalize(); return { t, q: new Q4().setFromRotationMatrix(new THREE.Matrix4().makeBasis(a, y, new V().crossVectors(a, y)).invert()) }; };
    this.rangka = [rangka(dasar), ...dasar.pose.map(rangka)]; this.nama = ['dasar', ...dasar.pose.map((e) => e.nama)]; this.bobot = this.nama.map((_, i) => (i ? 0 : 1)); this.titik = new V(); this.balik = new Q4(); m.morphTargetInfluences = dasar.pose.map(() => 0);
    Object.assign(this, { b: new V(), y0: null, z0: new V(), psi: 0, B: new THREE.Matrix4(), S: new V(), W: new V(), E: new V(), X: new V(), Y: new V(), Z: new V(), f: new V(), g: new V(), u: new V(), v0: new V(), v1: new V(), h: new V(), P: new V(), Bh: new V(), _a: new V(), _c: new V(), _q: new Q4(), _p: new Q4(), _m: new THREE.Matrix4(), sendi: {} });
  }
  // Badan pemain ada tepat di bawah mata; dipanggil setelah kamera dan lengannya selesai diatur
  sambungBadan(kamera) {
    const { S, badan: b, pundak: p, _a: a, _c: c } = this; kamera.getWorldDirection(a).setY(0).normalize(); c.set(-a.z, 0, a.x); b.copy(kamera.position).addScaledVector(c, this.s * 0.21).addScaledVector(a, -0.03); b.y -= 0.42;
    p.position.copy(S); p.quaternion.setFromUnitVectors(c.set(0, 0, 1), a.subVectors(b, S).normalize()); p.scale.set(1, 1, b.distanceTo(S));
  }
  // Ubah genggaman pelan-pelan menuju satu pose
  pose(nama, laju) { const k = Math.max(0, this.nama.indexOf(nama)), B = this.bobot; let j = 0; for (let i = 0; i < B.length; i++) { B[i] += ((i === k ? 1 : 0) - B[i]) * laju; j += B[i]; } for (let i = 0; i < B.length; i++) { B[i] /= j; if (i) this.kulit.morphTargetInfluences[i - 1] = B[i]; } }

  // Susun lengan untuk satu pilihan: `phi` = putaran tangan mengelilingi gagang, `psi` = ayunan siku
  // mengelilingi garis bahu-pergelangan. Hasilnya seberapa tidak nyaman posisi itu.
  nilai(phi, psi) {
    const { b, y0, z0, B, S, W, E, X, Y, Z, f, g, u, v0, v1, h, s, _a: a, _c: c, titik: t } = this, e = B.elements, cp = Math.cos(phi), sp = Math.sin(phi);
    a.copy(y0).multiplyScalar(cp).addScaledVector(z0, sp); c.crossVectors(b, a);
    // sumbu tangan di dunia: kolom matriks (b a c) dikali rangka genggaman
    X.copy(b).multiplyScalar(e[0]).addScaledVector(a, e[1]).addScaledVector(c, e[2]); Y.copy(b).multiplyScalar(e[4]).addScaledVector(a, e[5]).addScaledVector(c, e[6]); Z.copy(b).multiplyScalar(e[8]).addScaledVector(a, e[9]).addScaledVector(c, e[10]);
    W.copy(this.P).addScaledVector(X, -t.x).addScaledVector(Y, -t.y).addScaledVector(Z, -t.z);
    u.subVectors(W, this.Bh); let d = u.length(); u.divideScalar(d); const geser = d > REGANG ? d - REGANG : d < LIPAT ? d - LIPAT : 0; S.copy(this.Bh).addScaledVector(u, geser); d -= geser;
    const l = (L1 * L1 - L2 * L2 + d * d) / (2 * d), r = Math.sqrt(Math.max(1e-6, L1 * L1 - l * l));
    v0.set(s * this.lebar, -1, 0.2); v0.addScaledVector(u, -v0.dot(u)).normalize(); v1.crossVectors(u, v0); g.copy(v0).multiplyScalar(Math.cos(psi)).addScaledVector(v1, Math.sin(psi) * s); E.copy(S).addScaledVector(u, l).addScaledVector(g, r); f.subVectors(E, W).divideScalar(L2);
    const lx = f.dot(X) * s, ly = f.dot(Y), lz = f.dot(Z), ulnar = Math.atan2(lx, lz) * D, tengadah = Math.atan2(ly, Math.hypot(lx, lz)) * D;
    const puntir = this.puntiran(), o = this.sendi;
    o.ulnar = ulnar; o.tengadah = tengadah; o.puntir = puntir; o.geser = geser; o.siku = Math.acos(jepit((L1 * L1 + L2 * L2 - d * d) / (2 * L1 * L2), -1, 1)) * D;
    // lengan bawah lewat di atas tepi depan meja, tidak menembusnya
    let tepi = 0; if (E.z > 0.38 && W.z < 0.41) { const q = jepit((0.41 - W.z) / (E.z - W.z), 0, 1), x = W.x + (E.x - W.x) * q; if (x > 0.33) tepi = Math.max(0, 0.042 + 0.022 * jepit((0.41 - W.z) / 0.1, 0, 1) - (W.y + (E.y - W.y) * q)) / 0.009; }
    // pergelangan tidak tenggelam di meja, dan lengan bawah tidak menembus tiang kiri depan rak
    const dasar = W.x > 0.33 && W.z < 0.41 && W.z > -0.4 ? Math.max(0, 0.042 - W.y) / 0.012 : 0; let tiang = 0; if (E.z > 0.02 && W.z < 0.04) { const q = jepit((0.03 - W.z) / (E.z - W.z), 0, 1); tiang = Math.max(0, 0.064 - Math.abs(W.x + (E.x - W.x) * q - 0.765)) / 0.009; }
    // sikunya juga tidak di atas bibir wajan, tempat sutil bersandar
    const wj = W.x < 0.33 ? 0 : Math.max(0, 0.4 - Math.hypot(E.x, E.z + 0.02)) / 0.05 * jepit((0.22 - E.y) / 0.1, 0, 1);
    return tepi * tepi + dasar * dasar + tiang * tiang + wj * wj + ((ulnar - 6) / 13) ** 2 + lewat(ulnar, SENDI.ulnar, 3) + ((tengadah - 12) / 27) ** 2 + lewat(tengadah, SENDI.tengadah, 4) + ((puntir - 35) / 58) ** 2 + lewat(puntir, SENDI.puntir, 5) + (psi / 0.95) ** 2 + (Math.max(0, 0.03 + (0.11 + 0.06 * jepit((E.x - 0.36) / 0.1, 0, 1)) * jepit((0.46 - E.z) / 0.16, 0, 1) - E.y) / 0.035) ** 2 + (Math.max(0, E.y - this.Bh.y + 0.05) / 0.03) ** 2 + (geser / 0.12) ** 2 + this.kuat * (1 - Y.dot(h));
  }

  // puntiran lengan bawah: arah ibu jari dibanding bidang engsel siku
  puntiran() { const { X, Z, S, E, f, g, _a: a, _c: c, s } = this, lz = f.dot(Z); a.copy(X).addScaledVector(c.copy(Z).add(f), -X.dot(f) / Math.max(0.02, 1 + lz)); g.subVectors(S, E); g.addScaledVector(f, -g.dot(f)).normalize().multiplyScalar(-s); this.putar = Math.atan2(c.crossVectors(g, a).dot(f), g.dot(a)); return this.putar * D * s; }
  // Tangan yang sedang berpindah tanpa memegang apa-apa tidak harus mengikuti arah gagang mana pun: pergelangannya diluruskan sampai batas nyaman.
  // Lengannya tetap; hanya tangannya yang berputar di pergelangan. `k` = seberapa kuat (0..1)
  luruskan(k) {
    const { X, Y, Z, f, s, sendi: o } = this, u = o.ulnar, t = o.tengadah, u1 = u + (jepit(u, -14, 26) - u) * k, t1 = t + (jepit(t, -40, 48) - t) * k, p1 = o.puntir + (jepit(o.puntir, -68, 84) - o.puntir) * k; if (Math.abs(u - u1) + Math.abs(t - t1) + Math.abs(p1 - o.puntir) < 0.01) return;
    const a = this._a.set(f.dot(X), f.dot(Y), f.dot(Z)), c = this._c.set(Math.sin(u1 / D) * Math.cos(t1 / D) * s, Math.sin(t1 / D), Math.cos(u1 / D) * Math.cos(t1 / D)); this._p.setFromUnitVectors(c, a); this._m.makeBasis(X, Y, Z); this._q.setFromRotationMatrix(this._m).multiply(this._p); X.set(1, 0, 0).applyQuaternion(this._q); Y.set(0, 1, 0).applyQuaternion(this._q); Z.set(0, 0, 1).applyQuaternion(this._q); o.ulnar = u1; o.tengadah = t1; const lebih = (p1 - this.puntiran()) / D * s; if (Math.abs(p1 - this.putar * D * s) < 25) { this._p.setFromAxisAngle(f, lebih); X.applyQuaternion(this._p); Y.applyQuaternion(this._p); Z.applyQuaternion(this._p); } o.puntir = this.puntiran();
  }

  // Genggam gagang di `pusat`; `arah` menuju ujung ibu jari; lengan menggantung dari `bahu`.
  // `acuan` = arah punggung tangan yang disukai, `kuat` = seberapa penting, `lebar` = siku melebar ke samping.
  atur(pusat, arah, bahu, acuan, kuat = 0.8, lebar = 0.45, dt = 1 / 60, kosong = 0) {
    const b = this.b.copy(arah).negate().normalize(), m = this.kulit; this.P.copy(pusat); this.Bh.copy(bahu); this.kuat = kuat; this.lebar = lebar; if (acuan) this.h.copy(acuan).normalize(); else this.h.set(0.1 * this.s, 1, 0.2).normalize();
    this.titik.set(0, 0, 0); this.balik.set(0, 0, 0, 0); this.rangka.forEach((e, i) => { const w = this.bobot[i], d = this.balik.dot(e.q) < 0 ? -w : w; this.titik.addScaledVector(e.t, w); this.balik.x += e.q.x * d; this.balik.y += e.q.y * d; this.balik.z += e.q.z * d; this.balik.w += e.q.w * d; }); this.balik.normalize(); this.B.makeRotationFromQuaternion(this.balik);
    const awal = !this.y0; if (awal) this.y0 = this.h.clone(); this.y0.addScaledVector(b, -this.y0.dot(b)); if (this.y0.lengthSq() < 1e-4) this.y0.set(0.3, 0.2, 1).addScaledVector(b, -b.dot(this._a.set(0.3, 0.2, 1))); this.y0.normalize(); this.z0.crossVectors(b, this.y0);
    // cari posisi ternyaman, mulai dari posisi sebelumnya; perubahannya dibatasi tiap frame supaya siku tidak meloncat
    const bebas = awal || this.lompat, m1 = bebas ? 9 : 9 * dt, m2 = bebas ? 9 : 5 * dt, psi0 = this.psi; let phi = 0, psi = psi0, n = Infinity; if (bebas) { this.lompat = false; for (let i = 0; i < 36; i++) for (let j = -5; j <= 5; j++) { const v = this.nilai(i / 36 * 6.2832, j * 0.24); if (v < n) { n = v; phi = i / 36 * 6.2832; psi = j * 0.24; } } } else n = this.nilai(phi, psi);
    for (let k = 0.16; k > 0.003; k *= 0.5) for (let i = 0; i < 6; i++) { let maju = false; for (const [x, y] of ARAH8) { if (!bebas && (Math.abs(phi + x * k) > m1 || Math.abs(psi + y * k - psi0) > m2)) continue; const v = this.nilai(phi + x * k, psi + y * k); if (v < n - 1e-6) { n = v; phi += x * k; psi += y * k; maju = true; break; } } if (!maju) break; }
    // terjebak di posisi canggung (misalnya setelah melepas botol)? cari yang lebih nyaman, lalu putar ke sana sedikit demi sedikit
    if (!bebas && n > 3) { let q = n - 1.5, a = 0, c = 0; for (let i = -9; i < 9; i++) for (let j = -2; j <= 2; j++) { const v = this.nilai(i / 9 * Math.PI, psi0 + j * 0.45); if (v < q) { q = v; a = i / 9 * Math.PI; c = j * 0.45; } } if (q < n - 1.5) { phi = jepit(a, -m1, m1); psi = psi0 + jepit(c, -m2, m2); } }
    this.beban = this.nilai(phi, psi); this.psi = psi; if (kosong > 0) this.luruskan(kosong); const { X, Y, Z, W, f } = this; m.quaternion.setFromRotationMatrix(this._m.makeBasis(X, Y, Z)); m.position.copy(W); this.y0.multiplyScalar(Math.cos(phi)).addScaledVector(this.z0, Math.sin(phi)).normalize();
    // tulang di ruang tangan: ayun pergelangan, sebar puntiran, lalu engsel siku
    const lokal = this._a.set(f.dot(X), f.dot(Y), f.dot(Z)), ayun = this._q.setFromUnitVectors(this._c.set(0, 0, 1), lokal); this.tekuk = Math.acos(jepit(lokal.z, -1, 1)); this.puntir = this.putar;
    for (let k = 0; k < RUAS; k++) this.tulang[k + 1].quaternion.setFromAxisAngle(this._c.set(0, 0, 1), -this.putar * k / (RUAS - 1)).premultiply(ayun);
    const T = this.tulang[RUAS + 1]; T.quaternion.copy(this.tulang[RUAS].quaternion).multiply(this._p.setFromAxisAngle(this._c.set(0, 1, 0), -this.s * (Math.PI - this.sendi.siku / D - REBAH))); T.position.copy(lokal).multiplyScalar(L2).sub(this._c.set(0, 0, L2).applyQuaternion(T.quaternion));
  }
}
const ARAH8 = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]];
