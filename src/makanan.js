// Bentuk makanan dari Blender (alat/makanan): gumpalan nasi, telur, sawi, kol, ayam.
// Tiap titik membawa `sifat`: x = bayangan sela, y = nomor acak butir, z = penanda khusus (urat daun dll).
import * as THREE from 'three';

const buka = (b64, Tipe) => new Tipe(Uint8Array.from(atob(b64), (c) => c.charCodeAt(0)).buffer);
export const bentuk = {};

export async function muatMakanan() {
  const d = await fetch('./assets/nasi.json').then((r) => r.json());
  for (const [nama, daftar] of Object.entries(d)) bentuk[nama] = daftar.map((e) => {
    const g = new THREE.BufferGeometry(), P = Float32Array.from(buka(e.pos, Int16Array), (v) => v / 32767 * e.skala);
    g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(Float32Array.from(buka(e.nor, Int8Array), (v) => v / 127), 3));
    g.setAttribute('sifat', new THREE.BufferAttribute(Float32Array.from(buka(e.sifat, Uint8Array), (v) => v / 255), 3)); g.setIndex(new THREE.BufferAttribute(buka(e.idx, Uint16Array), 1)); return g;
  });
}

// `warna` = potongan GLSL yang mengubah diffuseColor.rgb; `s` = sifat titik.
// Cahaya dibuat sedikit tembus supaya makanan terlihat lembap dan lunak, bukan plastik.
export function bahanMakanan({ warna = '', kasar = '', sela = [0.5, 0.75, 0.9], tembus = [0.3, 0.2, 0.1], ...o } = {}) {
  const v = (a) => (typeof a === 'string' ? a : `vec3(${a.map((x) => x.toFixed(3)).join(',')})`), m = new THREE.MeshPhysicalMaterial({ roughness: 0.45, specularIntensity: 0.6, envMapIntensity: 0.7, ...o });
  m.onBeforeCompile = (h) => {
    h.vertexShader = h.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 sifat; varying vec3 vSifat;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvSifat = sifat;');
    h.fragmentShader = h.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vSifat;')
      .replace('#include <color_fragment>', `#include <color_fragment>\n{ vec3 s = vSifat; ${warna} diffuseColor.rgb *= 1. - (1. - smoothstep(.05, .9, s.x)) * ${v(sela)}; }`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>\n{ vec3 s = vSifat; ${kasar} }`)
      .replace('#include <lights_physical_pars_fragment>', THREE.ShaderChunk.lights_physical_pars_fragment.replace(
        'reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseContribution );',
        `vec3 tembus = ${v(tembus)}; reflectedLight.directDiffuse += clamp( ( dot( geometryNormal, directLight.direction ) + tembus ) / ( 1. + tembus ), 0., 1. ) * directLight.color * BRDF_Lambert( material.diffuseContribution );`));
  };
  m.customProgramCacheKey = () => warna + kasar + sela + tembus; return m;
}
