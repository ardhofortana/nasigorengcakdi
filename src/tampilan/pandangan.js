// Ke mana penjual melihat. Lensanya tetap; yang bergerak badan dan kepalanya (badan.js). Selama memasak ada dua arah yang bisa dicampur:
//   s 0..1  menoleh ke rak di kanan     a 0..1  mengangkat kepala ke jalan, atau ke pembeli kalau ada
// Rombong dan jalan selalu dilihat dari satu kamera yang sama, jadi garisnya searah. Yang boleh disetel hanya angka di sini.
import * as THREE from 'three';
export const LENSA = 18; // mm, setara kamera full-frame (lebar bingkai 36 mm)
let lensa = LENSA; export const pakaiLensa = (mm) => { if (mm >= 12 && mm <= 50) lensa = mm; }; // alamat dengan ?lensa=24 untuk membandingkan
const r = Math.PI / 180, { clamp: jepit, lerp: campur } = THREE.MathUtils;
const KEDEPAN = -0.475, SAMPING = 0.36; // papan depan rombong, dan batas kanan daerah wajan di meja

// sudut pandang tegak (derajat) untuk lensa itu. Layar yang sangat lebar atau hampir persegi dibatasi supaya wajan tetap utuh
export const sudutLensa = (aspek) => jepit(2 * Math.atan(18 / lensa / aspek) / r, 24, 68);
// Sikap membungkus disetel di 24 mm. Lensa yang lebih lebar mendongak sebesar ini (radian): batas bawah layarnya tetap, yang bertambah pemandangan di atasnya, dan bahu tidak ikut masuk layar
export const mendongak = (kamera) => (kamera.fov / 2) * r - Math.atan(18 / 24 / kamera.aspect);
// sikap badan: letak mata [x, z] dalam meter, menoleh ke kanan dan menunduk dalam derajat, lalu tambahan [z, tunduk] untuk layar HP yang pendek
const SIKAP = {
  wajan: [0.085, 0.62, -7, 45, 0.05, -4], rak: [0.66, 0.7, 20, 26, 0.04, -3], rakAtas: [0.66, 0.78, 20, 14, 0.04, 0],
  jalan: [0.2, 0.82, 6, 13, 0.02, 0], tamu: [0.3, 0.8, 8, 29, 0, -4], serah: [0.52, 0.92, 13, 27, 0, -3],
};

export class Pandangan {
  constructor(kamera) { this.kamera = kamera; this.a = this.s = 0; this.hp = 0; this.diamA = this.diamS = 0; this.krn = 0; this.seret = null; this.siapS = this.siapA = true; this.sepi = 9; this.pernah = false; this.depan = 'jalan'; this.pose = { x: 0, z: 0, yaw: 0, pit: 0, w: 5.6 }; this._s = new THREE.Raycaster(); }
  // apakah titik di layar itu di luar daerah wajan: jalan, atau meja dan rak di kanannya. Di situ jari menggeser pandangan, bukan mengaduk
  luar(ndc) { const { origin: o, direction: d } = (this._s.setFromCamera(ndc, this.kamera), this._s.ray); if (d.y > -1e-3) return true; const t = -o.y / d.y, x = o.x + d.x * t, z = o.z + d.z * t; return x > SAMPING || z < KEDEPAN; }
  // Layar sentuh: isi layar mengikuti jari. Digeser ke kiri = menoleh ke rak, ke bawah = mengangkat kepala, dan sebaliknya.
  // `dx`, `dy` = bagian lebar dan tinggi layar sejak jarinya menyentuh; null = dilepas
  geser(dx, dy) {
    const q = this.seret; if (dx === null) { if (q) { const jadi = (v, v0) => (v > (v0 < 0.5 ? 0.22 : 0.78) ? 1 : 0); this.a = jadi(this.a, q.a); this.s = jadi(this.s, q.s); if (this.s && !q.s) this.pernah = true; } this.seret = null; return; }
    if (!q) { this.seret = { a: this.a, s: this.s, arah: null }; return this.geser(dx, dy); } q.arah ??= Math.hypot(dx * this.kamera.aspect, dy) < 0.02 ? null : Math.abs(dx * this.kamera.aspect) > Math.abs(dy) ? 's' : 'a';
    if (q.arah === 's') this.s = jepit(q.s - dx / 0.42, 0, 1); else if (q.arah === 'a') this.a = jepit(q.a + dy / 0.42, 0, 1);
  }
  // Mouse: berhenti sebentar di tepi kanan layar = menoleh ke rak, di tepi atas = mengangkat kepala; kembali ke wajan atau tepi kiri = kembali memasak.
  // `boleh` = pemain bebas melihat ke mana saja, `tahan` = pandangan jangan berubah dulu, `ajak` = arah yang diminta permainan ({ s, a, depan }) atau null
  maju(dt, { ndc, sentuh, boleh, tahan, kosong, diWajan, tekan, keran, ajak = null, depan = 'jalan', hp = 0 }) {
    this.krn += ((keran ? 1 : 0) - this.krn) * Math.min(1, dt * 6); this.hp = hp; this.sepi = tekan ? 0 : this.sepi + dt; const { x, y } = ndc;
    if (ajak) { this.a = ajak.a ?? 0; this.s = ajak.s ?? 0; this.seret = null; this.diajak = true; }
    else if (!boleh || tekan || keran) { this.a = this.s = 0; this.seret = null; this.diamA = this.diamS = 0; this.diajak = this.siapS = this.siapA = false; }
    else {
      if (this.diajak) { this.diajak = false; this.a = this.s = 0; }
      if (!sentuh && !tahan) { // sehabis mengambil sesuatu, kursor yang masih tertinggal di tepi layar belum berarti ingin menoleh lagi
        if (x < 0.76 || x > 0.965) this.siapS = true; if (y < 0.82 || y > 0.975) this.siapA = true;
        this.diamS = !this.s && this.siapS && x > (kosong ? 0.8 : 0.92) && y < 0.8 ? this.diamS + dt : 0; if (this.diamS > 0.12) { this.s = 1; this.pernah = true; } else if (this.s && (diWajan || x < -0.86)) this.s = 0;
        this.diamA = !this.a && this.siapA && y > 0.86 && x < 0.8 && kosong ? this.diamA + dt : 0; if (this.diamA > 0.12) this.a = 1; else if (this.a && (diWajan || y < -0.5)) this.a = 0;
      }
    }
    this.depan = ajak?.depan ?? depan; this.hitung(); return this.pose;
  }
  hitung() {
    const { a, s, hp, pose: p } = this, A = SIKAP.wajan, B = SIKAP.rak, C = SIKAP[this.depan], D = SIKAP.rakAtas, n = (i) => campur(campur(A[i], B[i], s), campur(C[i], D[i], this.depan === 'jalan' ? s : 0), a);
    p.w = this.seret ? 13 : 5.6; p.x = n(0); p.z = n(1) + hp * n(4); p.yaw = -n(2) * r; p.pit = (n(3) + hp * n(5)) * r; if (this.krn > 1e-3) { p.pit += (hp ? 5 : 1) * r * this.krn; p.yaw += 7 * r * this.krn; } return p;
  }
}
