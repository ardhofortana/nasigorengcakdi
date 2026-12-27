// Api biru di pembakar dan cahayanya; api sambar, lidah api, dan asap ada di semburan.js.
import * as THREE from 'three';
import { Semburan } from './semburan.js';
const DERAU = `float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float f4(vec2 p){return n(p)*.5+n(p*2.1+3.)*.27+n(p*4.3+9.)*.15+n(p*8.7)*.08;}`;

export class Api {
  constructor(ringan) {
    this.grup = new THREE.Group(); this.waktu = { value: 0 }; this.besar = { value: 0.5 }; this.kobar = { value: 0 };
    // lidah api biru di sekeliling pembakar
    const n = 40, plane = new THREE.PlaneGeometry(1, 1, 1, 6).translate(0, 0.5, 0), g = new THREE.InstancedBufferGeometry(); g.index = plane.index; g.attributes.position = plane.attributes.position; g.attributes.uv = plane.attributes.uv;
    const a = new Float32Array(n * 4); for (let i = 0; i < n; i++) { a[i * 4] = i / n * 6.2832; a[i * 4 + 1] = i % 2 ? 0.08 : 0.055; a[i * 4 + 2] = Math.random(); a[i * 4 + 3] = 0.8 + Math.random() * 0.5; }
    g.setAttribute('a', new THREE.InstancedBufferAttribute(a, 4)); g.instanceCount = n;
    const biru = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { t: this.waktu, b: this.besar },
      vertexShader: `attribute vec4 a;uniform float t,b;varying vec2 u;varying float s;varying float y;void main(){u=uv;s=a.z;float L=mix(.03,.115,b)*a.w*(.88+.12*sin(t*23.+a.z*40.));vec3 o=vec3(cos(a.x),0.,sin(a.x));float k=position.y;vec3 p=o*(a.y+k*L*mix(.5,1.15,smoothstep(.2,1.,k)))+vec3(0.,min(k*L*.95,.045)+.0,0.);vec3 sd=vec3(-o.z,0.,o.x);y=k;vec4 mv=modelViewMatrix*vec4(p,1.);vec3 d=normalize((modelViewMatrix*vec4(sd,0.)).xyz);vec3 up=normalize((modelViewMatrix*vec4(o*.6+vec3(0,.6,0),0.)).xyz);vec3 sdv=normalize(mix(cross(up,vec3(0,0,1)),d,.3));mv.xyz+=sdv*position.x*mix(.016,.03,b);gl_Position=projectionMatrix*mv;}`,
      fragmentShader: `uniform float t,b;varying vec2 u;varying float s,y;${DERAU}void main(){float x=abs(u.x-.5)*2.;x+=(n(vec2(u.x*3.+s*9.,u.y*3.-t*6.))-.5)*.5*u.y;float w=mix(.85,.05,pow(u.y,.8));float m=smoothstep(w,w*.25,x);float ujung=smoothstep(.55,1.,u.y);vec3 c=mix(vec3(.12,.32,1.6),vec3(.35,.7,2.2),smoothstep(.5,0.,x));c=mix(c,vec3(1.9,.62,.12),ujung*smoothstep(.45,.9,b)*(.5+.5*s));gl_FragColor=vec4(c*m*(1.-u.y*.55)*mix(.7,1.15,b),1.);}` });
    const m = new THREE.Mesh(g, biru); m.frustumCulled = false; m.position.y = -0.095; this.grup.add(m);
    this.semburan = new Semburan(ringan); this.grup.add(this.semburan.grup); this.uapKuat = { value: 0.5 }; this.isi = 0; this.desis = 0; this.siraman = 0; // api sambar, lidah api, dan asap
    // cahaya
    this.lampuBawah = new THREE.PointLight(0x7fa0ff, 0.2, 1.2, 2); this.lampuBawah.position.set(0, -0.066, 0.0);
    this.lampuApi = new THREE.PointLight(0xff8a30, 0, 2.4, 2); this.lampuApi.position.set(0.1, 0.3, -0.27);
    this.grup.add(this.lampuBawah, this.lampuApi); this.target = 0.5;
  }
  set tingkat(x) { this.target = x < 1 ? 0.12 + 0.38 * x : 0.5 + 0.5 * (x - 1); } // 0 kecil, 1 sedang, 2 besar; boleh di antaranya
  sambarkan(kuat) { this.semburan.sambarkan(kuat); }
  maju(dt, t) {
    this.waktu.value = t; this.besar.value += (this.target - this.besar.value) * Math.min(1, dt * 5); const b = this.besar.value, S = this.semburan;
    S.maju(dt, { besar: b, isi: this.isi, uap: this.uapKuat.value, desis: this.desis, siraman: this.siraman }); const k = this.kobar.value = Math.min(1, S.kobar);
    const getar = 0.86 + 0.14 * Math.sin(t * 31) * Math.sin(t * 17.3); this.lampuBawah.intensity = (0.05 + 0.16 * b) * getar; this.lampuBawah.color.setHSL(b > 0.75 ? 0.07 : 0.61, 0.9, 0.62);
    this.lampuApi.intensity = (k * 0.34 + S.nyala * 0.05) * getar;
  }
}
