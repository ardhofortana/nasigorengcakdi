// Benda yang harus disentuh berpendar kuning selama belajar: seluruh bendanya menyala, warna aslinya tetap kelihatan.
// Caranya melapiskan cahaya di atas bentuk yang sama, ditambah cahaya lembut di sekelilingnya.
import * as THREE from 'three';
const jepit = THREE.MathUtils.clamp, lunak = (t) => t * t * (3 - 2 * t);

export class Pendar {
  constructor(ringan, adegan) {
    this.adegan = adegan; this.D = {}; this.kini = null; this.t = 0; this.halo = ringan ? 0.3 : 0.27; const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 4, 64, 64, 64); for (const [o, a] of [[0, 1], [0.45, 0.42], [1, 0]]) g.addColorStop(o, `rgba(255,255,255,${a})`); x.fillStyle = g; x.fillRect(0, 0, 128, 128); this.gambar = new THREE.CanvasTexture(c);
    // versi ringan tidak memakai efek kamera, jadi warnanya ditulis langsung supaya tidak menjadi hijau
    this.bahan = (sisi, kuat, butir) => new THREE.ShaderMaterial({ side: sisi, defines: butir ? { BUTIR: 1 } : {}, uniforms: { kuat }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1,
      vertexShader: '#ifdef BUTIR\nattribute vec3 pusat;\n#endif\nvarying vec3 vN, vV; void main() { vec4 q = vec4(position, 1.); vec3 n = normal;\n#ifdef BUTIR\nq.xyz += pusat;\n#endif\n#ifdef USE_INSTANCING\nq = instanceMatrix * q; n = mat3(instanceMatrix) * n;\n#endif\nvec4 mv = modelViewMatrix * q; vN = normalize(normalMatrix * n); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }',
      fragmentShader: `uniform float kuat; varying vec3 vN, vV; void main() { float f = 1. - abs(dot(normalize(vN), normalize(vV))); ${ringan ? 'gl_FragColor = vec4(vec3(1., .54, .09) * kuat * .36 * (.7 + 1.1 * f * f), 1.);' : 'gl_FragColor = vec4(vec3(1., .376, .0116) * kuat * .52 * (.6 + 1.5 * f * f), 1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n'}}` });
  }
  // `benda` = mesh yang ikut menyala, `kotak` = letaknya di dunia untuk cahaya di sekelilingnya
  daftar(nama, benda, kotak, kali = 1) {
    const kuat = { value: 0 }, bahan = {}, L = benda.map((o) => { const s = [].concat(o.material)[0].side, butir = !!o.geometry.attributes.poros, m = bahan[`${s}${butir}`] ??= this.bahan(s, kuat, butir), // butir nasi: letaknya disimpan terpisah dari bentuknya
      n = o.isInstancedMesh ? new THREE.InstancedMesh(o.geometry, m, o.count) : new THREE.Mesh(o.geometry, m); if (o.isInstancedMesh) n.instanceMatrix = o.instanceMatrix; n.renderOrder = 50; n.frustumCulled = false; n.visible = false; n.name = 'pendar'; o.add(n); return n; });
    const h = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.gambar, color: 0xffa51c, opacity: 0, blending: THREE.AdditiveBlending, depthTest: false, depthWrite: false })); h.renderOrder = 51; h.visible = false; this.adegan.add(h); this.D[nama] = { L, h, kotak, kali, kuat, w: 0 };
  }
  atur(nama) {
    if (nama === this.kini) return; this.kini = nama; this.t = 0; const d = this.D[nama]; if (!d) return;
    const k = d.kotak(), z = k.getSize(new THREE.Vector3()); k.getCenter(d.h.position); d.h.scale.set(Math.hypot(z.x, z.z) * 1.75, (z.y + z.z * 0.55) * 2.1, 1);
  }
  maju(dt) {
    this.t += dt; const denyut = 0.675 + 0.325 * Math.cos(this.t / 1.7 * 6.283); // terang lalu redup, tidak pernah padam
    for (const n in this.D) { const d = this.D[n], ya = n === this.kini; if (!ya && !d.w) continue; d.w = jepit(d.w + (ya ? dt : -dt) / 0.3, 0, 1); const a = lunak(d.w) * (ya ? denyut : d.a ?? 1); if (ya) d.a = denyut; d.kuat.value = a * d.kali; d.h.material.opacity = a * this.halo; for (const m of d.L) m.visible = d.w > 0; d.h.visible = d.w > 0; }
  }
}
