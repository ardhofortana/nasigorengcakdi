// Satu pembeli tiap kali: datang dari kiri, memesan, menunggu tanpa batas waktu, menerima kresek, membayar, lalu pergi.
// Siapa yang datang dan apa pesanannya ditentukan server lewat `pesan(p)`; kelas ini hanya memperagakannya.
//   kosong -> bersiap (pandangan menyesuaikan) -> datang -> tunggu -> serah -> pergi -> kosong
// Kepala pembeli tidak pernah masuk layar: selama ada pembeli, pandangan ditahan supaya tepi atasnya selalu di bawah dagu (`jagaWajah`).
import * as THREE from 'three';
import { muatOrang, Orang, GAYA, redam } from './orang.js';
import { SIMPUL } from './kresek.js';
import { MUAT } from '../data/resep.js';
import { cocok, menuBungkus } from '../inti/warung.js';
import { t as teks } from '../data/teks.js';

const V = THREE.Vector3, Q4 = THREE.Quaternion, { clamp: jepit, lerp: campur } = THREE.MathUtils, lunak = (t) => { t = jepit(t, 0, 1); return t * t * (3 - 2 * t); }, v = (x, y, z) => new V(x, y, z);
const TANAH = -0.95, DIRI = v(0.47, TANAH, -0.74), LAJU = 0.98, LANGKAH = 0.62; // tempat berdiri: tangan kanannya jatuh di sela antara wajan dan botol
const JALUR = new THREE.CatmullRomCurve3([v(-2.7, TANAH, -1.22), v(-1.2, TANAH, -1.12), v(-0.1, TANAH, -1.02), v(0.34, TANAH, -0.88), DIRI]), PANJANG = JALUR.getLength();
const RINGKAS = 4; // detik kalimat pesanannya tampil lengkap sebelum diringkas
const AJARI = 3; // sekian kali pertama diberi petunjuk
export const rupiah = (n) => `Rp${String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, '.')}`;

// uang kertas karangan: tidak meniru uang mana pun
function buatUang() {
  const g = new THREE.Group(), lembar = ([dasar, tua], z, r) => {
    const c = document.createElement('canvas'); c.width = 256; c.height = 118; const x = c.getContext('2d'); x.fillStyle = dasar; x.fillRect(0, 0, 256, 118); x.strokeStyle = x.fillStyle = tua; for (let i = 0; i < 16; i++) { x.globalAlpha = 0.3; x.beginPath(); for (let k = 0; k <= 40; k++) x.lineTo(k * 6.5, 59 + Math.sin(k * 0.3 + i * 0.4) * (6 + i * 3.4)); x.stroke(); } x.globalAlpha = 0.85; x.lineWidth = 3; x.strokeRect(6, 6, 244, 106); x.beginPath(); x.ellipse(128, 59, 30, 36, 0, 0, 7); x.fill(); x.fillStyle = dasar; for (let k = 0; k < 8; k++) { x.beginPath(); x.ellipse(128 + Math.cos(k * 0.785) * 14, 59 + Math.sin(k * 0.785) * 16, 7, 4, k * 0.785, 0, 7); x.fill(); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const q = new THREE.PlaneGeometry(0.142, 0.065, 12, 2), P = q.attributes.position; for (let i = 0; i < P.count; i++) P.setZ(i, 0.006 * Math.sin(P.getX(i) * 34 + r * 9) - 1.1 * P.getX(i) ** 2); q.computeVertexNormals(); const b = new THREE.MeshLambertMaterial({ map: t, side: THREE.DoubleSide }), m = new THREE.Mesh(q, b); redam(b); m.position.set(0, 0, z); m.rotation.z = r; g.add(m);
  }; lembar(['#9fb79a', '#3b6350'], 0, 0.03); lembar(['#c3a88c', '#6d4a38'], -0.0025, -0.1); g.visible = false; return g;
}
function buatHp() {
  const g = new THREE.Group(), kotak = (x, y, z, m) => new THREE.Mesh(new THREE.BoxGeometry(x, y, z), m), layar = new THREE.Mesh(new THREE.PlaneGeometry(0.067, 0.147), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.62, 0.8, 1.05) })); layar.position.z = 0.0047; const kam = kotak(0.021, 0.029, 0.003, new THREE.MeshLambertMaterial({ color: 0x050608 })); kam.position.set(0.02, 0.055, -0.0055); g.add(kotak(0.073, 0.155, 0.009, new THREE.MeshLambertMaterial({ color: 0x7a4a58 })), layar, kam); return g;
}

export class Pembeli {
  // `boleh()` = warung sedang menerima pembeli; `usir()` = pembeli yang menunggu harus pergi dulu (tutorial dimulai) dan kembali sesudahnya; `kresekJadi(slot)` = { no, isi } dari server untuk kresek di meja; `serahkan(p, slot)` memberi tahu server
  constructor({ ringan, adegan, kresek, bungkus, ambil, suara, kamera, ui, pesan, boleh, usir, serahkan }) {
    Object.assign(this, { ringan, adegan, M: kresek, B: bungkus, ambil, suara, kamera, ui, tulis: pesan, boleh, usir, serahkan }); this.tahap = 'kosong'; this.t = 0; this.fase = 0; this.w = 0; this.pesanan = null; this.orang = null; this.D = {}; this.jejer = {}; this.slot = -1; this.pegang = null; this.jarak = 0; this.arah = 0; this.mundur = 0; this.kenaMundur = 0; this.dilayani = 0; this.uang = 0; this.uangKini = 0; this.tUang = 0; this.sikap = this.raihan = null; // sikap badan penjual selama menyerahkan, dan benda yang diraihnya (badan.js)
    this.isiSlot = [null, null]; this.lembar = buatUang(); adegan.add(this.lembar); this.kotak = new THREE.Box3(); this._a = v(); this._b = v(); this._c = v(); this._d = v(); this._q = new Q4(); this._m = new THREE.Matrix4(); this.dulu = v(); this.duluQ = new Q4(); this.geser = 1; this.ayun = v();
  }
  // kedua badan dimuat di belakang layar, sesudah gamenya bisa dimainkan
  async muat(siapkan) { for (const n of ['kaus', 'hijab']) this.D[n] = await muatOrang(n); for (const i of [0, 1]) await siapkan?.(this.buat(i).grup); await siapkan?.(this.lembar); }
  buat(i) {
    if (this.jejer[i]) return this.jejer[i]; const G = GAYA[i], o = this.jejer[i] = new Orang(this.D[G.badan], G, this.ringan); o.grup.scale.setScalar(G.tinggi ?? 1);
    if (G.badan === 'hijab') { // HP di tangan kiri selama menunggu; letaknya dihitung sekali dari pose menunggu lalu ikut pergelangannya
      const h = o.hp = buatHp(), p = (n) => o.tulang[o.i[n]].getWorldPosition(v()), w = o.tulang[o.i['wrist.L']]; o.lompat('tunggu'); o.grup.updateMatrixWorld(true); const a = p('finger3-1.L').lerp(p('finger2-1.L'), 0.5), Z = v(-0.25, 0.62, -0.74).normalize(), jari = p('finger3-3.L').sub(a); jari.addScaledVector(Z, -jari.dot(Z)).normalize(); // jari melingkari sisi panjangnya, layarnya menghadap ke wajahnya
      const Y = Z.clone().cross(jari), X = jari.clone(); if (Y.y < 0) { Y.negate(); X.negate(); } this._m.makeBasis(X, Y, Z); const [j, y, z] = this.hpGeser ?? [0.012, 0.03, 0.016]; h.position.copy(a).addScaledVector(jari, j).addScaledVector(Y, y).addScaledVector(Z, z); h.quaternion.setFromRotationMatrix(this._m); h.updateMatrix(); h.matrix.premultiply(new THREE.Matrix4().copy(w.matrixWorld).invert()); h.matrix.decompose(h.position, h.quaternion, h.scale); w.add(h); }
    o.grup.visible = false; this.adegan.add(o.grup); return o;
  }
  get ada() { return this.tahap !== 'kosong'; }
  // Ke mana penjual sebaiknya melihat: kepalanya terangkat saat pembelinya datang dan memesan; begitu kresek pesanannya siap di ujung kanan meja, keduanya dibuat terlihat
  get ajak() { if (this.tahap === 'tunggu' && this.pas >= 0) return { a: 1, depan: 'serah' }; return (this.tahap === 'datang' && PANJANG - this.jarak < 1.9) || (this.tahap === 'tunggu' && this.t < RINGKAS - 0.6) || (this.tahap === 'pergi' && this.t < 1.2 && !this.batal) ? { a: 1, depan: 'tamu' } : null; }
  get sibuk() { return this.tahap === 'serah'; } // tangan kanan pemain sedang dipakai
  get menanti() { return ['bersiap', 'datang', 'tunggu'].includes(this.tahap); } // pesanannya masih harus dibuat
  get dagu() { return this.orang ? this.orang.grup.position.y + this.orang.D.dagu * this.orang.grup.scale.y : 0; }
  get kuota() { const n = this.pesanan?.isi.length; return n && this.menanti ? n : MUAT; } // isi satu kresek mengikuti pesanan yang sedang ditunggu
  menu() { return this.pesanan.isi[0].menu; }
  kalimat(kunci) { const n = this.pesanan.isi.length, s = teks(kunci, { n, kata: teks(`pembeli.angka${n}`), menu: teks(`menu_masakan.${this.menu()}`).toLowerCase() }); return s[0].toUpperCase() + s.slice(1); }
  // pesanan dari server. Kalau orangnya belum bisa datang (masih belajar, modelnya belum termuat), ia menunggu di sini
  terima(p) { if (p && !p.selesai) this.pesanan = p; }
  // kresek di meja yang isinya persis pesanan
  get pas() { if (this.tahap !== 'tunggu') return -1; return this.isiSlot.findIndex((k, i) => k && this.M.jadi[i].visible && cocok(this.pesanan, k)); }
  ke(tahap) { this.tahap = tahap; this.t = 0; this.fase = 0; }
  lanjut() { this.fase++; this.t = 0; }

  // ---------- masukan pemain
  // sentuhan di kresek jadi atau di pembelinya
  kena(ray, titik) { if (this.tahap !== 'tunggu') return null; const i = this.pas; if (i >= 0 && ray.intersectBox(this.kotakKresek(i), titik)) return 'serah'; if (this.orang && ray.intersectBox(this.badan(), titik)) return 'pembeli'; return null; }
  kotakKresek(i) { const p = this.M.jadi[i].position; this.kotak.min.set(p.x - 0.12, p.y, p.z - 0.09); this.kotak.max.set(p.x + 0.12, p.y + 0.34, p.z + 0.1); return this.kotak; }
  badan() { const p = this.orang.grup.position; this.kotak.min.set(p.x - 0.26, 0.09, p.z - 0.14); this.kotak.max.set(p.x + 0.26, 0.7, p.z + 0.16); return this.kotak; }
  // menyerahkan kalau kreseknya ada; kalau belum, pesanannya diingatkan
  sentuh() {
    if (this.tahap !== 'tunggu') return; const i = this.pas; if (i < 0) { const lain = this.isiSlot.some((k, j) => k && this.M.jadi[j].visible); this.tulis(this.kalimat(lain ? 'pembeli.beda' : 'pembeli.pesanannya'), 2.6); return; }
    this.slot = i; this.ke('serah'); this.tulisPesanan(); this.B.k.lepaskan();
  }
  bolehBungkus(nilai) { return !this.menanti || !nilai || menuBungkus(nilai) === this.menu(); }

  // berhenti seketika (tutorial dimulai saat kreseknya sedang diserahkan). Yang belum sampai ke tangan pembeli belum dibayar, jadi ia akan kembali
  putus() { if (this.tahap !== 'serah') return; const { orang: o } = this; this.batal = this.fase < 4; if (this.pegang) this.lepasKresek(); this.lembar.visible = false; this.uangDi = null; this._l = false; this.mundur = 0; this.B.pulangkanKanan(); if (!this.batal && this.fase < 7) { this.bayar(); this.dilayani++; } o.ke('jalan', 0.5); this.ke('pergi'); }
  // untuk halaman ukur: seorang pembeli berdiri menunggu, supaya bebannya ikut terukur
  async pajang() { await this.muat(); this.pesanan = { no: 1, harga: 0, selesai: false, isi: [{ menu: 'biasa' }] }; const o = this.orang = this.buat(1); o.lompat('tunggu'); o.grup.visible = true; this.jarak = PANJANG; this.tempatkan(1, 1); this.w = 1; this.ke('tunggu'); return o; }

  // ---------- tiap frame, sebelum tangan digerakkan
  maju(dt) {
    this.t += dt; const { orang: o } = this, { tahap, t } = this;
    if (tahap === 'kosong') { if (this.pesanan && this.boleh() && this.D.hijab) { this.orang = this.buat(this.pesanan.no % GAYA.length); this.jarak = 0; this.mundur = this.kenaMundur = 0; this.ke('bersiap'); } }
    else if (tahap === 'bersiap') { if (t > 0.9) { o.lompat('jalan'); o.pegang = null; o.jalan = 1; if (o.hp) o.hp.visible = false; o.grup.visible = true; this.ke('datang'); } }
    else if (tahap === 'datang') {
      const sisa = PANJANG - this.jarak, laju = LAJU * jepit(sisa / 0.45, 0.22, 1); this.jarak = Math.min(PANJANG, this.jarak + laju * dt); o.langkah += laju * dt / LANGKAH; o.jalan = lunak(sisa / 0.4); this.tempatkan(lunak((0.62 - sisa) / 0.62), 1);
      if (sisa < 0.5 && !this.fase) { this.fase = 1; o.ke('tunggu', 0.75); if (o.hp) o.hp.visible = true; } if (sisa < 0.004) { o.jalan = 0; this.ke('tunggu'); this.tulisPesanan(); if (this.dilayani < AJARI) this.ajari = true; }
    } else if (tahap === 'tunggu') { if (this.usir()) { this.ke('pergi'); this.batal = true; this.tulisPesanan(); o.ke('jalan', 0.5); } else if (this.ajari && this.pas >= 0 && !this.B.aktif) { this.ajari = false; this.tulis(teks('pembeli.serahkan', { s: teks(this.B.k.sentuh ? 's.sentuh' : 's.klik') }), 3.4); } }
    else if (tahap === 'serah') this.menyerahkan(dt);
    else if (tahap === 'pergi') {
      this.jarak = Math.max(0, this.jarak - LAJU * Math.min(1, t / 0.5) * dt); o.langkah += LAJU * dt / LANGKAH; o.jalan = lunak(t / 0.45); this.tempatkan(1 - lunak(t / 0.6), -1); if (o.hp && t > 0.15) o.hp.visible = false;
      if (this.jarak <= 0) { o.grup.visible = false; if (this.pegang) this.lepasKresek(); if (!this.batal) this.pesanan = null; this.batal = false; this.orang = null; this.ke('kosong'); }
    }
    if (this.orang?.grup.visible) { this.kenaMundur += (this.mundur - this.kenaMundur) * Math.min(1, dt * 7); this.orang.maju(dt); this.orang.grup.updateMatrixWorld(true); }
    this.w = jepit(this.w + (this.ada ? dt : -dt) / 0.85, 0, 1); if (this.tahap !== 'serah') this.sikap = this.raihan = null;
    if (this.tUang > 0 && (this.tUang -= dt) <= 0) this.ui.tambah.classList.remove('tampil');
  }
  // `hadap` 0 = searah jalan, 1 = menghadap rombong; `arah` = +1 datang, -1 pulang
  tempatkan(hadap, arah) { const u = this.jarak / PANJANG, p = JALUR.getPointAt(u, this._a), d = JALUR.getTangentAt(u, this._b), g = this.orang.grup, jalan = Math.atan2(d.x * arah, d.z * arah); g.position.copy(p); g.position.z -= this.kenaMundur; g.rotation.y = jalan * (1 - hadap); }

  // ---------- serah terima
  // letak kepalan pemain di simpul kresek yang sedang berdiri di `j`
  diSimpul(g, j, atas = 0.006) { g.p.copy(SIMPUL).multiply(j.userData.badan.scale).applyQuaternion(j.quaternion).add(j.position); g.p.y += atas; this.lenganR(g, -0.9, -0.1, -0.42); }
  lenganR(g, x, y, z) { g.a.set(x, y, z); g.h.set(0.45, 0.85, 0.3); g.b.copy(this.B.bahu.kanan); g.pose = 'jepit'; }
  serahDi(o) { return this.orang.genggam('kanan', o); }
  menyerahkan(dt) {
    const { B, M, ambil, orang: o, t, fase: f } = this, { R } = B, j = M.jadi[this.slot], maju = (con, pit = 25, x = 0.36) => { this.raihan = null; this.sikap = { x, z: 0.6, yaw: -0.06, pit: pit * Math.PI / 180, con, w: 5 }; }; // badan condong ke pembeli sejauh `con` meter
    if (f === 0) { if (B.aktif) { if (B.tahap === 'pilih') B.keluar(); return; } if (B.w > 0.25 || !(ambil.lepas || ambil.H.kanan.tahap === 'siap')) return; B.ambilKanan(); this.raihan = (this._r ??= v()).copy(j.position).setY(0.3); R.ke((g) => this.diSimpul(g, j), 0.72, 0.05, true); this.lanjut(); }
    else if (f === 1) { if (R.sampai && t > 0.76) { this.pegang = 'pemain'; this.geser = 1; this.suara.main('kresek_isi', { volume: 0.5, laju: 0.9 }); R.ke((g) => { g.p.set(0.5, 0.4, 0.06); this.lenganR(g, -0.86, -0.05, -0.5); }, 0.72, 0.03); this.lanjut(); } }
    else if (f === 2) { maju(0.12, 27); if (t > 0.18 && o.G.kanan.pose !== 'terima') o.ke('terima', 0.8); if (t > 0.7) { R.ke((g) => { this.serahDi(g.p); g.p.z += 0.05; g.p.y += 0.012; this.lenganR(g, -0.7, 0, -0.7); }, 0.6, 0.015); this.lanjut(); } }
    else if (f === 3) { maju(0.4); if (R.sampai && t > 0.7) { this.pindahKe('kanan', 0.2); this.suara.main('kresek_isi', { volume: 0.65 }); this.serahkan(this.pesanan, this.slot); this.isiSlot[this.slot] = null; B.kr.lupakan(this.slot); this.lanjut(); } }
    else if (f === 4) { maju(0.34); if (t > 0.2 && !this._l) { this._l = true; this.mundur = 0.13; R.ke((g) => { g.p.copy(B.bahu.kanan).add(this._d.set(-0.02, -0.13, -0.46)); this.lenganR(g, -0.72, 0, -0.7); }, 0.45, 0.02); o.ke('pindah', 0.6); } if (t > 0.82) { this._l = false; this.pindahKe('kiri', 0.18); this.suara.main('kresek_isi', { volume: 0.35, laju: 1.08 }); this.lanjut(); } }
    else if (f === 5) { maju(0.18); if (t > 0.16 && !this._l) { this._l = true; o.ke('saku', 0.5); } if (t > 0.72) { this._l = false; o.ke('bayar', 0.6); this.mundur = 0; this.lembar.visible = true; this.uangDi = 'pembeli'; this.lanjut(); } }
    else if (f === 6) { maju(0.36); if (t > 0.2 && !this._l) { this._l = true; R.ke((g) => { this.ujungUang(g.p); this.lenganR(g, -0.62, 0.05, -0.78); }, 0.6, 0.02, true); } if (R.sampai && t > 0.86) { this._l = false; this.uangDi = 'pemain'; this.tempelUang(); this.suara.main('kertas_ambil', { volume: 0.4, laju: 1.5 }); this.bayar(); o.ke('bawa', 0.6); R.ke((g) => B.sembunyi(g, 'kanan'), 0.55, 0.02, true); this.lanjut(); } }
    else { maju(0.06, 28, 0.3); if (t > 0.5) { this.lembar.visible = false; this.uangDi = null; B.pulangkanKanan(); this.dilayani++; this.ke('pergi'); } }
  }
  pindahKe(sisi, T) { const j = this.M.jadi[this.slot]; this.dulu.copy(j.position); this.duluQ.copy(j.quaternion); this.pegang = sisi; this.geser = 0; this.lamaGeser = T; }
  lepasKresek() { const j = this.M.jadi[this.slot]; j.visible = false; j.userData.bayang.material.uniforms.k.value = 1; j.rotation.set(0, 0, 0); this.pegang = null; }
  ujungUang(o) { return this.lembar.localToWorld(o.set(0.066, 0, 0)); }
  // uangnya dijepit ibu jari dan telunjuk pembeli, menjulur ke arah pemain
  uangPembeli() { const { orang: o, lembar: L } = this, p = (n, q) => o.tulang[o.i[n]].getWorldPosition(q), a = p('finger1-3.R', this._a).lerp(p('finger2-3.R', this._b), 0.5), X = this._c.set(0.02, -0.1, 1).normalize(), Y = this._b.set(-1, 0.25, 0.05); Y.addScaledVector(X, -Y.dot(X)).normalize(); L.quaternion.setFromRotationMatrix(this._m.makeBasis(X, Y, this._d.crossVectors(X, Y))); L.position.copy(a).addScaledVector(X, 0.052); L.updateMatrixWorld(); }
  tempelUang() { const { lembar: L } = this; this.uP = L.position.clone().sub(this.B.R.p); }

  // ---------- sesudah tangan pemain bergerak: kresek dan uang mengikuti yang memegangnya di frame yang sama
  susul(dt) {
    const { B, M } = this; if (this.pegang) { const j = M.jadi[this.slot], P = this._a, Q = this._q, s = j.userData.badan.scale; this.geser = Math.min(1, this.geser + dt / (this.lamaGeser ?? 0.2));
      if (this.pegang === 'pemain') { P.copy(B.R.p); P.y -= 0.006; Q.setFromEuler(new THREE.Euler(0.05, jepit(j.rotation.y, -1, 1) * 0.6, 0)); } else { this.orang.genggam(this.pegang, P); P.y -= 0.012; Q.setFromAxisAngle(this._b.set(0, 1, 0), this.orang.grup.rotation.y + (this.pegang === 'kiri' ? 1.2 : 0)); }
      // berayun sedikit tertinggal dari tangannya
      this.ayun.lerp(this._b.copy(this.laluP ?? P).sub(P).divideScalar(Math.max(dt, 1e-3)).clampLength(0, 1.4), 1 - Math.exp(-dt * 6)); (this.laluP ??= v()).copy(P); this._c.copy(this.ayun).multiplyScalar(0.16); Q.premultiply(new Q4().setFromEuler(new THREE.Euler(-this._c.z, 0, this._c.x)));
      const u = lunak(this.geser); j.quaternion.slerpQuaternions(this.geser < 1 ? this.duluQ : Q, Q, u); P.sub(this._c.copy(SIMPUL).multiply(s).applyQuaternion(j.quaternion)); if (this.geser < 1) j.position.lerpVectors(this.dulu, P, u); else j.position.copy(P); j.userData.bayang.material.uniforms.k.value = 0; } else this.laluP = null;
    if (this.uangDi === 'pembeli') this.uangPembeli(); else if (this.uangDi === 'pemain') this.lembar.position.copy(B.R.p).add(this.uP);
  }
  // kamera sudah diatur: kalau dagunya bisa terlihat, pandangan diturunkan secukupnya
  jagaWajah(kamera) {
    if (!this.w || !this.orang) return; const p = this._a.copy(this.orang.grup.position); p.y = this.dagu; p.applyMatrix4(kamera.matrixWorldInverse); if (p.z > -0.05) return; const e = Math.atan2(p.y, -p.z), atas = kamera.fov * Math.PI / 360, turun = Math.max(0, atas + 0.02 - e) * lunak(this.w); if (turun > 0 && turun < 0.6) { kamera.rotateX(-turun); kamera.updateMatrixWorld(); }
  }

  // ---------- tulisan
  bayar() { const n = this.pesanan.harga; this.uang += n; this.ui.tambah.textContent = `+${rupiah(n)}`; this.ui.tambah.classList.add('tampil'); this.tUang = 2.4; this.tulisUang(); }
  tulisUang() { this.ui.uang.textContent = rupiah(this.uang); this.ui.wadahUang.hidden = !this.uang; }
  tulisPesanan() { const e = this.ui.pesanan, ada = this.tahap === 'tunggu'; e.classList.toggle('tampil', ada); if (ada) { this.singkat = false; e.querySelector('b').textContent = this.kalimat(`pembeli.minta${this.pesanan.no % 3 + 1}`); e.classList.remove('singkat'); } }
  // balon kecil di samping dadanya; saat membungkus, atau selagi orangnya di luar layar karena penjual menunduk, pindah ke atas tengah supaya pesanannya tetap terbaca
  balon() {
    const e = this.ui.pesanan; if (this.tahap !== 'tunggu') return; if (!this.singkat && this.t > RINGKAS) { this.singkat = true; e.classList.add('singkat'); e.querySelector('b').textContent = this.kalimat('pembeli.ringkas'); }
    const p = this._a.copy(this.orang.grup.position); p.x -= 0.25; p.y = 0.4; p.project(this.kamera); if (this.B.w > 0.3 || p.z > 1 || p.y > (this._s === '' ? 0.84 : 0.92) || p.x > 1 || p.x < -0.6) { if (this._s !== '') { this._s = e.style.transform = ''; e.classList.add('atas'); } return; } const s = `translate(${((p.x + 1) / 2 * innerWidth).toFixed(1)}px,${((1 - p.y) / 2 * innerHeight).toFixed(1)}px)`; if (s !== this._s) { this._s = e.style.transform = s; e.classList.remove('atas'); }
  }
  // yang berpendar: kresek yang cocok, selama beberapa pembeli pertama
  get pendar() { const i = this.dilayani < AJARI ? this.pas : -1; return i >= 0 && !this.B.aktif ? `serah${i}` : null; }
}
