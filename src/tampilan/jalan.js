// Jalan malam di depan rombong: satu gambar panorama dari Blender (alat/jalan) yang dilihat dari mata penjual, ditempel di
// permukaan aspal lalu dinding melengkung. Lampunya sudah ada di gambar, jadi tidak ada lampu, bayangan, atau hitungan tambahan.
import * as THREE from 'three';
const PUSAT = new THREE.Vector3(0.15, 0.785, 0.85); // titik pandang saat panorama dibuat
const TANAH = 1.735, JAUH = 9, KIRI = -58, KANAN = 82, BAWAH = -62, ATAS = 26, TERANG = 3; // sudut dalam derajat, sama dengan bangun.py; TERANG sama dengan jadi.py
export const PUTAR = 9 * Math.PI / 180; // panorama dibuat serong 9 derajat (PUTAR di bangun.py); diputar balik supaya jalannya sejajar rombong. Jangan pernah ditundukkan: jalan dan rombong jadi terlihat dari dua sudut

export async function muatJalan(ringan) {
  const t = await new THREE.TextureLoader().loadAsync(`./assets/${ringan ? 'jalan_kecil' : 'jalan'}.webp`); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
const SAMBUNG = [-150, 165, -89.5]; // di luar gambar, tepinya diteruskan sampai sudut ini sambil memudar gelap (sisi penjual)
export function buatJalan(peta, ringan) {
  const deret = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n), P = [], U = [], C = [], F = [], r = Math.PI / 180, jepit = (v) => Math.min(1, Math.max(0, v)), pudar = (d) => 1 - 0.96 * jepit(d / 26) ** 0.7;
  const AZ = [...deret(SAMBUNG[0], KIRI, 10).slice(0, -1), ...deret(KIRI, KANAN, 56), ...deret(KANAN, SAMBUNG[1], 9).slice(1)], EL = [SAMBUNG[2], -76, -69, ...deret(BAWAH, ATAS, 36)], nx = AZ.length;
  EL.forEach((el, j) => AZ.forEach((az, i) => {
    const d = Math.min(JAUH, el < 0 ? TANAH / Math.tan(-el * r) : JAUH), k = pudar(Math.max(KIRI - az, az - KANAN, 0)) * pudar(Math.max(BAWAH - el, 0)); // jarak mendatar: aspal dulu, lalu dinding
    P.push(Math.sin(az * r) * d, Math.tan(el * r) * d, -Math.cos(az * r) * d); U.push(jepit((az - KIRI) / (KANAN - KIRI)), jepit((el - BAWAH) / (ATAS - BAWAH))); C.push(k, k, k);
    if (i < nx - 1 && j < EL.length - 1) { const a = j * nx + i, b = a + nx; F.push(a, a + 1, b + 1, a, b + 1, b); }
  }));
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(F);
  const bahan = new THREE.MeshBasicMaterial({ map: peta, vertexColors: true, color: new THREE.Color().setScalar(TERANG * (ringan ? 0.95 : 0.8)), fog: false });
  if (!ringan) bahan.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', 'outgoingLight = min(outgoingLight, vec3(1.12));\n#include <opaque_fragment>'); }; // di bawah ambang efek mekar: yang mekar cukup bohlam rombong
  const m = new THREE.Mesh(g, bahan); m.name = 'jalan'; m.position.copy(PUSAT); m.rotation.y = PUTAR; return m;
}
