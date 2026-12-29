// Menyatukan potongan benda diam yang bahannya sama. Tiap potongan butuh satu perintah gambar, dan di Safari perintah itulah yang mahal,
// bukan jumlah segitiganya. Hanya untuk potongan yang tidak pernah digerakkan, disembunyikan, atau diganti bahannya sendiri-sendiri.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { berletak, kembaran } from './bahan.js';
const SATUAN = new THREE.Matrix4();

export function gabung(grup) {
  const D = new Map();
  for (const m of grup.children) {
    if (!m.isMesh || m.isInstancedMesh || m.isSkinnedMesh || m.children.length || Array.isArray(m.material) || !m.visible) continue;
    const g = m.geometry, kunci = [m.material.uuid, m.castShadow, m.receiveShadow, m.renderOrder, !!g.index, Object.keys(g.attributes).sort()].join(); if (!D.has(kunci)) D.set(kunci, []); D.get(kunci).push(m);
  }
  for (const L of D.values()) {
    if (L.length < 2) continue; const [a] = L, mat = a.material; for (const m of L) m.updateMatrix();
    const diam = L.every((m) => m.matrix.equals(SATUAN)), letak = !diam && berletak(mat); if (!diam && !letak && Object.hasOwn(mat, 'onBeforeCompile')) continue; // shader khusus lain: jangan ditebak
    const satu = new THREE.Mesh(mergeGeometries(L.map((m) => { const g = m.geometry.clone(); if (letak) g.setAttribute('titikAsal', m.geometry.attributes.position.clone()); return g.applyMatrix4(m.matrix); })), letak ? kembaran(mat) : mat);
    satu.castShadow = a.castShadow; satu.receiveShadow = a.receiveShadow; satu.renderOrder = a.renderOrder; satu.userData.bagian = L; grup.remove(...L); grup.add(satu); // `bagian` dipakai uji/kedip.cjs untuk memeriksa tiap balok
  }
  return grup;
}
