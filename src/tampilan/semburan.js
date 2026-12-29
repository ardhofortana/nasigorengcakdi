// Api dan asap dari simulasi Blender, diputar sebagai lembar gambar bergerak (lihat alat/api).
// Tiap petak punya data arah gerak, jadi peralihan antarframe digeser mengikuti alirannya, bukan cuma dilebur.
import * as THREE from 'three';
import { WAJAN } from '../inti/fisika.js';
import { DASAR } from './wajan.js';

const TUNDUK = 0.655, SIN = Math.sin(TUNDUK), COS = Math.cos(TUNDUK), NAMA = ['sambar', 'lidah', 'asap', 'kepul'], ACAK = () => (Math.random() < 0.5 ? -1 : 1);
let data = null;
export async function muatSemburan(ringan) {
  const L = new THREE.TextureLoader(), t = async (u) => { const x = await L.loadAsync(`./assets/api/${u}.webp`); x.generateMipmaps = false; x.minFilter = x.magFilter = THREE.LinearFilter; return x; };
  data = Object.fromEntries(await Promise.all(NAMA.map(async (n) => { const [info, warna, gerak] = await Promise.all([fetch(`./assets/api/${n}.json`).then((r) => r.json()), t(ringan ? `${n}_kecil` : n), t(`${n}_gerak`)]); return [n, { ...info, gerakMaks: info.gerak, warna, gerak }]; })));
}

const VERTEKS = 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
// asap memudar saat mendekati isi wajan, supaya lembarnya tidak memotong nasi dengan garis lurus
const VERTEKS_ASAP = 'varying vec2 u;varying vec3 w;void main(){u=uv;vec4 q=modelMatrix*vec4(position,1.);w=q.xyz;gl_Position=projectionMatrix*viewMatrix*q;}';
const LEMBUT = `a*=smoothstep(.02,.13,max(${WAJAN.Rs.toFixed(5)}-distance(w,vec3(${DASAR.x.toFixed(4)},${(DASAR.y + WAJAN.Rs).toFixed(5)},${DASAR.z.toFixed(4)})),w.y-${(DASAR.y + WAJAN.D).toFixed(4)}));`;
const PETAK = `uniform sampler2D warna,gerak;uniform vec2 kisi;uniform float f,skala,putar;varying vec2 u;
vec2 letak(float i,vec2 q,vec2 tepi){float b=floor(i/kisi.x+.0001);q=clamp(q,tepi,1.-tepi);return vec2((i-b*kisi.x+q.x)/kisi.x,1.-(b+1.-q.y)/kisi.y);}
vec2 arus(float i,vec2 q){vec2 a=letak(i,q,vec2(.03));return (vec2(texture2D(gerak,vec2(a.x,.5+a.y*.5)).r,texture2D(gerak,vec2(a.x,a.y*.5)).r)*255.-128.)/127.*skala;}
vec4 semburan(vec2 q){float N=kisi.x*kisi.y,i=floor(f),t=f-i,j=i+1.;if(putar>.5){i=mod(i,N);j=mod(j,N);}else{i=min(i,N-1.);j=min(j,N-1.);}
vec4 a=texture2D(warna,letak(i,q-arus(i,q)*t,vec2(.006))),b=texture2D(warna,letak(j,q+arus(j,q)*(1.-t),vec2(.006)));return mix(a*a,b*b,t);}`;
const AKHIR = '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n';

// Bidang tempat gambar diproyeksikan kembali. `jauh(x)` = jarak bidang dari pusat wajan, menjauhi pemain
function tirai(bingkai, jauh, nx = 28) {
  const [x0, x1, u0, u1] = bingkai, g = new THREE.PlaneGeometry(1, 1, nx, 1), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const x = x0 + (P.getX(i) + 0.5) * (x1 - x0), u = u0 + (P.getY(i) + 0.5) * (u1 - u0), y = jauh(x); P.setXYZ(i, x, (u - y * SIN) / COS, -y); } return g;
}
const seragam = (d) => ({ warna: { value: d.warna }, gerak: { value: d.gerak }, kisi: { value: new THREE.Vector2(...d.kisi) }, f: { value: 0 }, putar: { value: d.putar ? 1 : 0 }, k: { value: 0 } });

export class Semburan {
  constructor(ringan) {
    this.grup = new THREE.Group(); this.grup.position.y = DASAR.y + WAJAN.D; const R = 0.3, bibir = (r) => (x) => Math.sqrt(Math.max(0, r * r - x * x)); this.kobar = 0; this.jeda = 6;
    // versi tinggi mencampur warna sebelum koreksi layar, jadi asap tampak lebih pekat dan api lebih redup; keduanya diseimbangkan di sini
    const TERANG = ringan ? { sambar: 1.05, lidah: 1.7 } : { sambar: 1.5, lidah: 2.3 }; this.pekat = ringan ? 1 : 0.42;
    // api: menambah cahaya sekaligus sedikit menutupi latarnya, supaya tetap jingga di depan kayu yang terang
    const api = (n, r, terang, tepi) => { const d = data[n], u = { ...seragam(d), skala: { value: d.gerakMaks }, maks: { value: d.maks } }, m = new THREE.Mesh(tirai(d.bingkai, bibir(r)), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, side: THREE.DoubleSide, uniforms: u, vertexShader: VERTEKS,
      fragmentShader: `${PETAK}uniform float k,maks;void main(){vec3 c=semburan(u).rgb;float l=max(c.r,max(c.g,c.b)),kikis=(1.-min(k,1.))*.32;float x=abs(u.x-.5)*2.;c*=smoothstep(kikis,kikis+.10+.2*kikis,l)*mix(.55,1.,min(k,1.))*maks*${(terang * TERANG[n]).toFixed(2)}*smoothstep(1.,${tepi.toFixed(2)},x);c*=mix(vec3(1.,.72,.45),vec3(1.,.93,.8),smoothstep(.1,.8,l));gl_FragColor=vec4(c,smoothstep(0.,.55,max(c.r,c.g))*${ringan ? '.38' : '.75'});${AKHIR}}` })); m.renderOrder = 6; m.visible = false; m.frustumCulled = false; this.grup.add(m); return { m, u, d }; };
    this.sambar = api('sambar', R * 0.985, 0.5, 0.8); this.sambar.t = 9; this.sambar.kuat = 0; this.lidah = api('lidah', R * 1.02, 0.62, 0.62); this.lidah.t = Math.random() * 9;
    // asap: menutupi, diterangi bohlam dari atas dan api dari bawah; menggelap kalau isinya hangus
    this.hangus = { value: 0 };
    const asap = (n, y, laju, cermin) => { const d = data[n], u = { ...seragam(d), skala: { value: d.gerakMaks }, bara: { value: 0 }, hangus: this.hangus }, m = new THREE.Mesh(tirai(d.bingkai, () => y, 1), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: u, vertexShader: VERTEKS_ASAP,
      fragmentShader: `${PETAK}varying vec3 w;uniform float k,bara,hangus;void main(){vec4 s=semburan(u);float b=clamp(s.a,0.,.995),l=s.r/max(b,.004),a=1.-pow(1.-b,k);${LEMBUT}vec3 c=vec3(1.,.86,.66)*(.13+.78*l)+vec3(1.,.36,.08)*bara*(1.-u.y)*(1.-u.y)*.9;c*=mix(vec3(1.),vec3(.40,.39,.41),hangus);gl_FragColor=vec4(c,a);${AKHIR}}` })); m.renderOrder = 5; m.visible = false; m.frustumCulled = false; m.scale.x = cermin; this.grup.add(m); return { m, u, d, laju, t: Math.random() * 40, kuat: 0 }; };
    this.asap = ringan ? [asap('asap', -0.04, 1, 1)] : [asap('asap', -0.06, 0.94, 1), asap('asap', 0.03, 1.17, -1)]; this.kepul = [asap('kepul', -0.02, 1, 1), asap('kepul', 0.0, 1, -1)]; for (const e of this.kepul) e.t = 99; this.giliran = 0; this.lambat = 0; this.tampung = 0; this.sela = 9;
  }
  // api menyambar sekali; tidak memotong sambaran yang lebih besar
  sambarkan(kuat) { const s = this.sambar, d = s.d, sisa = s.t * d.fps < 14 ? s.kuat : 0; if (kuat < sisa) return; s.t = 0; s.kuat = Math.min(1.15, kuat); { const q = Math.min(1, kuat); s.m.scale.set(ACAK() * (0.8 + 0.12 * q), 0.4 + 0.42 * q, 1); } }
  kepulkan(kuat) { this.sela = 0; this.tampung = 0; const e = this.kepul[this.giliran = 1 - this.giliran]; e.t = 0; e.kuat = kuat; e.m.scale.x = ACAK(); }
  // besar = nyala kompor 0..1, isi = ada yang bisa terbakar, uap = pekatnya asap, desis = kerasnya desis, siraman = ml cairan yang baru mengenai wajan panas
  maju(dt, { besar, isi, uap, desis, siraman }) {
    const s = this.sambar, n = s.d.kisi[0] * s.d.kisi[1]; s.t += dt; const f = s.t * s.d.fps; s.u.f.value = Math.min(f, n - 1); s.m.visible = f < n - 1; s.u.k.value = s.kuat; const i = Math.min(n - 2, Math.floor(f)), t = f - i, A = s.d.terang; this.kobar = f < n - 1 ? (A[i] + (A[i + 1] - A[i]) * t) * s.kuat : 0;
    this.jeda -= dt; if (this.jeda <= 0) { this.jeda = 5 + Math.random() * 6; if (besar > 0.9 && isi > 0.3) this.sambarkan(0.22 + 0.2 * Math.random()); }
    const l = this.lidah, kl = THREE.MathUtils.smoothstep(besar, 0.62, 1) * (0.72 + 0.14 * Math.sin(l.t * 2.1) + 0.12 * Math.sin(l.t * 5.3 + 1)); l.t += dt; l.u.f.value = (l.t * l.d.fps) % (l.d.kisi[0] * l.d.kisi[1]); l.u.k.value = kl; l.m.visible = kl > 0.02; l.m.scale.y = 0.42 + 0.4 * kl; this.nyala = kl;
    for (const e of this.asap) { e.t += dt * e.laju * (0.8 + 0.35 * besar); e.u.f.value = (e.t * e.d.fps) % (e.d.kisi[0] * e.d.kisi[1]); e.u.k.value = uap * this.pekat; e.u.bara.value = kl * 0.35 + this.kobar; e.m.visible = uap > 0.01; }
    this.sela += dt; this.tampung = this.tampung * Math.exp(-dt * 0.8) + siraman;
    if (this.sela > 0.85 && (desis - this.lambat > 0.16 || this.tampung > 1.6)) { this.kepulkan(Math.min(1, 0.4 + Math.max(desis - this.lambat, 0) + 0.05 * this.tampung)); this.lambat = desis; } this.lambat += (desis - this.lambat) * Math.min(1, dt * 1.3);
    for (const e of this.kepul) { const m = e.d.kisi[0] * e.d.kisi[1]; e.t += dt; const g = e.t * e.d.fps; e.m.visible = g < m - 1; e.u.f.value = Math.min(g, m - 1); e.u.k.value = e.kuat * 1.15 * Math.sqrt(this.pekat) * Math.min(1, (m - 1 - g) / 12); e.u.bara.value = kl * 0.35 + this.kobar; }
  }
}
