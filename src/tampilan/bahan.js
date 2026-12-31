// Semua bahan (material) dan tekstur yang dipakai bersama.
import * as THREE from 'three';

export const T = {};
// Bohlam: benda yang diangkat sangat dekat ke lampu (misalnya pantat botol saat dituang) tidak jadi putih menyala. Di luar 32 cm cahayanya tidak berubah.
{ const L = 'lights_pars_begin', a = 'getDistanceAttenuation( lightDistance, spotLight.distance, spotLight.decay )'; if (!THREE.ShaderChunk[L].includes(a)) throw new Error('potongan lampu sorot tidak ditemukan'); THREE.ShaderChunk[L] = THREE.ShaderChunk[L].replace(a, 'getDistanceAttenuation( max( lightDistance, 0.32 ), spotLight.distance, spotLight.decay )'); }
export const ukuran = { anisotropi: 4 }, LAMPU = [0.2, 0.5, -0.33]; // letak bohlam
const derau = /* glsl */`
float h31(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float nz(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fb(vec3 p){return nz(p)*.5+nz(p*2.03+7.1)*.25+nz(p*4.1+3.7)*.125+nz(p*8.3)*.0625;}
`;
// Tambah variasi warna, kekasaran, dan tonjolan halus dari derau 3D di ruang benda
const RESEP = new WeakMap(), KEMBAR = new WeakMap(); // KEMBAR: bahan yang sama untuk potongan yang sudah digabung (gabung.js)
export function permukaan(mat, resep, gabungan = false) {
  const { warna = '', kasar = '', tonjol = '', kuat = 1 } = resep; RESEP.set(mat, resep);
  mat.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${gabungan ? 'attribute vec3 titikAsal;\n' : ''}varying vec3 vO;`).replace('#include <begin_vertex>', `#include <begin_vertex>\nvO=${gabungan ? 'titikAsal' : 'position'};`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vO;\n${derau}\nfloat tj(vec3 p){${tonjol ? `return ${tonjol};` : 'return 0.;'}}`)
      .replace('#include <color_fragment>', `#include <color_fragment>\n{vec3 p=vO;${warna}}`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>\n{vec3 p=vO;${kasar}}`);
    if (tonjol) s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      {vec3 dx=dFdx(vO),dy=dFdy(vO);float b0=tj(vO),bx=tj(vO+dx)-b0,by=tj(vO+dy)-b0;
      vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition),r1=cross(sy,normal),r2=cross(normal,sx);float det=dot(sx,r1);
      vec3 gr=sign(det)*(bx*r1+by*r2);normal=normalize(abs(det)*normal-gr*${kuat.toFixed(5)});}`);
  };
  mat.customProgramCacheKey = () => warna + kasar + tonjol + kuat + (gabungan ? 'gabungan' : '');
  return mat;
}
// corak bahan `permukaan` bergantung letak titik di benda asalnya, jadi potongan yang digabung memakai kembarannya yang membaca letak asal itu
export const berletak = (mat) => RESEP.has(mat);
export function kembaran(mat) { if (!KEMBAR.has(mat)) { const k = permukaan(mat.clone(), RESEP.get(mat), true); k.color = mat.color; KEMBAR.set(mat, k); } return KEMBAR.get(mat); }
const simpan = {};
const sekali = (k, f) => (simpan[k] ??= f());

// Kulit: cahaya sedikit merembes ke sisi gelap dan kemerahan, meniru tembus cahaya kulit asli
export const bahanKulit = (d, kiri) => {
  const m = new THREE.MeshPhysicalMaterial({ map: d.warna, color: new THREE.Color(0.8, 0.9, 0.98), normalMap: d.normal, roughnessMap: d.orm, aoMap: d.orm, aoMapIntensity: 0.9, normalScale: new THREE.Vector2(kiri ? -1 : 1, 1), specularIntensity: 0.75, ior: 1.42 });
  m.onBeforeCompile = (h) => {
    // cahaya pantulan dari meja dan wajan, supaya sisi tangan yang menghadap pemain tidak menghitam karena bohlamnya di seberang
    h.fragmentShader = h.fragmentShader.replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n float hadap = max(0., dot(normal, normalize(vViewPosition))); reflectedLight.indirectDiffuse += diffuseColor.rgb * vec3(.40, .34, .29) * (.35 + .65 * hadap * hadap) * .42;');
    h.fragmentShader = h.fragmentShader.replace('#include <lights_physical_pars_fragment>', THREE.ShaderChunk.lights_physical_pars_fragment.replace(
      'reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseContribution );',
      'float terik = max( directLight.color.r, .001 ); vec3 cahaya = directLight.color * ( terik > 7. ? ( 7. + ( terik - 7. ) * .12 ) / terik : 1. ); vec3 rembes = vec3( .30, .10, .045 ) * min( 1., 5. / terik ); vec3 lembut = clamp( ( dot( geometryNormal, directLight.direction ) + rembes ) / ( 1. + rembes ), 0., 1. ); reflectedLight.directDiffuse += lembut * lembut * ( 3. - 2. * lembut ) * .35 * cahaya * BRDF_Lambert( material.diffuseContribution ) + lembut * .68 * cahaya * BRDF_Lambert( material.diffuseContribution );'));
  };
  return m;
};
// Bumbu halus: bawang cincang yang direndam minyak. Lembut dan basah seperti bubur, bukan butiran kering.
export const bahanBumbu = () => sekali('bumbu', () => permukaan(new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.34, clearcoat: 0.55, clearcoatRoughness: 0.16 }), {
  warna: `float a=fb(p*150.),b=nz(p*640.),c=nz(p*430.+21.);diffuseColor.rgb=mix(vec3(.25,.14,.04),vec3(.37,.245,.09),smoothstep(.25,.65,a));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.50,.38,.18),smoothstep(.56,.8,b)*.5);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.27,.13,.03),smoothstep(.7,.9,nz(p*360.+5.))*.5);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.09,.16,.02),smoothstep(.83,.88,c)*.8);`,
  kasar: `roughnessFactor=.34+.16*nz(p*160.);`, tonjol: `nz(p*640.)*.00016+fb(p*190.)*.0011`,
}));
export const minyakBumbu = () => sekali('minyakbumbu', () => new THREE.MeshPhysicalMaterial({ color: 0x9a5a10, roughness: 0.06, transparent: true, opacity: 0.62, depthWrite: false }));
export const bahanKain = () => sekali('kain', () => permukaan(new THREE.MeshStandardMaterial({ color: 0x2f3c5c, roughness: 0.95, side: THREE.DoubleSide }), {
  warna: `diffuseColor.rgb*=.75+.5*fb(p*30.);diffuseColor.rgb*=.9+.2*nz(p*900.);`, tonjol: `nz(p*vec3(1200.,1200.,1200.))*.0003+fb(p*22.)*.004`,
}));

// ---------- tekstur ----------
export async function muatTekstur(maju = () => {}) {
  const L = new THREE.TextureLoader(), f = ['kayu_kuning', 'kayu_normal', 'kayu_kasar', 'gagang'];
  await Promise.all(f.map(async (n) => {
    const t = await L.loadAsync(`./assets/${n}.jpg`); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = ukuran.anisotropi;
    if (!/normal|kasar/.test(n)) t.colorSpace = THREE.SRGBColorSpace; T[n] = t; maju(1 / f.length);
  }));
}
export function kanvas(w, h, gambar, srgb = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; gambar(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.anisotropy = ukuran.anisotropi; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t;
}
// Cahaya bundar yang memudar, dihitung sendiri tanpa kanvas: Safari menambahkan derau ke kanvas 2D, dan di gradasi yang direntangkan besar itu tampak sebagai bintik.
// `a` dan `b` = lingkaran dalam dan luar [x, y, jari-jari] dalam piksel, `H` = perhentian [letak, r, g, b, alfa 0..1]
export function pendaran(w, h, a, b, H, sy = 1) {
  const D = new Uint8Array(w * h * 4), dx = b[0] - a[0], dy = b[1] - a[1], dr = b[2] - a[2], A = dx * dx + dy * dy - dr * dr;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const px = x + 0.5 - a[0], py = (y + 0.5) / sy - a[1], B = px * dx + py * dy + a[2] * dr, C = px * px + py * py - a[2] * a[2], t = Math.min(1, Math.max(0, (B - Math.sqrt(Math.max(0, B * B - A * C))) / A));
    let i = 1; while (i < H.length - 1 && t > H[i][0]) i++; const p = H[i - 1], q = H[i], f = Math.min(1, Math.max(0, (t - p[0]) / (q[0] - p[0]))), o = (y * w + x) * 4;
    for (let j = 0; j < 4; j++) D[o + j] = Math.round((p[j + 1] + (q[j + 1] - p[j + 1]) * f) * (j === 3 ? 255 : 1));
  }
  const t = new THREE.DataTexture(D, w, h); t.flipY = true; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t;
}
// Kotak dengan UV sesuai ukuran asli, supaya serat kayu tidak melar
export function kotak(w, h, d, skala = 0.6, putar = false) {
  const g = new THREE.BoxGeometry(w, h, d), U = g.attributes.uv, N = g.attributes.normal, P = g.attributes.position, geser = Math.random();
  for (let i = 0; i < U.count; i++) {
    const nx = Math.abs(N.getX(i)), ny = Math.abs(N.getY(i)); let u, v;
    if (nx > 0.5) { u = P.getZ(i); v = P.getY(i); } else if (ny > 0.5) { u = P.getX(i); v = P.getZ(i); } else { u = P.getX(i); v = P.getY(i); }
    if (putar) [u, v] = [v, u]; U.setXY(i, u / skala + geser, v / skala + geser * 0.7);
  }
  return g;
}

// ---------- bahan benda ----------
export const kayuKuning = () => sekali('kk', () => new THREE.MeshStandardMaterial({ map: T.kayu_kuning, normalMap: T.kayu_normal, roughnessMap: T.kayu_kasar, roughness: 0.95, normalScale: new THREE.Vector2(0.9, 0.9) }));
export const kayuGagang = () => sekali('kg', () => new THREE.MeshStandardMaterial({ map: T.gagang, color: 0xd8a878, roughness: 0.55 }));
export const kayuPeti = () => sekali('kp', () => new THREE.MeshStandardMaterial({ map: T.gagang, color: 0x7d5a40, roughness: 0.85, normalMap: T.kayu_normal, normalScale: new THREE.Vector2(0.5, 0.5) }));
// Meja seng: goresan, noda, dan bercak minyak
export const mejaSeng = () => sekali('ms', () => permukaan(new THREE.MeshStandardMaterial({ color: 0xb2b0aa, metalness: 0.7, roughness: 0.28 }), {
  warna: `float a=fb(p*7.),b=smoothstep(.52,.72,fb(p*vec3(16.,1.,13.)+4.));diffuseColor.rgb*=mix(.62,1.12,a);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.16,.115,.07),b*.55);float s=smoothstep(.93,1.,nz(vec3(p.x*18.,p.y,p.z*900.)))+smoothstep(.94,1.,nz(vec3(p.x*700.,p.y,p.z*14.)));diffuseColor.rgb*=1.+s*.35;`,
  kasar: `roughnessFactor=clamp(roughnessFactor+.5*fb(p*11.)+.25*smoothstep(.5,.7,fb(p*vec3(16.,1.,13.)+4.)),.12,.95);`,
  tonjol: `fb(p*9.)*.004+nz(p*vec3(18.,1.,900.))*.00012`, kuat: 0.8,
}));
// Benda yang diserahkan ke pembeli lewat hanya sejengkal dari bohlam. Terang lampu di jarak sedekat itu dibatasi supaya bendanya tidak memutih; di meja dan di rak tampilannya tetap sama
export const jinak = (s) => { const c = THREE.ShaderChunk.lights_pars_begin, d = c.replace('max( pow( lightDistance, decayExponent ), 0.01 )', 'max( pow( lightDistance, decayExponent ), 0.32 )'); if (c === d) throw new Error('jinak'); s.fragmentShader = s.fragmentShader.replace('#include <lights_pars_begin>', d); };
// Pantulan bohlam di meja diredam (0..1) saat pandangan mendekat untuk membungkus, supaya kertasnya tidak tenggelam di silau
const warnaMeja = new THREE.Color(0xb2b0aa);
export const redamMeja = (w) => { const m = mejaSeng(); m.metalness = 0.7 * (1 - 0.45 * w); m.roughness = 0.28 + 0.16 * w; if (KEMBAR.has(m)) { const k = KEMBAR.get(m); k.metalness = m.metalness; k.roughness = m.roughness; } m.color.copy(warnaMeja).multiplyScalar(1 - (ukuran.ringan ? 0.05 : 0.2) * w); };
export const bajaWajan = () => sekali('bw', () => permukaan(new THREE.MeshStandardMaterial({ color: 0x77716a, metalness: 1, roughness: 0.4, side: THREE.DoubleSide }), {
  warna: `float rr=length(p.xz)/.3,n=fb(p*14.);vec3 gosong=vec3(.085,.06,.045),kuning=vec3(.46,.34,.2);diffuseColor.rgb*=.72+.5*fb(p*24.);diffuseColor.rgb=mix(diffuseColor.rgb,kuning,smoothstep(.95,.5,rr+n*.35)*.55);diffuseColor.rgb=mix(diffuseColor.rgb,gosong,smoothstep(1.02,.35,rr+(n-.4)*.7)*.8);float s=smoothstep(.9,1.,nz(vec3(atan(p.z,p.x)*70.,rr*5.,1.)))+smoothstep(.93,1.,nz(vec3(p.x*220.,2.,p.z*30.)));diffuseColor.rgb*=1.+.3*s;diffuseColor.rgb*=.9+.2*nz(vec3(rr*160.,0.,1.));`,
  kasar: `float rr=length(p.xz)/.3;roughnessFactor=clamp(.25+.26*fb(p*20.)+.08*rr,.16,.9);`,
  tonjol: `nz(p*26.)*.0022+nz(p*60.)*.0005`, kuat: 0.7,
}));
export const bajaSutil = () => sekali('bs', () => permukaan(new THREE.MeshStandardMaterial({ color: 0x4b463e, metalness: 0.6, roughness: 0.6, side: THREE.DoubleSide }), {
  warna: `diffuseColor.rgb*=.8+.35*fb(p*40.);`, kasar: `roughnessFactor=.36+.3*fb(p*vec3(200.,60.,24.));`, tonjol: `nz(p*90.)*.0002`,
}));
export const aluminium = () => sekali('al', () => permukaan(new THREE.MeshStandardMaterial({ color: 0x9d9d9a, metalness: 1, roughness: 0.36, side: THREE.DoubleSide }), {
  warna: `diffuseColor.rgb*=.75+.45*fb(p*18.);`, kasar: `roughnessFactor=.26+.36*fb(p*vec3(9.,240.,9.));`, tonjol: `nz(p*32.)*.0016`, kuat: 0.7,
}));
export const besiKompor = () => sekali('bk', () => permukaan(new THREE.MeshStandardMaterial({ color: 0x2b2624, metalness: 0.6, roughness: 0.75 }), {
  warna: `diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.16,.07,.035),smoothstep(.45,.75,fb(p*40.))*.7);`, tonjol: `fb(p*120.)*.0012`,
}));
export const plastikBening = (warna = 0xdfe9e6, o = 0.3) => new THREE.MeshPhysicalMaterial({ color: warna, transparent: true, opacity: o, roughness: 0.28, side: THREE.DoubleSide, depthWrite: false, specularIntensity: 1 });
export const plastik = (warna, r = 0.4) => new THREE.MeshPhysicalMaterial({ color: warna, roughness: r, clearcoat: 0.15 });
export const kertas = () => sekali('kt', () => permukaan(new THREE.MeshStandardMaterial({ color: 0xb48a5c, roughness: 0.9, side: THREE.DoubleSide }), {
  warna: `diffuseColor.rgb*=.86+.25*fb(p*vec3(14.,14.,60.));diffuseColor.rgb*=.94+.12*nz(p*vec3(300.,1.,1400.));`, tonjol: `fb(p*16.)*.003`,
}));
// Kertas yang dilipat: polanya menempel pada kertasnya (atribut `asal`), jadi tidak bergeser saat dilipat.
// Sisi dalam lebih gelap dan licin berminyak, sisi luar lebih terang dan kasar. `bara` = terang tambahan di rak yang gelap.
export const kertasLipat = (bara = 0) => {
  const m = permukaan(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9, side: THREE.DoubleSide, vertexColors: true, emissive: 0x8a5f38, emissiveIntensity: bara }), {
    warna: `diffuseColor.rgb*=.86+.25*fb(p*vec3(14.,14.,60.));diffuseColor.rgb*=.94+.12*nz(p*vec3(300.,1.,1400.));if(p.y>.5&&gl_FrontFacing)diffuseColor.rgb*=vec3(.76,.72,.62);`, kasar: `if(p.y>.5&&gl_FrontFacing)roughnessFactor=.62;`, tonjol: `fb(p*16.)*.003`,
  }), asli = m.onBeforeCompile, kunci = m.customProgramCacheKey;
  m.onBeforeCompile = (s) => { asli(s); jinak(s); s.vertexShader = s.vertexShader.replace('varying vec3 vO;', 'varying vec3 vO;attribute vec3 asal;').replace('vO=position;', 'vO=asal;')
    // kertas dua sisi: pergeseran bayangan selalu ke arah lampu, supaya sisi yang terbalik tidak membayangi dirinya sendiri
    .replace('#include <shadowmap_vertex>', THREE.ShaderChunk.shadowmap_vertex.replace('vec4 shadowWorldPosition;', `if(dot(shadowWorldNormal,vec3(${LAMPU.map((v) => v.toFixed(3)).join(',')})-worldPosition.xyz)<0.)shadowWorldNormal=-shadowWorldNormal;vec4 shadowWorldPosition;`)); }; m.customProgramCacheKey = () => `asal${kunci()}`; return m;
};
