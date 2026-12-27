// Daftar bahan berbentuk kipas: hanya teks, tiap nama miring mengikuti jari-jari lingkarannya.
// Di layar pendek (HP) kipasnya diputar dengan jari supaya hurufnya tetap besar.
const NS = 'http://www.w3.org/2000/svg', RAD = Math.PI / 180, jepit = (v, a, b) => Math.max(a, Math.min(b, v)), lunak = (t) => 1 - (1 - t) ** 3;
const buat = (nama, sifat, induk) => { const e = document.createElementNS(NS, nama); for (const [k, v] of Object.entries(sifat)) e.setAttribute(k, v); induk?.append(e); return e; };

export class Kipas {
  constructor({ tombol, daftar, padaPilih, padaBuka = () => {} }) {
    Object.assign(this, { tombol, daftar, padaPilih, padaBuka, terbuka: false, e: 0, geser: 0, sorot: -1, saran: null, pegang: null, hanya: null, padaTolak: () => {}, putar: false });
    const s = this.svg = buat('svg', { id: 'kipas', role: 'menu', 'aria-label': 'Pilih bahan' }), def = buat('defs', {}, s), g = buat('linearGradient', { id: 'pudar', x1: 0, y1: 0, x2: 0, y2: 1 }, def);
    this.henti = [[0, 0], [0.12, 1], [0.88, 1], [1, 0]].map(([o, a]) => buat('stop', { offset: o, 'stop-color': '#fff', 'stop-opacity': a }, g)); this.kain = buat('rect', { width: '100%', height: '100%', fill: 'url(#pudar)' }, buat('mask', { id: 'tepi', maskUnits: 'userSpaceOnUse', x: 0, y: 0, width: '100%', height: '100%' }, def));
    this.isi = buat('g', {}, s); this.alas = buat('path', { class: 'alas' }, this.isi); this.garis = buat('path', { class: 'garis' }, this.isi); this.nyala = buat('path', { class: 'nyala' }, this.isi);
    this.teks = daftar.map((d) => { const t = buat('text', { role: 'menuitem', 'data-id': d.id, 'text-anchor': 'end', 'dominant-baseline': 'central' }, this.isi); t.textContent = d.nama; return t; }); document.body.append(s);
    tombol.addEventListener('click', () => { this.terbuka ? this.tutup() : this.buka(); }); addEventListener('resize', () => { if (this.terbuka) { this.ukur(); this.gambar(); } });
    // sentuh lalu lepas = memilih; di kipas yang diputar, menggeser = memutar
    let jari = null, a0 = 0, g0 = 0, x0 = 0, y0 = 0, geser = false;
    s.addEventListener('pointerdown', (e) => { if (jari !== null || (e.pointerType === 'mouse' && e.button)) return; e.preventDefault(); jari = e.pointerId; a0 = this.sudut(e); g0 = this.geser; x0 = e.clientX; y0 = e.clientY; geser = false; this.laju = 0; this.pilihan(this.nomor(e)); try { s.setPointerCapture(jari); } catch {} });
    s.addEventListener('pointermove', (e) => {
      if (jari === null) { if (e.pointerType === 'mouse') this.pilihan(this.nomor(e)); return; } if (e.pointerId !== jari) return;
      if (!this.putar) { this.pilihan(this.nomor(e)); return; } if (!geser && Math.hypot(e.clientX - x0, e.clientY - y0) > 9) { geser = true; a0 = this.sudut(e); this.pilihan(-1); }
      if (geser) { const g = this.batas(g0 + this.sudut(e) - a0); this.laju = g - this.geser; this.geser = g; this.gambar(); }
    });
    const lepas = (e, batal) => { if (e.pointerId !== jari) return; jari = null; if (geser) { this.luncur(); return; } const i = this.nomor(e); if (batal || i < 0) this.pilihan(-1); else this.pilih(i); };
    s.addEventListener('pointerup', (e) => lepas(e, false)); s.addEventListener('pointercancel', (e) => lepas(e, true)); s.addEventListener('pointerleave', () => { if (jari === null) this.pilihan(-1); }); s.addEventListener('contextmenu', (e) => e.preventDefault());
    s.addEventListener('wheel', (e) => { e.preventDefault(); e.stopPropagation(); if (this.putar) { this.geser = this.batas(this.geser + Math.sign(e.deltaY) * this.step); this.gambar(); this.pilihan(this.nomor(e)); } }, { passive: false });
    addEventListener('keydown', (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return; if (e.code === 'KeyB' && !e.repeat) { this.terbuka ? this.tutup() : this.buka(); return; } if (!this.terbuka) return; const arah = { ArrowDown: 1, ArrowUp: -1 }[e.code];
      if (arah) { const n = daftar.length, i = this.sorot < 0 ? this.mulaiDari() : jepit(this.sorot + arah, 0, n - 1); if (this.putar) this.geser = this.batas(-((n - 1) / 2 - i) * this.step); this.sorot = -1; this.pilihan(i); } else if ((e.code === 'Enter' || e.code === 'Space') && this.sorot >= 0) this.pilih(this.sorot); else if (e.code === 'Escape') this.tutup(); else return;
      e.preventDefault(); e.stopImmediatePropagation();
    }, true);
  }
  ukur() {
    const r = this.tombol.getBoundingClientRect(), H = innerHeight; this.x = r.left + r.width / 2; this.y = H / 2; this.putar = H < 500;
    if (this.putar) Object.assign(this, { r0: 172, r1: 300, step: 10, huruf: 21 }); else { const s = jepit(H / 540, 0.9, 1.35); Object.assign(this, { r0: 196 * s, r1: 334 * s, step: 7.5, huruf: 21 * s }); }
    this.svg.classList.toggle('putar', this.putar); this.geser = this.putar ? this.batas(this.geser) : 0;
  }
  batas(g) { const m = Math.max(0, (this.daftar.length - 1) / 2 * this.step - 26); return jepit(g, -m, m); }
  sudut(e) { return Math.atan2(this.y - e.clientY, this.x - e.clientX) / RAD; }
  derajat(i) { return ((this.daftar.length - 1) / 2 - i) * this.step + this.geser; }
  nomor(e) { const r = Math.hypot(e.clientX - this.x, e.clientY - this.y); if (r < this.r0 - 24 || r > this.r1 + 18 || e.clientX > this.x) return -1; const i = Math.round((this.daftar.length - 1) / 2 - (this.sudut(e) - this.geser) / this.step); return i >= 0 && i < this.daftar.length ? i : -1; }
  mulaiDari() { const i = this.daftar.findIndex((d) => d.id === this.saran); return i < 0 ? 0 : i; }
  sektor(a, b, r0, r1) { const t = (r, d) => `${(this.x - r * Math.cos(d * RAD)).toFixed(1)} ${(this.y - r * Math.sin(d * RAD)).toFixed(1)}`; return `M${t(r0, a)}L${t(r1, a)}A${r1} ${r1} 0 0 0 ${t(r1, b)}L${t(r0, b)}A${r0} ${r0} 0 0 1 ${t(r0, a)}Z`; }
  gambar() {
    const n = this.daftar.length, { x, y, r0, r1, step, huruf } = this, e = lunak(this.e), A = (i) => -58 + (this.derajat(i) + 58) * e, st = step * e; // mengembang dari arah tombolnya, di kanan bawah
    this.isi.style.opacity = Math.min(1, this.e * 1.6); this.alas.setAttribute('d', this.sektor(A(0) + st / 2, A(n - 1) - st / 2, r0 - 20, r1)); let g = '';
    for (let i = 1; i < n; i++) { const a = (A(i) + st / 2) * RAD; g += `M${(x - (r0 - 12) * Math.cos(a)).toFixed(1)} ${(y - (r0 - 12) * Math.sin(a)).toFixed(1)}L${(x - (r1 - 8) * Math.cos(a)).toFixed(1)} ${(y - (r1 - 8) * Math.sin(a)).toFixed(1)}`; } this.garis.setAttribute('d', g);
    const pilih = this.sorot >= 0 || !this.hanya ? this.sorot : this.daftar.findIndex((d) => d.id === this.saran); // selama belajar, pilihan yang benar menyala penuh
    this.nyala.setAttribute('d', pilih < 0 ? '' : this.sektor(A(pilih) + st / 2 + 0.6, A(pilih) - st / 2 - 0.6, r0 - 20, r1 + 16));
    this.teks.forEach((t, i) => { const d = this.daftar[i], isi = d.id === this.pegang ? 'Taruh lagi' : d.nama; if (t.textContent !== isi) t.textContent = isi; t.setAttribute('transform', `rotate(${A(i).toFixed(2)} ${x.toFixed(1)} ${y.toFixed(1)}) translate(${(x - r0).toFixed(1)} ${y.toFixed(1)})`); t.setAttribute('font-size', (i === pilih ? huruf * 1.12 : huruf).toFixed(1)); t.setAttribute('class', i === pilih ? 'kena' : d.id === this.saran ? 'saran' : this.boleh(i) ? '' : 'redup'); });
  }
  boleh(i) { return !this.hanya || this.hanya.includes(this.daftar[i].id); }
  pilihan(i) { if (i >= 0 && !this.boleh(i)) i = -1; if (i === this.sorot) return; this.sorot = i; this.svg.style.cursor = i < 0 ? '' : 'pointer'; this.gambar(); }
  luncur() { const maju = () => { if (!this.terbuka || Math.abs(this.laju ?? 0) < 0.05) return; this.geser = this.batas(this.geser + this.laju); this.laju *= 0.9; this.gambar(); requestAnimationFrame(maju); }; maju(); }
  gerak(tuju, ms) {
    const dari = this.e, t0 = performance.now(), no = this.no = (this.no ?? 0) + 1; if (matchMedia('(prefers-reduced-motion: reduce)').matches) ms = 1;
    const maju = () => { if (no !== this.no) return; const u = Math.min(1, (performance.now() - t0) / ms); this.e = dari + (tuju - dari) * u; this.gambar(); if (u < 1) requestAnimationFrame(maju); else if (!tuju) this.svg.classList.remove('buka'); }; maju();
  }
  buka(id = this.pegang ?? this.saran) {
    if (this.terbuka) return; this.terbuka = true; this.sorot = -1; this.ukur(); const i = this.daftar.findIndex((d) => d.id === id); if (this.putar) this.geser = this.batas(i < 0 ? 0 : -((this.daftar.length - 1) / 2 - i) * this.step);
    this.svg.classList.add('buka'); document.body.classList.add('memilih'); this.tombol.setAttribute('aria-expanded', 'true'); this.padaBuka(); this.gerak(1, 230);
  }
  tutup() { if (!this.terbuka) return; this.terbuka = false; document.body.classList.remove('memilih'); this.tombol.setAttribute('aria-expanded', 'false'); this.gerak(0, 140); }
  pilih(i) { if (!this.boleh(i)) { this.padaTolak(this.daftar[i].id); return; } this.pilihan(i); this.tutup(); this.padaPilih(this.daftar[i].id); }
}
