// Panggung: penggambar WebGL, kamera, pantulan lampu, dan efek kamera. Tidak tahu apa pun tentang permainannya.
import * as THREE from 'three';
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

const FILM = { uniforms: { tDiffuse: { value: null }, t: { value: 0 } }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform sampler2D tDiffuse;uniform float t;varying vec2 u;float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}void main(){vec4 c=texture2D(tDiffuse,u);vec2 d=u-.5;c.rgb=mix(c.rgb,c.rgb*c.rgb*(3.-2.*c.rgb),.42);float l=dot(c.rgb,vec3(.3,.59,.11));c.rgb=mix(vec3(l),c.rgb,1.13);c.rgb*=1.-dot(d,d)*.62;c.rgb+=(h(u*vec2(913.,517.)+t)-.5)*.022;gl_FragColor=c;}' };

export class Panggung {
  constructor(kanvas, ringan) {
    const r = this.r = new THREE.WebGLRenderer({ canvas: kanvas, antialias: ringan, powerPreference: 'high-performance' }); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.02; r.info.autoReset = false;
    this.ringan = ringan; this.adegan = new THREE.Scene(); this.adegan.background = new THREE.Color(0x05060a); this.adegan.fog = new THREE.Fog(0x07080c, 7, 20); this.kamera = new THREE.PerspectiveCamera(60, 1, 0.03, 60);
    this.adegan.add(new THREE.HemisphereLight(0x5a6478, 0x3a2a1a, 0.9)); const isi = new THREE.DirectionalLight(0xffe2c4, 0.42); isi.position.set(-0.3, 1.2, 1.4); this.adegan.add(isi);
    this.rasio = Math.min(devicePixelRatio || 1, ringan ? 1.5 : 1.75); this.komposer = this.bloom = null; this.padaUbah = () => {};
  }
  // pantulan lampu malam dari HDRI Poly Haven. Hasilnya hanya ada di kartu grafis, jadi dibuat ulang kalau grafisnya sempat mati
  pantulan(hdr) {
    this.hdr ??= new HDRLoader().setDataType(THREE.HalfFloatType).parse(Uint8Array.from(atob(hdr), (c) => c.charCodeAt(0)).buffer); const d = this.hdr, { adegan } = this;
    const t = new THREE.DataTexture(d.data, d.width, d.height, THREE.RGBAFormat, d.type); t.mapping = THREE.EquirectangularReflectionMapping; t.minFilter = t.magFilter = THREE.LinearFilter; t.flipY = true; t.colorSpace = THREE.LinearSRGBColorSpace; t.needsUpdate = true;
    const p = new THREE.PMREMGenerator(this.r); adegan.environment = p.fromEquirectangular(t).texture; adegan.environmentIntensity = 0.55; adegan.environmentRotation.y = 0.6; p.dispose(); t.dispose();
  }
  efek() {
    if (this.ringan) return; const k = this.komposer = new EffectComposer(this.r, new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 })); k.addPass(new RenderPass(this.adegan, this.kamera));
    this.bloom = new UnrealBloomPass(new THREE.Vector2(4, 4), 0.32, 0.55, 1.15); k.addPass(this.bloom); k.addPass(new OutputPass()); k.addPass(k.film = new ShaderPass(FILM));
  }
  ubah() {
    const w = innerWidth, h = innerHeight, { r, kamera, komposer, bloom, rasio } = this; r.setPixelRatio(rasio); r.setSize(w, h, false); komposer?.setPixelRatio(rasio); komposer?.setSize(w, h); bloom?.setSize(w * rasio / 2, h * rasio / 2); kamera.aspect = w / h; kamera.fov = w / h > 1.9 ? 56 : w / h < 1.5 ? 68 : 61;
    const geser = h < 520 ? 0.01 : 0; if (geser) kamera.setViewOffset(w, h, 0, h * geser, w, h); else kamera.clearViewOffset(); this.padaUbah(kamera.fov); kamera.updateProjectionMatrix();
  }
  // perangkatnya kewalahan: ketajamannya diturunkan sedikit
  ringankan() { if (this.rasio > 0.8) { this.rasio = Math.max(0.75, this.rasio * 0.85); this.ubah(); } }
  gambar(waktu) { if (this.komposer) { this.komposer.film.uniforms.t.value = waktu % 7; this.komposer.render(); } else this.r.render(this.adegan, this.kamera); }
}
