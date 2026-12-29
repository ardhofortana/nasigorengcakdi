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
// Tiap butir hanya sekeping pita yang selalu menghadap kamera (lihat PITA), dengan arah permukaan yang tetap membulat:
// dari depan sama dengan butir utuh, segitiganya seperenam. Ada ribuan butir, jadi inilah yang menentukan beban gambar.
// `position` = [letak memanjang -1..1, lebar ke samping, tebal], `normal.x` = sisi kiri atau kanan, `pusat` = letak butir, `poros` = arah dikali setengah panjangnya,
// `dasar` = xyz: arah alas dikali rebahnya, w: renggangnya.
function butirNasi(benih, { jumlah, kolom, sebar = 0.0088, panjang = 0.0047, tebal = 0.00182 }) {
  let s = benih; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647), V = THREE.Vector3, P = [], N = [], S = [], C = [], A = [], I = [], ada = [], o = new V(), d = new V();
  for (let k = 0; k < jumlah; k++) {
    let jauh = -1; const c = new V(); for (let i = 0; i < 14; i++) { do o.set(r() * 2 - 1, r() * 2 - 1, r() * 2 - 1); while (o.lengthSq() > 1); let q = 9; for (const a of ada) q = Math.min(q, a.distanceTo(o)); if (q > jauh) { jauh = q; c.copy(o); } } ada.push(c);
    const L = panjang * (r() < 0.12 ? 0.55 + 0.2 * r() : 0.86 + 0.3 * r()), T = tebal * (0.9 + 0.24 * r()) * 0.89, bengkok = (r() - 0.5) * 0.3, nomor = r(), a0 = P.length / 3;
    d.set(r() * 2 - 1, r() * 2 - 1, r() * 2 - 1).normalize(); if (c.lengthSq() > 0.05) { o.copy(c).normalize(); d.addScaledVector(o, -0.55 * d.dot(o)).normalize(); }
    const dalam = 0.45 + 0.55 * c.length(), titik = (x, y) => { P.push(x, y * T * 1.05 * Math.sqrt(Math.max(0, 1 - Math.abs(x) ** 2.5)) + bengkok * x * x * L, T); N.push(y, 0, 0); S.push(dalam, nomor, 0); C.push(c.x * sebar, c.y * sebar, c.z * sebar); A.push(d.x * L, d.y * L, d.z * L); };
    titik(-1, 0); for (const x of kolom) { titik(x, -1); titik(x, 1); } titik(1, 0); const n = kolom.length, z = a0 + 1 + n * 2;
    I.push(a0, a0 + 2, a0 + 1, z - 2, z - 1, z); for (let j = 0; j < n - 1; j++) { const a = a0 + 1 + j * 2; I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  }
  const g = new THREE.BufferGeometry(), at = (n, a, k = 3) => g.setAttribute(n, new THREE.Float32BufferAttribute(a, k)); at('position', P); at('normal', N); at('sifat', S); at('pusat', C); at('poros', A); at('dasar', new Float32Array(P.length / 3 * 4), 4); g.setIndex(I); g.boundingSphere = new THREE.Sphere(new V(), sebar + panjang * 1.2); return g;
}
// Membentangkan pita butir ke arah kamera. Hasilnya letak `p` dan arah permukaan `n` di ruang bendanya; `dunia` = matriks benda (skalanya seragam).
// Butirnya merebah di alas wajan (`dasar.xyz`) dan merenggang (`dasar.w`) tanpa mengubah bentuknya. Dilihat dari ujungnya ia tetap bulat.
export const PITA = `attribute vec3 sifat, pusat, poros; attribute vec4 dasar;
void pita(mat4 dunia, out vec3 p, out vec3 n) {
  float rebah = length(dasar.xyz), L = length(poros), x = position.x, T = position.z; vec3 alas = rebah > .001 ? dasar.xyz / rebah : vec3(0., 1., 0.), d = poros / L; d = normalize(d - alas * dot(d, alas) * rebah);
  float tn = dot(pusat, alas); vec3 c = (pusat - alas * tn) * (1. + dasar.w) + alas * (tn * (1. - .8 * rebah + .5 * dasar.w) - .0034 * rebah);
  vec3 v = normalize((cameraPosition - (dunia * vec4(c, 1.)).xyz) * mat3(dunia)), s = cross(d, v); float sl = max(length(s), .02); s /= sl; vec3 u = cross(v, s);
  p = c + d * x * L + u * x * (sqrt(L * L * sl * sl + T * T * (1. - sl * sl)) - L * sl) + s * position.y;
  n = normalize(v * .56 + s * normal.x * .85 + u * (abs(x) > .99 ? x * .85 : x * .4));
}`;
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
  bentuk.butir = [11, 23, 37, 53, 71].map((b) => butirNasi(b, { jumlah: 16, kolom: [-0.686, 0, 0.686] }));
  bentuk.mi = [5, 17, 29, 43].map((b) => helaiMi(b, { helai: 3, ruas: 22, sisi: 3, tebal: 0.00136 })); bentuk.miR = [5, 17, 29, 43, 61, 77].map((b) => helaiMi(b, { helai: 3, ruas: 15, sisi: 3, tebal: 0.0014 }));
  bentuk.butirR = [11, 23, 37, 53].map((b) => butirNasi(b, { jumlah: 14, kolom: [-0.6, 0.6] }));
}

// `warna` = potongan GLSL yang mengubah diffuseColor.rgb; `s` = sifat titik.
// Cahaya dibuat sedikit tembus supaya makanan terlihat lembap dan lunak, bukan plastik.
export function bahanMakanan({ warna = '', kasar = '', butir = false, helai = false, sela = [0.5, 0.75, 0.9], tembus = [0.3, 0.2, 0.1], ...o } = {}) {
  const v = (a) => (typeof a === 'string' ? a : `vec3(${a.map((x) => x.toFixed(3)).join(',')})`), m = new THREE.MeshPhysicalMaterial({ roughness: 0.45, specularIntensity: 0.6, envMapIntensity: 0.7, ...o });
  m.onBeforeCompile = (h) => {
    if (butir) h.vertexShader = h.vertexShader.replace('#include <common>', `#include <common>\nvarying vec3 vSifat;\n${PITA}`)
      .replace('#include <beginnormal_vertex>', 'vec3 letakPita, objectNormal; pita(modelMatrix * instanceMatrix, letakPita, objectNormal);')
      .replace('#include <begin_vertex>', 'vec3 transformed = letakPita; vSifat = vec3(sifat.x * (.8 + .2 * dot(objectNormal, normalize(pusat + 1e-6))), sifat.y, 0.);');
    else h.vertexShader = h.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 sifat; varying vec3 vSifat;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvSifat = sifat;');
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
