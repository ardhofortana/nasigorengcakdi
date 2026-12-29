// Kresek bening bergagang: tumpukan rapi di atas kertas minyak, selembar yang ditarik, terbuka berdiri di meja, gagang disatukan, lalu diikat.
// Satu kisi melingkar untuk semua bentuknya. Bentuk tetapnya dihitung sekali saat memuat; saat bergerak tinggal dicampur, jadi ringan di HP.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { LETAK, RAK } from './letak.js';
import { SOROT } from './pendar.js';

const V = THREE.Vector3, jepit = THREE.MathUtils.clamp, ss = THREE.MathUtils.smoothstep, campur = THREE.MathUtils.lerp, lunak = (t) => { t = jepit(t, 0, 1); return t * t * (3 - 2 * t); };
export const MUAT = 4; // bungkus untuk satu kresek
// ukuran lembar (m): lebar, lipatan samping, badan, gagang; SET = setengah keliling. A, B = setengah alas saat berdiri
const W = 0.24, GS = 0.17, HB = 0.285, HT = 0.125, L = HB + HT, SET = W + GS, A = 0.127, B = 0.082, ISI = 0.15;
export const GENGGAM = new V(0, 0.3, 0), SIMPUL = new V(0.012, 0.287, 0.01), GAGANG = [new V(-0.135, 0.305, 0.02), new V(0.17, 0.262, 0.03)];
// letak bungkusan di dalam kresek [x, z, putaran]: baris belakang dulu
export const SELA = [[-0.0615, -0.037, 0.06], [0.0615, -0.039, -0.07], [-0.061, 0.037, 0.09], [0.0625, 0.036, -0.05]];
// saat gagangnya disatukan, isinya merapat ke tengah dan plastiknya ikut menyempit: menurut jumlah bungkusan [skala x, skala z, letak]
export const RAPAT = { 1: [0.66, 0.76, [[0, 0, 0.04]]], 2: [1, 0.72, [[-0.0615, 0, 0.05], [0.0615, 0, -0.06]]], 3: [1, 1, [SELA[0], SELA[1], [0.002, 0.037, 0.03]]], 4: [1, 1, SELA] };

const hs = (i, j) => { const q = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return q - Math.floor(q); };
const bising = (x, y) => { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j; return f + g < 1 ? hs(i, j) * (1 - f - g) + hs(i + 1, j) * f + hs(i, j + 1) * g : hs(i + 1, j + 1) * (f + g - 1) + hs(i + 1, j) * (1 - g) + hs(i, j + 1) * (1 - f); };
const lembut = (x, y) => { const i = Math.floor(x), j = Math.floor(y), f = lunak(x - i), g = lunak(y - j); return (hs(i, j) * (1 - f) + hs(i + 1, j) * f) * (1 - g) + (hs(i, j + 1) * (1 - f) + hs(i + 1, j + 1) * f) * g; };
const remas = (u, h, k = 0) => 0.0052 * (bising(u * 19 + h * 8 + k, h * 21 - u * 7 + k) - 0.5) + 0.0026 * (bising(u * 47 - h * 18 + k, h * 52 + u * 11) - 0.5) + 0.0028 * (0.4 - Math.abs(2 * lembut(u * 13 + h * 6 + k, h * 9 - k) - 1));

// ---------- plastik: kilap dan tepinya padat, sisanya tembus pandang; kerut halusnya dihitung di shader
const KUSUT = `varying vec2 vLb; float hs2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);} float nl(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hs2(i),hs2(i+vec2(1,0)),f.x),mix(hs2(i+vec2(0,1)),hs2(i+vec2(1,1)),f.x),f.y);} float pg(vec2 p){return abs(2.*nl(p)-1.);}
float kusut(vec2 p){vec2 w=p+.018*vec2(nl(p*31.),nl(p*27.+9.));return .0030*pg(w*vec2(26.,17.)+3.)+.0017*pg(w*vec2(47.,58.)+11.)+.0007*pg(w*vec2(120.,96.));}`;
const beriKusut = (s, k) => {
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 lb; varying vec2 vLb;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvLb = lb;');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${KUSUT}`).replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n{ float t0 = ${k.toFixed(2)} * kusut(vLb); vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition), a1 = cross(sy, normal), a2 = cross(normal, sx); float dt = dot(sx, a1) * faceDirection; normal = normalize(abs(dt) * normal - sign(dt) * (dFdx(t0) * a1 + dFdy(t0) * a2)); }`).replace('#include <clearcoat_normal_fragment_maps>', '#include <clearcoat_normal_fragment_maps>\nclearcoatNormal = normal;');
};
const plastik = (sisi, dasar) => {
  const m = new THREE.MeshPhysicalMaterial({ color: 0xf6f8fc, roughness: 0.24, metalness: 0, specularIntensity: 1, clearcoat: 0.35, clearcoatRoughness: 0.18, transparent: true, depthWrite: false, side: sisi, emissive: 0xc9c3ba, emissiveIntensity: 0 }); m.userData.dasar = { value: dasar }; m.userData.asli = dasar;
  m.onBeforeCompile = (s) => { s.uniforms.uDasar = m.userData.dasar; beriKusut(s, 1); s.fragmentShader = s.fragmentShader.replace('#include <common>', 'uniform float uDasar;\n#include <common>').replace('#include <opaque_fragment>', 'float kil = dot(outgoingLight, vec3(.3, .5, .2)), mir = pow(1. - abs(dot(normalize(normal), normalize(vViewPosition))), 1.7); diffuseColor.a = clamp(uDasar + .5 * mir + .6 * smoothstep(.42, 1.5, kil), 0., .94); outgoingLight = min(outgoingLight, vec3(1.5));\n#include <opaque_fragment>'); };
  m.customProgramCacheKey = () => 'kresek'; return m;
};

// ---------- bentuk. e = letak di sekeliling kresek (0 = tengah depan, ke kanan), h = tinggi di lembar
const rim = (px) => HB + 0.03 * Math.exp(-((px / 0.026) ** 2)) + 0.004 * Math.cos(px * 40) + HT * lunak((Math.abs(px) - 0.061) / 0.011);
const lilit = (e) => { const p = SET * 2; return ((e % p) + p) % p; };
const pxDari = (e) => { const x = lilit(e), d = x > SET ? SET * 2 - x : x; return d < W / 2 ? d : d < W / 2 + GS ? W / 2 : SET - d; };
const q = {}, c = new V(), d = new V();
const kotak = (e, a, b, r) => { const x = lilit(e), kiri = x > SET, t = kiri ? SET * 2 - x : x, lurus = a - r, bus = r * Math.PI / 2, tegak = 2 * (b - r); let s = t / SET * (2 * lurus + 2 * bus + tegak), X, Z, nx, nz; if (s < lurus) { X = s; Z = b; nx = 0; nz = 1; } else if ((s -= lurus) < bus) { const f = s / r; nx = Math.sin(f); nz = Math.cos(f); X = lurus + r * nx; Z = b - r + r * nz; } else if ((s -= bus) < tegak) { X = a; Z = b - r - s; nx = 1; nz = 0; } else if ((s -= tegak) < bus) { const f = s / r; nx = Math.cos(f); nz = -Math.sin(f); X = lurus + r * nx; Z = -b + r + r * nz; } else { s -= bus; X = lurus - s; Z = -b; nx = 0; nz = -1; } q.x = kiri ? -X : X; q.z = Z; q.nx = kiri ? -nx : nx; q.nz = nz; };
const badan = (e, h, kusut, o) => { const t = jepit(h / B, 0, 1), y = Math.max(0, h - B), w = jepit(y / 0.2, 0, 1), kr = kusut * remas(lilit(e), h), lebar = 1 + 0.03 * Math.sin(w * 3.1) - 0.02 * w, alas = h < B; kotak(e, A * lebar, B * (lebar + 0.05 * w * Math.sin(e * 9)), 0.045); const m = (alas ? 0.35 * t : 1) * (1 + 0.6 * w); o.set(q.x * (alas ? campur(0.86, 1, t) : 1) + q.nx * kr * m, alas ? 0.0015 + 0.04 * Math.max(0, t - 0.75) * (t - 0.75) + Math.abs(kr) * 0.4 : y + 0.003, q.z * (alas ? t : 1) + q.nz * kr * m); return o; };
const KURVA = GAGANG.map((k, i) => { const s = i ? 1 : -1, y0 = HB - B, u = new THREE.CatmullRomCurve3([new V(s * A, y0 - 0.05, 0), new V(s * A * 1.03, y0, 0), new V(campur(s * A, k.x, 0.55), Math.max(y0 + 0.035, campur(y0, k.y, 0.62)), k.z * 0.4), k.clone()]); return Array.from({ length: 65 }, (_, j) => u.getPoint(j / 64)); });
const samping = (e) => { const x = lilit(e), i = x > SET ? 0 : 1; return [i, x - (i ? SET / 2 : SET * 1.5)]; }; // [sisi, jarak dari tengah sisi]
// berdiri terbuka: gagang kiri dipegang ke atas, gagang kanan terkulai keluar
const terbuka = (e, h, o) => {
  const [i, dx] = samping(e), z = i ? -dx : dx, mulai = HB - 0.06, t = (h - mulai) / (L - mulai); badan(e, Math.min(h, HB), 1.7, o); if (t <= 0) return o; const m = lunak(t * 1.25) * (1 - ss(Math.abs(dx), 0.11, 0.2));
  const f = campur(0.12, 1, t) * 64, j = Math.min(63, Math.floor(f)); c.lerpVectors(KURVA[i][j], KURVA[i][j + 1], f - j); const w = campur(1, 0.2, lunak(t * 1.15)), kr = 1.7 * remas(lilit(e), h), lip = 0.008 * Math.sin(z * 105) * lunak(t * 1.6) * (1 - 0.65 * t); c.z += z * w * 0.9; c.x += (i ? 1 : -1) * (lip + kr * 0.6); c.y += 0.3 * kr - 0.02 * Math.abs(z / 0.144) * (1 - t); o.lerp(c, m); if (h > HB && m < 1) o.y += (h - HB) * (1 - m); return o;
};
// gagang disatukan di atas; `ikat` = ujungnya disimpul dan terkulai ke samping
const kumpul = (ikat) => (e, h, o) => {
  const hc = B + ISI * 0.93, [i, dx] = samping(e), z = i ? -dx : dx, G = ikat ? SIMPUL : GENGGAM; badan(e, Math.min(h, hc), 1.3, o); if (h <= hc) return o; const ff = (h - hc) / (L - 0.035 - hc), t = Math.min(1, ff), lk = 4 * t * (1 - t), l = lilit(e), n = Math.sin(l * Math.PI * 23 / SET + 0.7 * Math.sin(l * 31)) * 0.6 + Math.sin(l * Math.PI * 41 / SET + 1) * 0.4;
  d.copy(G); d.x += (i ? 1 : -1) * 0.004 + 0.004 * Math.sin(l * 70); d.z += z * 0.055 + 0.003 * n;
  if (ff > 1) { const g = (ff - 1) * 0.2; if (ikat) { d.y += g * (0.55 + 0.25 * n) - 14 * g * g; d.x += (i ? 1 : -1) * g * 1.75; d.z += z * g * 9; } else { d.y += g * 1.05 + 0.1 * g * n; d.x += (i ? 1 : -1) * g * 0.9 + 0.01 * g / 0.035 * n; d.z += z * g * 5; } }
  o.lerp(d, t ** 0.92); const j = 0.0085 * n * (0.35 + lk) * (1 - t * 0.75) * Math.min(1, t * 5); o.x += q.nx * j; o.z += q.nz * j; o.y -= 0.007 * lk; return o;
};
// lembar pipih: lipatan samping masuk ke dalam di antara dua lapis -> [x, lapis -1..1]
const pipih = (e, o) => { const x = lilit(e), kiri = x > SET, t = kiri ? SET * 2 - x : x, s = kiri ? -1 : 1; if (t < W / 2) { o[0] = s * t; o[1] = 1; } else if (t < W / 2 + GS) { const g = (t - W / 2) / GS; o[0] = s * (W / 2 - 0.05 * (1 - Math.abs(2 * g - 1))); o[1] = 1 - 2 * g; } else { o[0] = s * (SET - t); o[1] = -1; } return o; };
const PG = 0.02; // jari memegang 2 cm di bawah ujung gagang
const sempit = (t) => campur(0.07, 0.86, ss(t, 0, 0.23));
const _p = [0, 0], gantung = (e, h, o) => { const [x, y] = pipih(e, _p), t = L - PG - h, k = ss(t, 0, 0.23), a = x * sempit(t), z = 0.013 * Math.sin(x * 62 + 1) * (0.35 + 0.65 * k) * (1 - 0.4 * k) + 0.9 * remas(x, h, 3) + y * (0.0012 + 0.007 * k * ss(t, 0.05, 0.3)); return o.set(a * 0.98 + z * 0.2, t < 0 ? -t : -t * (1 - 0.05 * Math.abs(x / 0.12) * (1 - k)), z * 0.98 - a * 0.2); };

const TX = LETAK.minyakan[0] - 0.004, TZ = -0.337, SK = 0.92; // tumpukan: gagangnya menghadap penjual, tidak melewati bibir papan
const nyala = (ringan, k = 1.9) => new THREE.MeshBasicMaterial({ color: new THREE.Color(SOROT).multiplyScalar(ringan ? 1 : k), transparent: true, opacity: 0, depthWrite: false, fog: false });

export class Kresek {
  constructor(ringan, kertas) {
    const nu = this.nu = ringan ? 220 : 340, nv = this.nv = ringan ? 84 : 130, m = nu + 1, n = m * (nv + 1); this.n = n; this.grup = new THREE.Group(); this.kertas = kertas; this.y0 = kertas.puncak - 0.001;
    // kisi: baris bawah rata sampai dekat mulut, sisanya mengikuti lekuk gagang
    const E = this.E = new Float32Array(m), H = this.H = new Float32Array(n), LB = this.LB = new Float32Array(n * 2), X = this.X = new Float32Array(m), Y = this.Y = new Float32Array(m), I = [], Hm = 0.24, vm = 0.6;
    for (let i = 0; i < m; i++) { E[i] = (i / nu - 0.25) * SET * 2; pipih(E[i], _p); X[i] = _p[0]; Y[i] = _p[1]; } for (let j = 0, k = 0; j <= nv; j++) for (let i = 0; i < m; i++, k++) { const v = j / nv, R = rim(pxDari(E[i])); H[k] = v < vm ? v / vm * Hm : Hm + (v - vm) / (1 - vm) * (R - Hm); LB[k * 2] = E[i]; LB[k * 2 + 1] = H[k]; }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * m + i, b = a + 1, f = a + m, g = f + 1; I.push(a, b, f, b, g, f); }
    this.TER = this.bentuk(terbuka); this.KUM = this.bentuk(kumpul(false)); this.IKT = this.bentuk(kumpul(true)); this.GAN = this.bentuk(gantung); this.baris = new Float32Array(nv + 1);
    // kresek yang sedang dipakai
    const g = this.geo = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('lb', new THREE.BufferAttribute(LB, 2)); g.setIndex(I);
    this.bahan = [plastik(THREE.BackSide, 0.2), plastik(THREE.FrontSide, 0.28)]; this.garisB = new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.5, depthWrite: false }); const k = this.kerja = this.rakit(g, 11); this.bibirG = k.userData.bibir.geometry; this.grup.add(k);
    // bibirnya menyala kalau boleh disentuh untuk diikat
    { const P = this.TER.P, a = []; for (let i = 0; i < nu; i += 2) { const o = (nv * m + i) * 3; a.push(new V(P[o], P[o + 1], P[o + 2])); } const t = this.nyalaBibir = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(a, true), nu, 0.0021, 5, true), nyala(ringan)); t.visible = false; t.renderOrder = 14; k.userData.badan.add(t); }
    // kresek jadi: bentuk terikat dengan baris separuhnya, berisi 1 sampai 4 bungkusan
    { const s = 2, r = Math.floor(nv / s), a = (S, e) => { const o = new Float32Array(m * (r + 1) * e); for (let j = 0; j <= r; j++) o.set(S.subarray((j === r ? nv : j * s) * m * e, ((j === r ? nv : j * s) + 1) * m * e), j * m * e); return o; }, f = new THREE.BufferGeometry(), J = []; f.setAttribute('position', new THREE.BufferAttribute(a(this.IKT.P, 3), 3)); f.setAttribute('normal', new THREE.BufferAttribute(a(this.IKT.N, 3), 3)); f.setAttribute('lb', new THREE.BufferAttribute(a(LB, 2), 2)); for (let j = 0; j < r; j++) for (let i = 0; i < nu; i++) { const u = j * m + i; J.push(u, u + 1, u + m, u + 1, u + m + 1, u + m); } f.setIndex(J);
      this.jadi = [0, 1].map((i) => { const e = this.rakit(f, 5 + i * 3); e.userData.simpul.scale.setScalar(1); e.userData.isi = SELA.map(() => { const b = new THREE.Group(), u = new THREE.Mesh(kertas.geoKecil, kertas.bahan), w = new THREE.Mesh(kertas.geoKaret, kertas.jingga); u.castShadow = u.receiveShadow = true; b.add(u, w); e.add(b); return b; }); this.grup.add(e); return e; }); this.bibir(this.jadi[0].userData.bibir.geometry, this.IKT.P); this.jadi[1].userData.bibir.geometry = this.jadi[0].userData.bibir.geometry; }
    this.tumpukan(ringan); this._o = new V();
  }
  // badan (sisi dalam lalu sisi luar), garis bibir, simpul, dan bayangan lembut di meja
  rakit(g, urut) {
    const luar = new THREE.Group(), k = luar.userData.badan = new THREE.Group(); luar.add(k); this.bahan.forEach((b, i) => { const a = new THREE.Mesh(g, b); a.renderOrder = urut + i; a.receiveShadow = true; a.frustumCulled = false; k.add(a); });
    const bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(this.nu * 3), 3).setUsage(THREE.DynamicDrawUsage)); const b = luar.userData.bibir = new THREE.LineLoop(bg, this.garisB); b.renderOrder = urut + 2; b.frustumCulled = false; k.add(b);
    this.geoSimpul ??= (() => { const s = new THREE.IcosahedronGeometry(0.0125, 8), P = s.attributes.position, U = new Float32Array(P.count * 2); for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), w = 1 + 0.32 * Math.sin(Math.atan2(y, x) * 2 + z * 260) + 0.12 * Math.sin(x * 700 + y * 500); P.setXYZ(i, x * w * 1.15, y * w * 0.85, z * w); U[i * 2] = x * 1.5; U[i * 2 + 1] = y * 1.5; } s.computeVertexNormals(); s.setAttribute('lb', new THREE.BufferAttribute(U, 2)); return s; })(); this.bahanSimpul ??= plastik(THREE.FrontSide, 0.5);
    const s = luar.userData.simpul = new THREE.Mesh(this.geoSimpul, this.bahanSimpul); s.position.copy(SIMPUL); s.renderOrder = urut + 2; s.scale.setScalar(0); k.add(s);
    this.bahanBayang ??= new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { k: { value: 1 } }, vertexShader: 'varying vec2 u;void main(){u=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 u;uniform float k;void main(){float d=length(pow(abs(u),vec2(2.4)));gl_FragColor=vec4(.02,.012,.006,.5*k*smoothstep(1.,.25,d));}' });
    const y = luar.userData.bayang = new THREE.Mesh(this.geoBayang ??= new THREE.PlaneGeometry(A * 2.5, B * 2.9).rotateX(-Math.PI / 2), this.bahanBayang.clone()); y.position.y = 0.0012; k.add(y); luar.visible = false; return luar;
  }
  bentuk(f) { const { n, nu, nv, E, H } = this, m = nu + 1, P = new Float32Array(n * 3), o = new V(); for (let j = 0, k = 0; j <= nv; j++) for (let i = 0; i < m; i++, k++) { f(E[i], H[k], o); P[k * 3] = o.x; P[k * 3 + 1] = o.y; P[k * 3 + 2] = o.z; } return { P, N: this.normal(P, new Float32Array(n * 3)) }; }
  normal(P, N) { const { nu, nv } = this, m = nu + 1; for (let j = 0, k = 0; j <= nv; j++) for (let i = 0; i < m; i++, k += 3) { const r = j * m, a = (r + (i < nu ? i + 1 : 1)) * 3, b = (r + (i ? i - 1 : nu - 1)) * 3, e = j < nv ? k + m * 3 : k, f = j ? k - m * 3 : k, ux = P[a] - P[b], uy = P[a + 1] - P[b + 1], uz = P[a + 2] - P[b + 2], vx = P[e] - P[f], vy = P[e + 1] - P[f + 1], vz = P[e + 2] - P[f + 2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx, l = 1 / Math.max(1e-12, Math.hypot(x, y, z)); N[k] = x * l; N[k + 1] = y * l; N[k + 2] = z * l; } return N; }
  bibir(g, P) { const { nu, nv } = this, o = nv * (nu + 1) * 3, a = g.attributes.position; a.array.set(P.subarray(o, o + nu * 3)); a.needsUpdate = true; }
  baru() { const { position: p, normal: n } = this.geo.attributes; p.needsUpdate = n.needsUpdate = true; this.bibir(this.bibirG, p.array); }

  // Campuran dua bentuk tetap. `u` 0..1; `atas` = bagian atas dulu (gagang disatukan) atau bagian bawah dulu (mengembang). `da` = geseran bentuk pertama
  antara(S, T, u, atas, da) {
    const { nu, nv, baris } = this, m = nu + 1, P = this.geo.attributes.position.array, N = this.geo.attributes.normal.array, dx = da?.x ?? 0, dy = da?.y ?? 0, dz = da?.z ?? 0; for (let j = 0; j <= nv; j++) { const v = j / nv; baris[j] = lunak(u * 1.45 - 0.45 * (atas ? 1 - v : v)); }
    for (let j = 0, k = 0; j <= nv; j++) { const w = baris[j], r = 1 - w; for (let i = 0; i < m; i++, k += 3) { P[k] = (S.P[k] + dx) * r + T.P[k] * w; P[k + 1] = (S.P[k + 1] + dy) * r + T.P[k + 1] * w; P[k + 2] = (S.P[k + 2] + dz) * r + T.P[k + 2] * w; N[k] = S.N[k] * r + T.N[k] * w; N[k + 1] = S.N[k + 1] * r + T.N[k + 1] * w; N[k + 2] = S.N[k + 2] * r + T.N[k + 2] * w; } } this.baru();
  }
  // Ditarik dari tumpukan: bagian yang sudah keluar membentang dari jari ke bibir papan, sisanya masih rebah. `jatuh` 0..1 = menggantung bebas, `kuncup` 0..1 = kedua gagang bertemu di jari
  tarik(p, jatuh, kuncup) {
    const { nu, nv, H, X, Y } = this, m = nu + 1, P = this.geo.attributes.position.array, G = this.GAN.P, o = this.kerja.position, ye = this.puncak + 0.002, ze = RAK.depan + 0.006, jy = ye - p.y, jz = ze - p.z, jauh = Math.max(0.004, Math.hypot(jy, jz)), w = lunak(jatuh);
    for (let j = 0, k = 0; j <= nv; j++) for (let i = 0; i < m; i++, k++) {
      const t = L - PG - H[k], a = k * 3, x = X[i], f = t / jauh, rebah = ss(t, 0, Math.max(0.12, jauh)); let y, z; if (t < 0) { y = p.y - t * 0.6; z = p.z - t * 0.8; } else if (f < 1) { y = p.y + jy * f - 0.05 * jauh * 4 * f * (1 - f); z = p.z + jz * f; } else { y = ye; z = ze - (t - jauh); }
      y += Y[i] * 0.0009 + 0.0022 * Math.sin(x * 70 + t * 30) * (1 - rebah * 0.6); const lebar = campur(p.x + x * campur(SK, sempit(t), kuncup), TX + x * SK, rebah * (1 - 0.6 * kuncup * (1 - rebah)));
      P[a] = campur(lebar, p.x + G[a], w) - o.x; P[a + 1] = campur(y, p.y + G[a + 1], w) - o.y; P[a + 2] = campur(z, p.z + G[a + 2], w) - o.z;
    }
    this.normal(P, this.geo.attributes.normal.array); this.baru();
  }
  isikan(j, n) { const [sx, sz, L] = RAPAT[n]; j.userData.badan.scale.set(sx, 1, sz); j.userData.isi.forEach((b, i) => { b.visible = i < n; if (i < n) { const [x, z, ry] = L[i]; b.position.set(x, 0.004, z); b.rotation.set(-0.05, ry, 0, 'YXZ'); } }); }
  // titik genggam di gagang kiri (0) atau kanan (1), di ruang dunia
  gagang(sisi, o) { const k = (Math.round(this.nv * 0.92) * (this.nu + 1) + (sisi ? this.nu / 2 : 0)) * 3, P = this.geo.attributes.position.array; return o.set(P[k], P[k + 1], P[k + 2]).multiply(this.kerja.userData.badan.scale).applyQuaternion(this.kerja.quaternion).add(this.kerja.position); }
  // selembar yang menggantung membelakangi lampu; plastik asli tetap terang karena cahaya menembusnya
  tembus(w) { const [a, b] = this.bahan; a.emissiveIntensity = b.emissiveIntensity = 0.24 * w; a.userData.dasar.value = a.userData.asli + 0.14 * w; b.userData.dasar.value = b.userData.asli + 0.22 * w; }

  // ---------- tumpukan 50 lembar: lembar paling atas berkerut halus, di bawahnya hanya pinggirnya yang tampak
  tumpukan(ringan) {
    const { y0 } = this, GG = [], lembar = (nu, nv, y, k, am, dx, dz) => {
      const g = new THREE.BufferGeometry(), m = nu + 1, P = new Float32Array(m * (nv + 1) * 3), U = new Float32Array(m * (nv + 1) * 2), I = [], kk = 0.0665 / (W / 2), pu = (u) => { const t = (u - 0.5) * 2, a = Math.abs(t); return Math.sign(t) * (W / 2) * (a < 0.45 ? a / 0.45 * (kk - 0.06) : a < 0.65 ? kk - 0.06 + 0.12 * (a - 0.45) / 0.2 : kk + 0.06 + (1 - kk - 0.06) * (a - 0.65) / 0.35); };
      for (let j = 0, n = 0; j <= nv; j++) for (let i = 0; i < m; i++, n++) { const px = pu(i / nu), h = j / nv * rim(px); this.datar(px, h, y, k, am, this._v ??= new V()); P[n * 3] = this._v.x + dx; P[n * 3 + 1] = this._v.y; P[n * 3 + 2] = this._v.z + dz; U[n * 2] = px + 5; U[n * 2 + 1] = h; if (i < nu && j < nv) I.push(n, n + m, n + 1, n + 1, n + m, n + m + 1); } g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('lb', new THREE.BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); GG.push(g);
    }, n = 13;
    for (let i = 0; i < n; i++) { const akhir = i === n - 1; lembar(akhir ? (ringan ? 90 : 150) : 44, akhir ? (ringan ? 80 : 130) : 16, y0 + 0.001 + i * 0.00105, i, akhir ? 0.8 : 0.05, (hs(i, 3) - 0.5) * 0.004, (hs(i, 9) - 0.5) * 0.005); }
    const b = new THREE.MeshPhysicalMaterial({ color: 0xf4f7fc, roughness: 0.3, clearcoat: 0.7, clearcoatRoughness: 0.22, side: THREE.DoubleSide, emissive: 0xd6d2cc, emissiveIntensity: 0.2 }); b.onBeforeCompile = (s) => beriKusut(s, 0.65); b.customProgramCacheKey = () => 'tumpukan kresek'; const t = this.tumpuk = new THREE.Mesh(mergeGeometries(GG), b); t.castShadow = t.receiveShadow = true; this.grup.add(t); this.puncak = y0 + 0.001 + n * 0.00105;
    // garis menyala mengikuti tepi lembar paling atas
    const a = [], y = this.puncak + 0.003, k = 40, ti = (px, h) => a.push(this.datar(px, h, y, 1, 0, new V())); for (let i = 0; i <= k; i++) ti(-W / 2 - 0.002, i / k * rim(W / 2)); for (let i = 1; i < 90; i++) { const px = (i / 90 - 0.5) * W; ti(px, rim(px) + 0.002); } for (let i = k; i >= 0; i--) ti(W / 2 + 0.002, i / k * rim(W / 2)); for (let i = 1; i < 12; i++) ti(W / 2 - W * i / 12, 0);
    const l = this.nyala = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(a, true, 'catmullrom', 0.1), 400, 0.0027, 6, true), nyala(ringan)); l.visible = false; this.grup.add(l); this.kotak = new THREE.Box3(new V(TX - 0.12, y0 - 0.035, TZ), new V(TX + 0.12, y0 + 0.045, RAK.depan + 0.025)); this.pTumpuk = new V(TX, this.puncak + 0.004, TZ + (L - PG) * SK);
  }
  datar(px, h, y, k, am, o) { return o.set(TX + px * SK, y + am * (0.9 * Math.max(0, remas(px, h, k) + 0.003) + 0.0013 * Math.exp(-(((h - 0.21) / 0.007) ** 2)) + 0.0011 * Math.exp(-(((h - 0.115) / 0.007) ** 2))), TZ + h * SK); }
}
