// Balon percakapan untuk belajar: ekornya menunjuk benda yang harus disentuh. Begitu sasarannya berganti atau sudah disentuh,
// balonnya mengempis ke ujung ekornya, lalu muncul lagi di sasaran berikutnya. Sisinya dipilih yang paling sedikit menutupi permainan.
const jepit = (x, a, b) => Math.max(a, Math.min(b, x)), tindih = (a, b) => Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0])) * Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1]));
let EKOR = 22, SUDUT = 30; const TEPI = 10; // panjang ekor, jarak ekor paling dekat ke ujung balon (ikut besar hurufnya), jarak balon ke tepi layar
const SISI = { atas: [0, -1, 0], kanan: [1, 0, 10], kiri: [-1, 0, 10], bawah: [0, 1, 16] }; // letak balon terhadap bendanya, dan seberapa tidak disukai

export class Balon {
  constructor(induk, padaKetuk) {
    induk.insertAdjacentHTML('beforeend', '<div class="ajaran"><div class="balon"><svg class="ekor" viewBox="0 0 40 24" aria-hidden="true"><path d="M3 0C13 3 18 12 20 24C22 12 27 3 37 0Z"/></svg><b role="status"></b><div class="pilihan"><button class="ya"></button><button class="tidak"></button></div><i></i></div></div>');
    this.e = induk.lastElementChild; this.b = this.e.firstChild; this.judul = this.b.querySelector('b'); this.ya = this.b.querySelector('.ya'); this.tidak = this.b.querySelector('.tidak'); this.bar = this.b.querySelector('i'); this.ekor = this.b.firstChild;
    this.kunci = null; this.umur = 0; this.sembunyi = 1; this.tampil = false; this.L = null; this.cek = 0;
    this.b.addEventListener('click', (v) => { if (!v.target.closest('button') && this.tampil && this.b.classList.contains('ketuk')) padaKetuk(); }); this.b.addEventListener('animationend', () => this.b.classList.remove('goyang')); addEventListener('resize', () => { this.cek = 0; this.ukur = true; });
  }
  goyang() { if (this.tampil) this.b.classList.add('goyang'); }
  hilang() { if (this.tampil) { this.tampil = false; this.sembunyi = 0; this.e.classList.remove('ada'); } }
  // `S` = { kunci, teks, ujung: [[x, y, sisi]...], jaga: () => [[kotak, bobot]...], tunda, ketuk, bar } atau null kalau sedang tidak ada yang harus disentuh
  maju(dt, S) {
    this.sembunyi += dt; if (!S || S.kunci !== this.kunci) { this.hilang(); this.kunci = S?.kunci ?? null; this.umur = 0; this.titik = null; if (!S) return; } this.umur += dt; const t = S.ujung[0], g = this.titik ? Math.hypot(t[0] - this.titik[0], t[1] - this.titik[1]) / Math.max(dt, 1e-3) : 1e9; this.titik = t;
    if (!this.tampil) { if (this.umur < (S.tunda ?? 0.12) || this.sembunyi < 0.16 || (g > innerHeight * 0.16 && this.umur < 0.9)) return; // menunggu kepalanya selesai menoleh
      if (this.judul.textContent !== S.teks) this.judul.textContent = S.teks; this.b.classList.toggle('ketuk', !!S.ketuk); this.b.classList.remove('goyang'); this.ukur = true; this.L = null; this.cek = 0; }
    if (this.ukur) { this.w = this.e.offsetWidth; this.h = this.e.offsetHeight; this.k = parseFloat(getComputedStyle(this.b).fontSize) / 24; EKOR = 22 * this.k; SUDUT = 32 * this.k; this.ukur = false; }
    if (S.bar !== this.barKini) { this.barKini = S.bar; this.bar.style.width = `${Math.round((S.bar ?? 0) * 100)}%`; }
    // bendanya bergeser kalau kepala menoleh; letaknya dinilai ulang sesekali. Di sisi yang sama balonnya bergeser halus, tapi pindah sisi hanya kalau jelas lebih baik
    if ((this.cek -= dt) <= 0) { this.cek = 0.3; const J = S.jaga(), kini = this.L && this.nilai(S.ujung[this.L.u], this.L.f, J), baik = this.cari(S.ujung, J); if (!this.L) { this.L = baik; this.fT = baik.f; } else if (kini > baik.n + 12) { const sama = this.cari(S.ujung, J, this.L.u); if (sama.n < baik.n + 45) this.fT = sama.f; else { this.hilang(); this.umur = 0; return; } } }
    this.L.f += (this.fT - this.L.f) * Math.min(1, dt * 9);
    this.pasang(S.ujung[this.L.u] ?? S.ujung[0], this.L.f); if (!this.tampil) { this.tampil = true; this.e.classList.add('ada'); }
  }
  // kotak balon kalau ekornya ada di bagian `f` dari sisinya
  kotak([x, y, sisi], f) { const [a, b] = SISI[sisi], { w, h } = this, sx = Math.min(SUDUT, w / 2), sy = Math.min(24, h / 2); let l = a ? x + (a > 0 ? EKOR : -EKOR - w) : x - (sx + f * (w - 2 * sx)), t = b ? y + (b > 0 ? EKOR : -EKOR - h) : y - (sy + f * (h - 2 * sy)); if (b) l = jepit(l, TEPI, innerWidth - TEPI - w); else t = jepit(t, TEPI, innerHeight - TEPI - h); return [l, t, l + w, t + h]; }
  nilai(U, f, J) { if (!U) return 1e9; const R = this.kotak(U, f), [x, y, sisi] = U, luas = this.w * this.h; let n = SISI[sisi][2] + Math.abs(f - 0.5) * 6 + (U[3] ?? 0) + (x < 0 || y < 0 || x > innerWidth || y > innerHeight ? 900 : 0); n += 9 * (Math.max(0, TEPI - R[0]) + Math.max(0, TEPI - R[1]) + Math.max(0, R[2] - innerWidth + TEPI) + Math.max(0, R[3] - innerHeight + TEPI)); if (R[0] < 5 || R[1] < 5 || R[2] > innerWidth - 5 || R[3] > innerHeight - 5) n += 400; // terlalu dekat ke tepi layar, atau malah terpotong
    n += 6 * (SISI[sisi][1] ? Math.max(0, R[0] + 20 - x) + Math.max(0, x - R[2] + 20) : Math.max(0, R[1] + 16 - y) + Math.max(0, y - R[3] + 16)); for (const [K, b] of J) { const a = tindih(R, K); if (a) n += b * 100 * a / luas + (b >= 6 ? 60 : 0); } return n; } // ekornya harus tetap keluar dari badannya
  cari(ujung, J, hanya = -1) { let baik = null; ujung.forEach((U, u) => { if (hanya >= 0 && u !== hanya) return; for (const f of [0.5, 0.25, 0.75, 0, 1]) { const n = this.nilai(U, f, J); if (!baik || n < baik.n) baik = { n, u, f }; } }); return baik; }
  pasang(U, f) {
    const { k } = this, [l, t] = this.kotak(U, f), [x, y, sisi] = U, px = SISI[sisi][1] ? jepit(x - l, 22 * k, this.w - 22 * k) : sisi === 'kanan' ? 0 : this.w, py = SISI[sisi][0] ? jepit(y - t, 18 * k, this.h - 18 * k) : sisi === 'bawah' ? 0 : this.h, s = `translate(${l.toFixed(1)}px,${t.toFixed(1)}px)`;
    if (s !== this.s) { this.s = s; this.e.style.transform = s; } const q = `${sisi}${px.toFixed(0)},${py.toFixed(0)}`; if (q === this.q) return; this.q = q; const [a, b] = SISI[sisi];
    this.ekor.style.transform = `translate(${(px + a - 20 * k).toFixed(1)}px,${(py + b).toFixed(1)}px) rotate(${{ atas: 0, kanan: 90, kiri: -90, bawah: 180 }[sisi]}deg)`; this.b.style.transformOrigin = `${(px - a * EKOR).toFixed(0)}px ${(py - b * EKOR).toFixed(0)}px`;
  }
}
