import * as THREE from 'three';
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { muatTekstur, ukuran } from './bahan.js';
import { WAJAN, BILAH, RASA } from './fisika.js';
import { buatWajan, buatKompor, buatSutil, DASAR } from './wajan.js';
import { buatRombong, buatLampu, buatJalan } from './rombong.js';
import { muatTangan, Lengan } from './tangan.js';
import { Nasi } from './nasi.js';
import { muatMakanan } from './makanan.js';
import { muatLabel } from './botol.js';
import { Api } from './api.js';
import { Kontrol } from './kontrol.js';

const V = THREE.Vector3, $ = (s) => document.querySelector(s), uji = location.hash.startsWith('#uji');
const ingat = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch { return null; } };
const kasar = matchMedia('(pointer: coarse)').matches;
const ringan = location.hash === '#uji-ringan' || (ingat('detail') ?? (kasar ? 'ringan' : 'tinggi')) === 'ringan';
const lunak = (t) => t * t * (3 - 2 * t), jepit = THREE.MathUtils.clamp;

let persen = 0; const maju = (d) => { persen = Math.min(1, persen + d); $('#isi').style.width = `${Math.round(persen * 100)}%`; };

async function mulai() {
  const kanvas = $('#layar');
  const r = new THREE.WebGLRenderer({ canvas: kanvas, antialias: ringan, powerPreference: 'high-performance' });
  r.shadowMap.enabled = true; r.shadowMap.type = ringan ? THREE.PCFShadowMap : THREE.PCFShadowMap; r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.02; r.info.autoReset = false;
  ukuran.anisotropi = Math.min(8, r.capabilities.getMaxAnisotropy());
  const ambil = async (u, b) => { const j = await (await fetch(u)).json(); maju(b); return j; };
  const [cahaya, tKanan, tKiri] = await Promise.all([ambil('./assets/cahaya.json', 0.3), ...['kanan', 'kiri'].map((n) => muatTangan(n, ringan ? 'ringan' : 'tinggi').then((t) => (maju(0.1), t))), muatTekstur((d) => maju(d * 0.4)), muatMakanan(), muatLabel()]);

  const adegan = new THREE.Scene(); adegan.background = new THREE.Color(0x05060a); adegan.fog = new THREE.Fog(0x07080c, 7, 20);
  { // pantulan lampu malam dari HDRI Poly Haven
    const buf = Uint8Array.from(atob(cahaya.hdr), (c) => c.charCodeAt(0)).buffer, d = new HDRLoader().setDataType(THREE.HalfFloatType).parse(buf);
    const t = new THREE.DataTexture(d.data, d.width, d.height, THREE.RGBAFormat, d.type); t.mapping = THREE.EquirectangularReflectionMapping; t.minFilter = t.magFilter = THREE.LinearFilter; t.flipY = true; t.colorSpace = THREE.LinearSRGBColorSpace; t.needsUpdate = true;
    const p = new THREE.PMREMGenerator(r); adegan.environment = p.fromEquirectangular(t).texture; adegan.environmentIntensity = 0.55; adegan.environmentRotation.y = 0.6; p.dispose(); t.dispose();
  }
  adegan.add(new THREE.HemisphereLight(0x5a6478, 0x3a2a1a, 0.9));
  { const isi = new THREE.DirectionalLight(0xffe2c4, 0.42); isi.position.set(-0.3, 1.2, 1.4); adegan.add(isi); }
  const kamera = new THREE.PerspectiveCamera(60, 1, 0.03, 60), dasarMata = new V(0, 0.67, 0.69);
  const lampu = buatLampu(ringan), api = new Api(ringan), kompor = buatKompor(), wajan = buatWajan(), sutil = buatSutil(), nasi = new Nasi(ringan);
  api.grup.position.copy(DASAR).setY(0); adegan.add(buatRombong(ringan), buatJalan(ringan), lampu.grup, api.grup, kompor, wajan.grup, sutil.grup, nasi.grup); maju(0.1);
  const kanan = new Lengan(tKanan), kiri = new Lengan(tKiri, true); adegan.add(kanan.grup, kiri.grup); maju(0.1);

  // efek kamera
  let komposer = null, bloom = null;
  if (!ringan) {
    komposer = new EffectComposer(r, new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 })); komposer.addPass(new RenderPass(adegan, kamera));
    bloom = new UnrealBloomPass(new THREE.Vector2(4, 4), 0.32, 0.55, 1.15); komposer.addPass(bloom); komposer.addPass(new OutputPass());
    komposer.addPass(komposer.film = new ShaderPass({ uniforms: { tDiffuse: { value: null }, t: { value: 0 } }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform sampler2D tDiffuse;uniform float t;varying vec2 u;float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}void main(){vec4 c=texture2D(tDiffuse,u);vec2 d=u-.5;c.rgb=mix(c.rgb,c.rgb*c.rgb*(3.-2.*c.rgb),.42);float l=dot(c.rgb,vec3(.3,.59,.11));c.rgb=mix(vec3(l),c.rgb,1.13);c.rgb*=1.-dot(d,d)*.62;c.rgb+=(h(u*vec2(913.,517.)+t)-.5)*.022;gl_FragColor=c;}' }));
  }
  let rasio = Math.min(devicePixelRatio || 1, ringan ? 1.5 : 1.75);
  const ubah = () => { const w = innerWidth, h = innerHeight; r.setPixelRatio(rasio); r.setSize(w, h, false); komposer?.setPixelRatio(rasio); komposer?.setSize(w, h); bloom?.setSize(w * rasio / 2, h * rasio / 2); kamera.aspect = w / h; kamera.fov = w / h > 1.9 ? 56 : w / h < 1.5 ? 68 : 61; const geser = h < 520 ? 0.09 : 0; if (geser) kamera.setViewOffset(w, h, 0, h * geser, w, h); else kamera.clearViewOffset(); kamera.updateProjectionMatrix(); };
  addEventListener('resize', ubah); ubah();

  // ---------- keadaan permainan ----------
  const k = new Kontrol(kanvas); let waktu = 0, tLempar = -1, sudahLempar = false, tekan = 0;
  const wok = { p: DASAR.clone(), q: new THREE.Quaternion(), goyang: new V(), kecG: new V() }, wok0 = { p: DASAR.clone(), q: new THREE.Quaternion() };
  const PEGANG = { x: 0.29, y: 0.177, z: 0.365, sx: 0.22, sz: 0.56 }; // tangan dan siku kanan terhadap wajan; siku harus di sisi dalam gagang, kalau tidak tangan terlihat terpelintir
  const alat = { p: new V(0.05, 0.05, 0), q: new THREE.Quaternion(), titik: new V(0.05, 0, 0.02), kec: new V(), putar: 0, miring: 0 }, alat0 = { p: alat.p.clone(), q: alat.q.clone() };
  const X = new V(), Y = new V(), Z = new V(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), a = new V(), b = new V(), c = new V(), SX = new V(1, 0, 0), mata = new THREE.Euler(0, 0, 0, 'YXZ'); let lihatX = 0, lihatY = 0;
  k.padaLempar = () => { if (tLempar < 0) { tLempar = 0; sudahLempar = false; selesai('lempar'); } };
  k.padaApi = (i) => { api.tingkat = i; document.querySelectorAll('[data-api]').forEach((e) => e.setAttribute('aria-pressed', e.dataset.api == i)); };
  k.padaAduk = () => selesai('aduk');
  document.querySelectorAll('[data-api]').forEach((e) => e.addEventListener('click', () => { k.aturApi(+e.dataset.api); e.blur(); })); $('#lempar').addEventListener('pointerdown', (e) => { e.preventDefault(); k.padaLempar(); });
  const petunjuk = { aduk: 0, lempar: 0 }; function selesai(n) { if (++petunjuk[n] === (n === 'aduk' ? 60 : 2)) document.querySelectorAll(`[data-petunjuk=${n}]`).forEach((e) => e.classList.add('sudah')); }

  // gerak wajan saat dilempar: [waktu, y, z, miring]
  const JEJAK = [[0, 0, 0, 0], [0.13, 0.012, -0.045, -0.1], [0.27, 0.07, 0.035, 0.36], [0.42, 0.062, 0.0, 0.1], [0.62, 0.05, -0.012, 0.03], [0.74, 0.022, 0, 0], [0.92, 0, 0, 0]];
  const jejak = (t, i) => { let n = 0; while (n < JEJAK.length - 2 && t > JEJAK[n + 1][0]) n++; const A = JEJAK[n], B = JEJAK[n + 1], u = lunak(jepit((t - A[0]) / (B[0] - A[0]), 0, 1)); return A[i] + (B[i] - A[i]) * u; };

  function langkah(dt) {
    waktu += dt; k.perbarui(kamera, wok.p);
    // wajan
    wok0.p.copy(wok.p); wok0.q.copy(wok.q); let ly = 0, lz = 0, lm = 0;
    if (tLempar >= 0) { tLempar += dt; ly = jejak(tLempar, 1); lz = jejak(tLempar, 2); lm = jejak(tLempar, 3); if (!sudahLempar && tLempar > 0.235) { sudahLempar = true; nasi.f.lempar({ p: wok.p.toArray(), q: wok.q.toArray() }, 0.92 + 0.12 * Math.random()); if (k.api === 2) api.sambarkan(1.35); else if (k.api === 1) api.sambarkan(0.45); } if (tLempar > 0.95) tLempar = -1; }
    const dorong = tekan * Math.min(1, nasi.f.kontakSutil / 30); a.copy(alat.kec).multiplyScalar(dorong * 1.4).setY(0); wok.kecG.addScaledVector(a, dt).addScaledVector(wok.goyang, -dt * 260).multiplyScalar(Math.exp(-dt * 17)); wok.goyang.addScaledVector(wok.kecG, dt).clampLength(0, 0.006);
    wok.p.copy(DASAR).add(wok.goyang); wok.p.y += ly; wok.p.z += lz; wok.q.setFromAxisAngle(SX, lm); Q.setFromAxisAngle(Z.set(0, 0, 1), -wok.goyang.x * 2.2); wok.q.multiply(Q);
    wajan.grup.position.copy(wok.p); wajan.grup.quaternion.copy(wok.q);

    // sutil: mengejar titik bidik, terasa lebih berat saat menekan nasi
    alat0.p.copy(alat.p); alat0.q.copy(alat.q); const lempar = tLempar >= 0 && tLempar < 0.82, turun = k.tekan && !lempar ? 1 : 0; tekan += (turun - tekan) * Math.min(1, dt * 15);
    const laju = lempar ? 7 : 24 - 9 * dorong; a.set(k.bidik.x, 0, k.bidik.y); if (lempar) a.set(0.2, 0, 0.1); b.copy(alat.titik); alat.titik.lerp(a, 1 - Math.exp(-dt * laju)); c.subVectors(alat.titik, b).divideScalar(Math.max(dt, 1e-3)); alat.kec.lerp(c, Math.min(1, dt * 16));
    const px = alat.titik.x, pz = alat.titik.z, Rs = WAJAN.Rs, ry = Rs - Math.sqrt(Rs * Rs - px * px - pz * pz); Y.set(-px, Rs - ry, -pz).normalize();
    a.set(PEGANG.x + px * 0.35, PEGANG.y, PEGANG.z + pz * 0.35).sub(c.set(px, ry, pz)); b.copy(Y).multiplyScalar(0.45); b.y += 0.55; b.normalize(); // bilah hanya setengah mengikuti lengkung wajan, supaya gagang tidak ikut rebah
    Z.copy(a).addScaledVector(b, -a.dot(b)).normalize(); X.crossVectors(b, Z); M.makeBasis(X, b, Z);
    const vx = alat.kec.dot(X), vz = alat.kec.dot(Z), arahX = jepit(vx / 0.28, -1, 1), tarik = jepit(vz / 0.3, -1, 1), hl = Math.min(1, dt * 13), bergerak = Math.min(1, Math.hypot(vx, vz) / 0.08);
    alat.putar += ((-arahX * RASA.tegak * tekan) - alat.putar) * hl * (0.15 + 0.85 * bergerak); alat.miring += (((tarik > 0 ? -0.62 * tarik : -0.2 * tarik) * tekan - 0.05) - alat.miring) * hl * (0.15 + 0.85 * bergerak);
    alat.q.setFromRotationMatrix(M).multiply(Q.setFromAxisAngle(SX, alat.miring)).multiply(Q.setFromAxisAngle(sutil.arah, alat.putar));
    // gagang tidak pernah berdiri tegak, supaya genggamannya tetap masuk akal
    b.copy(sutil.arah).applyQuaternion(alat.q); const naik = Math.asin(jepit(b.y, -1, 1)); if (naik > 0.58) alat.q.premultiply(Q.setFromAxisAngle(c.set(-b.z, 0, b.x).normalize(), -(naik - 0.58) * 0.85));
    X.set(1, 0, 0).applyQuaternion(alat.q); Z.set(0, 0, 1).applyQuaternion(alat.q); a.set(0, 1, 0).applyQuaternion(alat.q); const jangkau = BILAH.lebar * Math.abs(X.dot(Y)) + BILAH.panjang * Math.abs(Z.dot(Y)) + 0.003 * Math.abs(a.dot(Y)) + 0.0025;
    alat.p.set(px, ry, pz).addScaledVector(Y, jangkau * (0.35 + 0.65 * 1)).add(DASAR).add(wok.goyang); alat.p.y += (1 - tekan) * 0.075 + (lempar ? 0.055 * lunak(jepit(tLempar / 0.2, 0, 1)) * lunak(jepit((0.82 - tLempar) / 0.2, 0, 1)) : 0);
    sutil.grup.position.copy(alat.p); sutil.grup.quaternion.copy(alat.q);

    nasi.f.maju(dt, { p: wok0.p.toArray(), q: wok0.q.toArray() }, { p: wok.p.toArray(), q: wok.q.toArray() }, { p: alat0.p.toArray(), q: alat0.q.toArray() }, { p: alat.p.toArray(), q: alat.q.toArray(), aktif: !lempar });
    api.maju(dt, waktu); lampu.spot.intensity = 3.4 + 0.05 * Math.sin(waktu * 47);

    // tangan mengikuti gagang
    a.copy(sutil.pusat).applyQuaternion(alat.q).add(alat.p); b.copy(sutil.arah).applyQuaternion(alat.q).negate(); kanan.atur(a, b, c.set(PEGANG.sx + (a.x - 0.2) * 0.6, 0.17 + (a.y - 0.17) * 0.4, PEGANG.sz + (a.z - 0.2) * 0.6));
    a.copy(wajan.genggam).applyQuaternion(wok.q).add(wok.p); b.copy(wajan.arah).applyQuaternion(wok.q).negate(); kiri.atur(a, b, c.set(-0.37, 0.12 + ly * 0.4, 0.55));

    // kepala menoleh sedikit mengikuti tangan
    const tx = k.sentuh ? k.bidik.x * 2.2 : k.ndc.x, ty = k.sentuh ? -k.bidik.y * 2 : k.ndc.y; lihatX += (tx - lihatX) * Math.min(1, dt * 3.2); lihatY += (ty - lihatY) * Math.min(1, dt * 3.2);
    mata.set(-0.655 + lihatY * 0.045 + ly * 0.35, -lihatX * 0.085, 0); kamera.quaternion.setFromEuler(mata); kamera.position.copy(dasarMata); kamera.position.x += lihatX * 0.022; kamera.position.y += Math.sin(waktu * 1.35) * 0.0016 + ly * 0.12; kamera.updateMatrixWorld();
  }
  function gambar() { r.info.reset(); nasi.gambar(); if (komposer) { komposer.film.uniforms.t.value = waktu % 7; komposer.render(); } else r.render(adegan, kamera); }

  nasi.f.isi([DASAR.x, DASAR.y, DASAR.z]); k.padaApi(k.api); { const w = { p: wok.p.toArray(), q: wok.q.toArray() }, s = { p: [9, 9, 9], q: [0, 0, 0, 1], aktif: false }; for (let i = 0; i < 110; i++) nasi.f.maju(1 / 50, w, w, s, s); }
  const tombol = $('#detail'); tombol.querySelector('b').textContent = ringan ? 'ringan' : 'tinggi'; tombol.addEventListener('click', () => { ingat('detail', ringan ? 'tinggi' : 'ringan'); location.reload(); });
  langkah(1 / 60); maju(1); document.body.classList.add('siap'); document.body.classList.toggle('sentuh', k.sentuh);
  if (uji) { window.game = { THREE, RASA, PEGANG, kanan, kiri, r, k, kamera, adegan, nasi, api, wok, alat, lampu, langkah, gambar, maju: (s, f) => { const n = Math.round(s * 60); for (let i = 0; i < n; i++) { f?.(i / 60); langkah(1 / 60); } } }; document.title = 'siap'; return; }

  let lama = performance.now(), n = 0, t0 = lama, lambat = 0; const teks = $('#fps');
  r.setAnimationLoop((t) => {
    const dt = Math.min(0.05, Math.max(0.001, (t - lama) / 1000)); lama = t; langkah(dt); gambar(); n++;
    if (t - t0 > 1000) { const f = n * 1000 / (t - t0); teks.textContent = Math.round(f); n = 0; t0 = t; document.body.classList.toggle('sentuh', k.sentuh);
      // turunkan ketajaman pelan-pelan kalau perangkat kewalahan
      if (f < 42 && !document.hidden) { if (++lambat >= 2 && rasio > 0.8) { rasio = Math.max(0.75, rasio * 0.85); lambat = 0; ubah(); } } else lambat = 0; }
  });
  document.addEventListener('visibilitychange', () => { lama = t0 = performance.now(); n = 0; });
}
mulai().catch((e) => { console.error(e); $('#muat p').textContent = 'Game gagal dimuat. Coba buka di Chrome atau Safari versi terbaru.'; });
