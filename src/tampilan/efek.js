// Efek kamera mode Tinggi: pendar bohlam, warna film, dan penghalus tepi. Bendanya digambar sekali ke layar antara
// dengan penghalus tepi 4x, lalu semua sisanya dikerjakan dalam satu lintasan ke layar. EffectComposer bawaan three.js
// memakai penghalus tepi di setiap tahap, dan di MacBook Air itu saja menghabiskan 40% waktu kartu grafis.
import * as THREE from 'three';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';

// pendar bawaan, tapi hasilnya dibiarkan di gambarnya sendiri, tidak ditimpakan kembali ke layar antara
class Pendaran extends UnrealBloomPass {
  hitung(r, sumber) {
    const q = this._fsQuad, ke = (bahan, tujuan) => { q.material = bahan; r.setRenderTarget(tujuan); q.render(r); };
    this.highPassUniforms.tDiffuse.value = sumber; this.highPassUniforms.luminosityThreshold.value = this.threshold; ke(this.materialHighPassFilter, this.renderTargetBright); let masuk = this.renderTargetBright;
    for (let i = 0; i < this.nMips; i++) { const m = this.separableBlurMaterials[i], u = m.uniforms; u.colorTexture.value = masuk.texture; u.direction.value = UnrealBloomPass.BlurDirectionX; ke(m, this.renderTargetsHorizontal[i]); u.colorTexture.value = this.renderTargetsHorizontal[i].texture; u.direction.value = UnrealBloomPass.BlurDirectionY; ke(m, masuk = this.renderTargetsVertical[i]); }
    const c = this.compositeMaterial.uniforms; c.bloomStrength.value = this.strength; c.bloomRadius.value = this.radius; ke(this.compositeMaterial, this.renderTargetsHorizontal[0]); return this.renderTargetsHorizontal[0].texture;
  }
}

const AKHIR = { vertexShader: 'precision highp float;uniform mat4 modelViewMatrix,projectionMatrix;attribute vec3 position;attribute vec2 uv;varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `precision highp float;uniform sampler2D gambar,pendar;uniform float t;varying vec2 u;
#include <tonemapping_pars_fragment>
#include <colorspace_pars_fragment>
float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
void main(){vec4 c=texture2D(gambar,u);c.rgb+=texture2D(pendar,u).rgb;c.rgb=ACESFilmicToneMapping(c.rgb);c=sRGBTransferOETF(c);
vec2 d=u-.5;c.rgb=mix(c.rgb,c.rgb*c.rgb*(3.-2.*c.rgb),.42);float l=dot(c.rgb,vec3(.3,.59,.11));c.rgb=mix(vec3(l),c.rgb,1.13);c.rgb*=1.-dot(d,d)*.62;c.rgb+=(h(u*vec2(913.,517.)+t)-.5)*.022;gl_FragColor=vec4(c.rgb,1.);}` };

export class Efek {
  constructor(r) {
    this.r = r; this.layar = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4, resolveDepthBuffer: false }); this.bloom = new Pendaran(new THREE.Vector2(4, 4), 0.32, 0.55, 1.15);
    this.akhir = new FullScreenQuad(new THREE.RawShaderMaterial({ ...AKHIR, uniforms: { gambar: { value: this.layar.texture }, pendar: { value: null }, t: { value: 0 }, toneMappingExposure: { value: 1 } }, depthTest: false, depthWrite: false }));
  }
  ukuran(w, h) { this.layar.setSize(w, h); this.bloom.setSize(w / 2, h / 2); }
  // 0 = tanpa penghalus tepi; dipakai halaman ukur
  halus(n) { this.layar.samples = n; this.layar.dispose(); }
  render(adegan, kamera, waktu) {
    const { r } = this, u = this.akhir.material.uniforms; r.setRenderTarget(this.layar); r.render(adegan, kamera); const bersih = r.autoClear; r.autoClear = false;
    u.pendar.value = this.bloom.hitung(r, this.layar.texture); u.gambar.value = this.layar.texture; u.t.value = waktu % 7; u.toneMappingExposure.value = r.toneMappingExposure; r.setRenderTarget(null); this.akhir.render(r); r.autoClear = bersih;
  }
}
