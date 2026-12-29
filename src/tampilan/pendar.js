// Benda yang harus disentuh berpendar biru selama belajar: seluruh bendanya menyala, bentuk dan coraknya tetap kelihatan.
// Biru karena lampunya kuning. Cahaya biru yang cuma ditambahkan di atas benda kuning jadi putih, maka warna aslinya diredupkan sedikit dulu.
import * as THREE from 'three';
import { pendaran } from './bahan.js';
import { PITA } from './makanan.js';
// satu warna untuk semua yang bisa disentuh: pendar ini, bibir wajan, tepi kertas, bungkusan, kresek. Tampilan 2D (gaya.css) tetap kuning
export const SOROT = 0x1f9dff;
const jepit = THREE.MathUtils.clamp, lunak = (t) => t * t * (3 - 2 * t);

export class Pendar {
  // `depan` = lengan dan sutil, yang harus menutupi cahayanya
  constructor(ringan, adegan, depan = []) {
    this.adegan = adegan; this.depan = depan; this.D = {}; this.kini = null; this.t = 0; this.halo = ringan ? 0.3 : 0.27; this.gambar = pendaran(128, 128, [64, 64, 4], [64, 64, 64], [[0, 255, 255, 255, 1], [0.45, 255, 255, 255, 0.42], [1, 255, 255, 255, 0]]);
    // versi ringan tidak memakai efek kamera, jadi warnanya ditulis langsung supaya tidak menjadi hijau
    this.bahan = (sisi, kuat, butir, redup) => new THREE.ShaderMaterial({ side: sisi, uniforms: { kuat, redup: { value: redup } }, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1,
      vertexShader: `${butir ? PITA : ''}
varying vec3 vN, vV; void main() { mat4 benda = mat4(1.);\n#ifdef USE_INSTANCING\nbenda = instanceMatrix;\n#endif\nvec3 p = position, n = normal;${butir ? ' pita(modelMatrix * benda, p, n);' : ''} vec4 mv = modelViewMatrix * (benda * vec4(p, 1.)); vN = normalize(normalMatrix * mat3(benda) * n); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }`,
      fragmentShader: `uniform float kuat, redup; varying vec3 vN, vV; void main() { float f = 1. - abs(dot(normalize(vN), normalize(vV))); ${ringan ? 'gl_FragColor = vec4(vec3(.08, .56, 1.) * kuat * .5 * (.7 + 1.1 * f * f), min(.8, kuat * redup));' : 'gl_FragColor = vec4(vec3(.012, .3, 1.) * kuat * .8 * (.6 + 1.5 * f * f), min(.8, kuat * redup));\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n'}}` });
  }
  // `benda` = mesh yang ikut menyala, `kotak` = letaknya di dunia untuk cahaya di sekelilingnya, `redup` = seberapa jauh warna aslinya diredupkan
  daftar(nama, benda, kotak, kali = 1, redup = 0.5) {
    const kuat = { value: 0 }, bahan = {}, L = benda.map((o) => { const s = [].concat(o.material)[0].side, butir = !!o.geometry.attributes.poros, m = bahan[`${s}${butir}`] ??= this.bahan(s, kuat, butir, redup), // butir nasi: letaknya disimpan terpisah dari bentuknya
      n = o.isInstancedMesh ? new THREE.InstancedMesh(o.geometry, m, o.count) : new THREE.Mesh(o.geometry, m); if (o.isInstancedMesh) n.instanceMatrix = o.instanceMatrix; n.renderOrder = 50; n.frustumCulled = false; n.visible = false; n.name = 'pendar'; o.add(n); return n; });
    // Cahaya sekelilingnya menembus rak dan meja, tapi tidak boleh mengenai lengan: ia digambar bersama benda padat (transparent: false), lalu lengan digambar sesudahnya (lihat maju)
    const h = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.gambar, color: SOROT, opacity: 0, depthTest: false, depthWrite: false, transparent: false, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor })); h.renderOrder = 51; h.visible = false; this.adegan.add(h); this.D[nama] = { L, h, kotak, kali, kuat, w: 0 };
  }
  atur(nama) {
    if (nama === this.kini) return; this.kini = nama; this.t = 0; const d = this.D[nama]; if (!d) return;
    const k = d.kotak(), z = k.getSize(new THREE.Vector3()); k.getCenter(d.h.position); d.h.scale.set(Math.hypot(z.x, z.z) * 1.75, (z.y + z.z * 0.55) * 2.1, 1);
  }
  maju(dt) {
    this.t += dt; const denyut = 0.675 + 0.325 * Math.cos(this.t / 1.7 * 6.283); // terang lalu redup, tidak pernah padam
    for (const n in this.D) { const d = this.D[n], ya = n === this.kini; if (!ya && !d.w) continue; d.w = jepit(d.w + (ya ? dt : -dt) / 0.3, 0, 1); const a = lunak(d.w) * (ya ? denyut : d.a ?? 1); if (ya) d.a = denyut; d.kuat.value = a * d.kali; d.h.material.opacity = a * this.halo; for (const m of d.L) m.visible = d.w > 0; d.h.visible = d.w > 0; }
    let ada = false; for (const n in this.D) ada ||= this.D[n].w > 0; for (const g of this.depan) g.renderOrder = ada ? 52 : 0;
  }
}
