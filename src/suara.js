// Suara berlapis: putaran yang volumenya mengikuti wajan (kompor, desis, letupan, gesekan sutil, kucuran, jalan)
// dan suara sekali bunyi (dentingan, botol, telur, siraman). Bahan mentahnya dari ElevenLabs, lihat alat/suara.
const PUTAR = ['kompor', 'desis', 'desis_basah', 'letup', 'gesek', 'kerisik', 'kucur', 'jalan'], SEKALI = ['pukul1', 'pukul2', 'pukul3', 'pukul4', 'pukul5', 'dentang', 'botol_ambil', 'botol_taruh', 'telur_ketuk', 'telur_buka', 'siram', 'nasi', 'sambar', 'lempar', 'motor', 'keran'];
const jepit = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x), acak = (a, b) => a + Math.random() * (b - a), PINGGIR = 0.15;
// nama kejadian -> [berkas, volume, kecepatan putar, sebaran kecepatan, kiri-kanan]
const KEJADIAN = {
  ambil_botol: ['botol_ambil', 0.5, 1, 0.06, 0.45], taruh_botol: ['botol_taruh', 0.55, 1, 0.06, 0.45], ambil_plastik: ['kerisik', 0.5, 0.7, 0.05, 0.4, 0.14], taruh_plastik: ['botol_taruh', 0.22, 0.62, 0.05, 0.4],
  ambil_telur: ['telur_ketuk', 0.12, 1.5, 0.1, -0.5], jumput: ['kerisik', 0.7, 1.25, 0.12, -0.35, 0.22], sendok: ['kerisik', 0.8, 0.8, 0.1, -0.4, 0.3], sutil_angkat: ['pukul', 0.16, 1.1, 0.1, 0.2], sutil_letak: ['dentang', 0.2, 1.1, 0.05, 0.2],
  telur_ketuk: ['telur_ketuk', 0.75, 1, 0.07, -0.25], telur_buka: ['telur_buka', 0.7, 1, 0.07, -0.1], telur_jatuh: ['siram', 0.34, 1.18, 0.06, 0], siram: ['siram', 0.42, 1, 0.08, 0.05], sayur: ['siram', 0.4, 1.32, 0.08, 0], nasi: ['nasi', 0.62, 1, 0.06, 0], lempar: ['lempar', 0.6, 1, 0.07, 0], sambar: ['sambar', 0.6, 1, 0.1, 0.1], dentang: ['dentang', 0.3, 1, 0.08, 0], kompor_putar: ['keran', 0.5, 1, 0.09, -0.3],
};

export class Suara {
  constructor(nyala) { this.nyala = nyala; this.buf = {}; this.loop = {}; this.siap = false; this.terakhir = {}; this.motor = 9; this.g = {}; this.tr = 0; this.ax = 0; this.az = 0; this.jeda = 0; this.catat = null;
    this.mentah = Promise.all([...PUTAR, ...SEKALI].map(async (n) => [n, await (await fetch(`./assets/suara/${n}.mp3`)).arrayBuffer()])).catch(() => []); }
  // dipanggil pada sentuhan atau klik pertama, karena browser melarang suara sebelum itu
  async mulai(Ctx = globalThis.AudioContext ?? globalThis.webkitAudioContext) {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; } if (!Ctx) return;
    const c = this.ctx = new Ctx({ latencyHint: 'interactive' }); c.resume?.(); await this.rakit(c); this.siap = true;
  }
  async rakit(c) {
    const m = await this.mentah; await Promise.all(m.map(async ([n, b]) => { this.buf[n] = await c.decodeAudioData(b.slice(0)); }));
    this.utama = c.createGain(); this.utama.gain.value = this.nyala ? 0.9 : 0; const k = c.createDynamicsCompressor(); k.threshold.value = -14; k.knee.value = 12; k.ratio.value = 3.5; k.attack.value = 0.004; k.release.value = 0.16; this.utama.connect(k).connect(c.destination);
    // pantulan pendek dari badan rombong dan aspal, supaya semua suara terasa di tempat yang sama
    const L = Math.floor(c.sampleRate * 0.42), ir = c.createBuffer(2, L, c.sampleRate); for (let s = 0; s < 2; s++) { const d = ir.getChannelData(s); for (let i = 0; i < L; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / L * 7) * (i < 180 ? 0 : 1); for (const [t, g] of [[0.006, 0.7], [0.013, 0.45], [0.021, 0.35], [0.034, 0.22]]) d[Math.floor((t + s * 0.0013) * c.sampleRate)] += g; }
    const v = c.createConvolver(); v.buffer = ir; const w = c.createGain(); w.gain.value = 0.2; this.masuk = c.createGain(); this.masuk.connect(this.utama); this.masuk.connect(v); v.connect(w).connect(this.utama);
    for (const n of PUTAR) { const s = c.createBufferSource(); s.buffer = this.buf[n]; s.loop = true; const P = PANJANG[n]; s.loopStart = PINGGIR * 0.7; s.loopEnd = PINGGIR * 0.7 + P; const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 18000; const g = c.createGain(); g.gain.value = 0; s.connect(f).connect(g).connect(n === 'jalan' ? this.utama : this.masuk); s.start(0, PINGGIR * 0.7 + Math.random() * P * 0.8); this.loop[n] = { s, f, g }; }
  }
  aktifkan(n) { this.nyala = n; if (this.utama) this.utama.gain.setTargetAtTime(n ? 0.9 : 0, this.ctx.currentTime, 0.05); }

  main(nama, { kuat = 1, volume = 1, saat = 0, laju = 1 } = {}) {
    const e = KEJADIAN[nama]; this.catat?.push(nama); if (!e || !this.siap || !this.nyala) return; const c = this.ctx, [berkas, vol, kec, sebar, kk, potong] = e, n = berkas === 'pukul' ? this.pukulan() : berkas;
    const s = c.createBufferSource(), g = c.createGain(), t = c.currentTime + saat; s.buffer = this.buf[n]; s.playbackRate.value = kec * laju * acak(1 - sebar, 1 + sebar); const v = vol * volume * jepit(kuat, 0.25, 1.2) * acak(0.88, 1.1); let u = s.connect(g); if (c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = jepit(kk + acak(-0.08, 0.08), -1, 1); u = g.connect(p); } u.connect(this.masuk);
    if (potong) { const a = acak(0.3, 3.5); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.03); g.gain.linearRampToValueAtTime(0, t + potong); s.start(t, a, potong + 0.05); } else { g.gain.value = v; s.start(t); }
  }
  pukulan() { let n; do n = `pukul${1 + Math.floor(Math.random() * 5)}`; while (n === this._p); return this._p = n; }

  _v(n, v, laju, saring, tau = 0.05) { const l = this.loop[n], t = this.ctx.currentTime; if (Math.abs((this.g[n] ?? -1) - v) > 0.002) { this.g[n] = v; l.g.gain.setTargetAtTime(v, t, tau); } if (laju) l.s.playbackRate.setTargetAtTime(laju, t, 0.08); if (saring) l.f.frequency.setTargetAtTime(saring, t, 0.08); }
  // keadaan wajan tiap frame
  maju(dt, { api, besar, desis, basah, isi, tekan, kontak, vx, vz, x, z, kucur, letak }) {
    const kec = Math.hypot(vx, vz), gosok = tekan * jepit((kec - 0.03) / 0.55), penuh = jepit(kontak / 60); this.jeda -= dt;
    // dentingan: sutil menyentuh wajan, berbalik arah, atau membentur tepi
    if (letak < 0.1) {
      if (this._tekan !== undefined && this._tekan < 0.5 && tekan >= 0.5) this.pukul(0.34 + 0.3 * jepit(kec), 1.05);
      const dot = vx * this.ax + vz * this.az, a = Math.hypot(this.ax, this.az); if (tekan > 0.6 && kec > 0.2 && a > 0.2 && dot < -0.25 * kec * a) this.pukul(0.16 + 0.5 * jepit(a / 0.9), 1);
      const r = Math.hypot(x, z); if (tekan > 0.6 && r > 0.2 && (this._r ?? 0) <= 0.2 && kec > 0.3) this.pukul(0.3 + 0.4 * jepit(kec), 1.12); this._r = r; if (tekan > 0.6 && Math.random() < dt * 3 * jepit((kec - 0.15) / 0.6)) this.pukul(0.08 + 0.26 * Math.random() * jepit(kec), acak(0.95, 1.2)); // dentingan kecil yang tidak teratur
    }
    this._tekan = tekan; const m = Math.min(1, dt * 14); this.ax += (vx - this.ax) * m; this.az += (vz - this.az) * m; this.motor -= dt; const lewat = this.motor < 0; if (lewat) this.motor = acak(13, 30); if (!this.siap || !this.nyala) return;
    const d = jepit(desis), bs = jepit(basah); this._v('kompor', [0.16, 0.3, 0.5][api], 0.86 + 0.22 * besar, 1500 + 7000 * besar, 0.12);
    this._v('desis', 1.05 * d ** 0.9 * (1 + 0.25 * gosok), 0.94 + 0.12 * d, 3600 + 6200 * d); this._v('desis_basah', 1.15 * jepit((d - 0.22) * 1.25) * (0.35 + 0.65 * bs) * (1 + 0.45 * gosok), 0.95 + 0.1 * d, 4600 + 6400 * d); this._v('letup', 0.85 * d * (0.4 + 0.6 * bs), 0.9 + 0.3 * besar);
    this._v('gesek', 0.62 * gosok ** 1.3 * (1 - 0.55 * penuh) * (letak < 0.1), 0.78 + 0.5 * jepit(kec), 0, 0.02); this._v('kerisik', 0.95 * gosok * penuh * (letak < 0.1), 0.85 + 0.4 * jepit(kec), 0, 0.03); this._v('kucur', kucur ? 0.75 : 0, 1, 0, kucur ? 0.03 : 0.06); this._v('jalan', 1, 0, 0, 0.8);
    if (lewat) this.lewat();
  }
  pukul(v, laju) { if (this.jeda > 0) return; this.jeda = acak(0.1, 0.15); this.catat?.push('pukul'); if (!this.siap || !this.nyala) return; const c = this.ctx, s = c.createBufferSource(), g = c.createGain(); s.buffer = this.buf[this.pukulan()]; s.playbackRate.value = laju * acak(0.9, 1.13); g.gain.value = Math.min(0.8, v) * acak(0.8, 1.1); s.connect(g).connect(this.masuk); s.start(); }
  lewat() { const c = this.ctx, s = c.createBufferSource(), g = c.createGain(), f = c.createBiquadFilter(), k = Math.random() < 0.5 ? -1 : 1; s.buffer = this.buf.motor; s.playbackRate.value = acak(0.88, 1.1); f.type = 'lowpass'; f.frequency.value = acak(1800, 4200); g.gain.value = acak(0.16, 0.3); let u = s.connect(f).connect(g); if (c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.setValueAtTime(-0.8 * k, c.currentTime); p.pan.linearRampToValueAtTime(0.8 * k, c.currentTime + 6); u = g.connect(p); } u.connect(this.utama); s.start(); }
}
// panjang satu putaran (detik), dicetak oleh alat/suara/olah.py
const PANJANG = { desis: 9.7 - 0.3, desis_basah: 8.7 - 0.3, kompor: 7.7 - 0.3, jalan: 14.8 - 0.3, letup: 3.7 - 0.3, gesek: 2.1 - 0.3, kerisik: 4.3 - 0.3, kucur: 5.1 - 0.3 };
