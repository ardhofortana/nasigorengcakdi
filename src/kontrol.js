// Masukan pemain: mouse, trackpad, sentuhan, dan papan tombol.
import * as THREE from 'three';

export class Kontrol {
  constructor(el) {
    this.ndc = new THREE.Vector2(0, -0.1); this.sentuh = matchMedia('(pointer: coarse)').matches;
    this.bidik = new THREE.Vector2(0.03, 0.02); // titik sutil di wajan (x, z)
    this.tekan = false; this.kunci = false; this.api = 1; this.padaLempar = () => {}; this.padaApi = () => {}; this.padaAduk = () => {};
    let jari = null, lx = 0, ly = 0, t0 = 0, jarak = 0, tRoda = 0;
    const keNdc = (e) => this.ndc.set(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2);
    el.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      this.sentuh = e.pointerType !== 'mouse'; if (jari !== null) return;
      jari = e.pointerId; lx = e.clientX; ly = e.clientY; t0 = performance.now(); jarak = 0; this.tekan = true; if (!this.sentuh) keNdc(e);
      try { el.setPointerCapture(jari); } catch {}
    });
    el.addEventListener('pointermove', (e) => {
      if (e.pointerType === 'mouse') { this.sentuh = false; keNdc(e); }
      if (e.pointerId !== jari) return; const dx = e.clientX - lx, dy = e.clientY - ly; lx = e.clientX; ly = e.clientY; jarak += Math.hypot(dx, dy); if (jarak > 40) this.padaAduk();
      if (this.sentuh) { const m = 1.05 / innerHeight; this.bidik.x += dx * m * 1.15; this.bidik.y += dy * m * 1.6; this.batasi(); }
    });
    const lepas = (e) => { if (e.pointerId !== jari) return; jari = null;
      // ketuk singkat = sutil menempel terus (nyaman untuk trackpad), ketuk lagi = lepas
      if (!this.sentuh && performance.now() - t0 < 220 && jarak < 9) this.kunci = !this.kunci; else this.kunci = false; this.tekan = this.kunci; };
    el.addEventListener('pointerup', lepas); el.addEventListener('pointercancel', lepas); el.addEventListener('contextmenu', (e) => e.preventDefault());
    addEventListener('keydown', (e) => { if (e.code === 'Space') { e.preventDefault(); if (!e.repeat) this.padaLempar(); } const k = ['Digit1', 'Digit2', 'Digit3'].indexOf(e.code); if (k >= 0) this.aturApi(k); });
    addEventListener('wheel', (e) => { e.preventDefault(); const t = performance.now(); if (t - tRoda < 260 || Math.abs(e.deltaY) < 4) return; tRoda = t; this.aturApi(this.api + (e.deltaY < 0 ? 1 : -1)); }, { passive: false });
    addEventListener('blur', () => { jari = null; this.tekan = this.kunci = false; });
    this.sinar = new THREE.Raycaster(); this.bidang = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0.0); this._p = new THREE.Vector3();
  }
  batasi() { const l = this.bidik.length(), m = 0.215; if (l > m) this.bidik.multiplyScalar(m / l); }
  aturApi(i) { i = Math.max(0, Math.min(2, i)); if (i === this.api) return; this.api = i; this.padaApi(i); }
  perbarui(kamera, pusat) { if (this.sentuh) return; this.sinar.setFromCamera(this.ndc, kamera); if (this.sinar.ray.intersectPlane(this.bidang, this._p)) { this.bidik.set(this._p.x - pusat.x, this._p.z - pusat.z); this.batasi(); } }
}
