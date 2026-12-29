// Ketajaman gambar saat perangkat kewalahan. Diturunkan hanya kalau itu memang menaikkan FPS: tiap penurunan dicoba dulu,
// dan dikembalikan kalau FPS-nya tetap, karena berarti yang berat bukan jumlah pikselnya. Kalau sudah lega, dinaikkan lagi.
const rata = (L) => L.reduce((a, b) => a + b, 0) / L.length;
export class Ketajaman {
  constructor(maks, min) { this.maks = this.r = maks; this.min = Math.min(min, maks); this.lambat = []; this.uji = null; this.kunci = 0; this.lama = 30; this.lega = 0; this.tunggu = 10; this.pernahNaik = false; }
  // dipanggil sekali sedetik; mengembalikan ketajaman baru, atau null kalau tidak berubah
  catat(fps) {
    if (this.kunci > 0) this.kunci--;
    if (this.uji) { const u = this.uji; if (u.jeda-- > 0) return null; u.L.push(fps); if (u.L.length < 2) return null; this.uji = null;
      if (rata(u.L) < u.dulu * 1.08) { this.kunci = this.lama; this.lama = Math.min(600, this.lama * 2); return this.r = u.dari; } // tidak ada gunanya: tajam lagi, dan jangan sering-sering mencoba
      this.lama = 30; if (this.pernahNaik) { this.tunggu = Math.min(600, this.tunggu * 2); this.pernahNaik = false; } return null; }
    if (fps < 42) { this.lega = 0; this.lambat.push(fps); if (this.lambat.length >= 2 && !this.kunci && this.r > this.min * 1.01) { this.uji = { dari: this.r, dulu: rata(this.lambat), jeda: 1, L: [] }; this.lambat = []; return this.r = Math.max(this.min, this.r * 0.8); } if (this.lambat.length > 2) this.lambat.shift(); return null; }
    this.lambat = []; if (fps < 55) { this.lega = 0; return null; }
    if (this.r < this.maks && ++this.lega >= this.tunggu) { this.lega = 0; this.pernahNaik = true; return this.r = Math.min(this.maks, this.r / 0.8); } return null;
  }
}
