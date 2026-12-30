// Mata penjual: lensa, letak, dan arah pandang saat memasak, serta kepala yang bisa diangkat untuk melihat jalan.
// Rombong dan jalan selalu dilihat dari satu kamera yang sama, jadi garisnya searah. Yang boleh disetel hanya angka di sini.
import * as THREE from 'three';
export const LENSA = 24; // mm, setara kamera full-frame (lebar bingkai 36 mm)
const MEJA = 0.95, r = Math.PI / 180, { clamp: jepit } = THREE.MathUtils, lunak = (t) => t * t * (3 - 2 * t);
export const ANGKAT = 16 * r; // sejauh ini kepala terangkat
const KEDEPAN = -0.475; // papan depan rombong; di atas dan di luarnya jalan

// sudut pandang tegak (derajat) untuk lensa itu. Layar yang sangat lebar atau hampir persegi dibatasi supaya wajan tetap utuh
export const sudutLensa = (aspek) => jepit(2 * Math.atan(18 / LENSA / aspek) / r, 38, 60);
// Layar pendek (HP mendatar) melihat lebih sedikit ke bawah, jadi matanya sedikit mundur dan tidak semenunduk di laptop
export function mataMasak(fov) { const s = (50 - fov) / 12; return { x: 0.2, y: 1.56 - MEJA + 0.01 * s, z: 1.08 + 0.1 * s, tunduk: (26.5 - 4.5 * s) * r, toleh: 9 * r, keran: jepit(0.02 + 0.13 * s, 0, 0.16) }; } // `keran` = tambahan menunduk selagi memutar keran LPG, karena di HP kerannya ada di bawah tepi layar

export class Pandangan {
  constructor(kamera) { this.kamera = kamera; this.dasar = mataMasak(50); this.tuju = 0; this.a = 0; this.laju = 0; this.diam = 0; this.krn = 0; this.seret = null; this._s = new THREE.Raycaster(); }
  ubah(fov) { this.dasar = mataMasak(fov); }
  get angkat() { return lunak(jepit(this.a, 0, 1)); }
  // apakah titik di layar itu jalan: di atas papan depan dan di antara kedua tiang, atau di sebelah kiri rombong
  jalan(ndc) { const { origin: o, direction: d } = (this._s.setFromCamera(ndc, this.kamera), this._s.ray); if (d.z > -1e-3) return false; const t = (KEDEPAN - o.z) / d.z, x = o.x + d.x * t, y = o.y + d.y * t; return x < 0.72 && (y > 0.09 || x < -0.44); }
  // layar sentuh: jalannya digeser ke bawah untuk mengangkat kepala, ke atas untuk menunduk lagi. `dy` = bagian tinggi layar sejak jarinya menyentuh, null = dilepas
  geser(dy) {
    if (dy === null) { if (this.seret) { const naik = this.seret.a < 0.5; this.tuju = this.tuju > (naik ? 0.22 : 0.78) ? 1 : 0; } this.seret = null; return; }
    this.seret ??= { a: this.a }; this.tuju = jepit(this.seret.a + dy * this.kamera.fov * r / ANGKAT, 0, 1);
  }
  // mouse: berhenti sebentar di jalan dekat tepi atas layar mengangkat kepala; kembali ke wajan menundukkannya
  maju(dt, { ndc, sentuh, boleh, tahan, kosong, diWajan, keran }) {
    this.krn += ((keran ? 1 : 0) - this.krn) * Math.min(1, dt * 6);
    if (!boleh) { this.tuju = 0; this.seret = null; this.diam = 0; } else if (!sentuh && !tahan) {
      this.diam = ndc.y > 0.74 && kosong && this.jalan(ndc) ? this.diam + dt : 0; if (this.diam > 0.12) this.tuju = 1; else if (this.tuju && (diWajan || ndc.y < -0.5)) this.tuju = 0; }
    const w = this.seret ? 22 : 7.5; this.laju = (this.laju + (this.tuju - this.a) * w * w * dt) / (1 + 2 * w * dt + w * w * dt * dt); this.a += this.laju * dt; return this.angkat;
  }
}
