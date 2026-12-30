// Tangan kanan mengambil, membawa, menuang, lalu mengembalikan semua bahan; sutilnya diletakkan dulu di wajan.
//   siap -> (letak) -> raih -> cekal -> bawa -> kembali -> pulang -> siap
// Tangan kiri memegang gagang wajan, dan turun sebentar untuk memutar keran LPG.
//   siap -> kran -> kranputar (-> kranlepas -> kranputar) -> pulang -> siap
import * as THREE from 'three';
import { t as teks } from '../data/teks.js';
import { WAJAN } from '../inti/fisika.js';
import { putarSendok, putarBotol } from './benda.js';
import { SIKU, ATAS } from './tangan.js';
import { RAK } from './letak.js';
const V = THREE.Vector3, BAWAH = new V(0, -1, 0), JANGKAU = (SIKU + ATAS) * 0.99, PUNTIR = -0.3, lunak = (t) => t * t * (3 - 2 * t), jepit = THREE.MathUtils.clamp, campur = THREE.MathUtils.lerp;

class Tangan {
  constructor(lengan, sisi) {
    this.L = lengan; this.s = sisi === 'kiri' ? -1 : 1; this.sisi = sisi; this.tahap = 'siap'; this.t = 0; this.T = 1; this.item = null; this.antre = null; this.tuang = 0; this.muatan = 0;
    for (const k of ['p', 'a', 'h', 'p0', 'a0', 'h0', 'gp', 'ga', 'gh', 'butuh']) this[k] = new V(); this.w = this.w0 = this.gw = 0.8; this.l = this.l0 = this.gl = 0.45; this.lengkung = 0; this.pose = 'dasar'; this.maju = 0; this.th = this.thA = this.thB = 0;
  }
  ke(tahap, T = 0.3, lengkung = 0, maju = 0) { this.tahap = tahap; this.t = 0; this.T = T; this.lengkung = lengkung; this.maju = maju; for (const k of ['p', 'a', 'h']) this[`${k}0`].copy(this[k]); this.w0 = this.w; this.l0 = this.l; }
  // telapak menghadap ke bawah dengan pergelangan lurus: arah ibu jari diambil dari arah lengan
  telungkup(bahu, naik = 0) { const m = this.gm ??= new V(); m.subVectors(this.gp, bahu).setY(0).normalize(); this.ga.set(-m.z * -this.s, 0, m.x * -this.s).multiplyScalar(0.985).addScaledVector(m, 0.174); this.ga.y = naik; this.ga.normalize(); }
}

export class Ambil {
  constructor({ kanan, kiri, benda, masak, nasi, kucuran, suara, jumlah, keran }) {
    Object.assign(this, { benda, masak, nasi, kucuran, suara, keran, melempar: false }); this.k = jumlah; this.H = { kanan: new Tangan(kanan, 'kanan'), kiri: new Tangan(kiri, 'kiri') }; this.letak = 0; this.pesan = () => {}; this.selesai = () => {}; this.q = new THREE.Quaternion(); this.u = new V(); this.M = new V(); this.v = new V(); this.c = new V(); this.condong = new V(); this.mundur = new V(); this.tambah = new V(); this.bahuBebas = new V(); /* condong tambahan dan letak bahu kanan selama tangannya dipakai untuk hal lain (menyerahkan kresek) */ this.pMundur = new V(); this.bMundur = new V(); this.jatuh = null; this.mengucur = 0;
    this.geserB = 0; this.bAwal = new V(); this.bGeser = new V(); // bahu berpindah pelan-pelan setelah selesai membungkus
    this.lepas = false; this.kiriW = 0; this.saji = 0; // diisi `Bungkus`: tangan kanan dipakai melipat, tangan kiri mundur dari gagang (0..1), sutil menyajikan (0..1)
  }
  get aktif() { for (const h of [this.H.kanan, this.H.kiri]) if (h.tahap === 'letak' || h.tahap === 'raih' || h.tahap === 'cekal' || h.tahap === 'bawa') return h; return null; }
  get kiriSiap() { return this.H.kiri.tahap === 'siap'; }
  get diKeran() { return this.H.kiri.tahap.startsWith('kran'); }

  // ---- keran LPG: api baru berubah ketika rodanya benar-benar diputar
  putarKeran(i) {
    this.keran.tujuan = i; const h = this.H.kiri; if (h.tahap === 'pulang') this.mulaiKeran(h);
  }
  mulaiKeran(h) { const l = jepit(this.keran.sisa, -1.15, 1.15); h.th = PUNTIR - l / 2; h.ke('kran', 0.26 + 0.3 * h.p.distanceTo(this.keran.pusat), 0.03, 0.045); }
  putaranBerikut(h) {
    const { sisa, sudut } = this.keran; if (Math.abs(sisa) < 1e-3) { this.lanjut(h, 0.34, 0.03, 0.04); return; }
    const l = jepit(sisa, -1.15, 1.15), awal = PUNTIR - l / 2; h.thA = h.th;
    if (Math.abs(h.th - awal) > 0.35) { h.thB = awal; h.ke('kranlepas', 0.17); return; } // tangan melepas sebentar, memutar balik, lalu memegang lagi
    h.thB = h.th + l; h.sA = sudut; h.ke('kranputar', 0.12 + 0.24 * Math.abs(l) / 1.15); this.suara.main('kompor_putar', { saat: 0.04, volume: 0.6 + 0.4 * Math.abs(l) / 1.15 });
  }
  // setelah satu pekerjaan selesai: ambil bahan yang antre, atau pulang ke gagang
  lanjut(h, T, lengkung, maju = 0) { const a = h.antre; h.item = null; if (a) this.mulaiRaih(h, a); else h.ke('pulang', T, lengkung, maju); }

  pilih(id) {
    const it = this.benda.D[id]; if (!it) return; const h = this.H.kanan; this.tekanLalu = true; this.picu = false; if (h.item === it && (h.picu && it.jenis !== 'botol' || h.tahap === 'kembali' || h.tahap === 'buang')) { h.antre = it; return; } // baru saja dilempar: ambil lagi yang sama
    if (h.tahap === 'siap' || h.tahap === 'pulang') this.mulaiRaih(h, it); else if (h.item === it && h.tahap === 'bawa') this.kembali(h); else if (h.item !== it) { h.antre = it; if (h.tahap === 'bawa') this.kembali(h); else if (h.tahap === 'raih' || h.tahap === 'letak') { if (h.item.jenis === 'telur') h.item.taruh(); this.mulaiRaih(h, it); } }
  }
  mulaiRaih(h, it) {
    h.item = it; h.batal = h.picu = false; h.tp = 0; h.antre = null; h.urut = -1; h.pernah = false; h.diam = 0; h.tuang = 0; it.siapkan?.(); if (this.letak < 0.5) { h.ke('letak', 0.2); return; }
    h.ke('raih', 0.36 + 0.22 * h.p.distanceTo(it.rumah), 0.07);
  }
  // tangan yang sudah kosong tidak perlu balik ke wadah sayur, langsung ke sutil atau bahan berikutnya
  kembali(h, paksa = false) { if (!paksa && (h.item?.jenis === 'telur' ? h.urut >= 0 : h.picu && h.item?.jenis !== 'botol' && h.muatan > 0)) return; h.picu = false; if (h.item?.jenis === 'jumput' && h.muatan <= 0) { h.tuang = 0; this.taruh(h, h.item); this.lanjut(h, 0.36, 0.04); return; } h.ke('kembali', 0.42, 0.06); h.tuang = 0; }
  kosongkan() { for (const h of Object.values(this.H)) { h.antre = null; if (h.tahap === 'bawa') this.kembali(h); else if (['letak', 'raih', 'cekal'].includes(h.tahap)) h.batal = true; } this.benda.D.telur.penuhi(); this.jatuh = this.gumpal = null; this.benda.D.telur.isi.visible = this.benda.D.bumbu.gumpal.visible = false; }

  permukaan(x, z, W) { const { f } = this.nasi, X = W.p[0] + x, Z = W.p[2] + z, r2 = 0.013 ** 2; let y = W.p[1] + WAJAN.Rs - Math.sqrt(Math.max(0, WAJAN.Rs ** 2 - x * x - z * z)); for (let i = 0, j = 0; i < f.n; i++, j += 3) { const a = f.x[j] - X, b = f.x[j + 2] - Z; if (a * a + b * b < r2 && f.x[j + 1] + f.r > y && f.v[j + 1] > -0.4) y = f.x[j + 1] + f.r; } return Math.min(y, W.p[1] + WAJAN.D + 0.02); }

  // letak yang dituju tangan pada tahapnya sekarang
  tujuan(h, asal, k, W, bahu) {
    const it = h.item, { gp, ga, gh } = h, s = h.s; gh.set(0.1 * s, 1, 0.2); h.gw = 0.8; h.gl = 0.45;
    if (h.tahap === 'siap' || h.tahap === 'pulang' || h.tahap === 'letak') { gp.copy(asal.p); ga.copy(asal.a); h.gPose = s < 0 ? 'dasar' : h.tahap === 'pulang' && h.t < h.T * 0.7 ? 'buka' : 'saji'; if (s < 0) { gh.set(-1, 0.35, 0.25); h.gw = 0.3; } return; } // gagang wajan tegak, jadi punggung tangan kiri menghadap ke samping
    if (h.tahap.startsWith('kran')) {
      const K = this.keran, u = jepit(h.t / h.T, 0, 1); gh.copy(K.n); h.gw = 6; h.gPose = 'keran'; gp.copy(K.pusat);
      if (h.tahap === 'kran') gp.addScaledVector(K.n, 0.03 * (1 - lunak(u))); else if (h.tahap === 'kranputar') h.th = h.thA + (h.thB - h.thA) * lunak(jepit((u - 0.16) / 0.84, 0, 1)); else { h.th = campur(h.thA, h.thB, lunak(u)); gp.addScaledVector(K.n, 0.017 * Math.sin(Math.PI * u)); }
      K.arah(h.th, ga); return;
    }
    if (h.tahap === 'buang') { gp.set(0.4, 0.13, 0.36); h.telungkup(bahu, -0.1); h.gPose = 'telur'; return; }
    // `dalam`: kucuran jatuh sedikit lebih jauh dari mulut botolnya, jadi ditahan supaya selalu masuk wajan
    // selama kursor belum di wajan, bahannya ditahan di atas tengah wajan supaya badan tegak lagi dan wajannya kelihatan
    const tetap = (h.picu || this.picu) && (it.jenis !== 'botol' || k.digeser === false), bx = tetap ? jepit(h.bx, -0.17, 0.17) : k.diWajan ? jepit(k.bidik.x, -0.17, 0.17) : 0.04, bz = tetap ? jepit(h.bz, -0.13, 0.17) : k.diWajan ? jepit(k.bidik.y, -0.13, 0.17) : 0.04, dalam = it.jenis === 'botol' ? Math.min(1, 0.15 / (Math.hypot(bx, bz) || 1)) : 1, X = W.p[0] + bx * dalam, Z = W.p[2] + bz * dalam, Yw = W.p[1] + WAJAN.D - 0.105, bawa = h.tahap === 'bawa', t = lunak(h.tuang); h.gPose = it.pose;
    if (it.jenis === 'botol') {
      gh.set(s, 0.35, 0.1); h.gw = 0.2;
      if (bawa) { const o = campur(0.5, it.miring, t), n = it.mulut - it.pegang; ga.set(-Math.sin(o), Math.cos(o), -0.1).normalize(); gp.set(X + 0.012, Yw + campur(0.31, 0.225, t), Z).addScaledVector(ga, -n); }
      else { ga.set(0, 1, 0); gp.copy(it.rumah); gp.y += it.pegang; }
    } else if (it.jenis === 'sendok') {
      if (bawa) { if (it.kecil) { this.u.set(campur(0.6, 0.42, t), campur(0.62, 0.9, t), campur(0.5, 0.12, t)).normalize(); gh.set(0, 1, 0.15); } else this.u.set(campur(0.85, 0.6, t), campur(0.34, 0.78, t), campur(0.36, 0.1, t)).normalize(); gp.set(X + 0.012, Yw + (it.kecil ? campur(0.185, 0.13, t) : campur(0.24, 0.165, t)), Z + 0.01); }
      else { this.u.copy(it.u); gp.copy(it.rumah); if (it.kecil) gh.set(0, 1, 0.15); if (h.tahap === 'cekal') { const m = Math.sin(Math.min(1, h.t / h.T) * Math.PI); gp.y -= 0.022 * m; gp.x -= 0.03 * m; } }
      ga.copy(this.u).negate(); gp.addScaledVector(this.u, it.pegang);
    } else { // jumput dan telur: telapak menghadap ke bawah
      h.gw = 2.5;
      if (bawa) {
        gp.set(X + 0.015, Yw + 0.275, Z + 0.005);
        // segenggam bahan dipegang di samping titik bidik supaya wajannya kelihatan, lalu ditarik sedikit dan diayun melempar
        if (it.jenis === 'jumput') { const q = h.picu ? h.tp : 0, l = (a, b) => lunak(jepit((q - a) / (b - a), 0, 1)), mundur = l(0, 0.1) * (1 - l(0.1, 0.19)), ayun = l(0.1, 0.24); gp.x += 0.05 + 0.045 * mundur - 0.07 * ayun; gp.y += 0.035 * mundur - 0.055 * ayun; gp.z += 0.02 * mundur - 0.015 * ayun; if (q > 0.14) h.gPose = 'buka'; }
        // telur diketuk di bibir kanan, di depan kuping wajan
        if (it.jenis === 'telur' && h.urut >= 0) { const q = h.urut; if (q < 0.34) { const d = q < 0.2 ? 0 : 1 - Math.abs(q - 0.235) / 0.105; gp.set(W.p[0] + 0.262, Yw + 0.165 - 0.026 * jepit(d, 0, 1), W.p[2] - 0.01); } else gp.y = Yw + 0.2; if (q > 0.62) h.gPose = 'buka'; }
      } else { gp.copy(it.rumah); gp.y += it.jenis === 'telur' ? 0.017 : 0.012; if (h.tahap === 'raih' && h.t < h.T * 0.8) h.gPose = 'buka'; if (h.tahap === 'cekal') gp.y -= (it.jenis === 'telur' ? 0.006 : 0.014) * Math.sin(Math.min(1, h.t / h.T) * Math.PI); }
      h.telungkup(bahu, -0.06);
    }
  }

  maju(dt, { k, W, asal, bahu, dasar: bahuDasar, waktu }) {
    { const h = this.H.kanan, raih = !['siap', 'pulang'].includes(h.tahap) ? 1 : 0; this.raih = (this.raih ?? 0) + jepit(raih - (this.raih ?? 0), -dt * 2.6, dt * 4); (this.dasar ??= { kanan: new V(), kiri: bahuDasar.kiri }).kanan.lerpVectors(bahuDasar.kanan, bahuDasar.raih, lunak(this.raih)).lerp(bahuDasar.saji, this.saji); } const dasar = this.dasar;
    this.mengucur = 0; let ucur = false; const hk = this.H.kanan;
    // satu tekanan baru di wajan = satu lemparan. Kalau tangannya belum sampai, titiknya diingat sampai tiba
    if ((k.picu || (k.tekan && !this.tekanLalu && k.diWajan)) && !hk.picu) { this.picu = true; hk.bx = k.bidik.x; hk.bz = k.bidik.y; } this.tekanLalu = k.tekan; k.picu = false; if (!hk.item) this.picu = false;
    // tangan kiri berpindah antara gagang yang tegak dan roda keran lewat posisi telungkup, supaya pergelangannya tidak terpuntir
    for (const h of [this.H.kanan, this.H.kiri]) {
      const it = h.item, s = h.s; let B = bahu[h.sisi]; h.t += dt; if (s > 0 && this.geserB > 0) { this.geserB = Math.max(0, this.geserB - dt / 0.5); B = this.bGeser.copy(B).lerp(this.bAwal, lunak(this.geserB)); } this.tujuan(h, asal[h.sisi], k, W, B);
      const u = h.T > 0 ? lunak(jepit(h.t / h.T, 0, 1)) : 1; this.v.copy(h.p);
      if (h.tahap === 'siap' || h.tahap === 'letak' || h.tahap === 'kranputar' || h.tahap === 'kranlepas') { h.p.copy(h.gp); h.a.copy(h.ga); h.h.copy(h.gh); h.w = h.gw; h.l = h.gl; }
      else if (u < 1) { this.jalan(h, u); if (s < 0) { h.a.copy(h.a0).multiplyScalar((1 - u) ** 2).addScaledVector(this.keran.arah(0.1, this.M), 2 * u * (1 - u)).addScaledVector(h.ga, u * u); } else if (h.tahap === 'raih' || h.tahap === 'pulang') this.putarKosong(h, u); else h.a.lerpVectors(h.a0, h.ga, u); if (h.a.lengthSq() < 0.05) h.a.y += 0.3; h.a.normalize(); h.h.lerpVectors(h.h0, h.gh, u); h.w = campur(h.w0, h.gw, u); h.l = campur(h.l0, h.gl, u); }
      else { const c = 1 - Math.exp(-dt * (h.urut >= 0 && it?.jenis === 'telur' ? 24 : h.picu && it?.jenis === 'jumput' ? 34 : 17)); h.p.lerp(h.gp, c); h.a.lerp(h.ga, c).normalize(); h.h.lerp(h.gh, c); h.w = h.gw; h.l = h.gl; }
      if (h.tahap !== 'siap' && h.tahap !== 'letak') { const j = h.p.distanceTo(this.v), m = 5 * dt; if (j > m) h.p.lerpVectors(this.v, h.p, m / j); } // secepat apa pun tujuannya berganti, tangan tidak meloncat
      if (s > 0 ? !this.lepas : this.kiriW < 0.98) {
        h.L.pose(h.gPose, 1 - Math.exp(-dt * (h.gPose === 'buka' ? 22 : 15))); const m = s < 0 ? this.kiriW : 0;
        if (m > 0) { const G = this.mundur.set(-0.16, -0.42, 0.42).multiplyScalar(m); h.L.atur(this.pMundur.copy(h.p).add(G), h.a, this.bMundur.copy(B).add(G), h.h, h.w, h.l, dt); } else h.L.atur(h.p, h.a, B, h.h, h.w, h.l, dt);
      }
      const sampai = h.t >= h.T;
      switch (h.tahap) {
        case 'letak': if (sampai) h.ke('raih', 0.36 + 0.22 * h.p.distanceTo(it.rumah), 0.07); break;
        case 'raih': if (h.batal) { h.batal = false; if (it.jenis === 'telur') it.taruh(); this.lanjut(h, 0.34, 0.04); break; } if (sampai) { h.ke('cekal', it.jenis === 'sendok' ? 0.3 : it.jenis === 'botol' ? 0.07 : 0.15); h.muatan = 0; if (it.jenis === 'telur') { it.angkat(); this.suara.main('ambil_telur'); } else if (it.jenis === 'jumput') this.suara.main('jumput'); else if (it.jenis === 'botol') this.suara.main(it.id === 'minyak' ? 'ambil_plastik' : 'ambil_botol'); else this.suara.main('sendok'); } break;
        case 'cekal': if (it.jenis !== 'botol') { h.muatan = it.jenis === 'telur' ? 1 : Math.min(1, h.t / h.T); it.obj.visible = true; } if (sampai) { h.muatan = 1; if (h.batal) { h.batal = false; this.kembali(h); } else h.ke('bawa', 0.44, 0.07); } break;
        case 'bawa': ucur = this.menuang(h, it, dt, k, W, waktu) || ucur; break;
        case 'kembali': if (sampai) { this.taruh(h, it); this.lanjut(h, 0.36, 0.04); } break;
        case 'buang': if (sampai) { it.obj.visible = false; h.urut = -1; this.lanjut(h, 0.32, 0.03); } break;
        case 'kranputar': this.keran.sudut = h.sA + h.th - h.thA; this.keran.gambar(); if (sampai) this.putaranBerikut(h); break;
        case 'kran': case 'kranlepas': if (sampai) this.putaranBerikut(h); break;
        case 'siap': if (h.sisi === 'kiri' && this.keran.perlu && !this.melempar) this.mulaiKeran(h); break;
        case 'pulang': if (sampai) { h.ke('siap', 0); if (s > 0) this.suara.main('sutil_angkat'); } break;
      }
      if (h.item && ['cekal', 'bawa', 'kembali', 'buang'].includes(h.tahap)) this.tempel(h, h.item);
    }
    if (!ucur) this.kucuran.maju(dt, false, null, null, this._dasar ?? 0, waktu);
    const kn = this.H.kanan.tahap, lt = kn === 'siap' && !this.lepas ? 0 : 1; this.letak += jepit(lt - this.letak, -dt * 6, dt * 7);
    // telur jatuh
    if (this.jatuh) { const j = this.jatuh; j.v += 9.8 * dt; j.p.y -= j.v * dt; const I = this.benda.D.telur.isi, d = this.permukaan(j.p.x - W.p[0], j.p.z - W.p[2], W); I.position.copy(j.p); I.scale.set(1 - Math.min(0.2, j.v * 0.1), 1 + Math.min(0.5, j.v * 0.25), 1 - Math.min(0.2, j.v * 0.1)); if (j.p.y < d + 0.012) { I.visible = false; this.jatuh = null; this.masak.telur(j.p.x - W.p[0], j.p.z - W.p[2]); this.suara.main('telur_jatuh', { kuat: this.masak.suhu }); this.selesai('telur'); } }
    if (this.gumpal) { const g = this.gumpal, o = this.benda.D.bumbu.gumpal; g.v += 9.8 * dt; g.p.y -= g.v * dt; const x = g.p.x - W.p[0], z = g.p.z - W.p[2], l = Math.min(0.35, g.v * 0.22); o.visible = true; o.position.copy(g.p); o.scale.set(1 - l * 0.4, 1 + l, 1 - l * 0.4); if (g.p.y < this.permukaan(x, z, W) + 0.008) { o.visible = false; this.gumpal = null; if (Math.hypot(x, z) < 0.25) { this.masak.bumbui(x, z, g.ml, W); this.masak.bumbuMasuk('bumbu', g.ml / this.benda.D.bumbu.ml); this.suara.main('siram', { kuat: this.masak.suhu, volume: 0.7 }); this.selesai('bumbu'); } } }
    // badan condong secukupnya supaya lengan yang panjangnya tetap sampai ke sasaran; kepala ikut.
    // Yang dihitung titik terjauh antara tangan dan sasarannya, jadi badan baru mundur setelah tangannya kembali.
    // Pegas teredam: mulai dan berhenti dengan lembut. Bahu yang tidak menjangkau tertinggal di belakang.
    this.c.set(0, 0, 0); for (const h of [this.H.kanan, this.H.kiri]) { if (h.s > 0 ? this.lepas || this.saji > 0 : this.kiriW > 0) continue; const D = dasar[h.sisi], d = this.v.copy(h.gp).lerp(h.p, Math.hypot(h.p.x - D.x, h.p.z - D.z) > Math.hypot(h.gp.x - D.x, h.gp.z - D.z) ? 0.31 : 0).sub(D), r = Math.hypot(d.x, d.z), kurang = r - Math.sqrt(Math.max(0.04, JANGKAU ** 2 - Math.max(0, Math.abs(d.y) - 0.06) ** 2)), k = jepit(kurang, 0, 0.8) / r; h.maju2 = campur(h.maju2 ?? 0, kurang > 0.03 ? 1 : 0, 1 - Math.exp(-dt * 8)); h.angkat = campur(h.angkat ?? 0, kurang > 0.03 ? h.item?.naikBahu ?? 1 : 0, 1 - Math.exp(-dt * (kurang > 0.03 ? 9 : 6))); this.c.x += d.x * k; this.c.z += d.z * k; }
    this.c.multiplyScalar(0.86).clampLength(0, 0.7).add(this.tambah); this.kecC ??= new V(); const w = 10.7; this.kecC.addScaledVector(this.v.subVectors(this.c, this.condong), w * w * dt).multiplyScalar(1 / (1 + 2 * w * dt + w * w * dt * dt)); this.condong.addScaledVector(this.kecC, dt);
    this.bahuBebas.copy(bahuDasar.raih).lerp(bahuDasar.kanan, 0.5).add(this.condong); this.bahuBebas.y += 0.12;
    for (const h of [this.H.kanan, this.H.kiri]) { const l = this.condong.length(), k = campur(0.12, 1, h.maju2); bahu[h.sisi].copy(dasar[h.sisi]).addScaledVector(this.condong, k); bahu[h.sisi].y += 0.25 * l * Math.max(0.1, h.angkat); } // badan yang condong mengangkat bahunya, supaya lengan melintas di atas bakul nasi
  }

  // Jalur tangan. Rak hanya terbuka di depan, jadi tangan masuk dan keluar lurus lewat depannya, tidak menembus papan
  jalan(h, u) {
    const { p0, gp, p } = h, dalam = (v) => v.x > RAK.kiri && v.z < RAK.depan + 0.08, samping = (v) => v.x > RAK.kiri - 0.32 && v.z < RAK.depan, a = dalam(p0), b = dalam(gp), n = 1 - u, busur = h.lengkung * Math.sin(Math.PI * u) * (a && b ? 0 : a ? u * 1.5 : b ? n * 1.5 : 1), geser = (v) => v.x - jepit(v.x - RAK.kiri - 0.17, 0, 0.07);
    // berpindah tingkat rak juga keluar dulu ke depan
    if (a !== b || (a && Math.abs(p0.y - gp.y) > 0.1)) { const m = this.m1 ??= new V(), k = this.m2 ??= new V(); if (a) m.set(geser(p0) + 0.015, p0.y, RAK.depan + 0.3); else if (samping(p0)) m.set(p0.x - 0.2, Math.max(p0.y, gp.y) + 0.05, RAK.depan + 0.38); else m.lerpVectors(p0, gp, 0.33); if (b) k.set(geser(gp), gp.y, RAK.depan + 0.24); else if (samping(gp)) k.set(gp.x - 0.2, Math.max(p0.y, gp.y) + 0.05, RAK.depan + 0.38); else k.lerpVectors(p0, gp, 0.67); p.set(0, 0, 0).addScaledVector(p0, n ** 3).addScaledVector(m, 3 * n * n * u).addScaledVector(k, 3 * n * u * u).addScaledVector(gp, u ** 3); }
    else p.lerpVectors(p0, gp, u); p.y += busur; p.z += h.maju * Math.sin(Math.PI * u);
  }

  // tangan kanan yang kosong berputar lewat posisi telungkup, dan ibu jarinya tidak pernah searah lengan bawah, supaya pergelangan tidak tertekuk ke samping
  putarKosong(h, u) {
    const f = this.f ??= new V(); f.subVectors(h.L.W, h.L.E).normalize(); const l = Math.hypot(f.x, f.z) || 1; this.M.set(f.z / l, 0, -f.x / l);
    h.a.copy(h.a0).multiplyScalar((1 - u) ** 2).addScaledVector(this.M, 2 * u * (1 - u)).addScaledVector(h.ga, u * u).normalize(); const c = jepit(h.a.dot(f), -0.999, 0.999), g = Math.acos(c), D = Math.PI / 180, kuat = Math.min(1, 6 * u, 6 * (1 - u)), t = campur(g, jepit(g, 50 * D, 92 * D), kuat);
    if (Math.abs(t - g) > 1e-4) { h.a.addScaledVector(f, -c).normalize().multiplyScalar(Math.sin(t)).addScaledVector(f, Math.cos(t)); }
  }

  tempel(h, it) {
    const o = it.obj; if (it.jenis === 'botol') { putarBotol(o.quaternion, h.a); o.position.copy(h.p).addScaledVector(h.a, -it.pegang); }
    else if (it.jenis === 'sendok') { this.u.copy(h.a).negate(); putarSendok(o.quaternion, this.u); o.position.copy(h.p).addScaledVector(this.u, -it.pegang); o.userData.muatan(h.muatan); }
    else if (it.jenis === 'telur') { o.position.copy(h.p).addScaledVector(h.a, 0.03); o.position.y -= 0.01 + 0.01 * (h.urut > 0.62 ? 1 : 0); // di sela ibu jari dan telunjuk, supaya terlihat pemain
      putarBotol(o.quaternion, h.a); o.userData.buka(jepit((h.urut - 0.6) * 9, 0, 1)); }
    else { o.position.copy(h.p).addScaledVector(h.a, 0.024); o.position.y -= 0.014; o.userData.muatan(h.muatan); const j = o.userData.juntai; if (j) { /* mi menjuntai, tertinggal sedikit saat tangan bergerak */ const y = o.position.y - 0.08; if (j.distanceTo(o.position) > 0.3) j.copy(o.position).setY(y); j.lerp(this.u.copy(o.position).setY(y), 0.2); o.quaternion.setFromUnitVectors(BAWAH, this.u.copy(j).sub(o.position).normalize()); } }
  }
  taruh(h, it) {
    const o = it.obj; if (it.jenis === 'botol') { o.position.copy(it.rumah); o.quaternion.identity(); this.suara.main(it.id === 'minyak' ? 'taruh_plastik' : 'taruh_botol'); }
    else if (it.jenis === 'sendok') { o.position.copy(it.rumah); putarSendok(o.quaternion, it.u); o.userData.muatan(0); } else if (it.jenis === 'telur') it.taruh(); else { o.userData.muatan(0); o.visible = false; }
  }

  // Menuang selama ditahan; hasilnya true bila kucuran sudah diurus di sini
  menuang(h, it, dt, k, W, waktu) {
    const tiba = h.t > h.T * 0.8, botol = it.jenis === 'botol'; let ucur = false;
    if (h.picu) h.tp += dt; else if (tiba && h.muatan > 0 && !(botol && this.sekaliSaja && h.pernah) && (this.picu || (botol && k.tekan && k.diWajan))) { if (!this.picu) { h.bx = k.bidik.x; h.bz = k.bidik.y; } h.picu = true; h.tp = 0; this.picu = false; }
    // botol: sekali sentuh satu kucuran, ditahan = lebih banyak (selama belajar selalu satu takaran). Yang lain langsung habis sekali sentuh
    if (botol && h.picu && (this.sekaliSaja || !(k.tekan && (k.diWajan || k.digeser === false))) && h.tp > it.sekali) h.picu = false; const ingin = h.picu && h.muatan > 0; if (it.jenis === 'jumput') { this.lemparBahan(h, it, dt, W); return false; }
    if (it.jenis === 'telur') { this.pecah(h, it, dt, ingin, W); return false; }
    h.tuang += jepit((ingin ? 1 : 0) - h.tuang, -dt * 5.5, dt * 5); const { masak } = this;
    if (it.kecil) { // sesendok bubur bumbu meluncur dari ujung sendok sebagai satu gumpal lunak
      if (ingin && h.tuang > 0.7 && !h.pernah) { h.pernah = true; const p = h.p.clone().addScaledVector(h.a, it.pegang + 0.012); p.y -= 0.004; this.gumpal = { p, v: 0.12, ml: it.ml }; }
      if (h.pernah) h.muatan = Math.max(0, h.muatan - dt / 0.13);
    } else if (it.jenis === 'botol') {
      const buka = ingin && h.tuang > 0.7, M = this.M; M.copy(h.p).addScaledVector(h.a, it.mulut - it.pegang + 0.002);
      this.v.copy(h.a).multiplyScalar(0.24); const x = M.x + this.v.x * 0.16 - W.p[0], z = M.z + this.v.z * 0.16 - W.p[2]; this._dasar = this.permukaan(x, z, W); if (buka) this.kucuran.atur(it.kucur);
      const kena = this.kucuran.maju(dt, buka, M, this.v, this._dasar, waktu); ucur = true;
      if (buka) { h.pernah = true; this.mengucur = 1; }
      if (kena && (buka || this.kucuran.nyala)) { const K = this.kucuran.kena, kx = K.x - W.p[0], kz = K.z - W.p[2]; if (Math.hypot(kx, kz) < 0.19) { masak.tuang(it.cair, kx, kz, it.laju * it.kuat * dt, W, 0.012); masak.bumbuMasuk(it.id, dt / it.sekali); this.selesai(it.id); if (!this._siram && it.cair !== 'minyak') { this.suara.main('siram', { kuat: masak.suhu }); } this._siram = true; } }
      if (!this.kucuran.nyala) this._siram = false;
    } else if (ingin && h.tuang > 0.6) { // secentong nasi berjatuhan
      const n0 = Math.round(it.butir * this.k); if (!h.pernah) this.suara.main('nasi', { kuat: masak.suhu }); h.pernah = true; h.sisa = (h.sisa ?? 0) + n0 * dt / it.waktu;
      while (h.sisa >= 1 && h.muatan > 0) {
        h.sisa--; const a = Math.random() * 6.283, r = Math.sqrt(Math.random()) * 0.036, c = this.c; c.copy(h.p).addScaledVector(h.a, it.pegang + 0.03);
        const i = masak.tambah(it.id, [c.x + Math.cos(a) * r, c.y + (Math.random() - 0.5) * 0.02, c.z + Math.sin(a) * r], [h.a.x * 0.12 + (Math.random() - 0.5) * 0.2, -0.35, h.a.z * 0.12 + (Math.random() - 0.5) * 0.2]);
        if (i < 0) { this.pesan(teks('ambil.wajan_penuh')); this.kembali(h, true); return ucur; } h.muatan = Math.max(0, h.muatan - 1 / n0); this.selesai(it.id);
      }
    }
    h.diam = h.pernah && !ingin ? h.diam + dt : 0; if (h.diam > (h.muatan <= 0 ? 0.12 : 0.5)) this.kembali(h); return ucur;
  }
  // segenggam sayur atau ayam dilempar: tiap potong terbang melengkung ke sekitar titik yang disentuh
  lemparBahan(h, it, dt, W) {
    if (h.picu && h.tp > 0.17 && h.muatan > 0) {
      const n0 = Math.round(it.butir * this.k), habis = jepit((h.tp - 0.17) / 0.1, 0, 1), n = Math.max(1, Math.ceil(n0 * (h.muatan - (1 - habis)))); if (!h.pernah) { this.suara.main('sayur', { kuat: this.masak.suhu }); h.ty = this.permukaan(h.bx, h.bz, W) + 0.01; this.selesai(it.id); } h.pernah = true;
      for (let m = 0; m < n && h.muatan > 0; m++) {
        const a = Math.random() * 6.283, r = Math.sqrt(Math.random()) * (it.id === 'mi' ? 0.036 : 0.06), T = 0.2 + Math.random() * 0.13, c = this.c.copy(h.p).addScaledVector(h.a, 0.024); c.x += (Math.random() - 0.5) * 0.05; c.y += (Math.random() - 0.7) * 0.03; c.z += (Math.random() - 0.5) * 0.05;
        const i = this.masak.tambah(it.id, [c.x, c.y, c.z], [(W.p[0] + h.bx + Math.cos(a) * r - c.x) / T, (h.ty - c.y) / T + 4.905 * T, (W.p[2] + h.bz + Math.sin(a) * r - c.z) / T]);
        if (i < 0) { this.pesan(teks('ambil.wajan_penuh')); this.kembali(h, true); return; } h.muatan = h.muatan - 1 / n0 < 0.5 / n0 ? 0 : h.muatan - 1 / n0;
      }
    }
    h.diam = h.pernah && h.muatan <= 0 ? h.diam + dt : 0; if (h.diam > 0.14) this.kembali(h);
  }
  pecah(h, it, dt, ingin, W) {
    if (h.urut < 0) { if (ingin && h.t >= h.T) h.urut = 0; return; } const q0 = h.urut; h.urut += dt; const lewat = (t) => q0 < t && h.urut >= t;
    if (lewat(0.23)) this.suara.main('telur_ketuk'); if (lewat(0.6)) { this.suara.main('telur_buka'); it.isi.visible = true; this.jatuh = { p: h.p.clone().addScaledVector(h.a, 0.03), v: 0.1 }; this.jatuh.p.y -= 0.025; it.isi.position.copy(this.jatuh.p); }
    if (h.urut > 0.95) h.ke('buang', 0.34, 0.03);
  }
}
