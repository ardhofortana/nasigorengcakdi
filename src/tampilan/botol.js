// Botol kecap, saus, dan minyak ikan: kaca, isi, sisa saus, label usang, tutup beralur, tetesan.
// Ukuran mengikuti botol kaca 620 ml sungguhan. Label dibuat oleh alat/botol.
import { gabung } from './gabung.js';
import * as THREE from 'three';
import { permukaan, plastik } from './bahan.js';

const mm = 0.001, V2 = THREE.Vector2, lampu = 'vec3(.07,.5,-.33)', acakTetap = (n) => { const x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x); };
let kertas; // tekstur label
export async function muatLabel() {
  const L = new THREE.TextureLoader(), [map, k] = await Promise.all(['label', 'label_kertas'].map((n) => L.loadAsync(`./assets/${n}.webp`)));
  map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = k.anisotropy = 8; kertas = { map, k };
}

// titik [jari, tinggi, bulat] dalam mm -> garis halus
function profil(t) {
  const P = t.map(([x, y]) => new V2(x, y).multiplyScalar(mm)), h = [P[0]];
  for (let i = 1; i < P.length - 1; i++) {
    const b = (t[i][2] || 0) * mm; if (!b) { h.push(P[i]); continue; }
    const m = P[i], ka = P[i - 1].clone().sub(m), ke = P[i + 1].clone().sub(m), a = m.clone().addScaledVector(ka.normalize(), Math.min(b, P[i - 1].distanceTo(m) * 0.49)), c = m.clone().addScaledVector(ke.normalize(), Math.min(b, P[i + 1].distanceTo(m) * 0.49));
    for (let k = 0; k <= 6; k++) { const s = k / 6, u = 1 - s; h.push(new V2(u * u * a.x + 2 * u * s * m.x + s * s * c.x, u * u * a.y + 2 * u * s * m.y + s * s * c.y)); }
  }
  h.push(P.at(-1)); const rapat = [h[0]]; for (let i = 1; i < h.length; i++) { const n = Math.ceil(h[i].distanceTo(h[i - 1]) / 0.007); for (let k = 1; k <= n; k++) rapat.push(h[i - 1].clone().lerp(h[i], k / n)); } return rapat;
}
const jariDi = (p, y) => { for (let i = 1; i < p.length; i++) if (y <= p[i].y && p[i].y > p[i - 1].y) return THREE.MathUtils.lerp(p[i - 1].x, p[i].x, (y - p[i - 1].y) / (p[i].y - p[i - 1].y)); return p.at(-1).x; };
// putar garis menjadi benda; `ubah(sudut, y)` menambah jari untuk alur dan huruf timbul
function putaran(p, seg, ubah, a0 = 0, a1 = Math.PI * 2, uv) {
  const n = p.length, P = [], U = [], I = [];
  for (let j = 0; j < n; j++) for (let i = 0; i <= seg; i++) { const t = i / seg, a = a0 + (a1 - a0) * t, r = Math.max(0, p[j].x + (ubah && p[j].x > 0 ? ubah(a, p[j].y) : 0)); P.push(Math.cos(a) * r, p[j].y, Math.sin(a) * r); U.push(...(uv ? uv(t, j / (n - 1)) : [t, j / (n - 1)])); }
  for (let j = 0; j < n - 1; j++) for (let i = 0; i < seg; i++) { const a = j * (seg + 1) + i, b = a + seg + 1; I.push(a, b, a + 1, a + 1, b, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals();
  if (a1 - a0 > 6.28) { const N = g.attributes.normal, v = new THREE.Vector3(), w = new THREE.Vector3(); for (let j = 0; j < n; j++) { const a = j * (seg + 1), b = a + seg; v.fromBufferAttribute(N, a).add(w.fromBufferAttribute(N, b)).normalize(); N.setXYZ(a, v.x, v.y, v.z); N.setXYZ(b, v.x, v.y, v.z); } }
  return g;
}
const pasang = (g, geo, mat, urut = 0, bayang = true) => { const m = new THREE.Mesh(geo, redam(mat)); m.castShadow = bayang; m.receiveShadow = true; m.renderOrder = urut; g.add(m); return m; };
const sisip = (m, f) => { const lama = m.onBeforeCompile, kunci = m.customProgramCacheKey?.() ?? ''; m.onBeforeCompile = (s, r) => { lama?.call(m, s, r); f(s); }; m.customProgramCacheKey = () => kunci + f.toString() + m.userData.kunci; return m; };
const gl = (h) => { const c = new THREE.Color(h); return `vec3(${c.r.toFixed(4)},${c.g.toFixed(4)},${c.b.toFixed(4)})`; };

// kilau dan cahaya terkuatnya ditahan di sekitar batas pendar, supaya botol yang diangkat dekat bohlam tidak jadi putih menyala
const redam = (m) => { if (m.userData.redam) return m; m.userData.redam = true; m.userData.kunci ??= ''; return sisip(m, (s) => { s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', '{ float tL=max(outgoingLight.r,max(outgoingLight.g,outgoingLight.b)); if(tL>.7) outgoingLight*=(.7+(tL-.7)/(1.+(tL-.7)*2.4))/tL; }\n#include <opaque_fragment>'); }); };
// kaca: bening di tengah, pekat di tepi, kilau tetap terlihat walau bening
function kaca(warna, tengah, tepi) {
  const m = permukaan(new THREE.MeshPhysicalMaterial({ color: warna, transparent: true, roughness: 0.07, specularIntensity: 1, ior: 1.52, envMapIntensity: 1.5, depthWrite: false }), { kasar: 'roughnessFactor+=.30*smoothstep(.50,.72,fb(p*55.));', tonjol: 'fb(p*vec3(40.,26.,40.))*.0011' });
  m.userData.kunci = `k${tengah}${tepi}`; return sisip(m, (s) => { s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `{ float fr=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),2.2); vec3 sp=reflectedLight.directSpecular+reflectedLight.indirectSpecular; float debu=.035*smoothstep(.48,.75,fb(vO*70.)); diffuseColor.a=clamp(mix(${tengah.toFixed(3)},${tepi.toFixed(3)},fr)+debu+max(sp.r,max(sp.g,sp.b))*.95,0.,1.); }\n#include <opaque_fragment>`); });
}
// isi: cahaya lampu menembus dan keluar menyala di sisi yang jauh dari lampu
function cair(warna, nyala, kuat) {
  const m = permukaan(new THREE.MeshPhysicalMaterial({ color: warna, roughness: 0.32, specularIntensity: 0.5 }), { warna: 'diffuseColor.rgb*=.86+.28*fb(p*45.);' });
  m.userData.kunci = `c${nyala}${kuat}`; return sisip(m, (s) => { s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n{ vec3 pW=(vec4(-vViewPosition,0.)*viewMatrix).xyz+cameraPosition,nW=normalize((vec4(normal,0.)*viewMatrix).xyz),L=normalize(${lampu}-pW); float lawan=smoothstep(-.35,.95,-dot(nW,normalize(vec3(L.x,L.y*.25,L.z)))),tepi=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),1.6); totalEmissiveRadiance+=${gl(nyala)}*(${kuat.toFixed(3)}*(.10+1.25*lawan*lawan+.55*tepi)); }`); });
}
// sisa saus yang menempel di dinding dalam, di atas batas isi
function sisa(warna, y0, y1) {
  const m = permukaan(new THREE.MeshStandardMaterial({ color: warna, transparent: true, roughness: 0.4, depthWrite: false, side: THREE.DoubleSide }), {});
  m.userData.kunci = `s${y0}${y1}`; return sisip(m, (s) => { s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `{ float t=clamp((vO.y-${y0.toFixed(4)})/${(y1 - y0).toFixed(4)},0.,1.),a=fb(vec3(vO.x*70.,vO.y*22.,vO.z*70.)); diffuseColor.a=smoothstep(.36+.30*t,.62+.28*t,a+.12)*(.88-.3*t)+.16*(1.-t); }\n#include <opaque_fragment>`); });
}
// tutup plastik: alur halus, tepi lecet memutih, saus kering di bagian bawah
function bahanTutup(warna, saus, y) {
  return permukaan(new THREE.MeshPhysicalMaterial({ color: warna, roughness: 0.36, specularIntensity: 0.6, clearcoat: 0.15, clearcoatRoughness: 0.4 }), {
    warna: `float kr=smoothstep(.50,.66,fb(p*vec3(120.,70.,120.))+.22*smoothstep(${(y + 0.012).toFixed(4)},${y.toFixed(4)},p.y)-.10);diffuseColor.rgb=mix(diffuseColor.rgb*(.86+.24*fb(p*90.)),${gl(saus)}*.7,kr*.85);diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*.5+vec3(.32),.35*smoothstep(.66,.8,nz(p*420.)));`,
    kasar: 'roughnessFactor*=.8+.7*fb(p*110.);', tonjol: 'nz(p*600.)*.00008',
  });
}

const alur = (n, dalam, y0, y1) => (a, y) => (y > y0 && y < y1 ? dalam * Math.max(-0.4, Math.cos(a * n)) : 0);
// Jenis botol. badan: [jari, tinggi, bulat]; label: [nomor sel, bawah, atas]
const JENIS = {
  sambal: { badan: [[0, 2], [26, 0, 4], [31, 5, 4], [31, 138, 16], [15.5, 178, 18], [13, 200, 14], [12.6, 236], [14, 237, 0.6], [14, 240, 0.6], [12.4, 241], [12.2, 246]], ubah: (a, y) => (y > 0.146 && y < 0.17 ? 0.00055 * Math.cos(a * 20) * Math.sin((y - 0.146) / 0.024 * Math.PI) : 0), kaca: [0xc8d6c8, 0.05, 0.5], isi: 0x6e0b04, nyala: 0xc81a04, kuat: 0.07, penuh: 132, sisa: 0x7a1206, label: [0, 58, 122], tutup: 0xc4231b, tetes: [[0.3, 46, 3.4], [-0.5, 24, 2.6], [1.3, 66, 2.9], [2.6, 34, 3]] },
  tomat: { badan: [[0, 2], [26, 0, 4], [31, 5, 4], [31, 132, 20], [22, 168, 30], [13.4, 206, 20], [12.6, 232], [14, 233, 0.6], [14, 236, 0.6], [12.4, 237], [12.2, 242]], ubah: (a, y) => (y > 0.136 && y < 0.2 ? 0.0007 * Math.cos(a * 10) * Math.sin((y - 0.136) / 0.064 * Math.PI) : 0), kaca: [0xd8dccb, 0.05, 0.45], isi: 0x8c1c05, nyala: 0xe04008, kuat: 0.09, penuh: 212, sisa: 0x8f2006, label: [2, 58, 122], tutup: 0xc93220, tetes: [[0.1, 40, 3.6], [1.0, 22, 2.8], [-0.9, 52, 3], [2.2, 60, 3.2]] },
  ikan: { badan: [[0, 2], [25, 0, 4], [30, 5, 4], [30, 146, 9], [14, 163, 9], [12.6, 184, 8], [12.4, 238], [13.8, 239, 0.6], [13.8, 242, 0.6], [12.2, 243], [12, 247]], ubah: (a, y) => (y > 0.186 && y < 0.226 ? 0.0004 * Math.cos(a * 14) : 0), kaca: [0xb9d2bd, 0.07, 0.6], isi: 0x2c1002, nyala: 0xf08a10, kuat: 0.34, penuh: 129, sisa: null, label: [1, 58, 122], tutup: 0xe0ac18, tetes: [[0.6, 30, 1.8], [-0.4, 50, 1.6]] },
  kecap: { badan: [[0, 2], [27, 0, 4], [32, 5, 4], [32, 144, 12], [28, 162, 14], [15.5, 186, 16], [13, 208, 10], [12.8, 240], [14.4, 241, 0.6], [14.4, 245, 0.6], [12.6, 246], [12.4, 250]], kaca: [0x3a1a0a, 0.5, 0.92], isi: 0x0b0402, nyala: 0x7a2404, kuat: 0.1, penuh: 205, sisa: 0x1a0802, label: [3, 60, 126], leher: [212, 232], tutup: 0xdca414, tetes: [[0.4, 58, 3.6], [-0.6, 34, 3], [1.4, 26, 3.2], [2.4, 74, 3.4]] },
  asin: { badan: [[0, 2], [26, 0, 4], [31, 5, 4], [31, 150, 10], [16, 178, 14], [13, 198, 10], [12.8, 248], [14.2, 249, 0.6], [14.2, 253, 0.6], [12.6, 254], [12.4, 258]], ubah: (a, y) => (y > 0.153 && y < 0.176 ? 0.0005 * Math.cos(a * 24) * Math.sin((y - 0.153) / 0.023 * Math.PI) : 0), kaca: [0x4a2410, 0.42, 0.9], isi: 0x100502, nyala: 0x9a3a08, kuat: 0.12, penuh: 188, sisa: null, label: [4, 62, 128], tutup: 0xe9e3d6, tetes: [[0.2, 36, 1.8], [1.1, 54, 1.7]] },
};

// `hadap` = sudut arah depan label di bidang meja
export function botol(jenis, x, z, y, hadap, ringan) {
  const J = JENIS[jenis], g = new THREE.Group(), seg = ringan ? 36 : 72, luar = profil(J.badan), atas = J.badan.at(-1)[1] * mm, bh = J.isi, ubah = J.ubah;
  // isi: mengikuti dinding dalam, permukaannya sedikit naik di tepi
  const yi = J.penuh * mm, dalam = luar.filter((q) => q.y > 0.004 && q.y < yi - 0.002).map((q) => new V2(q.x - 0.0021, q.y)), ri = jariDi(luar, yi) - 0.0021;
  pasang(g, putaran([new V2(0, 0.004), ...dalam, new V2(ri, yi), new V2(ri - 0.0012, yi - 0.0009), new V2(ri * 0.8, yi - 0.0014), new V2(0, yi - 0.0014)], seg, ubah), cair(bh, J.nyala, J.kuat));
  if (J.sisa !== null) { const q = [new V2(ri, yi - 0.001), ...luar.filter((e) => e.y > yi && e.y < atas - 0.014).map((e) => new V2(e.x - 0.0018, e.y))]; if (q.length > 2) pasang(g, putaran(q, seg, ubah), sisa(J.sisa, yi, atas - 0.014), 1, false); }
  pasang(g, putaran(luar, seg, ubah), kaca(...J.kaca), 2, false);
  // label kertas: dua sisi yang sama, sedikit terangkat di sudutnya
  const [sel, l0, l1] = J.label, kol = sel % 2, brs = Math.floor(sel / 2), lm = new THREE.MeshPhysicalMaterial({ map: kertas.map, normalMap: kertas.k, roughness: 0.55, specularIntensity: 0.45, alphaTest: 0.5, side: THREE.DoubleSide, normalScale: new V2(0.5, 0.5) });
  sisip(lm, (s) => { s.fragmentShader = s.fragmentShader.replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=texture2D(normalMap,vNormalMapUv).b;').replace('#include <normal_fragment_maps>', THREE.ShaderChunk.normal_fragment_maps.replace('mapN.xy *= normalScale;', 'mapN.z = sqrt( max( .05, 1. - dot( mapN.xy, mapN.xy ) ) ); mapN.xy *= normalScale;')); });
  const petak = (c, b, v0 = 0, v1 = 1) => (t, v) => [(c + 1 - t) / 2 * 0.998 + 0.001, 1 - (b + 1 - (v0 + (v1 - v0) * v)) / 3];
  const lg = Array.from({ length: 9 }, (_, i) => new V2(jariDi(luar, l0 * mm) + 0.0003, (l0 + (l1 - l0) * i / 8) * mm));
  for (const k of [0, 1]) { const a = hadap - Math.PI / 2 + k * Math.PI, u = acakTetap(sel * 7 + k); pasang(g, putaran(lg, 40, (q, yy) => { const t = (q - a) / Math.PI, v = (yy / mm - l0) / (l1 - l0), s = Math.max(0, 1 - Math.hypot(1 - t, u > 0.5 ? 1 - v : v) / 0.16); return 0.0035 * s * s; }, a, a + Math.PI, petak(kol, brs)), lm, 0, false); }
  if (J.leher) { const [a, b] = J.leher, q = Array.from({ length: 4 }, (_, i) => { const yy = (a + (b - a) * i / 3) * mm; return new V2(jariDi(luar, yy) + 0.0003, yy); }); pasang(g, putaran(q, 48, null, hadap - 0.9, hadap + 0.9 + Math.PI, petak(1, 2, 0.3, 0.7)), lm, 0, false); }
  // tutup beralur dengan cincin segel di bawahnya
  const c0 = atas - 0.009, th = 0.0235, cp = profil([[14.2, 0], [15.9, 0, 0.5], [16, 3, 0.4], [15.5, 20, 1], [15, 23, 1.6], [11.5, 23.4, 0.4], [11, 22.7, 0.4], [0, 22.7]]).map((q) => new V2(q.x, q.y + c0));
  const tm = bahanTutup(J.tutup, J.sisa ?? 0x3a1a06, c0); pasang(g, putaran(cp, ringan ? 72 : 180, alur(45, 0.00038, c0 + 0.0035, c0 + th - 0.004)), tm);
  pasang(g, putaran(profil([[13.6, -4.4], [15.5, -4.4, 0.5], [15.6, -0.9, 0.5], [13.6, -0.9]]).map((q) => new V2(q.x, q.y + c0)), 48), tm);
  // tetesan yang mengalir dari mulut botol
  const bt = new THREE.MeshPhysicalMaterial({ color: J.sisa ?? bh, roughness: 0.16, clearcoat: 0.6, clearcoatRoughness: 0.15, transparent: true, opacity: J.sisa === null ? 0.72 : 0.96 });
  J.tetes.forEach(([da, pj, lb], n) => {
    const P = [], I = [], m = 22, w = 7, y1 = c0 - 0.003; let yy = y1; const ld = pj * mm / m;
    for (let i = 0; i <= m; i++) {
      const t = i / m, r0 = jariDi(luar, yy), r1 = jariDi(luar, yy - 0.001), miring = Math.hypot(1, (r1 - r0) / 0.001), kepala = Math.exp(-(((t - 0.93) / 0.075) ** 2)), L = lb * mm * (0.42 + 0.25 * (1 - t) + 0.62 * kepala) * (t > 0.985 ? 0.35 : 1), T = lb * mm * (0.13 + 0.05 * Math.sin(i * 1.7 + n) + 0.3 * kepala), a = hadap + da + 0.05 * Math.sin(t * 5 + n * 2) * (0.013 / r0);
      for (let j = 0; j < w; j++) { const s = j / (w - 1) * 2 - 1, r = r0 + T * Math.sqrt(Math.max(0, 1 - s * s)) - 0.00015, q = a + s * L / 2 / r0; P.push(Math.cos(q) * r, yy, Math.sin(q) * r); }
      yy -= ld / miring;
    }
    for (let i = 0; i < m; i++) for (let j = 0; j < w - 1; j++) { const a = i * w + j, b = a + w; I.push(a, a + 1, b, a + 1, b + 1, b); }
    const t = new THREE.BufferGeometry(); t.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); t.setIndex(I); t.computeVertexNormals(); pasang(g, t, bt, 3, false);
  });
  gabung(g); g.position.set(x, y, z); return g;
}

// Botol pencet minyak: plastik susu, isi terlihat samar, corong biru
export function botolPencet(ringan) {
  const g = new THREE.Group(), seg = ringan ? 32 : 60, b = profil([[0, 1.5], [21, 0, 3], [26, 4, 4], [26, 92, 9], [20.5, 108, 5], [18.5, 113, 1], [18, 119]]);
  const m = permukaan(new THREE.MeshPhysicalMaterial({ color: 0xf1ead9, roughness: 0.42, specularIntensity: 0.55, sheen: 0.2 }), {
    warna: 'float bt=smoothstep(.0625,.0605,p.y+.0006*sin(atan(p.z,p.x)*2.));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.80,.50,.13)*(.82+.25*fb(p*40.)),bt*.78);diffuseColor.rgb*=1.-.22*smoothstep(.5,.72,fb(p*vec3(60.,24.,60.)))*vec3(.3,.6,1.);diffuseColor.rgb*=.90+.1*smoothstep(.0,.012,p.y);',
    kasar: 'roughnessFactor*=.7+.6*fb(p*80.);', tonjol: 'fb(p*vec3(34.,18.,34.))*.0022',
  });
  pasang(g, putaran(b, seg, (a, y) => 0.0011 * Math.cos(a * 2 + 0.5) * Math.sin(Math.min(1, y / 0.1) * Math.PI)), m);
  const biru = bahanTutup(0x1c56b8, 0xa8701c, 0.114), al = alur(36, 0.0004, 0.1165, 0.1325);
  pasang(g, putaran(profil([[17.5, 113], [20.6, 113, 0.6], [20.4, 134, 1.2], [11.5, 136.5, 3], [9.4, 141, 2], [7.6, 158], [6.4, 158.6], [3.4, 184, 0.6], [2.2, 184.4], [2, 180]]), ringan ? 60 : 144, al), biru);
  const t = pasang(g, new THREE.SphereGeometry(0.0021, 14, 10), new THREE.MeshPhysicalMaterial({ color: 0xc98a22, roughness: 0.1, clearcoat: 0.8 }), 0, false); t.position.set(0, 0.1845, 0); return g;
}
