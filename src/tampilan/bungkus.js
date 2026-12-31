// Membungkus nasi goreng: sentuh kertas -> menyendok sampai porsinya pas -> timun dan cabai kalau mau (pelengkap.js) -> lima lipatan -> karet -> kertas baru -> memilih.
// Saat memilih (`pilih`), kertas dan kresek sama-sama terlihat: bungkus lagi, masukkan ke kresek (isikresek.js), atau kembali ke wajan.
// Lipatannya mengikuti jari pemain dulu, lalu menyelesaikan dirinya sendiri setelah geserannya cukup.
// Selama belum dikaret, tiap lipatan bisa dibuka lagi dengan geseran kebalikannya, satu per satu sampai nasinya terlihat. Setelah lipatan
// `bawah` dan `kanan`, geseran kebalikannya searah dengan lipatan berikutnya; di situ bagian yang dipegang yang menentukan (`dipegang`).
import * as THREE from 'three';
import { DASAR } from './wajan.js';
import { WAJAN } from '../inti/fisika.js';
import { Gundukan, Muatan } from './tabur.js';
import { LEMBAR, TEMPAT, muka } from './kertas.js';
import { mendongak } from './pandangan.js';
import { LETAK } from './letak.js';
import { redamMeja } from './bahan.js';
import { IsiKresek } from './isikresek.js';
import { Isi } from '../inti/bungkusan.js';
import { PELENGKAP } from '../data/bahan.js';
import { PORSI } from '../data/resep.js';
import { t as teks, kalimatNilai } from '../data/teks.js';
import { JENIS } from '../inti/masak.js';
import { Pelengkap } from './pelengkap.js';

const V = THREE.Vector3, Q4 = THREE.Quaternion, jepit = THREE.MathUtils.clamp, campur = THREE.MathUtils.lerp, lunak = (t) => { t = jepit(t, 0, 1); return t * t * (3 - 2 * t); }, v = (...a) => new V(...a), P = LEMBAR.p;
export const LIPAT = ['bawah', 'atas', 'kanan', 'kiri', 'tutup'], ARAH = { bawah: [0, 1], atas: [0, -1], kanan: [1, 0], kiri: [-1, 0], tutup: [0, 1] };
const KEBALIKAN = { bawah: 'atas', atas: 'bawah', kanan: 'kiri', kiri: 'kanan', tutup: 'atas' };
const AWAL = 0.16; // tepi jauh kertas sudah sedikit terangkat saat menunggu lipatan pertama
// Sikap badan tiap tahap: [letak mata, titik yang dilihat], baris kedua untuk layar HP yang lebar. Lensanya sama di semua tahap; supaya lebih dekat, badannya yang membungkuk
export const KAM = {
  sendok: [[[0.28, 0.61, 0.66], [0.285, 0, 0.03]], [[0.28, 0.63, 0.72], [0.285, 0, 0.05]]],
  tuang: [[[0.38, 0.61, 0.74], [0.43, 0, 0.1]], [[0.38, 0.63, 0.78], [0.43, 0, 0.1]]],
  lengkap: [[[0.49, 0.66, 0.51], [0.575, 0, -0.03]], [[0.485, 0.7, 0.56], [0.575, 0, -0.03]]],
  iris: [[[0.52, 0.66, 0.68], [0.575, 0, 0.1]], [[0.51, 0.69, 0.72], [0.575, 0, 0.1]]],
  raihL: [[[0.482, 0.605, 0.3], [0.61, 0, -0.21]], [[0.465, 0.63, 0.32], [0.61, 0, -0.2]]],
  atas: [[[0.49, 0.58, 0.645], [0.56, 0, 0.246]], [[0.485, 0.6, 0.685], [0.56, 0, 0.246]]], // tengah layar harus di depan tepi lipatan pertama, supaya geseran dari tengah berarti melipat, bukan membuka
  dekat: [[[0.5, 0.58, 0.62], [0.56, 0, 0.12]], [[0.495, 0.6, 0.66], [0.56, 0, 0.12]]],
  raihC: [[[0.552, 0.605, 0.31], [0.58, 0, -0.2]], [[0.535, 0.63, 0.33], [0.58, 0, -0.19]]],
  rapat: [[[0.505, 0.51, 0.55], [0.56, 0, 0.09]], [[0.5, 0.5, 0.55], [0.56, 0, 0.09]]],
  tegak: [[[0.525, 0.5, 0.63], [0.58, 0.1, 0.09]], [[0.52, 0.48, 0.63], [0.58, 0.1, 0.09]]],
  berdiri: [[[0.51, 0.44, 0.67], [0.6, 0.075, 0.09]], [[0.505, 0.43, 0.66], [0.6, 0.075, 0.09]]],
  hasil: [[[0.55, 0.5, 0.6], [0.562, 0.06, 0.12]], [[0.55, 0.5, 0.6], [0.562, 0.06, 0.12]]],
  gelar: [[[0.52, 0.69, 0.78], [0.63, 0, 0.07]], [[0.51, 0.71, 0.82], [0.63, 0, 0.07]]],
  rak: [[[0.73, 0.77, 0.56], [0.85, 0.41, -0.08]], [[0.73, 0.79, 0.62], [0.85, 0.39, -0.07]]],
  luas: [[[0.64, 0.74, 0.86], [0.78, 0.2, -0.04]], [[0.64, 0.78, 0.98], [0.79, 0.24, -0.04]]],
  tarik: [[[0.73, 0.77, 0.6], [0.85, 0.39, -0.05]], [[0.73, 0.79, 0.66], [0.85, 0.37, -0.04]]],
  isi: [[[0.72, 0.68, 0.76], [0.84, 0.08, 0.13]], [[0.72, 0.7, 0.8], [0.84, 0.09, 0.13]]],
  ikat: [[[0.7, 0.64, 0.86], [0.79, 0.17, 0.16]], [[0.7, 0.66, 0.92], [0.79, 0.18, 0.16]]],
};

// Satu tangan selama membungkus. `f` mengisi sasarannya tiap frame: p letak, a arah ibu jari, h punggung tangan, b bahu, pose
class Gerak {
  constructor(sisi) { this.sisi = sisi; this.L = null; for (const k of ['p', 'a', 'h', 'b']) this[k] = new V(); this.t = 1; this.T = 1; this.g = { p: new V(), a: new V(), h: new V(), b: new V(), pose: 'jepit' }; this.o = {}; this.f = null; this.lengkung = 0; }
  ke(f, T, lengkung = 0.03, kosong = false) { this.kosong = kosong; /* berpindah tanpa memegang apa-apa: pergelangannya boleh lurus sendiri */ for (const k of ['p', 'a', 'h']) (this.o[k] ??= new V()).copy(this[k]); this.f = f; this.t = 0; this.T = T; this.lengkung = lengkung; }
  get sampai() { return this.t >= this.T; }
  maju(dt) {
    if (!this.f) return; this.t += dt; const { g, o } = this, u = lunak(this.t / this.T); this.f(g); this.b.copy(g.b); if (u < 1) { for (const k of ['p', 'a', 'h']) this[k].lerpVectors(o[k], g[k], u); this.p.y += this.lengkung * Math.sin(Math.PI * u); if (this.a.lengthSq() < 0.05) this.a.y += 0.3; } else for (const k of ['p', 'a', 'h']) this[k].copy(g[k]);
    this.a.normalize(); this.h.normalize(); this.L.pose(g.pose, 1 - Math.exp(-dt * 14)); this.L.atur(this.p, this.a, this.b, this.h, 0.8, 0.45, dt, g.pose === 'datar' ? 1 : this.kosong ? Math.min(1, 24 * u, 12 * (1 - u)) : 0);
  }
}

export class Bungkus {
  constructor({ ringan, adegan, kertas, kresek, nasi, masak, alat, sutil, kanan, kiri, kiriB, bahu, ambil, k, suara, kamera, ui, pesan }) {
    Object.assign(this, { kertas, nasi, masak, alat, sutil, ambil, suara, kamera, ui, pesan, kanan, kiri, kiriB, bahu }); this.tahan = this.antreL = this.antreB = this.mundur = this.ingatB = false; this.tB = 0; this.kk = ambil.k; this.N = Math.round(165 * this.kk); this.tahap = 'luar'; this.t = 0; this.w = 0; this.isi = 0; this.butir = []; this.k = k; this.gundukan = new Gundukan(ringan); this.muatan = new Muatan(ringan); adegan.add(this.gundukan.grup, this.muatan.grup, kiriB.grup); kiriB.grup.visible = false;
    this.R = new Gerak('kanan'); this.R.L = kanan; this.L = new Gerak('kiri'); this.L.L = kiriB; this.ws = 0; this.sk = null; this.antre = 0; this.kiriW = 0; this.u = 0; this.uT = 0; this.auto = false; this.i = this.pk = this.capai = 0; this.catat = () => {}; this.paksa = false; this.nyala = 0; this.hanya = null;
    this.kam = 'sendok'; this._sikap = { x: 0, y: 0, z: 0, yaw: 0, pit: 0, w: 6 }; this._a = new V(); this._b = new V(); this._c = new V(); this._q = new Q4(); this._q2 = new Q4(); this._e = new THREE.Euler(0, 0, 0, 'YXZ'); this._m = new THREE.Matrix4(); this.saji = { p: new V(), q: new Q4() }; this.mulaiJari = null;
    this.titikKaret = Array.from({ length: 9 }, () => new V()); this.sinar = new THREE.Raycaster(); this.kotak = new THREE.Box3(v(P.x - 0.19, -0.01, P.z - 0.195), v(P.x + 0.19, 0.03, P.z + 0.195)); this.cek = 0; this.cukup = this.pas = false; this.catatan = new Isi(); this.kr = new IsiKresek(this, kresek, ui.angka); this.pelengkap = new Pelengkap(this, ringan, adegan); this.tunggu = null; this.wokB = new THREE.Box3(v(DASAR.x - 0.3, -0.1, DASAR.z - 0.3), v(DASAR.x + 0.3, DASAR.y + WAJAN.D + 0.02, DASAR.z + 0.3));
  }
  get aktif() { return this.tahap !== 'luar' && this.tahap !== 'keluar'; }
  // kertas boleh disentuh: nasi di wajan cukup, atau porsinya sudah penuh dan tinggal dilipat. Masakan yang belum pas tetap boleh dibungkus
  get siap() { return this.tahap === 'luar' && !this.tahan && !this.hanya && !this.ambil.aktif && (this.cukup || this.paksa || this.penuh) && this.lembarAda; }
  // masih ada nasi untuk satu bungkusan lagi, atau kertasnya sudah terisi penuh
  get bisaLagi() { return this.penuh || this.nasi.f.n >= 60 * this.kk; }
  // tangan kiri masih mengecilkan api: badannya menunggu di dekat keran
  get diKeran() { return this.ambil.keran.perlu || this.ambil.H.kiri.tahap.startsWith('kran'); }
  get lembarAda() { return this.kertas.lembar.mesh.visible; }
  get penuh() { return this.isi >= this.N * PORSI - 0.5; }
  // sudah sampai mana dalam satu bungkusan: 1 kertas disentuh, 2 porsi penuh, 3 timun, 4 cabai, 5..9 lipatan, 10 karet terpasang, 11 kresek diambil, 12 terisi, 13 diikat
  get sampaiMana() { const s = this.tahap; if (s === 'luar' || s === 'keluar' || s === 'pilih') return 0; if (this.kr.sibuk) return this.kr.capai; if (s === 'masuk' || s === 'sendok') return 1; if (s === 'cukup' || s === 'lengkap' || s === 'lipat') return this.i ? 4 + this.i : 2 + (this.catatan.timun ? (this.catatan.cabai ? 2 : 1) : 0); if (s === 'karet') return 9; return s === 'pasang' && this.pk < 3 ? 9 : 10; }
  get bar() { return Math.min(1, this.isi / (this.N * PORSI)); }

  // ---------- masuk dan keluar
  masuk() {
    if (!this.siap) return; this.ke('masuk'); this.buka('sendok'); this.catat('kertas');
    // belum matang, gosong, atau bumbunya belum pas: diingatkan sekali, dan panah kembalinya disorot. Pemain tetap boleh lanjut
    const s = this.paksa || this.penuh ? '' : kalimatNilai(this.masak.nilai.sebab); this.ingat = !!s; if (s) this.pesan(s, 3.6); this.pasangUi();
  }
  // dari memasak ke meja: masukan pemain dialihkan ke sini dan apinya dikecilkan
  buka(pandangan) { this.k.alih = this; this.k.lepaskan(); this.k.aturApi(0); document.body.classList.add('membungkus'); this.lihat(pandangan); this.ambil.H.kanan.antre = null; this.antre = 0; this.mulaiJari = null; this.kiriB.lompat = true; this.L.ke((g) => this.sembunyi(g, 'kiri'), 0.01, 0, true); }
  // panah kembali: selagi mengisi kresek berarti membatalkan kreseknya, selain itu kembali ke wajan
  // selagi melipat: membuka satu lipatan terakhir
  kembali() { if (this.tahap === 'krIsi') this.kr.batal(); else if (this.tahap === 'lipat' || this.tahap === 'karet') this.bukaSatu(); else if (!this.kr.sibuk) this.keluar(); }
  // satu bungkusan atau satu kresek selesai: kertas dan tumpukan kresek terlihat bersama, kedua tangan turun dari gambar
  memilih() { this.ke('pilih'); this.lihat('luas'); this.antre = 0; this.L.ke((g) => this.sembunyi(g, 'kiri'), 0.55, 0.12, true); if (this.ambil.lepas) this.R.ke((g) => this.sembunyi(g, 'kanan'), 0.55, 0.12, true); this.pasangUi(); }
  // kertasnya disentuh saat memilih: sentuhan itu langsung dihitung sebagai sendokan pertama
  lanjut() { if (this.hanya) return; if (!this.bisaLagi) { this.pesan(teks('bungkus.nasi_habis')); return; } this.padaMain?.(); this.ke('sendok'); this.lihat('sendok'); if (!this.penuh) this.pulangkanKanan(); this.antre = this.penuh ? 0 : 1; this.peganganKiri(0.45); this.pasangUi(); }
  keluar() {
    if (!this.aktif) return; this.nanti = null; this.pelengkap.batal(); this.ke('keluar'); this.k.alih = null; this.k.lepaskan(); this.k.bidik.set(0.05, 0.03); this.antre = 0; document.body.classList.remove('membungkus'); this.pulangkanKanan(); this.L.ke((g) => this.sembunyi(g, 'kiri'), 0.4, 0, true); this.pasangUi();
    // wajan yang sudah kosong siap dipakai memasak lagi dari awal
    if (this.nasi.f.n < 45 * this.kk) { this.masak.kosongkan(); this.padaHabis?.(); }
  }
  // kembali ke keadaan awal: kertas kosong di meja, tanpa bungkusan
  ulang(semua = false) {
    const K = this.kertas; this.kr.ulang(semua); if (this.aktif) this.keluar(); this.isi = 0; this.catatan = new Isi(); this.butir = []; this.gundukan.bersihkan(); this.pelengkap.batal(); this.pelengkap.kosongkan(); this.muatan.bersihkan(); this.sk = null; this.capai = 0; this.kosongkanKertas(); K.lembar.mesh.visible = true; K.terbang.mesh.visible = false; K.kantong.visible = false; K.karet.mesh.visible = false; if (semua) K.bersihkan(); this.pasangUi();
  }
  kosongkanKertas() { const K = this.kertas; this.i = 0; this.u = this.uT = 0; this.auto = this.mundur = this.antreL = this.antreB = false; K.lipat(0, 0); K.bungkus.grup.visible = false; }
  ke(t) { this.tahap = t; this.t = 0; }
  lihat(n) { this.kam = n; }
  // sikap badan untuk tahap sekarang (badan.js), atau null selagi memasak. Selama menyendok, badannya ikut berputar dari wajan ke kertas
  get sikap() {
    if (!this.aktif || (this.diKeran && (this.tahap === 'masuk' || this.tahap === 'krAmbil'))) return null; const hp = this.kamera.aspect > 1.9 ? 1 : 0, q = this._sikap, A = KAM[this.kam][hp], u = this.kam === 'sendok' ? lunak(this.ws) : 0, B = KAM.tuang[hp], n = (i, k) => A[i][k] + (u ? (B[i][k] - A[i][k]) * u : 0), sempit = this.kamera.aspect < 1.5 ? 1.12 : 1;
    q.x = n(0, 0); q.y = n(0, 1) * sempit; q.z = n(0, 2) * sempit; const dx = n(1, 0) - q.x, dz = q.z - n(1, 2); q.yaw = -Math.atan2(dx, dz); q.pit = Math.atan2(q.y - n(1, 1), Math.hypot(dx, dz)) - mendongak(this.kamera); q.w = this.mundur ? 10 : 6; /* membuka lipatan: badan tegak dulu, supaya lengan kiri tidak menyentuh tepi meja */ return q;
  }
  pasangUi() { const { ui } = this, s = this.tahap, melipat = s === 'lipat' || s === 'karet'; ui.balik.hidden = !(this.aktif && (melipat || ['masuk', 'sendok', 'cukup', 'pilih', 'krIsi'].includes(s))); ui.balik.classList.toggle('ingat', (!!this.ingat && ['masuk', 'sendok'].includes(s)) || (this.ingatB && melipat)); ui.balik.title = teks(melipat ? 'tombol.buka_lipatan' : 'tombol.kembali'); ui.balik.setAttribute('aria-label', ui.balik.title); ui.porsi.hidden = !(this.aktif && ['masuk', 'sendok', 'cukup', 'lengkap'].includes(s)); ui.isi.style.width = `${Math.round(this.bar * 100)}%`; ui.porsi.classList.toggle('penuh', this.penuh); ui.porsi.setAttribute('aria-valuenow', Math.round(this.bar * 100)); }

  // ---------- masukan pemain
  turun(e) {
    this.mulaiJari = { id: e.pointerId, x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, t: performance.now() };
    if (this.tahap === 'sendok' || this.tahap === 'masuk') { const a = this.penuh ? null : this.pelengkap.di(e.clientX, e.clientY); if (a) this.pesan(teks('bungkus.porsi_dulu')); else this.sentuhSendok(); } else if (this.tahap === 'karet') { if (!this.pelengkapDi(e.clientX, e.clientY)) this.sentuhKaret(e.clientX, e.clientY); } else if (this.tahap === 'pilih') this.memilihDi(e.clientX, e.clientY); else if (this.kr.sibuk) this.kr.turun(e.clientX, e.clientY);
  }
  sinarDari(x, y) { (this._n ??= new THREE.Vector2()).set(x / innerWidth * 2 - 1, 1 - y / innerHeight * 2); this.sinar.setFromCamera(this._n, this.kamera); return this.sinar; }
  memilihDi(x, y) { const { ray } = this.sinarDari(x, y), o = this._a; if (this.padaJadi?.(ray, o)) return; if ((this.kr.siap && ray.intersectBox(this.kr.M.kotak, o)) || this.kr.diBungkusan(ray, o)) this.kr.mulai(); else if (this.pelengkap.di(x, y)) this.mintaLengkap(this.pelengkap.di(x, y)); else if (ray.intersectBox(this.kotak, o)) this.lanjut(); else if (ray.intersectBox(this.wokB, o)) this.keluar(); }
  geser(e) { const j = this.mulaiJari; if (!j || e.pointerId !== j.id) return; j.x = e.clientX; j.y = e.clientY; }
  lepas(e) {
    const j = this.mulaiJari; if (!j || (e && e.pointerId !== j.id)) return; this.mulaiJari = null; const singkat = performance.now() - j.t < 320;
    // sentuhan singkat di timun atau cabai = menambahkannya; geseran yang mulai dari situ tetap melipat
    if ((this.bisaLengkap || this.terlipat) && performance.now() - j.t < 700 && Math.hypot(j.x - j.x0, j.y - j.y0) < 16) { const a = this.pelengkapDi(j.x0, j.y0); if (a) { this.lengkapi(a); return; } }
    const cukup = (r) => r > 0.42 || (singkat && r > 0.2);
    // geseran berikutnya yang datang sebelum lipatan ini selesai tetap dihitung
    if (this.auto) { const n = this.mundur ? this.i : this.i + 1, [m, b] = this.arahJari(j, n); if (cukup(m)) this.antreL = n < LIPAT.length; else if (cukup(b)) this.antreB = true; return; }
    if (this.mundur) { const [m, b] = this.arahJari(j, this.i + 1); if (cukup(b)) this.selesaikanBuka(); else { this.uT = 1; this.antreL = cukup(m); } return; }
    if (!this.bisaLipat && !this.bisaBuka) return; const [m, b] = this.arahJari(j); if (this.bisaLipat && cukup(m)) this.selesaikan(); else if (this.bisaBuka && cukup(b)) { this.mulaiBuka(); this.selesaikanBuka(); } else this.uT = this.dasarU;
  }
  // tombol: panah = arah lipatan, Hapus = buka lipatan terakhir, Spasi atau Enter = menyendok dan mengambil karet, T = timun, C = cabai, K = kresek, Esc = kembali
  tombol(e) {
    const A = { ArrowDown: [0, 1], ArrowUp: [0, -1], ArrowRight: [1, 0], ArrowLeft: [-1, 0] }[e.code]; if (A) {
      e.preventDefault(); if (e.repeat) return true; const sama = (n, k) => { const q = ARAH[LIPAT[n]]; return !!q && q[0] === A[0] * k && q[1] === A[1] * k; };
      if (this.bisaLipat && sama(this.i, 1)) this.selesaikan(); else if (this.bisaBuka && sama(this.sudahLipat - 1, -1)) this.bukaSatu(); else if (this.bisaLipat) this.goyang = 1; return true;
    }
    if (e.code === 'Backspace') { e.preventDefault(); if (!e.repeat && (this.tahap === 'lipat' || this.tahap === 'karet')) this.bukaSatu(); return true; }
    if (e.code === 'Space' || e.code === 'Enter') { e.preventDefault(); if (!e.repeat) { if (this.tahap === 'sendok' || this.tahap === 'masuk') this.sentuhSendok(); else if (this.tahap === 'karet') this.ambilKaret(); else if (this.tahap === 'pilih') { if (this.bisaLagi && !this.hanya) this.lanjut(); else this.kr.mulai(); } else this.kr.tombol(e); } return true; }
    if ((e.code === 'KeyT' || e.code === 'KeyC') && !e.repeat) { this.lengkapi(e.code === 'KeyT' ? 'timun' : 'cabai'); return true; }
    if (e.code === 'KeyK' && !e.repeat) { if (this.tahap === 'pilih') this.kr.mulai(); else this.kr.tombol(e); }
    if (e.code === 'Escape' && !this.ui.balik.hidden) { this.kembali(); return true; } return true;
  }
  // timun dan cabai rawit ditaruh di atas nasi yang porsinya sudah penuh, sebelum lipatan pertama
  get bisaLengkap() { return this.tahap === 'lengkap' || (this.tahap === 'cukup' && !this.i && !this.auto); }
  lengkapi(apa) {
    if (this.terlipat) { this.pesan(teks('bungkus.buka_dulu', { arah: teks(`bungkus.arah.${KEBALIKAN[LIPAT[Math.max(1, this.sudahLipat) - 1]]}`) }), 3.6); this.ingatB = true; this.pasangUi(); return; }
    if (!this.bisaLengkap) return; if (this.tunggu && apa !== this.tunggu) { this.pesan(teks('bungkus.giliran', { nama: teks(`pelengkap.${this.tunggu}`).toLowerCase() })); return; }
    this.padaMain?.(); const Q = this.pelengkap; Q.minta(apa); if (this.tahap === 'cukup' && Q.antre.length) { this.ke('lengkap'); this.uT = 0; Q.mulai(Q.antre.shift()); this.pasangUi(); }
  }
  // disentuh dari pandangan memasak atau saat memilih
  mintaLengkap(apa) { if (this.penuh && this.siap) { this.masuk(); this.nanti = apa; } else if (this.penuh && this.tahap === 'pilih') { this.lanjut(); this.nanti = apa; } else this.pesan(teks('bungkus.di_atas_nasi', { nama: teks(`pelengkap.${apa}`) })); }
  melengkapi(dt) {
    const Q = this.pelengkap; this.u += (0 - this.u) * (1 - Math.exp(-dt * 12)); this.kertas.lipat(this.u, 0); if (!Q.maju(dt)) return;
    if (Q.antre.length) { Q.mulai(Q.antre.shift()); return; } Q.apa = null; this.ke('cukup'); this.lihat('lengkap'); this.uT = AWAL; this.keSudut(0.66, 0.46, 1); this.pasangUi();
  }
  sentuhSendok() { this.padaMain?.(); if (!this.penuh) this.antre = Math.min(1, this.antre + 1); }
  sentuhKaret(x, y) { const [a, b] = this.layar(this.kertas.pPaku, -0.022); if (Math.hypot(x - a, y - b) < Math.max(80, innerWidth * 0.11)) this.ambilKaret(); }
  // timun atau cabai di titik itu, kecuali titiknya lebih dekat ke karet di paku
  pelengkapDi(x, y) { const a = this.pelengkap.di(x, y); if (!a || this.tahap !== 'karet') return a; const j = (p, dy) => { const [u, w] = this.layar(p, dy); return Math.hypot(x - u, y - w); }; return j(this.pelengkap.bidik[a], 0) < j(this.kertas.pPaku, -0.022) ? a : null; }
  ambilKaret() { if (this.tahap === 'karet') { this.ke('pasang'); this.pasangUi(); this.R.ke((g) => this.kePaku(g, 0), 0.2, 0, true); } }
  layar(p, dy = 0) { const a = this._a.copy(p); a.y += dy; a.project(this.kamera); return [(a.x + 1) / 2 * innerWidth, (1 - a.y) / 2 * innerHeight]; }
  get bisaLipat() { return (this.tahap === 'cukup' || this.tahap === 'lipat') && !this.auto && !this.mundur && !this.tunggu; }
  // sudah ada lipatan tapi belum dikaret, jadi masih bisa dibuka
  get terlipat() { return this.tahap === 'karet' || this.tahap === 'lipat'; }
  get sudahLipat() { return this.tahap === 'karet' ? LIPAT.length : this.i + (this.mundur ? 1 : 0); }
  get bisaBuka() { return this.terlipat && this.sudahLipat > 0 && !this.auto && !this.mundur; }
  get dasarU() { return this.i === 0 ? AWAL : 0; }
  // seberapa jauh jari sudah menggeser ke arah lipatan ini, 1 = cukup
  tarikan(j, i = this.i) { const [x, y] = ARAH[LIPAT[i]], L = Math.min(innerHeight * 0.34, innerWidth * 0.24); return ((j.x - j.x0) * x + (j.y - j.y0) * y) / L; }
  // bagian yang sudah dilipat, di titik awal geseran: tepi jauh yang menutup nasi, atau separuh kiri yang menyeberang
  dipegang(j, n) {
    const { ray } = this.sinarDari(j.x0, j.y0), { origin: o, direction: d } = ray; if (d.y > -1e-3) return false; const p = this._a.copy(d).multiplyScalar((P.y + 0.04 - o.y) / d.y).add(o).sub(P).applyAxisAngle(this._b.set(0, 1, 0), -LEMBAR.ry);
    return n === 1 ? p.z > -0.17 && p.z < 0.006 && Math.abs(p.x) < 0.22 : p.x > -0.11 && p.x < 0.004 && p.z > -0.2 && p.z < 0.1;
  }
  // geseran jari dibaca sebagai [melipat berikutnya, membuka yang terakhir] setelah `n` lipatan jadi; paling banyak satu yang bukan nol.
  // Selagi kertasnya masih bergerak sendiri (`auto`), geseran yang bisa berarti dua selalu dianggap melipat: pemain yang cepat tidak sempat membidik
  arahJari(j, n = this.sudahLipat) {
    let m = n < LIPAT.length ? Math.max(0, this.tarikan(j, n)) : 0, b = n > 0 ? Math.max(0, -this.tarikan(j, n - 1)) : 0;
    if (n === 1 || n === 3) { if (j.n !== n) { j.n = n; j.pegang = !this.auto && this.dipegang(j, n); } if (j.pegang) m = 0; else b = 0; } else if (m >= b) b = 0; else m = 0;
    return [m, b];
  }
  // jari yang masih menempel setelah satu lipatan selesai memulai geseran baru dari letaknya sekarang
  geseranBaru() { const j = this.mulaiJari; if (j) { j.x0 = j.x; j.y0 = j.y; j.t = performance.now(); j.n = -1; } }
  selesaikan() { if (this.auto || this.tunggu || this.mundur) return; this.ingatB = false; if (!this.i) this.lihat('dekat'); this.auto = true; this.uA = this.u; this.tA = 0; this.TA = 0.28 + 0.5 * (1 - this.u); this.suara.main('kertas_lipat', { volume: 0.7 + 0.3 * Math.random(), laju: 0.92 + 0.05 * this.i }); if (this.tahap === 'cukup') this.ke('lipat'); this.pasangUi(); }
  // ---- membuka lagi: lipatan terakhir diputar mundur, `u` dari 1 ke 0. Tangannya pindah ke tepinya dulu
  mulaiBuka() { const dari = this.sudahLipat; if (this.tahap === 'karet') { this.ke('lipat'); this.kertas.kantong.visible = false; } this.i = dari - 1; this.mundur = true; this.ingatB = false; this.tB = 0; this.u = this.uT = 1; this.goyang = 0; this.siapkan(LIPAT[this.i]); this.pasangUi(); }
  selesaikanBuka() { this.mundur = this.auto = true; this.uA = this.u; this.tA = 0; this.TA = 0.22 + 0.4 * this.u; this.suara.main('kertas_lipat', { volume: 0.5 + 0.2 * Math.random(), laju: 0.8 + 0.04 * this.i }); }
  bukaSatu() {
    if (this.auto) { if (this.mundur) this.antreB = this.i > 0; else { this.antreL = false; this.tB = 0.14; this.mundur = true; this.siapkan(LIPAT[this.i]); this.selesaikanBuka(); } } // yang sedang dilipat langsung berbalik
    else if (this.mundur) this.selesaikanBuka(); else if (this.bisaBuka) { this.mulaiBuka(); this.selesaikanBuka(); }
  }
  // geserannya kurang jauh: lipatannya menutup lagi seperti semula
  batalBuka() { this.mundur = false; this.lipatanBerikut(true); }
  sudahTerbuka() {
    this.auto = this.mundur = false; const lagi = this.antreB && this.i > 0, lanjut = this.antreL; this.antreB = this.antreL = false; this.geseranBaru();
    if (this.i) this.u = this.uT = 0; else { this.ke('cukup'); this.uT = AWAL; this.lihat('lengkap'); this.keSudut(0.42, 0.42); } this.pasangUi();
    if (lagi) this.bukaSatu(); else if (lanjut) this.selesaikan();
  }

  // ---------- tiap frame, sebelum fisika: tahapannya, dan sutil yang menyendok
  awal(dt) {
    this.capai = Math.max(this.capai, this.sampaiMana);
    this.t += dt; this.w += jepit((this.aktif ? 1 : 0) - this.w, -dt / 0.75, dt / 0.85); const { k, nasi, masak } = this, f = nasi.f;
    if ((this.cek -= dt) <= 0) { this.cek = 0.3; this.cukup = !this.aktif && masak.cukup; this.pas = masak.nilai.pas; } this.kr.terang(dt); this.nyala += ((this.paksa ? 0 : (this.siap && (this.pas || this.penuh)) || (this.tahap === 'pilih' && this.bisaLagi && !this.hanya) ? 0.72 + 0.28 * Math.sin(performance.now() / 210) : this.siap ? 0.34 : 0) - this.nyala) * Math.min(1, dt * 9); /* selama belajar seluruh kertasnya yang berpendar (pendar.js) */ this.kertas.nyala.visible = this.nyala > 0.01; this.kertas.nyala.material.opacity = this.nyala;
    if (this.tahap === 'keluar' && this.w <= 0) { this.ke('luar'); this.kiriB.grup.visible = false; }
    const H = this.ambil.H.kanan;
    // tidak ada lagi yang bisa disentuh di meja: kembali memasak
    if (this.tahap === 'pilih' && this.t > 1.4 && !this.bisaLagi && !this.kertas.urut.length) { if (!this.hanya) this.pesan(teks('bungkus.nasi_habis')); this.keluar(); }
    if (this.tahap === 'masuk' && this.t > 0.5 && H.tahap === 'siap') { if (this.penuh) this.mulaiCukup(); else this.ke('sendok'); this.pasangUi(); }
    if (this.tahap === 'sendok' && !this.sk && this.ws < 0.02 && !this.muatan.aktif) { if (this.penuh) this.mulaiCukup(); else if (f.n < 14 * this.kk + 6) { this.pesan(teks('bungkus.nasi_habis')); this.keluar(); } else if (this.antre && H.tahap === 'siap') { this.antre--; this.mulaiSendok(); } }
    let wT = 0; if (this.sk) wT = this.menyendok(dt); this.ws += jepit(wT - this.ws, -dt / 0.34, dt / 0.42);
    if (this.aktif && !this.sk) { k.tekan = false; k.bidik.set(0.09, 0.05); }
  }
  mulaiSendok() {
    if (this.ingat) { this.ingat = false; this.pasangUi(); }
    const { x, n } = this.nasi.f, c = [0, 0, 0]; for (let i = 0; i < n; i++) { const a = x[i * 3] - DASAR.x, b = x[i * 3 + 2] - DASAR.z; if (a * a + b * b < 0.06 && x[i * 3 + 1] < DASAR.y + WAJAN.D + 0.05) { c[0] += a; c[1] += b; c[2]++; } } const s = Math.max(1, c[2]);
    this.sk = { t: 0, x: jepit(c[0] / s, -0.1, 0.1), z: jepit(c[1] / s, -0.1, 0.1), tuang: 0, muat: 0, k0: this.gundukan.k, diambil: false };
  }
  // satu sendokan: masuk ke nasi dari sisi gagang, mendorong ke tengah, terangkat, lalu dimiringkan di atas kertas
  menyendok(dt) {
    const s = this.sk, { k } = this, ux = 0.83, uz = 0.55; if (s.t < 0.2 && this.ws > 0.05) return 0; s.t += dt; const t = s.t, d = campur(0.085, -0.02, lunak((t - 0.2) / 0.28)); k.bidik.set(s.x + ux * d, s.z + uz * d); k.batasi(); k.tekan = t > 0.18 && t < 0.6; if (t > 0.46 && !s.diambil) { s.diambil = true; this.angkat(); } s.muat = lunak((t - 0.46) / 0.12);
    s.tuang = jepit((t - 1.06) / 0.4, 0, 1); if (s.tuang > 0 && !s.bunyi) { s.bunyi = true; this.suara.main('nasi', { volume: 0.5, laju: 1.1 }); }
    if (t > 1.56) { this.sk = null; return 0; } return t > 0.58 && t < 1.48 ? 1 : 0;
  }
  // butir terdekat dari bilah pindah dari wajan ke sutil. Sendokan terakhir membawa sisanya kalau tinggal sedikit
  angkat() {
    const { nasi, alat, N } = this, { f } = nasi, penuh = N * PORSI; let n = Math.min(N, f.n); const akhir = this.isi + n >= penuh - 1; if (f.n - n < N * (akhir ? 1.25 : 0.35)) n = f.n; const J = []; for (let i = 0; i < f.n; i++) J.push([(f.x[i * 3] - alat.p.x) ** 2 + (f.x[i * 3 + 1] - alat.p.y - 0.02) ** 2 * 0.6 + (f.x[i * 3 + 2] - alat.p.z) ** 2, i]);
    this.catatan.sendok(this.masak, n); J.sort((a, b) => a[0] - b[0]); const buang = J.slice(0, n).map((e) => e[1]).sort((a, b) => b - a), ambil = buang.map((i) => nasi.buang(i)); for (const e of ambil) if (e.y === JENIS.mi) this.catatan.mi++; this.butir.push(...ambil); if (this.butir.length > 900) this.butir.splice(0, this.butir.length - 900); this.muatan.isi(ambil); this.isi = Math.min(penuh, this.isi + n); this.sk.k1 = this.bar;
  }
  // pose sutil: campuran antara pose di wajan (dari game) dan pose menyajikan di atas kertas
  sutilnya(dt) {
    const s = this.sk, { alat, saji } = this, tuang = s ? lunak(s.tuang * 1.6) : this.tuangLalu ?? 0; this.tuangLalu = s ? tuang : (this.tuangLalu ?? 0) * Math.exp(-dt * 6);
    if (this.ws > 0) { const w = lunak(this.ws); saji.p.set(0.622 + 0.004 * Math.sin(tuang * 9), 0.135 - 0.012 * tuang, 0.1); saji.q.setFromEuler(this._e.set(0.25, 0.66, campur(0.02, 0.5, tuang))); alat.p.lerp(saji.p, w); alat.p.y += 0.075 * Math.sin(Math.PI * w); alat.q.slerp(saji.q, w); }
    if (this.muatan.aktif) { const u = this.muatan.maju(dt, alat, s?.muat ?? 1, s ? s.tuang : 1, this.gundukan); const k1 = this.sk?.k1 ?? this.bar; this.kM ??= this.gundukan.k; this.gundukan.susun(campur(this.kM, k1, lunak(u)), this.butir); if (!this.muatan.aktif) { this.kM = null; this.gundukan.susun(k1, this.butir); this.suara.main('jumput', { volume: 0.3 }); this.pasangUi(); this.catat('sutil'); if (this.penuh) this.catat('porsi'); } }
  }
  get sutilBebas() { return this.ws > 0.02; }

  // ---------- melipat
  mulaiCukup() {
    this.ke('cukup'); this.i = 0; this.u = 0; this.uT = AWAL; this.auto = false; this.lihat('lengkap'); this.antre = 0; this.ambilKanan(); this.keSudut(0.62, 0.5); this.pasangUi(); this.kertas.ambil(this.kertas.tempatBaru()); if (this.nanti) { const a = this.nanti; this.nanti = null; this.lengkapi(a); }
  }
  // kedua tangan memegang tepi jauh kertas, siap melipat
  keSudut(TR, TL, lewat = 0) { // lewat: tangannya mundur dulu ke arah pemain, supaya lengan kanan tidak menyapu tiang rak
    const s = (x) => (g) => { this.kertas.dunia(0.12 * x, -0.183, g.p); g.p.y += 0.01 + 0.014 * jepit((g.p.z - 0.18) / 0.1, 0, 1); if (lewat && x > 0) { const k = lewat * (1 - lunak(this.R.t / TR)); g.p.x -= 0.4 * k; g.p.z += 0.3 * k; } g.a.set(x > 0 ? -0.75 : 0.83, x > 0 ? -0.09 : -0.24, x > 0 ? -0.66 : -0.51); g.h.set(0.3 * x, 0.9, 0.2); g.b.copy(x > 0 ? this.bahu.kanan : this.bahu.kiri); g.pose = 'jepit'; };
    this.R.ke(s(1), TR, 0.09, true); this.L.ke(s(-1), TL, 0.05, true);
  }
  // tangan kanan menaruh sutil di wajan lalu dipakai membungkus
  ambilKanan() { const h = this.ambil.H.kanan, { R } = this; if (this.ambil.lepas) return; this.ambil.lepas = true; this.suara.main('sutil_letak', { saat: 0.05 }); R.p.copy(h.p); R.a.copy(h.a); R.h.copy(h.h); R.b.copy(this.bahu.kanan); }
  pulangkanKanan() { const h = this.ambil.H.kanan, { R } = this; if (!this.ambil.lepas) return; this.ambil.lepas = false; h.p.copy(R.p); h.a.copy(R.a); h.h.copy(R.h); h.w = 0.8; h.l = 0.45; h.ke('pulang', jepit(0.3 + 0.5 * R.p.distanceTo(this.alat.p), 0.45, 0.8), 0.06); }
  melipat(dt) {
    const { kertas: K } = this, B = K.bungkus, j = this.mulaiJari;
    if (this.mundur) this.tB += dt; const halus = (x) => x * x * (3 - 2 * x) * 0.6 + 0.4 * (1 - (1 - x) ** 2);
    if (this.auto && this.mundur) { if (this.tB > 0.26) this.tA += dt; const x = jepit(this.tA / this.TA, 0, 1), akhir = this.i ? 0 : AWAL; this.u = this.uA + (akhir - this.uA) * halus(x); if (x >= 1) this.sudahTerbuka(); }
    else if (this.auto) { this.tA += dt; const x = jepit(this.tA / this.TA, 0, 1); this.u = this.uA + (1 - this.uA) * halus(x); if (x >= 1) { this.u = 1; if (this.tA > this.TA + 0.1) this.lipatanBerikut(); } }
    else {
      if (j) {
        let [m, b] = this.arahJari(j); if (b > 0.12 && this.bisaBuka) this.mulaiBuka();
        if (this.mundur) { if (b > 1) { this.selesaikanBuka(); this.geseranBaru(); } else this.uT = 1 - 0.5 * b; }
        else if (m > 1) { this.selesaikan(); this.geseranBaru(); }
        else { const { dasarU } = this, [x, y] = ARAH[LIPAT[this.i]], serong = Math.abs((j.x - j.x0) * y) + Math.abs((j.y - j.y0) * x), r = this.tarikan(j); this.uT = m > 0 ? dasarU + (0.5 - dasarU) * m : dasarU + 0.05 * Math.min(1, (Math.abs(r) * 1.6 + serong / 260)); }
      }
      if (this.goyang) { this.goyang = Math.max(0, this.goyang - dt * 4); this.uT = this.dasarU + 0.05 * this.goyang; }
      if (!this.auto) { const tuju = this.mundur ? Math.max(this.uT, 1 - lunak((this.tB - 0.16) / 0.24)) : this.uT; this.u += (tuju - this.u) * (1 - Math.exp(-dt * (j ? 26 : 11))); if (this.mundur && !j && this.uT === 1 && this.u > 0.992) this.batalBuka(); }
    }
    const u = this.u, m = LIPAT[this.i]; if (m === 'bawah') K.lipat(u, 0); else if (m === 'atas') K.lipat(1, u); else if (m === 'kanan') { K.lipat(1, 1, 0.079); B.susun(u, 0, 0); } else if (m === 'kiri') { K.lembar.mesh.visible = !(u > 0); B.belakang.mesh.visible = u > 0; B.susun(1, Math.max(u, 0), 0); if (!(u > 0)) B.kanan.mesh.visible = false; } else if (this.tahap === 'lipat') B.susun(1, 1, u);
    if (this.i < 2) this.gundukan.susun(this.gundukan.k, this.butir, this.i ? 1 : lunak((u - 0.45) / 0.35)); this.gundukan.grup.visible = this.gundukan.k > 0.002 && (this.i === 0 || (this.i === 1 && u < 0.97));
  }
  lipatanBerikut(batal = false) {
    if (!batal) this.catat(LIPAT[this.i]); this.auto = false; this.u = this.uT = 0; const lanjut = this.antreL, balik = this.antreB; this.antreL = this.antreB = false; this.geseranBaru();
    if (++this.i >= LIPAT.length) this.mulaiKaret(); else { this.siapkan(LIPAT[this.i]); this.pasangUi(); }
    if (balik) this.bukaSatu(); else if (lanjut) this.selesaikan();
  }
  // bentuk kertas, letak kedua tangan, dan pandangan untuk lipatan `n`; dipakai saat menunggu dilipat (u = 0) dan saat mulai dibuka (u = 1)
  siapkan(n) {
    const { kertas: K } = this, B = K.bungkus, g3 = (x, y, z, o) => B.grup.localToWorld(o.set(x, y, z)), ar = (x, y, z, o) => o.set(x, y, z).applyQuaternion(B.grup.quaternion);
    if (n === 'bawah') { this.lihat('dekat'); this.keSudut(0.32, 0.32); }
    if (n === 'atas') { this.lihat('atas'); B.grup.visible = false; K.lembar.mesh.visible = true; const s = (x) => (g) => { K.dunia(0.13 * x, 0.178, g.p); g.p.y += 0.014 * jepit((g.p.z - 0.18) / 0.1, 0, 1); g.a.set(x > 0 ? -0.77 : 0.98, x > 0 ? 0.11 : -0.1, x > 0 ? -0.63 : 0.1); g.h.set(0.3 * x, 0.6 + 0.3 * this.u, 0.8 - 0.6 * this.u); g.b.copy(x > 0 ? this.bahu.kanan : this.bahu.kiri); g.pose = 'jepit'; }; this.R.ke(s(1), 0.34, 0.035, true); this.L.ke(s(-1), 0.34, 0.035, true); }
    if (n === 'kanan') {
      B.grup.visible = K.lembar.mesh.visible = true; B.belakang.mesh.visible = B.kanan.mesh.visible = false; B.kiri.mesh.visible = true; B.susun(this.u, 0, 0); K.lipat(1, 1, 0.079); this.lihat('rapat');
      // melipat: tepinya diseberangkan lalu ditekan dengan telapak. Membuka: tepinya dijepit dan ditarik kembali
      this.L.ke((g) => { const x = this.mundur ? 0 : lunak((this.u - 0.55) / 0.4); B.dunia('kiri', campur(0.95, 0.62, x), campur(0.5, 0.42, x), g.p); if (x > 0) { g.p.y += 0.004 * x; } g.a.set(campur(0.86, 0.85, x), campur(-0.1, 0.4, x), campur(-0.5, 0.35, x)); g.h.set(campur(-0.3, 0, x), 0.95, 0.15, true); g.b.copy(this.bahu.kiri); g.pose = this.u > 0.6 && !this.mundur ? 'datar' : 'jepit'; }, 0.32, 0.03, true);
      this.R.ke((g) => { g.p.set(0.05, 0.05, -0.062).applyAxisAngle(this._a.set(0, 1, 0), LEMBAR.ry).add(P); g.p.y = 0.05; g.a.set(-0.81, -0.19, -0.55); g.h.set(0.5, 0.85, 0.1, true); g.b.copy(this.bahu.kanan); g.pose = 'jepit'; }, 0.34, 0.03, true);
    }
    if (n === 'kiri') {
      if (!this.u) B.kanan.mesh.visible = false; this.lihat('tegak');
      this.L.ke((g) => { const e = lunak(this.u * 1.3), q = lunak(this.u * 1.9); B.kiri.titik(campur(0.5, 0.1, q), campur(0.42, 0.24, q), g.p); g3(g.p.x, g.p.y, g.p.z + campur(0.004, -0.012, q), g.p); g.a.set(0.85, 0.4, 0.35).lerp(this._b.set(0.43, 0.9, 0.09), e).normalize(); ar(-0.8, -0.35, 0.45, this._b); g.h.set(0, 0.95, 0.15).lerp(this._b, e); g.b.copy(this.bahu.kiri); g.pose = this.u > 0.22 ? 'buka' : 'datar'; }, 0.2, 0.004, true);
      this.R.ke((g) => { const x = this.mundur ? 0 : lunak((this.u - 0.62) / 0.36); if (this.u > 0.001) B.dunia('kanan', campur(0.05, 0.55, x), campur(0.5, 0.45, x), g.p); else g3(0.18, 0.07, 0.012, g.p); this._c.copy(g.p); g.a.set(campur(-0.88, -0.89, x), campur(0.05, 0.34, x), campur(-0.45, 0.31, x)); ar(0.1, 0.05, 1, g.h).lerp(this._b.set(0.4, 0.85, 0.3), 1 - x).normalize(); g.b.copy(this.bahu.kanan); g.pose = this.u > 0.66 && !this.mundur ? 'datar' : 'jepit'; }, 0.36, 0.035, true);
    }
    if (n === 'tutup') { B.grup.visible = true; this.lihat('berdiri'); const s = (x) => (g) => { B.dunia('belakang', x > 0 ? 0.95 : 0.05, 1, g.p); if (this.u < 0.6) { this._c.copy(g.p); B.dunia(x > 0 ? 'kanan' : 'kiri', x > 0 ? 0.95 : 0.05, 1, g.p); g.p.lerp(this._c, 0.5); } const e = lunak(this.u); if (x > 0) g.a.set(-0.91, -0.05, -0.4); else g.a.set(campur(0.85, 0.7, e), campur(-0.05, 0.3, e), campur(-0.4, 0, e)); g.h.set(0.45 * x, 0.85, 0.3, true); g.b.copy(x > 0 ? this.bahu.kanan : this.bahu.kiri); g.pose = 'jepit'; }; this.R.ke(s(1), 0.36, 0.03, true); this.L.ke(s(-1), 0.36, 0.03, true); }
  }

  // ---------- karet
  mulaiKaret() {
    const K = this.kertas, T = K.bungkus.letak.tegak; this.ke('karet'); this.pasangUi(); K.bungkus.grup.visible = false; const k = K.kantong; k.visible = true; k.userData.karet.visible = false; k.position.copy(T.p); k.rotation.set(T.x, T.y, 0, 'YXZ'); k.updateMatrixWorld(true);
    this.L.ke((g) => { k.localToWorld(g.p.copy(muka(-0.036, 0.112, -0.008))); g.a.set(0.5, 0.85, 0.13, true); g.h.set(-0.85, 0.1, 0.5, true); g.b.copy(this.bahu.kiri); g.pose = 'buka'; }, 0.4, 0.025, true);
    this.R.ke((g) => this.kePaku(g, 1), 0.45, 0.03, true);
  }
  // tangan kanan di bawah paku; `jauh` = menunggu sedikit menjauh
  kePaku(g, jauh) { const n = this.kertas.pPaku; g.p.set(n.x - 0.004 - 0.035 * jauh, n.y - 0.058 + 0.012 * jauh, n.z + 0.045 + 0.05 * jauh); g.a.set(-0.86, 0.12, -0.5); g.h.set(0.5, 0.8, 0.3); g.b.copy(this.bahu.kanan); g.pose = 'jepit'; }
  memasang() {
    const K = this.kertas, t = this.t, { R } = this, n = K.pPaku, c = K.kantong.position, T = this.titikKaret, p = R.p;
    if (!this.pk) { if (t > 0.3) { this.pk = 1; this.suara.main('karet', { volume: 0.6 }); R.ke((g) => { g.p.set(c.x + 0.012, 0.212, c.z + 0.012); g.a.set(-0.9, 0, -0.43); g.h.set(0.5, 0.85, 0.25); g.b.copy(this.bahu.kanan); g.pose = 'jepit'; }, 0.42, 0.03); } }
    else if (this.pk === 1 && t > 0.76) { this.pk = 2; R.ke((g) => { g.p.set(c.x + 0.03, 0.03, c.z + 0.088); g.a.set(-0.9, 0, -0.43); g.h.set(0.5, 0.8, 0.3); g.b.copy(this.bahu.kanan); g.pose = 'jepit'; }, 0.42, 0); }
    else if (this.pk === 2 && t > 1.26) { this.pk = 3; K.karet.mesh.visible = false; K.kantong.userData.karet.visible = true; this.suara.main('karet', { laju: 0.85 }); this.catat('karet'); R.ke((g) => { g.p.set(c.x + 0.075, 0.05, c.z + 0.02); g.a.set(-0.64, 0.77, 0); g.h.set(0.5, 0.8, 0); g.b.copy(this.bahu.kanan); g.pose = 'telur'; }, 0.4, 0.01, true); this.L.ke((g) => { g.p.set(c.x - 0.075, 0.05, c.z + 0.02); g.a.set(0.64, 0.77, 0); g.h.set(-0.5, 0.8, 0); g.b.copy(this.bahu.kiri); g.pose = 'telur'; }, 0.4, 0.01, true); this.lihat('hasil'); }
    if (this.pk === 1 || this.pk === 2 || (!this.pk && t > 0.18)) { // karet terulur dari paku, menggantung di tangan, lalu tersangkut di puncak bungkusan dan ditarik turun
      const l = this.pk ? jepit((t - 0.3) / 0.16, 0, 1) : 0, h = this.pk === 2 ? lunak((t - 0.76) / 0.12) : 0, tarik = jepit((c.y + 0.2 - p.y) / 0.16, 0, 1), x = c.x, z = c.z, a = this._a, b = this._b, sisi = [-1, -1, -1, -0.25, 0.3, 1, 1, 1, 0.3];
      for (let i = 0; i < 9; i++) {
        const f = [2.7, 1.9, 1.0, 0.15, -0.15, -1.0, -1.9, -2.7, 3.14159][i], jari = [0.9, 0.55, 0.25, 0, 0, 0.25, 0.55, 0.9, 1][i];
        a.set(campur(p.x, n.x, jari) + 0.007 * sisi[i] * Math.sin(Math.PI * Math.min(jari + 0.12, 1)) - (i === 3 ? 0.003 : i === 4 ? -0.003 : 0), campur(p.y, n.y + 0.008, jari) - 0.012 * Math.sin(Math.PI * jari), campur(p.z, n.z + 0.013, jari)); // terulur dari paku
        b.set(p.x + 0.012 * Math.sin(-f) * -1, p.y - 0.032 + 0.032 * Math.cos(f), p.z - 0.004 + 0.005 * Math.sin(f * 2)); a.lerp(b, lunak(l));
        if (h > 0) { const s = [0.0, 0.3, 0.68, 1, 1, 0.68, 0.3, 0, -0.1][i]; b.set(x + 0.004 + (p.x - x - 0.004) * jepit(s, 0, 1) + 0.0055 * sisi[i] * (1 - 0.5 * s), 0.168 + (p.y - 0.168) * jepit(s, 0, 1), 0); b.z = i === 8 ? z - 0.014 : campur(z + 0.002, p.z, jepit(s, 0, 1)) + 0.016 * Math.sin(Math.PI * jepit(s, 0, 1)) * tarik + (i === 0 || i === 7 ? 0.004 : 0); a.lerp(b, h); }
        T[i].copy(a);
      }
      K.karet.susun(T);
    }
    if (t > 2.15) { this.pk = 0; this.mulaiTaruh(); }
  }

  // ---------- bungkusan ditaruh di kanan meja, lalu kertas baru dari rak
  mulaiTaruh() {
    const K = this.kertas, k = K.kantong, no = K.tempatBaru(), [x, z, ry] = TEMPAT[no]; this.ke('taruh'); this.tr = { no, p0: k.position.clone(), q0: k.quaternion.clone(), p1: v(x, 0.002, z), q1: new Q4().setFromEuler(new THREE.Euler(-0.08, ry, 0, 'YXZ')) }; this.lihat('gelar');
    this.R.ke((g) => { k.localToWorld(g.p.set(0.072, 0.055, 0.012)); this._q.copy(k.quaternion); g.a.set(-0.16, 0.97, -0.17); g.h.set(1, 0.15, 0.1); g.b.copy(this.bahu.kanan); g.pose = 'buka'; }, 0.12, 0); this.L.ke((g) => this.sembunyi(g, 'kiri'), 0.6, 0.17, true);
  }
  menaruh() {
    const K = this.kertas, k = K.kantong, r = this.tr, u = lunak((this.t - 0.1) / 0.55); k.position.lerpVectors(r.p0, r.p1, u); k.position.y += 0.07 * Math.sin(Math.PI * u); k.quaternion.slerpQuaternions(r.q0, r.q1, u); k.updateMatrixWorld(true);
    if (this.t > 0.7) { K.simpan(r.no, k.position, k.quaternion, this.catatan.catatan); k.visible = false; this.suara.main('jumput', { volume: 0.6 }); this.ke('kertas'); this.lihat('rak'); this.pk = 0; const [x0, , z0] = LETAK.minyakan; this.R.ke((g) => { g.p.set(x0 + 0.01, K.puncak + 0.004, z0 + 0.158); this.arahRak(g); }, 0.5, 0.05, true); }
  }
  arahRak(g) { g.a.set(-0.87, 0, -0.49); g.h.set(0.45, 0.85, 0.3); g.b.copy(this.bahu.kanan); g.pose = 'jepit'; }
  mengambilKertas() {
    const K = this.kertas, t = this.t, { R, L } = this, m = K.terbang, o = this._c; if (!this.pk && t > 0.56) { this.pk = 1; this.suara.main('kertas_ambil'); R.ke((g) => { g.p.set(0.905, 0.565, 0.2); this.arahRak(g); }, 0.4, 0.015); }
    if (this.pk) { const tarik = jepit((t - 0.56) / 0.4, 0, 1), gelar = jepit((t - 0.98) / 0.76, 0, 1); K.tarik(o.copy(this.pk === 1 ? R.p : this.pT), tarik, gelar);
      if (this.pk === 1 && t > 0.96) { this.pk = 2; this.pT = R.p.clone(); this.lihat('gelar'); const s = (x) => (g) => { m.titik(0.5 + 0.35 * x * (x > 0 ? lunak((this.t - 0.98) / 0.45) : 1), 1, g.p); g.a.set(x > 0 ? -0.93 : 0.89, x > 0 ? 0.1 : 0.37, x > 0 ? -0.37 : -0.27); g.h.set(0.3 * x, 0.7, 0.6); g.b.copy(x > 0 ? this.bahu.kanan : this.bahu.kiri); g.pose = 'jepit'; }; R.ke(s(1), 0.26, 0); L.ke(s(-1), 0.4, 0.02); } }
    if (t > 1.8) { m.mesh.visible = false; this.kosongkanKertas(); K.lembar.mesh.visible = true; this.isi = 0; this.catatan = new Isi(); this.butir = []; this.gundukan.bersihkan(); this.pelengkap.kosongkan(); this.uG = 0.13; this.ke('baru'); this.catat('bungkus'); this.pk = 0; this.pasangUi(); const s = (x) => (g) => { K.dunia(0.13 * x, 0.183, g.p); g.a.set(x > 0 ? -0.93 : 0.89, x > 0 ? 0.1 : 0.37, x > 0 ? -0.37 : -0.27); g.h.set(0.3 * x, 0.7, 0.6); g.b.copy(x > 0 ? this.bahu.kanan : this.bahu.kiri); g.pose = 'jepit'; }; R.ke(s(1), 0.05, 0); L.ke(s(-1), 0.05, 0); }
  }
  // tangan yang tidak dipakai menggantung di samping badan, tepat di bawah tepi layar
  sembunyi(g, sisi) { if (sisi === 'kiri') { g.b.copy(this.bahu.kiri); g.p.set(0.02, -0.43, -0.18); g.a.set(0.8, -0.52, -0.2); g.h.set(-0.4, 0.72, -0.5); } else { g.b.copy(this.bahu.kanan); g.p.set(-0.02, -0.43, -0.18); g.a.set(-0.84, -0.4, -0.3); g.h.set(0.4, 0.9, 0.05); } g.p.add(g.b); g.p.z = Math.max(g.p.z, 0.5); /* menggantung di depan meja, bukan di dalamnya */ g.pose = 'jepit'; }

  // ---------- tiap frame, setelah tangan yang lain
  tangan(dt) {
    const { ambil, kiri, kertas: K } = this, H = ambil.H.kiri; if (this.tahap === 'karet' && this.mulaiJari && this.t > 0.2 && this.arahJari(this.mulaiJari)[1] > 0.12) this.mulaiBuka(); if (this.tahap === 'cukup' || this.tahap === 'lipat') this.melipat(dt); else if (this.tahap === 'lengkap') this.melengkapi(dt); else if (this.tahap === 'pasang') this.memasang(); else if (this.tahap === 'taruh') this.menaruh(); else if (this.tahap === 'kertas') this.mengambilKertas(); else if (this.kr.sibuk) this.kr.maju(dt);
    else if (this.tahap === 'baru') { this.uG = Math.max(0, this.uG - dt * 0.7); K.lipat(0, this.uG); if (this.t > 0.28) this.memilih(); }
    // tangan kiri melepas gagang wajan setelah keran dikecilkan, lalu muncul lagi memegang kertas; tidak pernah ada dua tangan kiri
    const bebas = this.aktif && !ambil.keran.perlu && ['siap', 'pulang'].includes(H.tahap); this.kiriW += jepit((bebas || (this.aktif && this.kiriW > 0.05) ? 1 : !this.aktif && this.kiriB.grup.visible ? this.kiriW : 0) - this.kiriW, -dt / 0.5, dt / 0.32); kiri.grup.visible = this.kiriW < 0.98;
    if (this.aktif && this.kiriW >= 0.98 && !this.kiriB.grup.visible) { this.kiriB.grup.visible = true; this.kiriB.lompat = true; const g = this.L.g; this.sembunyi(g, 'kiri'); for (const k of ['p', 'a', 'h', 'b']) this.L[k].copy(g[k]); if (!this.L.f || this.tahap === 'masuk' || this.tahap === 'sendok') this.peganganKiri(0.45); else this.L.ke(this.L.f, 0.4, 0, true); }
    if (this.kiriB.grup.visible) this.L.maju(dt); if (ambil.lepas) { this.R.maju(dt); const h = ambil.H.kanan; h.p.copy(this.R.p); h.a.copy(this.R.a); h.h.copy(this.R.h); } this.kr.susul(); this.pelengkap.susul(dt);
    if (this.tahap === 'keluar' && this.L.sampai) this.kiriB.grup.visible = false;
    redamMeja(Math.max(this.w ? lunak(this.w) : 0, 1 - lunak((this.kamera.position.distanceTo(this._c.set(0.42, 0.25, -0.2)) - 0.5) / 0.3)));
  }
  peganganKiri(T) { this.L.ke((g) => { this.kertas.dunia(-0.172, 0.176, g.p); g.a.set(0.89, 0.27, -0.36); g.h.set(-0.3, 0.9, 0.3, true); g.b.copy(this.bahu.kiri); g.pose = 'jepit'; }, T, 0.02, true); }

  // petunjuk untuk belajar: panah geser atau titik yang harus disentuh, dalam piksel layar
  petunjuk(apa) {
    const s = (x, y, z) => this.layar(this._b.set(P.x + x, y, P.z + z)); if (apa === 'kertas' || apa === 'porsi') return { titik: s(0.1, 0, -0.035) }; /* sisi kanan atas: yang tidak tertutup lengan */ if (PELENGKAP[apa]) return { titik: this.layar(this.pelengkap.bidik[apa]) }; if (apa === 'kresek' || apa === 'isi' || apa === 'ikat') return { titik: this.kr.titik(apa) }; if (apa === 'karet') return { titik: this.layar(this.kertas.pPaku, -0.022) };
    const T = { bawah: [[0, 0.06, -0.1], [0.006, 0, 0.13]], atas: [[0.008, 0, 0.2], [0, 0.05, -0.04]], kanan: [[-0.085, 0, 0.15], [0.1, 0, 0.15]], kiri: [[0.1, 0, 0.14], [-0.09, 0, 0.14]], tutup: [[-0.006, 0.19, 0.05], [-0.004, 0.06, 0.07]] }[apa]; if (!T) return null; const [a, b] = T.map((e) => s(...e)), m = innerHeight - 26; if (apa === 'kiri' && a[1] > m) { b[1] += m - a[1] + 6; a[1] = m; } return { panah: [a, b] };
  }
}
