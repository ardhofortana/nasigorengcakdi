// Badan penjual: lensanya tetap, yang berputar badannya. Mata, bahu kiri, dan bahu kanan satu rangka,
// jadi lengan selalu datang dari sudut bawah layar dan siku tidak pernah menjulur ke tengah gambar.
// Dipakai di semua tahap: memasak, menoleh, mengambil bahan, membungkus, dan melayani pembeli.
import * as THREE from 'three';
const V = THREE.Vector3, r = Math.PI / 180, { clamp: jepit } = THREE.MathUtils;
export const MATA = 0.61, BAHU = { x: 0.185, y: 0.265, z: 0.03 }; const RAIH = 0.47; // mata 1,56 m dari tanah; bahu 26 cm di bawahnya

class Pegas { // pegas teredam: mulai lembut, tercepat di tengah, berhenti lembut
  constructor(x) { this.x = x; this.v = 0; }
  maju(t, w, dt) { this.v = (this.v + (t - this.x) * w * w * dt) / (1 + 2 * w * dt + w * w * dt * dt); this.x += this.v * dt; return this.x; }
}
export class Badan {
  constructor() { this.s = { x: new Pegas(0.085), y: new Pegas(MATA), z: new Pegas(0.62), yaw: new Pegas(0.12), pit: new Pegas(0.78), con: new Pegas(0), miring: new Pegas(0) }; this.mata = new V(0.085, MATA, 0.62); this.arah = { yaw: 0, pit: 0, miring: 0 }; this.kanan = new V(); this.kiri = new V(); this.jauh = 0; this.tw = new Pegas(0); this.st = this.ab = 0; this.t = new V(); }
  // sudah berhenti bergerak: balon dan daftar bahan tidak lagi bergeser
  get tenang() { const { x, y, z, yaw, pit } = this.s; return Math.abs(x.v) + Math.abs(y.v) + Math.abs(z.v) < 0.06 && Math.abs(yaw.v) + Math.abs(pit.v) < 0.08; }
  // `pose` = { x, z, yaw, pit } dan boleh y, con (badan condong ke depan, meter), w (kecepatan). `sasaran` = benda yang sedang diraih; badan melangkah ke situ
  maju(dt, { pose, sasaran = null, geser = 0, raih = RAIH, angkat = 0, lirikX = 0, lirikY = 0, naik = 0, tuang = 0 }) {
    const { s, t } = this; let { x, z, yaw, pit, y = MATA, con = 0, w = 5.6 } = pose;
    if (sasaran) {
      t.copy(sasaran); x = t.x - 0.2 + geser; z = Math.max(0.6, t.z + 0.62); y = MATA; // badan melangkah sampai bendanya sedikit di kanan tengah
      const dz = z - t.z, k = Math.min(0.42, Math.max(0, Math.hypot(t.x - x - BAHU.x, dz) - raih)); con = k; w = 5.2;
      const ez = z - k, ey = MATA - 0.75 * k * k; yaw = -Math.atan2(t.x - x - 0.02, ez - t.z) * 0.86; pit = Math.atan2(ey - t.y - 0.02, Math.hypot(t.x - x, ez - t.z)) - 3 * r; // bendanya sedikit di bawah tengah layar, jadi lengan baju tetap di luar tepi bawah
    } else { x -= 0.045 * tuang; z += 0.055 * tuang; yaw -= 3 * r * tuang; yaw -= lirikX * (lirikX > 0 ? 7 : 3) * r; pit -= lirikY * 3 * r; }
    const X = s.x.maju(x, w * 0.92, dt), H = s.y.maju(y, w * 0.92, dt), Z = s.z.maju(z, w * 0.92, dt), C = s.con.maju(con, w, dt), Y = s.yaw.maju(yaw, w * 1.12, dt), P = s.pit.maju(pit, w * 1.12, dt), M = s.miring.maju(jepit(-s.yaw.v * 0.028, -0.05, 0.05), 6, dt);
    this.st += (tuang - this.st) * Math.min(1, dt * 6); const by = Y * 0.75 - this.tw.maju(tuang * 9 * r, 5, dt), sn = Math.sin(by), cs = Math.cos(by), turun = 0.75 * C * C; // badan ikut berputar tiga perempatnya; sisanya leher
    this.mata.set(X - sn * C, H - turun + naik, Z - cs * C); this.arah.yaw = Y; this.arah.pit = P; this.arah.miring = M;
    const px = X - sn * C * 0.86, pz = Z - cs * C * 0.86, py = H - BAHU.y - turun * 1.1; this.kanan.set(px + cs * BAHU.x + sn * BAHU.z, py, pz - sn * BAHU.x + cs * BAHU.z); this.ab += (angkat - this.ab) * Math.min(1, dt * 7); this.kanan.y += this.ab; this.kanan.x += 0.09 * this.st; this.kanan.y -= 0.08 * this.st; this.kiri.set(px - cs * BAHU.x + sn * BAHU.z, py, pz + sn * BAHU.x + cs * BAHU.z);
    this.jauh += ((Math.hypot(this.kiri.x + 0.2, this.kiri.z - 0.24) > 0.54 ? 1 : 0) - this.jauh) * Math.min(1, dt * 6); // terlalu jauh dari wajan: tangan kiri melepas gagangnya
  }
}
