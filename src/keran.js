// Keran LPG di kiri bawah wajan. Tabungnya tidak terlihat; hanya keran, selang, dan pipa ke kompor.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { permukaan, besiKompor } from './bahan.js';

const V = THREE.Vector3, jepit = THREE.MathUtils.clamp;
const LETAK = new V(-0.222, -0.108, 0.246), REBAH = 0.44, TINGGI = 0.058; // roda direbahkan ke arah pemain supaya terlihat
export const LANGKAH = 1.15; // putaran roda (radian) untuk satu tingkat api

export class Keran {
  constructor() {
    this.grup = new THREE.Group(); this.badanK = new THREE.Group(); this.badanK.position.copy(LETAK); this.badanK.rotation.x = REBAH; this.grup.add(this.badanK);
    this.n = new V(0, Math.cos(REBAH), Math.sin(REBAH)); this.m = new V(1, 0, 0).cross(this.n).negate(); // sumbu roda, dan arah putar dari sumbu x
    this.pusat = LETAK.clone().addScaledVector(this.n, TINGGI); this.sudut = 0; this.tujuan = 0;
    const kuningan = permukaan(new THREE.MeshStandardMaterial({ color: 0xb98d3c, metalness: 0.85, roughness: 0.4 }), { warna: 'diffuseColor.rgb*=.62+.6*fb(p*70.);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.09,.06,.035),smoothstep(.5,.78,fb(p*150.+3.))*.75);', kasar: 'roughnessFactor=.3+.4*fb(p*90.);', tonjol: 'fb(p*220.)*.0005' });
    const cat = permukaan(new THREE.MeshPhysicalMaterial({ color: 0xa8140b, roughness: 0.42, metalness: 0.1, clearcoat: 0.25, clearcoatRoughness: 0.5 }), { warna: 'float k=fb(p*170.);diffuseColor.rgb*=.72+.45*fb(p*60.);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.11,.085,.065),smoothstep(.6,.68,k)*.9);', kasar: 'roughnessFactor=.34+.4*fb(p*120.);', tonjol: 'smoothstep(.6,.68,fb(p*170.))*-.0004' });
    const karet = permukaan(new THREE.MeshStandardMaterial({ color: 0xc9681a, roughness: 0.62 }), { warna: 'diffuseColor.rgb*=.6+.6*fb(p*36.);', tonjol: 'nz(p*300.)*.0002' });
    const pasang = (induk, bahan, geo) => { const m = new THREE.Mesh(mergeGeometries(geo.map((g) => (g.index ? g.toNonIndexed() : g))), bahan); m.castShadow = m.receiveShadow = true; induk.add(m); return m; };
    const silinder = (r0, r1, h, y, s = 28) => new THREE.CylinderGeometry(r1, r0, h, s).translate(0, y, 0), datar = (r0, r1, h, x, s = 28) => new THREE.CylinderGeometry(r0, r1, h, s).rotateZ(Math.PI / 2).translate(x, 0, 0);
    // badan keran: pipa mendatar, mur segi enam, leher, dan batang
    pasang(this.badanK, kuningan, [new THREE.SphereGeometry(0.0172, 32, 20), datar(0.0118, 0.0118, 0.07, 0), datar(0.0165, 0.0165, 0.013, -0.036, 6), datar(0.0165, 0.0165, 0.013, 0.036, 6), datar(0.0085, 0.0072, 0.022, -0.053), datar(0.0095, 0.0095, 0.004, -0.05), silinder(0.0138, 0.0105, 0.022, 0.02), silinder(0.0128, 0.0128, 0.009, 0.034, 6), silinder(0.0072, 0.006, 0.01, 0.043), silinder(0.0042, 0.0042, 0.022, 0.05)]);
    // roda merah yang diputar; titik putih memperlihatkan putarannya
    this.roda = new THREE.Group(); this.roda.position.y = TINGGI; this.badanK.add(this.roda);
    const tepi = new THREE.TorusGeometry(0.0278, 0.0046, 16, 96).rotateX(Math.PI / 2), P = tepi.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i), z = P.getZ(i), r = Math.hypot(x, z), k = 1 + 0.0011 * Math.cos(Math.atan2(z, x) * 12) * jepit((r - 0.0278) / 0.0046, 0, 1) / r; P.setX(i, x * k); P.setZ(i, z * k); } tepi.computeVertexNormals();
    const jari = Array.from({ length: 5 }, (_, i) => { const a = i / 5 * Math.PI * 2, c = Math.cos(a), s = Math.sin(a); return new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0.006, -0.0045], [0.012, -0.0042], [0.019, -0.0015], [0.027, 0]].map(([r, y]) => new V(c * r, y, s * r))), 12, 0.0027, 10); });
    pasang(this.roda, cat, [tepi, ...jari, silinder(0.0088, 0.0082, 0.01, -0.003)]); pasang(this.roda, kuningan, [silinder(0.0052, 0.0052, 0.005, 0.004, 6), silinder(0.0028, 0.0026, 0.004, 0.0075)]);
    pasang(this.roda, new THREE.MeshStandardMaterial({ color: 0xd9d2bd, roughness: 0.6 }), [new THREE.TorusGeometry(0.0282, 0.0047, 14, 14, 0.3).rotateX(Math.PI / 2).rotateY(0.15)]);
    // selang karet dari bawah, klem, dan pipa besi menuju kompor
    const L = LETAK, tabung = (titik, r, n = 48) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(titik.map((p) => new V(...p))), n, r, 16), kiri = L.x - 0.05;
    pasang(this.grup, karet, [tabung([[kiri, L.y, L.z], [kiri - 0.02, L.y, L.z + 0.004], [kiri - 0.044, L.y - 0.004, L.z + 0.03], [kiri - 0.05, L.y - 0.012, L.z + 0.08], [kiri - 0.04, L.y - 0.018, L.z + 0.125], [kiri - 0.036, L.y - 0.026, L.z + 0.165], [kiri - 0.036, L.y - 0.075, L.z + 0.19], [kiri - 0.036, L.y - 0.3, L.z + 0.19]], 0.0098, 80)]);
    const klem = new THREE.TorusGeometry(0.0106, 0.0018, 10, 32).rotateY(Math.PI / 2).translate(kiri - 0.008, L.y, L.z), sekrup = new THREE.BoxGeometry(0.006, 0.007, 0.01).translate(kiri - 0.008, L.y + 0.012, L.z), klem2 = klem.clone().translate(-0.005, 0, 0);
    pasang(this.grup, new THREE.MeshStandardMaterial({ color: 0x9b9a96, metalness: 0.9, roughness: 0.38 }), [klem, klem2, sekrup]);
    pasang(this.grup, besiKompor(), [tabung([[L.x + 0.04, L.y, L.z], [L.x + 0.085, L.y, L.z], [L.x + 0.115, L.y - 0.002, L.z + 0.012], [L.x + 0.15, L.y - 0.006, L.z + 0.04], [L.x + 0.185, L.y - 0.01, L.z + 0.048], [-0.008, L.y - 0.012, L.z + 0.05]], 0.0082, 60), datar(0.0125, 0.0125, 0.012, 0).translate(L.x + 0.05, L.y, L.z)]);
    const k = (u, h) => new THREE.Box3(new V(this.pusat.x - u, L.y - 0.02, this.pusat.z - u), new V(this.pusat.x + u, L.y + h, this.pusat.z + u)); this.benda = { id: 'keran', badan: [k(0.036, 0.075)], kotak: k(0.055, 0.085), bidik: this.pusat.clone() }; this.tanda = this.pusat.clone().setY(this.pusat.y + 0.03);
  }
  get tingkat() { return jepit(this.sudut / LANGKAH, 0, 2); }
  get perlu() { return Math.abs(this.sisa) > 1e-3; }
  get sisa() { return this.tujuan * LANGKAH - this.sudut; }
  pasang(i) { this.tujuan = i; this.sudut = i * LANGKAH; this.gambar(); }
  gambar() { this.roda.rotation.y = this.sudut; }
  // arah sumbu genggaman saat tangan berputar `t` radian dari posisi lurus
  arah(t, ke) { return ke.set(Math.cos(t), 0, 0).addScaledVector(this.m, Math.sin(t)); }
}
