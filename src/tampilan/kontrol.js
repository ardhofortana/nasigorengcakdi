// Masukan pemain: mouse, trackpad, sentuhan, dan papan tombol.
import * as THREE from 'three';
import { WAJAN } from '../inti/fisika.js';

export class Kontrol {
  constructor(el) {
    this.ndc = new THREE.Vector2(-0.2, -0.3); this.sentuh = matchMedia('(pointer: coarse)').matches;
    this.bidik = new THREE.Vector2(0.03, 0.02); // titik sutil di wajan (x, z)
    this.tekan = false; this.kunci = false; this.api = 1; this.padaLempar = () => {}; this.padaApi = () => {};
    this.diLuar = () => false; this.diLuarLayar = false; this.padaLihat = () => {}; let lihat = false; const ndcDi = (x, y) => new THREE.Vector2(x / innerWidth * 2 - 1, 1 - y / innerHeight * 2); /* `diLuar(ndc)` = di luar daerah wajan: jari yang mulai dari situ menggeser pandangan, bukan mengaduk */ this.cari = () => null; this.padaBenda = () => {}; this.padaUlang = () => {}; this.padaMulai = () => {}; this.bolehKunci = () => true; this.sorot = null; this.diWajan = false; this.picu = this.membawa = false; let calon = null;
    let jari = null, lx = 0, ly = 0, sx = 0, sy = 0, t0 = 0, jarak = 0, tRoda = 0;
    // selama penunjuknya belum digeser sejak ditekan, titik yang dipilih di wajan tidak ikut bergeser walau kepala menoleh
    addEventListener('pointermove', (e) => { this.diBawah = e.clientY > innerHeight * 0.75; /* kursor di deretan tombol bawah = kembali memasak, walau tidak lewat gambarnya */ if (this.digeser === false && Math.hypot(e.clientX - sx, e.clientY - sy) > 10) this.digeser = true; }, true);
    this.lepaskan = () => { jari = calon = null; if (lihat) { lihat = false; this.padaLihat(null); } this.tekan = this.kunci = this.picu = false; };
    // sambil memegang bahan, titik yang disentuh di wajan = tempat bahannya dilempar
    const keWajan = (e) => { if (!this.kamera) return false; this.sinar.setFromCamera(new THREE.Vector2(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2), this.kamera); if (!this.sinar.ray.intersectPlane(this.bidang, this._p)) return false; const x = this._p.x - this.pusat.x, z = this._p.z - this.pusat.z; if (Math.hypot(x, z) > (this.sentuh ? 0.34 : 0.3) && !this.diBukaan()) return false; this.bidik.set(x, z); this.batasi(); return this.diWajan = true; };
    const keNdc = (e) => this.ndc.set(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2);
    const turun = (e) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      this.sentuh = e.pointerType !== 'mouse'; if (this.alih) { this.padaMulai(); el.style.cursor = ''; this.alih.turun(e); try { el.setPointerCapture(e.pointerId); } catch {} return; } if (jari !== null) return;
      jari = e.pointerId; lx = sx = e.clientX; ly = sy = e.clientY; this.digeser = false; t0 = performance.now(); jarak = 0; if (!this.sentuh) keNdc(e); this.padaMulai();
      // menekan benda membuka pilihannya; di layar sentuh ditunggu dulu apakah jarinya menggeser
      // selagi memegang bahan, wajan didahulukan: kepala masih menoleh, jadi benda lain bisa kebetulan ada di depannya
      const dw = this.membawa && keWajan(e), b = dw ? null : this.cari(ndcDi(e.clientX, e.clientY)); calon = null; lihat = this.sentuh && !dw && !b && this.diLuar(ndcDi(e.clientX, e.clientY)); if (lihat) { this.tekan = this.picu = false; this.diWajan = false; } else if (b && !this.sentuh) { this.kunci = false; this.padaBenda(b); t0 = -1e9; this.tekan = false; } else if (b) { calon = b; this.tekan = false; } else if (this.sentuh && this.membawa) this.tekan = this.picu = dw; else { this.tekan = true; this.picu = dw; if (!this.membawa) this.padaKetuk?.(); } if (this.sentuh && !this.membawa) this.diWajan = !b && !lihat;
      try { el.setPointerCapture(jari); } catch {}
    }; el.addEventListener('pointerdown', turun);
    el.addEventListener('pointermove', (e) => {
      if (this.alih) { if (e.pointerType === 'mouse') { this.sentuh = false; keNdc(e); this.sorot = null; } this.alih.geser(e); return; }
      if (e.pointerType === 'mouse') { this.sentuh = false; keNdc(e); if (jari === null) { this.sorot = this.cari(this.ndc); el.style.cursor = this.sorot ? 'pointer' : ''; } }
      if (e.pointerId !== jari) return; if (lihat) { this.padaLihat((e.clientX - sx) / innerWidth, (e.clientY - sy) / innerHeight); return; } const dx = e.clientX - lx, dy = e.clientY - ly; lx = e.clientX; ly = e.clientY; jarak += Math.hypot(dx, dy); if (calon && jarak > 16) { calon = null; if (this.diLuar(ndcDi(sx, sy))) { lihat = true; this.padaLihat((e.clientX - sx) / innerWidth, (e.clientY - sy) / innerHeight); return; } this.tekan = this.diWajan = true; }
      if (this.sentuh && this.membawa) { if (this.tekan) keWajan(e); } else if (this.sentuh) { const m = 1.05 / innerHeight; this.bidik.x += dx * m * 1.15; this.bidik.y += dy * m * 1.6; this.batasi(); }
    });
    const lepas = (e) => { if (this.alih) { this.alih.lepas(e); return; } if (e.pointerId !== jari) return; jari = null; if (lihat) { lihat = false; this.padaLihat(null); return; } if (calon) { this.padaBenda(calon); calon = null; this.tekan = this.kunci = false; return; }
      // ketuk singkat = sutil menempel terus (nyaman untuk trackpad), ketuk lagi = lepas
      if (!this.sentuh && this.bolehKunci() && performance.now() - t0 < 220 && jarak < 9) this.kunci = !this.kunci; else this.kunci = false; this.tekan = this.kunci; };
    // sentuhan singkat di titik itu, misalnya karena balon yang menunjuk ke situ yang disentuh
    this.ketukDi = (x, y) => { const e = { pointerId: -7, pointerType: this.sentuh ? 'touch' : 'mouse', button: 0, clientX: x, clientY: y }; turun(e); lepas(e); };
    el.addEventListener('pointerleave', () => { this.diLuarLayar = true; }); el.addEventListener('pointerenter', () => { this.diLuarLayar = false; }); el.addEventListener('pointerup', lepas); el.addEventListener('pointercancel', lepas); el.addEventListener('contextmenu', (e) => e.preventDefault());
    addEventListener('keydown', (e) => { this.padaMulai(); if (this.alih) { if (!e.ctrlKey && !e.metaKey && !e.altKey) this.alih.tombol(e); return; } if (e.code === 'KeyR' && !e.repeat && !e.ctrlKey && !e.metaKey) this.padaUlang(); if (e.code === 'Space') { e.preventDefault(); if (!e.repeat) this.padaLempar(); } const k = ['Digit1', 'Digit2', 'Digit3'].indexOf(e.code); if (k >= 0) this.aturApi(k); });
    addEventListener('wheel', (e) => { e.preventDefault(); if (this.alih) return; const t = performance.now(); if (t - tRoda < 260 || Math.abs(e.deltaY) < 4) return; tRoda = t; this.aturApi(this.api + (e.deltaY < 0 ? 1 : -1)); }, { passive: false });
    addEventListener('blur', () => { this.alih?.lepas(); jari = null; if (lihat) { lihat = false; this.padaLihat(null); } this.tekan = this.kunci = false; });
    Object.defineProperty(this, 'jarinya', { get: () => jari !== null });
    this.sinar = new THREE.Raycaster(); this.bidang = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0.0); this.bibir = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0); this._b = new THREE.Vector3(); this._p = new THREE.Vector3();
  }
  // sinar yang masuk lewat bukaan wajan pasti mengenai bagian dalamnya, termasuk dinding yang jauh
  diBukaan() { this.bibir.constant = -(this.pusat.y + WAJAN.D); return !!this.sinar.ray.intersectPlane(this.bibir, this._b) && Math.hypot(this._b.x - this.pusat.x, this._b.z - this.pusat.z) < WAJAN.R; }
  batasi() { const l = this.bidik.length(), m = 0.215; if (l > m) this.bidik.multiplyScalar(m / l); }
  aturApi(i) { i = Math.max(0, Math.min(2, i)); if (i === this.api) return; this.api = i; this.padaApi(i); }
  // Sutil selalu tepat di bawah kursor. Tapi selama menuang, kepala masih bergerak kembali dari rak,
  // jadi titik tuangnya hanya mengikuti gerakan mouse; kalau tidak, tuangan bergeser keluar wajan sendiri.
  perbarui(kamera, pusat, membawa = false) {
    this.kamera = kamera; this.pusat = pusat; this.membawa = membawa; if (this.sentuh || this.alih) return; const p = this._p, q = this._q ??= new THREE.Vector3(), lalu = this.ndcLalu ??= this.ndc.clone(), kena = (n, v) => { this.sinar.setFromCamera(n, kamera); return this.sinar.ray.intersectPlane(this.bidang, v); };
    if (kena(this.ndc, p)) { if (this.menuang && this.tekan && membawa) { if (kena(lalu, q)) { this.bidik.x += p.x - q.x; this.bidik.y += p.z - q.z; } } else { this.bidik.set(p.x - pusat.x, p.z - pusat.z); this.diWajan = this.bidik.length() < 0.3 || this.diBukaan(); this.menuang = this.tekan && this.diWajan && membawa; } this.batasi(); }
    lalu.copy(this.ndc);
  }
}
