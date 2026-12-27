// Api kompor, api menyambar, dan uap.
import * as THREE from 'three';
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
    // api menyambar di bibir wajan
    const kb = new THREE.InstancedBufferGeometry(); kb.index = plane.index; kb.attributes.position = plane.attributes.position; kb.attributes.uv = plane.attributes.uv;
    const daftar = [[0.15, 0.045, -0.24, 0.34], [0.05, 0.045, -0.285, 0.27], [0.235, 0.045, -0.17, 0.24], [0.1, 0.045, -0.27, 0.42], [-0.05, 0.045, -0.29, 0.2]];
    const p = new Float32Array(daftar.flat()); kb.setAttribute('a', new THREE.InstancedBufferAttribute(p, 4)); kb.instanceCount = ringan ? 3 : 5;
    const sambar = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { t: this.waktu, k: this.kobar },
      vertexShader: `attribute vec4 a;uniform float t,k;varying vec2 u;varying float s;void main(){u=uv;s=a.x*17.+a.z*9.;float H=a.w*(.5+.75*k);vec4 mv=modelViewMatrix*vec4(a.xyz+vec3(.02,0.,0.)*sin(t*5.+s),1.);vec3 up=normalize((viewMatrix*vec4(0.12,1.,0.,0.)).xyz);vec3 r=normalize(cross(up,vec3(0,0,1)));mv.xyz+=r*position.x*H*.95+up*position.y*H;gl_Position=projectionMatrix*mv;}`,
      fragmentShader: `uniform float t,k;varying vec2 u;varying float s;${DERAU}void main(){vec2 q=u;float y=q.y;q.x+=(f4(vec2(q.x*2.4+s,y*2.2-t*2.3))-.5)*.62*(y+.12);float d=abs(q.x-.5);float w=.4*pow(1.-y,.72)*smoothstep(0.,.13,y+.04);float bd=f4(vec2(q.x*5.+s*2.,y*3.6-t*3.6));float m=smoothstep(w,w*.12,d+.17*(bd-.38)*(.4+y*1.3));m*=smoothstep(1.,.45,y+.35*(bd-.4));m*=smoothstep(0.,.1,y);float inti=smoothstep(.15,1.,m);vec3 c=mix(vec3(.55,.075,.006),vec3(.95,.31,.035),inti);c=mix(c,vec3(1.25,.72,.2),smoothstep(.62,1.,m)*(1.-y*.7));gl_FragColor=vec4(c*m*smoothstep(0.,.35,k),1.);}` });
    this.sambar = new THREE.Mesh(kb, sambar); this.sambar.frustumCulled = false; this.sambar.renderOrder = 5; this.grup.add(this.sambar);
    // uap
    const nu = ringan ? 9 : 20, ug = new THREE.InstancedBufferGeometry(); ug.index = plane.index; ug.attributes.position = plane.attributes.position; ug.attributes.uv = plane.attributes.uv;
    const ua = new Float32Array(nu * 4); for (let i = 0; i < nu; i++) { const r = 0.15 * Math.sqrt(Math.random()), t = Math.random() * 6.28; ua.set([Math.cos(t) * r, Math.sin(t) * r, i / nu, Math.random()], i * 4); }
    ug.setAttribute('a', new THREE.InstancedBufferAttribute(ua, 4)); ug.instanceCount = nu;
    this.uapKuat = { value: 0.5 };
    const uap = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: this.waktu, k: this.uapKuat },
      vertexShader: `attribute vec4 a;uniform float t;varying vec2 u;varying float l,s;void main(){u=uv;s=a.w;l=fract(t*(.2+.08*a.w)+a.z);vec3 c=vec3(a.x*(1.+l*.6)+.05*sin(l*5.+s*20.),.02+l*.5,a.y*(1.+l*.4)-l*.1);float S=mix(.09,.34,l);vec4 mv=modelViewMatrix*vec4(c,1.);float r=s*6.28+l*(s-.5)*2.;vec2 p=vec2(position.x,position.y-.5);p=mat2(cos(r),-sin(r),sin(r),cos(r))*p;mv.xy+=p*S;gl_Position=projectionMatrix*mv;}`,
      fragmentShader: `uniform float t,k;varying vec2 u;varying float l,s;${DERAU}void main(){float d=length(u-.5)*2.;float m=smoothstep(1.,.1,d)*f4(u*2.6+s*20.+vec2(0.,-t*.12))*smoothstep(0.,.18,l)*smoothstep(1.,.35,l);gl_FragColor=vec4(vec3(1.,.87,.7)*.62,m*.075*k);}` });
    this.uap = new THREE.Mesh(ug, uap); this.uap.frustumCulled = false; this.uap.renderOrder = 6; this.grup.add(this.uap);
    // cahaya
    this.lampuBawah = new THREE.PointLight(0x7fa0ff, 0.2, 1.2, 2); this.lampuBawah.position.set(0, -0.066, 0.0);
    this.lampuApi = new THREE.PointLight(0xff8a30, 0, 2.4, 2); this.lampuApi.position.set(0.1, 0.3, -0.27);
    this.grup.add(this.lampuBawah, this.lampuApi); this.k = 0; this.target = 0.5;
  }
  set tingkat(x) { this.target = x < 1 ? 0.12 + 0.38 * x : 0.5 + 0.5 * (x - 1); } // 0 kecil, 1 sedang, 2 besar; boleh di antaranya
  sambarkan(kuat) { this.k = Math.max(this.k, kuat); }
  maju(dt, t) {
    this.waktu.value = t; this.besar.value += (this.target - this.besar.value) * Math.min(1, dt * 5); this.k *= Math.exp(-dt * 1.7);
    const b = this.besar.value, sesekali = b > 0.8 ? Math.max(0, Math.sin(t * 0.9) * Math.sin(t * 2.3 + 1) - 0.35) * 0.55 : 0, k = Math.min(1, Math.max(this.k, sesekali)); this.kobar.value = k; this.sambar.visible = k > 0.02;
    const getar = 0.86 + 0.14 * Math.sin(t * 31) * Math.sin(t * 17.3); this.lampuBawah.intensity = (0.05 + 0.16 * b) * getar; this.lampuBawah.color.setHSL(b > 0.75 ? 0.07 : 0.61, 0.9, 0.62);
    this.lampuApi.intensity = k * 0.2 * getar; this.uapKuat.value = 0.25 + b * 0.75 + k * 0.4;
  }
}
