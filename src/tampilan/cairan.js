// Yang cair: genangan di dasar wajan, kuning telur, dan kucuran dari mulut botol.
import * as THREE from 'three';
import { WAJAN } from '../inti/fisika.js';
const V = THREE.Vector3, H = THREE.DataUtils.toHalfFloat, DERAU = `float hc(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float nc(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hc(i),hc(i+vec2(1,0)),f.x),mix(hc(i+vec2(0,1)),hc(i+vec2(1,1)),f.x),f.y);}
float fc(vec2 p){return nc(p)*.55+nc(p*2.1+3.)*.28+nc(p*4.3+9.)*.17;}`;

export class Genangan {
  constructor(masak, ringan) {
    this.m = masak; const N = masak.N; this.grup = new THREE.Group(); this.waktu = { value: 0 }; this.didih = { value: 0 };
    const tex = () => { const t = new THREE.DataTexture(new Uint16Array(N * N * 4), N, N, THREE.RGBAFormat, THREE.HalfFloatType); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t; }; this.A = tex(); this.B = tex();
    const S = ringan ? 60 : 110, L = masak.lebar, P = [], I = [], id = new Map(), R = L / 2 - masak.sel * 0.6; for (let j = 0; j <= S; j++) for (let i = 0; i <= S; i++) { const x = (i / S - 0.5) * L, z = (j / S - 0.5) * L; if (Math.hypot(x, z) > R) continue; id.set(j * (S + 1) + i, P.length / 3); P.push(x, 0, z); }
    for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) { const a = id.get(j * (S + 1) + i), b = id.get(j * (S + 1) + i + 1), c = id.get((j + 1) * (S + 1) + i), d = id.get((j + 1) * (S + 1) + i + 1); if ([a, b, c, d].includes(undefined)) continue; I.push(a, c, b, b, c, d); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(P.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3)); g.setIndex(I);
    const bahan = new THREE.MeshPhysicalMaterial({ transparent: true, depthWrite: false, roughness: 0.2, specularIntensity: 0.9, envMapIntensity: 1.1 });
    const bic = `uniform sampler2D cA,cB;vec4 bic(sampler2D t,vec2 u){vec2 s=u*${N.toFixed(1)}-.5,f=fract(s);s-=f;vec2 a=(1.-f)*(1.-f)*(1.-f)/6.,b=(4.-6.*f*f+3.*f*f*f)/6.,c=(1.+3.*f+3.*f*f-3.*f*f*f)/6.,d=f*f*f/6.,g0=a+b,g1=c+d,h0=(s-.5+b/g0)/${N.toFixed(1)},h1=(s+1.5+d/g1)/${N.toFixed(1)};return g0.y*(g0.x*texture2D(t,h0)+g1.x*texture2D(t,vec2(h1.x,h0.y)))+g1.y*(g0.x*texture2D(t,vec2(h0.x,h1.y))+g1.x*texture2D(t,h1));}`;
    bahan.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, { cA: { value: this.A }, cB: { value: this.B }, wc: this.waktu, di: this.didih });
      s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${bic}\nvarying vec2 vC;varying vec3 vP;float tb(vec2 u){vec4 a=bic(cA,u);return a.x+a.y+a.z+a.w+bic(cB,u).y;}`)
        .replace('#include <beginnormal_vertex>', `vC=position.xz/${L.toFixed(3)}+.5;float r2=dot(position.xz,position.xz),Rs=${WAJAN.Rs.toFixed(5)},ya=Rs-sqrt(Rs*Rs-r2),ce=1./${N.toFixed(1)},t0=tb(vC);vec2 gr=vec2(tb(vC+vec2(ce,0.))-tb(vC-vec2(ce,0.)),tb(vC+vec2(0.,ce))-tb(vC-vec2(0.,ce)))*.001/(2.*ce*${L.toFixed(3)});vec3 n0=normalize(vec3(-position.x,Rs-ya,-position.z));vec3 objectNormal=normalize(n0-vec3(gr.x,0.,gr.y));`)
        .replace('#include <begin_vertex>', 'vec3 transformed=vec3(position.x,ya,position.z)+n0*(t0*.001+.0007);vP=transformed;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${bic}\nuniform float wc,di;varying vec2 vC;varying vec3 vP;${DERAU}\nfloat gelembung(vec2 p,float t){vec2 i=floor(p),f=fract(p);float m=0.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(x,y);float h=hc(i+g),k=fract(t*(.5+h)+h*7.);vec2 o=g+.5+.3*vec2(sin(h*40.),cos(h*57.))-f;float R=.34*k*step(.35,h);float d=length(o);float u=max(0.,1.-d*d/(R*R+1e-3));m=max(m,u*u*(1.-smoothstep(.8,1.,k)));}return m;}\nfloat kasarC,tonjolC,bumC;`)
        .replace('#include <color_fragment>', `vec4 a=bic(cA,vC),b=bic(cB,vC);vec2 pm=vP.xz;float n1=fc(pm*90.),n2=fc(pm*260.+7.),o=max(0.,a.x),e=max(0.,a.y),m=clamp(b.x/max(a.y,.02),0.,1.),ku=clamp(b.w/max(a.y,.02),0.,1.);
          float ae=smoothstep(.10,.75,e+(n1-.5)*.55)*mix(.62,.985,max(smoothstep(.0,.55,m),smoothstep(.12,.4,ku)));
          vec3 ce=mix(mix(vec3(.46,.34,.13),vec3(.60,.50,.32),smoothstep(.1,.7,m)),mix(vec3(.66,.25,.008),vec3(.66,.36,.06),m),smoothstep(.10,.55,ku+(n1-.5)*.35));ce=mix(ce,vec3(.42,.17,.03),smoothstep(.62,1.,m)*smoothstep(2.4,.3,e)*smoothstep(.35,.75,n1+.15));
          float as_=1.-exp(-max(0.,a.z-.015+(n1-.5)*.05)*1.9),ak=1.-exp(-max(0.,a.w-.01+(n1-.5)*.04)*2.6),ab=smoothstep(.10,.55,b.y+(n1-.5)*.35),ao=(1.-exp(-max(0.,o-.05)*.30))*.42+smoothstep(.05,.2,o)*.07,ar=clamp(b.z*1.7*smoothstep(.25,.7,n1+b.z*.4),0.,.7);
          vec3 bum=mix(vec3(.165,.088,.024),vec3(.25,.155,.052),smoothstep(.3,.65,n1));bum=mix(bum,vec3(.34,.25,.11),smoothstep(.55,.85,nc(pm*520.))*.4);bum=mix(bum,vec3(.06,.11,.015),smoothstep(.82,.88,nc(pm*430.+21.))*.75);
          vec3 w=vec3(.045,.018,.008);float al=ar;
          #define TIMPA(c,k) {float q=k+al*(1.-k);w=mix(w*al/max(q,1e-3)*(1.-k),c,0.)+c*k/max(q,1e-3);al=q;}
          TIMPA(vec3(.46,.25,.03),ao) TIMPA(ce,ae) TIMPA(vec3(.34,.030,.005)*(.8+.4*n1),as_*.94) TIMPA(vec3(.026,.009,.004),ak*.95) TIMPA(bum,ab*.97)
          if(al<.012)discard;diffuseColor=vec4(w,al);
          float bs=(ao*2.+as_+ak*.7+ab*.3)*(1.-ae)+ae*.35*(1.-m);float gb=di>.02?gelembung(pm*mix(150.,95.,n1),wc*2.4)*di*bs:0.;
          bumC=ab;kasarC=mix(mix(.07,mix(.13,.5,smoothstep(.2,.8,m)),ae),.46,ab);tonjolC=gb*.0007+ae*m*(n1*.0016+n2*.0005)+ab*n1*.0013+(1.-ae)*.00016*sin(pm.x*240.+wc*5.+n1*6.)*sin(pm.y*210.-wc*4.)*di;`)
        .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\nreflectedLight.directSpecular*=1.-.93*bumC;reflectedLight.directDiffuse*=1.-.3*bumC;')
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=kasarC;')
        .replace('#include <normal_fragment_maps>', `{vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition),r1=cross(sy,normal),r2_=cross(normal,sx);float dt_=dot(sx,r1),dx_=dFdx(tonjolC),dy_=dFdy(tonjolC);normal=normalize(abs(dt_)*normal-sign(dt_)*(clamp(dx_,-.0005,.0005)*r1+clamp(dy_,-.0005,.0005)*r2_));}`)
        .replace('#include <opaque_fragment>', '{vec3 sp=reflectedLight.directSpecular+reflectedLight.indirectSpecular;diffuseColor.a=clamp(diffuseColor.a+max(sp.r,max(sp.g,sp.b))*.8*smoothstep(.0,.25,diffuseColor.a),0.,1.);}\n#include <opaque_fragment>');
    };
    const q = this.mesh = new THREE.Mesh(g, bahan); q.receiveShadow = true; q.frustumCulled = false; q.renderOrder = 1; this.grup.add(q);
    this.kuning = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 28, 18), new THREE.MeshPhysicalMaterial({ color: 0xe88407, roughness: 0.14, clearcoat: 0.7, clearcoatRoughness: 0.08 }), 8); this.kuning.castShadow = this.kuning.receiveShadow = true; this.kuning.frustumCulled = false; this.kuning.count = 0; this.grup.add(this.kuning); this._M = new THREE.Matrix4();
  }
  gambar(t) {
    const m = this.m, a = this.A.image.data, b = this.B.image.data, { c_minyak: o, c_telur: e, c_saus: s, c_kecap: k, c_bumbu: u, setengah: h, kerak: r, kuning: y } = m; let ada = false; this.waktu.value = t % 600; this.didih.value = Math.min(1, Math.max(0, (m.suhu - 0.42) * 2.2));
    for (let i = 0, j = 0; i < o.length; i++, j += 4) { if (o[i] + e[i] + s[i] + k[i] + u[i] + r[i] < 0.002) { if (a[j] | a[j + 1] | a[j + 2] | a[j + 3] | b[j] | b[j + 1] | b[j + 2] | b[j + 3]) { a[j] = a[j + 1] = a[j + 2] = a[j + 3] = b[j] = b[j + 1] = b[j + 2] = b[j + 3] = 0; ada = true; } continue; } ada = true; a[j] = H(o[i]); a[j + 1] = H(e[i]); a[j + 2] = H(s[i]); a[j + 3] = H(k[i]); b[j] = H(h[i] * e[i]); b[j + 1] = H(u[i]); b[j + 2] = H(r[i]); b[j + 3] = H(y[i]); }
    this.mesh.visible = ada; if (ada) this.A.needsUpdate = this.B.needsUpdate = true;
    let n = 0; for (const p of m.utuh.slice(0, 8)) { const i = m.petak(p.x, p.z), tb = i < 0 ? 0 : (e[i] + o[i]) * 0.001, l = Math.min(1, p.umur * 6), yy = WAJAN.Rs - Math.sqrt(WAJAN.Rs ** 2 - p.x ** 2 - p.z ** 2); this._M.makeScale(p.r * (0.8 + 0.2 * l), p.r * (0.62 - 0.08 * l), p.r * (0.8 + 0.2 * l)).setPosition(p.x, yy + tb * 0.6 + p.r * 0.28, p.z); this.kuning.setMatrixAt(n++, this._M); } this.kuning.count = n; this.kuning.visible = n > 0; if (n) this.kuning.instanceMatrix.needsUpdate = true;
  }
}

// Kucuran: tabung tipis yang jatuh dari mulut botol; ujung depan dan belakangnya ikut jatuh
const RUAS = 26, SISI = 9;
export class Kucuran {
  constructor() {
    const g = this.geo = new THREE.BufferGeometry(), I = []; g.setAttribute('position', new THREE.BufferAttribute(new Float32Array((RUAS + 1) * SISI * 3), 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array((RUAS + 1) * SISI * 3), 3).setUsage(THREE.DynamicDrawUsage));
    for (let i = 0; i < RUAS; i++) for (let j = 0; j < SISI; j++) { const a = i * SISI + j, b = i * SISI + (j + 1) % SISI, c = a + SISI, d = b + SISI; I.push(a, b, c, b, d, c); } g.setIndex(I);
    this.mat = new THREE.MeshPhysicalMaterial({ roughness: 0.1, clearcoat: 0.6, clearcoatRoughness: 0.08, transparent: true, side: THREE.DoubleSide }); this.mesh = new THREE.Mesh(g, this.mat); this.mesh.frustumCulled = false; this.mesh.castShadow = true; this.mesh.visible = false; this.mesh.renderOrder = 3; this.nyala = false; this.t0 = 0; this.t1 = 0; this.M = new V(); this.v = new V(); this.kena = new V();
  }
  atur(b) { this.b = b; this.mat.color.set(b.warna); this.mat.opacity = b.bening; }
  // hasilnya true bila ujung kucuran sudah menyentuh isi wajan
  maju(dt, buka, M, v, dasar, t) {
    if (buka) { if (!this.nyala) { this.nyala = true; this.t0 = 0; this.t1 = 0; } this.M.copy(M); this.v.copy(v); this.t1 += dt; this.t0 = 0; } else if (this.nyala) { this.t0 += dt; this.t1 += dt; }
    if (!this.nyala) { this.mesh.visible = false; return false; }
    const g = 4.9, jatuh = Math.max(0.01, this.M.y - dasar), T = (this.v.y + Math.sqrt(this.v.y ** 2 + 4 * g * jatuh)) / (2 * g), a = Math.min(this.t0, T), z = Math.min(this.t1, T); if (this.t0 >= T) { this.nyala = false; this.mesh.visible = false; return false; }
    const P = this.geo.attributes.position, N = this.geo.attributes.normal, r0 = this.b.jari;
    for (let i = 0; i <= RUAS; i++) { const u = a + (z - a) * i / RUAS, x = this.M.x + this.v.x * u, y = this.M.y + this.v.y * u - g * u * u, w = this.M.z + this.v.z * u, laju = Math.hypot(this.v.x, this.v.z) + Math.abs(this.v.y) + 9.8 * u + 0.25, r = r0 * (0.42 + 0.62 * Math.sqrt(0.32 / laju)) * (1 + this.b.gelombang * Math.sin(u * 60 - t * 34) + 0.1 * Math.sin(u * 140 - t * 60)) * (i === 0 && this.t0 > 0 ? 0.2 : 1) * (i === RUAS && z < T ? 0.35 : 1);
      for (let j = 0; j < SISI; j++) { const q = j / SISI * 6.2832, c = Math.cos(q), s = Math.sin(q), k = i * SISI + j; P.setXYZ(k, x + c * r, y, w + s * r); N.setXYZ(k, c * 0.72, 0.69, s * 0.72); } }
    P.needsUpdate = N.needsUpdate = true; this.mesh.visible = true; this.kena.set(this.M.x + this.v.x * T, dasar, this.M.z + this.v.z * T); return this.t1 >= T;
  }
}
