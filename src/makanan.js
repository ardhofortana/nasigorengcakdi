// Bentuk makanan: telur, sawi, kol, dan ayam dari Blender (alat/makanan), butir nasi dibuat di sini.
// Tiap titik membawa `sifat`: x = bayangan sela, y = nomor acak butir, z = penanda khusus (urat daun dll).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const buka = (b64, Tipe) => new Tipe(Uint8Array.from(atob(b64), (c) => c.charCodeAt(0)).buffer);
export const bentuk = {};

export async function muatMakanan() {
  const d = await fetch('./assets/nasi.json').then((r) => r.json());
  for (const [nama, daftar] of Object.entries(d)) bentuk[nama] = daftar.map((e) => {
    const g = new THREE.BufferGeometry(), P = Float32Array.from(buka(e.pos, Int16Array), (v) => v / 32767 * e.skala);
    g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(Float32Array.from(buka(e.nor, Int8Array), (v) => v / 127), 3));
    g.setAttribute('sifat', new THREE.BufferAttribute(Float32Array.from(buka(e.sifat, Uint8Array), (v) => v / 255), 3)); g.setIndex(new THREE.BufferAttribute(buka(e.idx, Uint16Array), 1)); return g;
  });
  buatButir();
}

// Nasi: satu bentuk berisi belasan butir LEPAS di sekitar titik asal, bukan satu gumpalan. Sebarannya lebih lebar
// dari bola fisikanya, jadi butir dari bola yang bersebelahan saling menyelip dan tidak terbaca sebagai bola.
// `pusat` = letak butir, `poros` = arah panjangnya, `dasar` = xyz: arah alas dikali rebahnya, w: renggangnya.
function butirNasi(benih, { jumlah, sisi, ruas, sebar = 0.0088, panjang = 0.0047, tebal = 0.00182 }) {
  let s = benih; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647), V = THREE.Vector3, P = [], N = [], S = [], C = [], A = [], I = [], ada = [], o = new V(), d = new V(), e = new V(), f = new V(), p = new V(), n = new V();
  for (let k = 0; k < jumlah; k++) {
    let jauh = -1; const c = new V(); for (let i = 0; i < 14; i++) { do o.set(r() * 2 - 1, r() * 2 - 1, r() * 2 - 1); while (o.lengthSq() > 1); let q = 9; for (const a of ada) q = Math.min(q, a.distanceTo(o)); if (q > jauh) { jauh = q; c.copy(o); } } ada.push(c);
    const L = panjang * (r() < 0.12 ? 0.55 + 0.2 * r() : 0.86 + 0.3 * r()), T = tebal * (0.9 + 0.24 * r()), bengkok = (r() - 0.5) * 0.36, nomor = r(), a0 = P.length / 3;
    d.set(r() * 2 - 1, r() * 2 - 1, r() * 2 - 1).normalize(); if (c.lengthSq() > 0.05) { o.copy(c).normalize(); d.addScaledVector(o, -0.55 * d.dot(o)).normalize(); }
    e.set(r() - 0.5, r() - 0.5, r() - 0.5).cross(d).normalize(); f.crossVectors(d, e); const dalam = 0.45 + 0.55 * c.length();
    const titik = (x, a) => { const g = Math.sqrt(Math.max(0, 1 - Math.abs(x) ** 2.5)), lereng = Math.abs(x) >= 1 ? 1 : 1.25 * Math.sign(x) * Math.abs(x) ** 1.5 / Math.max(0.2, g) * T / L, ca = Math.cos(a), sa = Math.sin(a) * 0.86; p.copy(d).multiplyScalar(x * L).addScaledVector(e, ca * g * T + bengkok * x * x * L).addScaledVector(f, sa * g * T); if (Math.abs(x) >= 1) n.copy(d).multiplyScalar(Math.sign(x)); else n.copy(e).multiplyScalar(ca).addScaledVector(f, sa / 0.74).addScaledVector(d, lereng).normalize();
      P.push(p.x, p.y, p.z); N.push(n.x, n.y, n.z); S.push(jepit1(dalam * (0.8 + 0.2 * n.dot(c.lengthSq() > 1e-4 ? o.copy(c).normalize() : n))), nomor, 0); C.push(c.x * sebar, c.y * sebar, c.z * sebar); A.push(d.x, d.y, d.z); };
    titik(-1, 0); for (let j = 1; j <= ruas; j++) { const x = -Math.cos(j / (ruas + 1) * Math.PI) * 0.97; for (let i = 0; i < sisi; i++) titik(x, (i + (j % 2) * 0.5) / sisi * 6.2832); } titik(1, 0);
    const z = a0 + 1 + ruas * sisi; for (let i = 0; i < sisi; i++) { const t = (i + 1) % sisi; I.push(a0, a0 + 1 + t, a0 + 1 + i, z, z - sisi + i, z - sisi + t); for (let j = 0; j < ruas - 1; j++) { const a = a0 + 1 + j * sisi, b = a + sisi, g = j % 2; g ? I.push(a + i, a + t, b + i, a + t, b + t, b + i) : I.push(a + i, a + t, b + t, a + i, b + t, b + i); } }
  }
  const g = new THREE.BufferGeometry(), at = (n, a, k = 3) => g.setAttribute(n, new THREE.Float32BufferAttribute(a, k)); at('position', P); at('normal', N); at('sifat', S); at('pusat', C); at('poros', A); at('dasar', new Float32Array(P.length / 3 * 4), 4); g.setIndex(I); return g;
}
// Mi: beberapa helai panjang yang meliuk di sekitar titik asal. `pusat` = garis tengah helainya, supaya helai bisa
// direbahkan di atas nasi (`dasar`) tanpa ikut menjadi pipih.
function tabungMi(F, ruas, sisi, tebal, nomor) {
  const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(F), ruas, tebal, sisi), P = g.attributes.position, n = P.count, m = sisi + 1, C = new Float32Array(n * 3), S = new Float32Array(n * 3);
  for (let j = 0; j <= ruas; j++) { const o = [0, 0, 0]; for (let i = 0; i < sisi; i++) { o[0] += P.getX(j * m + i) / sisi; o[1] += P.getY(j * m + i) / sisi; o[2] += P.getZ(j * m + i) / sisi; } const ujung = j === 0 || j === ruas ? 0.25 : 1; for (let i = 0; i < m; i++) { const q = j * m + i; C.set(o, q * 3); S.set([0.92, nomor, j / ruas], q * 3); P.setXYZ(q, o[0] + (P.getX(q) - o[0]) * ujung, o[1] + (P.getY(q) - o[1]) * ujung, o[2] + (P.getZ(q) - o[2]) * ujung); } }
  g.setAttribute('pusat', new THREE.BufferAttribute(C, 3)); g.setAttribute('sifat', new THREE.BufferAttribute(S, 3)); g.setAttribute('dasar', new THREE.BufferAttribute(new Float32Array(n * 4), 4)); g.deleteAttribute('uv'); return g;
}
function helaiMi(benih, { helai, ruas, sisi, tebal = 0.00125 }) {
  let s = benih; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647), L = [];
  for (let k = 0; k < helai; k++) { const A = [0, 1, 2].map(() => [0.012 + 0.008 * r(), 2.6 + 3 * r(), r() * 6.283]), c = [0, 1, 2].map(() => (r() - 0.5) * 0.012); L.push(tabungMi(Array.from({ length: 12 }, (_, i) => new THREE.Vector3(...A.map(([a, w, f], j) => c[j] + a * Math.sin(w * i / 11 + f)))), ruas, sisi, tebal * (0.92 + 0.16 * r()), r())); }
  return mergeGeometries(L);
}
// segenggam mi: helai yang tersampir di jari dan menjuntai di kedua sisinya
export function juntaiMi(benih, ringan) {
  let s = benih; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647), L = [];
  for (let k = 0; k < 2; k++) { const a = r() * 6.283, buka = 0.011 + 0.013 * r(), f = r() * 6.283, x = (r() - 0.5) * 0.03, z = (r() - 0.5) * 0.026, F = []; const p = [0.05 + 0.05 * r(), 0.045 + 0.055 * r()]; for (let i = -6; i <= 6; i++) { const u = Math.abs(i) / 6, l = p[i < 0 ? 0 : 1], b = Math.sign(i) * buka * Math.min(1, u * 2.4) * (1 + 0.5 * u), g = 0.0042 * u; F.push(new THREE.Vector3(x + Math.cos(a) * b + g * Math.sin(i * 1.3 + f), 0.006 - l * u ** 1.25, z + Math.sin(a) * b + g * Math.cos(i * 1.6 + f))); } L.push(tabungMi(F, ringan ? 20 : 34, ringan ? 4 : 6, ringan ? 0.0015 : 0.00135, r())); }
  return mergeGeometries(L);
}
const jepit1 = (x) => Math.min(1, Math.max(0, x));
function buatButir() {
  bentuk.butir = [11, 23, 37, 53, 71].map((b) => butirNasi(b, { jumlah: 16, sisi: 6, ruas: 3 }));
  bentuk.mi = [5, 17, 29, 43].map((b) => helaiMi(b, { helai: 3, ruas: 26, sisi: 5 })); bentuk.miR = [5, 17, 29, 43, 61, 77].map((b) => helaiMi(b, { helai: 3, ruas: 18, sisi: 3, tebal: 0.0014 }));
  bentuk.butirR = [11, 23, 37, 53].map((b) => butirNasi(b, { jumlah: 14, sisi: 5, ruas: 3 }));
}

// `warna` = potongan GLSL yang mengubah diffuseColor.rgb; `s` = sifat titik.
// Cahaya dibuat sedikit tembus supaya makanan terlihat lembap dan lunak, bukan plastik.
export function bahanMakanan({ warna = '', kasar = '', butir = false, helai = false, sela = [0.5, 0.75, 0.9], tembus = [0.3, 0.2, 0.1], ...o } = {}) {
  const v = (a) => (typeof a === 'string' ? a : `vec3(${a.map((x) => x.toFixed(3)).join(',')})`), m = new THREE.MeshPhysicalMaterial({ roughness: 0.45, specularIntensity: 0.6, envMapIntensity: 0.7, ...o });
  m.onBeforeCompile = (h) => {
    h.vertexShader = h.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 sifat; varying vec3 vSifat;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvSifat = sifat;');
    // butir nasi: merebah di alas wajan (`rebah`) dan merenggang (`dasar.w`) tanpa mengubah bentuk butirnya
    if (butir) h.vertexShader = h.vertexShader.replace('#include <common>', `#include <common>
attribute vec3 pusat, poros; attribute vec4 dasar; vec3 alas; float rebah;
vec3 rebahkan(vec3 v){ vec3 t = normalize(poros - alas * dot(poros, alas) * rebah), k = cross(poros, t); float c = dot(poros, t); return v * c + cross(k, v) + k * dot(k, v) / (1. + c); }`)
      .replace('#include <beginnormal_vertex>', 'rebah = length(dasar.xyz); alas = rebah > .001 ? dasar.xyz / rebah : vec3(0., 1., 0.); vec3 objectNormal = rebahkan(normal);')
      .replace('#include <begin_vertex>', 'float tn = dot(pusat, alas); vec3 transformed = rebahkan(position) + (pusat - alas * tn) * (1. + dasar.w) + alas * (tn * (1. - .8 * rebah + .5 * dasar.w) - .0034 * rebah);');
    // helai mi: garis tengahnya merebah ke `dasar`, sedikit terangkat supaya terlihat di atas nasi
    if (helai) h.vertexShader = h.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 pusat; attribute vec4 dasar;').replace('#include <begin_vertex>', 'float rb = length(dasar.xyz); vec3 al = rb > .001 ? dasar.xyz / rb : vec3(0., 1., 0.); vec3 transformed = position - al * dot(pusat, al) * rb * .82 + al * .005 * rb + pusat * .3 * dasar.w;');
    h.fragmentShader = h.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vSifat;')
      .replace('#include <color_fragment>', `#include <color_fragment>\n{ vec3 s = vSifat; ${warna} diffuseColor.rgb *= 1. - (1. - smoothstep(.05, .9, s.x)) * ${v(sela)}; }`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>\n{ vec3 s = vSifat; ${kasar} }`)
      .replace('#include <lights_physical_pars_fragment>', THREE.ShaderChunk.lights_physical_pars_fragment.replace(
        'reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseContribution );',
        `vec3 tembus = ${v(tembus)}; reflectedLight.directDiffuse += clamp( ( dot( geometryNormal, directLight.direction ) + tembus ) / ( 1. + tembus ), 0., 1. ) * directLight.color * BRDF_Lambert( material.diffuseContribution );`));
  };
  m.customProgramCacheKey = () => butir + '' + helai + warna + kasar + sela + tembus; return m;
}
