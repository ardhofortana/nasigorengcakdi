// Memasukkan bungkusan ke kresek. Tahapnya bagian dari `Bungkus` (tahap berawalan `kr`):
//   krAmbil  tangan kanan menarik selembar dari tumpukan di rak atas
//   krBuka   tangan kiri memegang gagang satunya, kresek mengembang di samping bungkusan
//   krIsi    satu sentuhan = satu bungkusan masuk; sentuh kreseknya kalau sudah cukup, atau penuh = selesai sendiri
//   krIkat   kedua gagang disatukan, diangkat, disimpul, lalu ditaruh di ujung kanan meja
//   krBatal  bungkusan kembali ke meja satu per satu, kreseknya kembali ke tumpukan
import * as THREE from 'three';
import { MUAT } from '../data/resep.js';
import { t as teks } from '../data/teks.js';
import { RAPAT, SELA, SIMPUL } from './kresek.js';

const V = THREE.Vector3, Q4 = THREE.Quaternion, jepit = THREE.MathUtils.clamp, campur = THREE.MathUtils.lerp, lunak = (t) => { t = jepit(t, 0, 1); return t * t * (3 - 2 * t); }, v = (...a) => new V(...a);
const ALAS = v(0.72, 0.002, 0.29), GANTUNG = v(0.85, 0.6, 0.31), DA = GANTUNG.clone().sub(ALAS); // kresek berdiri terbuka; kresek menggantung sebelum dibuka
const RAPI = [[1.222, 0.13, 0.03], [1.222, 0.308, -0.04]]; // kresek yang sudah diikat
const LEWAT = 0.27, PINDAH = 0.56; // tinggi bungkusan saat melewati bibir kresek; lama memindahkan
const bahuKanan = (x, b) => b.set(campur(0.84, 1.1, jepit((x - 0.72) / 0.5, 0, 1)), 0.3, 0.84), bahuKiri = (b) => b.set(0.37, 0.27, 0.93);

export class IsiKresek {
  constructor(B, model, angka) { Object.assign(this, { B, M: model, angka, isi: [], antre: [], gp: null, usai: false, fase: 0, t: 0, diam: 0, asal: 'pilih', meja: {}, urutJ: [], nT: 0, nB: 0, nM: 0, denyut: 0, geserA: 0 }); this._a = new V(); this._b = new V(); this._q = new Q4(); this._e = new THREE.Euler(0, 0, 0, 'YXZ'); const letak = ([x, z, ry]) => ({ p: v(x, 0.004, z), q: new Q4().setFromEuler(new THREE.Euler(-0.05, ry, 0, 'YXZ')) }); this.sela = SELA.map(letak); this.rapat = Object.fromEntries(Object.entries(RAPAT).map(([n, [, , L]]) => [n, L.map(letak)])); model.kerja.position.copy(ALAS); }
  get K() { return this.B.kertas; }
  // kresek di rak boleh disentuh: ada bungkusan di meja dan tangannya sedang tidak memegang bahan
  get siap() { const { B } = this; return this.K.urut.length > 0 && (B.tahap === 'pilih' || (B.tahap === 'luar' && !B.tahan && !B.ambil.aktif)); }
  // Menyentuh bungkusan di meja sama dengan menyentuh tumpukan kreseknya, yang di layar HP hampir di luar tepi atas
  diBungkusan(ray, titik) { if (!this.siap) return false; const k = this._k ??= new THREE.Box3(); return this.K.urut.some((i) => { const p = this.K.jadi[i].position; k.min.set(p.x - 0.07, 0, p.z - 0.04); k.max.set(p.x + 0.07, 0.17, p.z + 0.04); return ray.intersectBox(k, titik); }); }
  get sibuk() { return B4.has(this.B.tahap); }
  get jumlah() { return this.isi.length + this.antre.length + (this.gp && !this.gp.keluar ? 1 : 0); }
  // bungkusan yang masih bisa disentuh
  get sisa() { return this.K.urut.filter((i) => !this.isi.includes(i) && !this.antre.includes(i) && this.gp?.i !== i); }
  get capai() { return this.isi.length ? 12 : 11; }
  get muat() { return Math.min(MUAT, Math.max(this.B.muatKresek?.() ?? MUAT, 1)); } // selama ada yang menunggu, isinya sebanyak pesanannya
  ke(f) { this.fase = f; this.t = 0; }

  // ---------- masukan pemain
  mulai() {
    const { B } = this; if (!this.siap) return; this.asal = B.tahap; B.padaMain?.(); if (this.asal === 'luar') B.buka('luas'); this.isi = []; this.antre = []; this.gp = null; this.usai = false; this.diam = 0; B.ke('krAmbil'); this.ke(0); B.pasangUi();
  }
  // titik di layar yang harus disentuh, untuk belajar
  titik(apa) { const { B } = this, p = apa === 'kresek' ? this.M.pTumpuk : apa === 'isi' ? this.K.jadi[this.sisa[this.sisa.length - 1] ?? 0].position : ALAS; return B.layar(this._b.set(p.x, p.y, p.z + (apa === 'kresek' ? -0.13 : 0)), apa === 'kresek' ? 0 : apa === 'isi' ? 0.09 : 0.1); }
  // sentuhan di layar: bungkusan terdekat yang kena, atau kreseknya
  turun(x, y) {
    const { B } = this; if (!['krAmbil', 'krBuka', 'krIsi'].includes(B.tahap)) return; const s = B.sinarDari(x, y), k = this._k ??= new THREE.Box3(), o = this._a; let id = -1, d = 9;
    for (const i of this.sisa) { const p = this.K.jadi[i].position; k.min.set(p.x - 0.064, 0, p.z - 0.036); k.max.set(p.x + 0.064, 0.165, p.z + 0.036); if (s.ray.intersectBox(k, o)) { const j = o.distanceTo(s.ray.origin); if (j < d) { d = j; id = i; } } }
    if (id < 0) { k.min.set(ALAS.x - 0.15, 0, ALAS.z - 0.1); k.max.set(ALAS.x + 0.15, 0.32, ALAS.z + 0.1); if (B.tahap === 'krIsi' && s.ray.intersectBox(k, o)) { this.cukup(); return; } let r = 44; for (const i of this.sisa) { const [a, b] = B.layar(this.K.jadi[i].position, 0.085), j = Math.hypot(a - x, b - y); if (j < r) { r = j; id = i; } } } if (id >= 0) this.pilih(id);
  }
  pilih(i) { if (this.jumlah < this.muat && !this.usai && this.sisa.includes(i) && (this.B.bolehIsi?.(this.K.jadi[i].userData.mutu) ?? true)) this.antre.push(i); }
  cukup() { if (this.B.tahap !== 'krIsi') return; if (this.jumlah) this.usai = true; else this.B.pesan(teks('bungkus.isi_dulu')); }
  // Spasi atau Enter = masukkan bungkusan berikutnya, atau ikat kalau tidak ada lagi; K = ikat
  tombol(e) { if (e.code === 'KeyK') this.cukup(); else if (e.code === 'Space' || e.code === 'Enter') { const i = this.sisa[0]; if (i !== undefined && this.jumlah < this.muat) this.pilih(i); else this.cukup(); } }
  batal() { if (this.B.tahap !== 'krIsi') return; this.antre = []; this.usai = false; this.B.ke('krBatal'); this.ke(0); this.B.pasangUi(); }
  // berhenti seketika (mulai ulang): bungkusan kembali ke tempatnya di meja
  ulang(semua) { for (const i of [...this.isi, ...(this.gp ? [this.gp.i] : [])]) { const m = this.meja[i], k = this.K.jadi[i]; if (m) { k.position.copy(m.p); k.quaternion.copy(m.q); } } this.isi = []; this.antre = []; this.gp = null; this.usai = false; this.M.kerja.visible = false; if (semua) { for (const k of this.M.jadi) k.visible = false; this.urutJ = []; } }

  // ---------- satu bungkusan pindah: diangkat, melewati bibir kresek, lalu diturunkan ke selanya
  mulaiPindah(i, keluar = false) {
    const k = this.K.jadi[i], no = keluar ? this.isi.indexOf(i) : this.isi.length, s = this.sela[no]; if (!keluar) this.meja[i] = { p: k.position.clone(), q: k.quaternion.clone() }; const dalam = { p: s.p.clone().add(ALAS), q: s.q }, m = this.meja[i]; const r = jepit(0.14 + this.B.R.p.distanceTo(k.position) * 0.5, 0.28, 0.5); this.gp = { i, no, keluar, r, t: 0, a: keluar ? dalam : m, b: keluar ? m : dalam };
    this.B.R.ke((g) => { g.p.set(-0.012, 0.152, 0.004).applyQuaternion(this._q.setFromAxisAngle(this._b.set(0, 1, 0), 0)).add(k.position); g.a.set(-0.9, -0.12, -0.42); g.h.set(0.5, 0.85, 0.25); bahuKanan(k.position.x, g.b); g.pose = 'sendok'; }, r - 0.03, 0.035);
  }
  memindah(dt) {
    const G = this.gp, k = this.K.jadi[G.i], u = jepit(((G.t += dt) - G.r) / PINDAH, 0, 1), { a, b } = G, d = lunak((u - 0.14) / 0.62); k.position.set(campur(a.p.x, b.p.x, d), campur(a.p.y, LEWAT, lunak(u / 0.36)) + (b.p.y - LEWAT) * lunak((u - 0.64) / 0.36), campur(a.p.z, b.p.z, d)); k.quaternion.slerpQuaternions(a.q, b.q, d);
    if (u > 0 && !G.bunyi) { G.bunyi = true; this.B.suara.main('jumput', { volume: 0.35 }); } if (u > 0.68 && !G.bunyi2) { G.bunyi2 = true; if (!G.keluar) { this.B.suara.main('kresek_isi', { volume: 0.85 }); this.denyut = 1; } }
    if (G.t < G.r + PINDAH + 0.04) return false; if (G.keluar) this.isi.splice(this.isi.indexOf(G.i), 1); else this.isi.push(G.i); this.gp = null; this.diam = 0; this.B.pasangUi(); return true;
  }
  ikutKresek(w) { const { kerja } = this.M, [sx, sz] = RAPAT[this.isi.length]; kerja.userData.badan.scale.set(campur(1, sx, w), 1, campur(1, sz, w)); this.isi.forEach((i, n) => { const k = this.K.jadi[i], s = this.sela[n], r = this.rapat[this.isi.length][n]; k.position.lerpVectors(s.p, r.p, w).applyQuaternion(kerja.quaternion).add(kerja.position); k.quaternion.slerpQuaternions(s.q, r.q, w).premultiply(kerja.quaternion); }); }
  // tangan di gagang: sisi 0 kiri, 1 kanan. `renggang` = kedua kepalan bersebelahan, bukan di titik yang sama
  diGagang(sisi, g, renggang = 0) { this.M.gagang(sisi, g.p); if (sisi) { g.p.x += 0.027 * renggang; g.a.set(-0.88, -0.08, -0.44); g.h.set(0.45, 0.85, 0.3); bahuKanan(g.p.x, g.b); } else { g.p.x -= 0.027 * renggang; g.p.z += 0.008 * renggang; g.a.set(0.89, 0.27, -0.36); g.h.set(-0.3, 0.9, 0.3); bahuKiri(g.b); } g.pose = 'sendok'; }
  // tangan kiri menunggu di bawah tepi layar dengan arah yang sudah sama seperti saat memegang gagang
  kiriSiap(g) { g.p.set(0.341, 0.067, 0.68); g.a.set(0.827, 0.133, -0.697); g.h.set(-0.3, 0.9, 0.3); g.b.set(0.311, 0.263, 1.139); g.pose = 'sendok'; }
  diTumpukan(g) { g.p.copy(this.M.pTumpuk); g.a.set(-0.87, 0, -0.49); g.h.set(0.45, 0.85, 0.3); g.b.set(0.86, 0.28, 0.77); g.pose = 'sendok'; }
  menggantung(g) { g.p.copy(GANTUNG); g.a.set(-0.76, 0, -0.65); g.h.set(0.45, 0.85, 0.3); g.b.set(0.88, 0.3, 0.86); g.pose = 'sendok'; }

  // ---------- tiap frame sebelum tangan digerakkan
  maju(dt) {
    const { B, M } = this, { R, L } = B, y = M.kerja.userData; this.t += dt; const t = this.t;
    if (B.tahap === 'krAmbil') {
      if (this.fase === 0) { if ((this.asal !== 'luar' || t > 0.3) && (B.ambil.lepas || B.ambil.H.kanan.tahap === 'siap')) { B.ambilKanan(); B.lihat('tarik'); R.ke((g) => this.diTumpukan(g), 0.5, 0.05); L.ke((g) => this.kiriSiap(g), 0.45, 0); this.ke(1); } }
      else if (this.fase === 1) { if (t > 0.53) { B.suara.main('kresek_ambil'); M.kerja.visible = true; M.kerja.position.copy(ALAS); M.kerja.quaternion.identity(); y.badan.scale.setScalar(1); y.bayang.material.uniforms.k.value = 0; y.simpul.scale.setScalar(0); M.tembus(1); R.ke((g) => this.menggantung(g), 0.6, 0.02); this.ke(2); } }
      else if (t > 0.78) { B.ke('krBuka'); this.ke(0); }
    } else if (B.tahap === 'krBuka') {
      if (this.fase === 0) { if (B.kiriB.grup.visible) { L.ke((g) => { this.menggantung(g); g.p.x -= 0.03; g.p.y -= 0.012; g.p.z += 0.01; g.a.set(0.89, 0.2, -0.4); g.h.set(-0.3, 0.9, 0.3); bahuKiri(g.b); }, 0.45, 0.02); this.ke(1); } }
      else if (this.fase === 1) { if (L.sampai) { this.ke(2); B.lihat('isi'); B.suara.main('kresek_isi', { laju: 0.82 }); L.ke((g) => this.diGagang(0, g, 1 - lunak(this.geserA * 2)), 0.06, 0); R.ke((g) => this.diGagang(1, g, 1 - lunak(this.geserA * 2)), 0.06, 0); } }
      else { const u = this.geserA = jepit(t / 0.72, 0, 1); M.antara(M.GAN, M.TER, u, false, DA); M.tembus(1 - lunak(u * 1.3)); y.bayang.material.uniforms.k.value = lunak(u * 1.4 - 0.4); if (u >= 1) { this.geserA = 0; B.ke('krIsi'); this.ke(0); if (!this.antre.length) this.istirahat(); L.ke((g) => this.diGagang(0, g), 0.1, 0); B.pasangUi(); } }
    } else if (B.tahap === 'krIsi') {
      if (this.gp) { if (this.memindah(dt) && !this.antre.length && !(this.isi.length >= this.muat || this.usai)) this.istirahat(); }
      else if (this.antre.length) this.mulaiPindah(this.antre.shift()); else if ((this.diam += dt) > 0.14 && this.isi.length && (this.usai || this.isi.length >= this.muat)) { B.ke('krIkat'); this.ke(0); R.ke((g) => this.diGagang(1, g), 0.36, 0.04); B.pasangUi(); }
    } else if (B.tahap === 'krIkat') this.mengikat(t); else if (B.tahap === 'krBatal') this.membatalkan(dt);
    // plastiknya bergoyang sedikit setiap kali bungkusan masuk
    this.denyut *= Math.exp(-dt * 5); if (B.tahap === 'krIsi') M.kerja.rotation.set(0.012 * this.denyut * Math.sin(t * 21), 0, 0.02 * this.denyut * Math.sin(t * 17));
  }
  istirahat() { this.B.R.ke((g) => this.B.sembunyi(g, 'kanan'), 0.5, 0.02); }
  mengikat(t) {
    const { B, M } = this, { R, L } = B, k = M.kerja, y = k.userData;
    if (this.fase === 0) { if (t > 0.38) { this.ke(1); B.lihat('ikat'); B.suara.main('kresek_ikat'); this.geserA = 0; R.ke((g) => this.diGagang(1, g, lunak(this.geserA * 1.5)), 0.05, 0); L.ke((g) => this.diGagang(0, g, lunak(this.geserA * 1.5)), 0.05, 0); } }
    else if (this.fase === 1) { const u = this.geserA = jepit(t / 0.55, 0, 1); M.antara(M.TER, M.KUM, u, true); if (u >= 1 && t > 0.6) this.ke(2); }
    else if (this.fase === 2) { const u = lunak(t / 0.3); k.position.set(ALAS.x + 0.015 * u, ALAS.y + 0.07 * u, ALAS.z + 0.01 * u); y.bayang.material.uniforms.k.value = 1 - 0.75 * u; if (t > 0.42) { this.ke(3);
      // menyimpul: kedua kepalan saling mendekat, lalu ditarik kencang ke kiri dan kanan
      const s = (x) => (g) => { const w = this.geserB, r = 0.027 - 0.008 * Math.sin(Math.PI * jepit(w * 1.6, 0, 1)) + 0.02 * lunak((w - 0.62) / 0.3); this.diGagang(x > 0 ? 1 : 0, g, 0); g.p.copy(SIMPUL).multiply(k.userData.badan.scale).applyQuaternion(k.quaternion).add(k.position); g.p.x += r * x; g.p.y += 0.004 + 0.016 * Math.sin(w * 9 + (x > 0 ? 0 : 2.4)) * (1 - lunak((w - 0.6) / 0.3)); g.p.z += 0.004 - 0.012 * x * Math.sin(w * 8); }; this.geserB = 0; R.ke(s(1), 0.1, 0); L.ke(s(-1), 0.1, 0); } }
    else if (this.fase === 3) { const w = this.geserB = jepit(t / 0.62, 0, 1); M.antara(M.KUM, M.IKT, jepit(w * 1.25 - 0.1, 0, 1), true); y.simpul.scale.setScalar(lunak((w - 0.35) / 0.45)); if (t > 0.72) this.angkut(); }
    else { const u = lunak((t - 0.14) / 0.74), T = this.tr; k.position.lerpVectors(T.p0, T.p1, u); k.position.y = campur(T.p0.y, T.p1.y, lunak((u - 0.72) / 0.28)) + 0.12 * lunak(u / 0.3) * (1 - lunak((u - 0.7) / 0.3)); k.quaternion.setFromEuler(this._e.set(0, T.ry * u, -0.07 * Math.sin(Math.PI * u))); y.bayang.material.uniforms.k.value = lunak((u - 0.75) / 0.25); if (t > 0.94) this.selesai(); }
    if (this.isi.length) this.ikutKresek(this.fase > 1 ? 1 : this.fase ? lunak(this.geserA * 1.2) : 0);
  }
  angkut() {
    const { B, M } = this, { R, L } = B, k = M.kerja; let s = M.jadi.findIndex((e) => !e.visible); if (s < 0) { s = this.urutJ.shift(); M.jadi[s].visible = false; } const [x, z, ry] = RAPI[s]; this.slot = s; this.tr = { p0: k.position.clone(), p1: v(x, 0.002, z), ry }; this.ke(4); B.capai = Math.max(B.capai, 13); B.lihat('luas'); B.catat('kresek');
    R.ke((g) => { g.p.copy(SIMPUL).multiply(k.userData.badan.scale).applyQuaternion(k.quaternion).add(k.position); g.p.y += 0.006; g.a.set(-0.9, -0.1, -0.42); g.h.set(0.45, 0.85, 0.3); bahuKanan(g.p.x, g.b); g.pose = 'sendok'; }, 0.13, 0); L.ke((g) => this.kiriSiap(g), 0.5, 0.01);
  }
  selesai() {
    const { B, M, K } = this, j = M.jadi[this.slot]; j.position.copy(this.tr.p1); j.rotation.set(0, this.tr.ry, 0); M.isikan(j, this.isi.length); j.userData.mutu = this.isi.map((i) => K.jadi[i].userData.mutu); // nilai tiap bungkusan di dalamnya, untuk pembeli nanti
    B.padaKresek?.(this.isi.map((i) => K.jadi[i].userData.catatan), this.slot); j.visible = true; this.urutJ = [...this.urutJ.filter((i) => i !== this.slot), this.slot]; for (const i of this.isi) K.ambil(i); this.isi = []; this.usai = false; M.kerja.visible = false; B.suara.main('kresek_isi', { volume: 0.5, laju: 0.9 }); B.pulangkanKanan(); B.memilih(); B.padaTaruh?.(this.slot);
  }
  // kreseknya sudah dibawa pembeli
  lupakan(slot) { this.urutJ = this.urutJ.filter((i) => i !== slot); }
  membatalkan(dt) {
    const { B, M } = this, { R, L } = B, t = this.t, y = M.kerja.userData;
    if (this.fase === 0) { if (this.gp) this.memindah(dt); else if (this.isi.length) this.mulaiPindah(this.isi[this.isi.length - 1], true); else { this.ke(1); R.ke((g) => this.diGagang(1, g), 0.32, 0.03); } }
    else if (this.fase === 1) { if (t > 0.34) { this.ke(2); B.lihat('tarik'); B.suara.main('kresek_isi', { laju: 0.82, volume: 0.8 }); this.geserA = 1; R.ke((g) => this.diGagang(1, g, 1 - lunak(this.geserA * 2)), 0.05, 0); L.ke((g) => this.diGagang(0, g, 1 - lunak(this.geserA * 2)), 0.05, 0); } }
    else if (this.fase === 2) { const u = this.geserA = 1 - jepit(t / 0.5, 0, 1); M.antara(M.GAN, M.TER, u, false, DA); M.tembus(1 - lunak(u * 1.3)); y.bayang.material.uniforms.k.value = lunak(u * 1.4 - 0.4); if (u <= 0) { this.ke(3); L.ke((g) => this.kiriSiap(g), 0.45, 0); R.ke((g) => this.diTumpukan(g), 0.55, 0.04); } }
    else if (t > 0.6) { M.kerja.visible = false; this.geserA = 0; if (this.asal === 'luar') B.keluar(); else { B.pulangkanKanan(); B.memilih(); } }
  }
  // setelah tangannya bergerak: lembar yang ditarik mengikuti jari di frame yang sama
  susul() {
    const { B, M, t } = this; if (B.tahap === 'krAmbil' && this.fase === 2) M.tarik(B.R.p, jepit((t - 0.3) / 0.4, 0, 1), lunak(t / 0.24)); else if (B.tahap === 'krBuka' && this.fase < 2) M.tarik(B.R.p, 1, 1); else if (B.tahap === 'krBatal' && this.fase === 3) M.tarik(B.R.p, 1 - jepit((t - 0.08) / 0.36, 0, 1), 1 - lunak((t - 0.3) / 0.25));
  }

  // ---------- yang boleh disentuh menyala: tumpukan di rak, bungkusan, lalu bibir kresek
  terang(dt) {
    const { B, M, K } = this, denyut = B.paksa ? 0 : 0.74 + 0.26 * Math.sin(performance.now() / 210), l = Math.min(1, dt * 9), isi = B.tahap === 'krIsi' && !this.usai, sisa = isi && this.jumlah < this.muat ? this.sisa : [];
    this.nT += ((this.siap ? denyut : 0) - this.nT) * l; M.nyala.visible = this.nT > 0.01; M.nyala.material.opacity = this.nT; this.nB += ((sisa.length ? denyut : 0) - this.nB) * l; K.nyalaB.opacity = this.nB; for (let i = 0; i < K.jadi.length; i++) K.jadi[i].userData.nyala.visible = this.nB > 0.02 && sisa.includes(i);
    this.nM += ((isi && this.isi.length && !this.gp && !this.antre.length && this.isi.length < this.muat ? denyut : 0) - this.nM) * l; M.nyalaBibir.visible = this.nM > 0.01; M.nyalaBibir.material.opacity = this.nM;
    // angka kecil di dekat kresek menghitung isinya
    const e = this.angka, n = this.isi.length, ada = B.tahap === 'krIsi' || (B.tahap === 'krIkat' && this.fase < 2) || (B.tahap === 'krBatal' && !this.fase), s = `${n}/${this.muat}`; if (e.hidden === ada) e.hidden = !ada; if (!ada) return; if (e.textContent !== s) { e.textContent = s; e.classList.toggle('penuh', n >= this.muat); } const [x, y] = B.layar(this._b.set(ALAS.x - 0.2, 0, ALAS.z + 0.03)); e.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-50%)`;
  }
}
const B4 = new Set(['krAmbil', 'krBuka', 'krIsi', 'krIkat', 'krBatal']);
