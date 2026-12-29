// Data pemain di perangkat ini: satu berkas JSON bernomor versi. Tempat menyimpannya (`wadah`) bisa diganti saat game dibungkus
// jadi aplikasi iOS atau Android, tanpa mengubah bagian lain. Menaikkan VERSI = menambah satu langkah di NAIK, dan datanya ikut pindah.
export const VERSI = 1;
const PENGATURAN = { detail: null, suara: null, belajar: null }; // null = belum pernah dipilih

// tiap langkah menaikkan satu versi: NAIK[1] mengubah data versi 1 menjadi versi 2
export const NAIK = {};

export const nomorBaru = () => { const c = globalThis.crypto; if (c?.randomUUID) return c.randomUUID(); const b = c.getRandomValues(new Uint8Array(16)); b[6] = (b[6] & 15) | 64; b[8] = (b[8] & 63) | 128; const h = [...b].map((x) => x.toString(16).padStart(2, '0')).join(''); return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`; };
const kosong = () => ({ versi: VERSI, pemain: nomorBaru(), pengaturan: { ...PENGATURAN }, warung: null });

// penyimpanan browser. Kalau browser melarangnya (mode privat), datanya hanya hidup selama halaman terbuka
export const wadahBrowser = () => { const m = new Map(); return { async baca(k) { try { return localStorage.getItem(k) ?? m.get(k) ?? null; } catch { return m.get(k) ?? null; } }, async tulis(k, s) { m.set(k, s); try { localStorage.setItem(k, s); } catch { /* penuh atau dilarang */ } } }; };

export class Simpanan {
  constructor(wadah, kunci) { Object.assign(this, { wadah, kunci, data: null, terkunci: false, antre: Promise.resolve() }); }
  static async buka(wadah, kunci = 'nasgor') { const s = new Simpanan(wadah, kunci); await s.muat(); return s; }
  async muat() {
    const s = await this.wadah.baca(this.kunci); let d = null; if (s) try { d = JSON.parse(s); } catch { d = null; }
    if (s && !(d && Number.isInteger(d.versi) && d.versi >= 1 && typeof d.pengaturan === 'object')) { await this.wadah.tulis(`${this.kunci}.rusak`, s); d = null; } // tidak terbaca: disisihkan, bukan ditimpa
    // ditulis versi game yang lebih baru: dipakai apa adanya, tapi tidak pernah ditulis ulang supaya tidak ada yang hilang
    if (d && d.versi > VERSI) this.terkunci = true; else if (d) try { while (d.versi < VERSI) d = NAIK[d.versi](d); } catch { await this.wadah.tulis(`${this.kunci}.rusak`, s); d = null; }
    if (!d) { d = kosong(); for (const k in PENGATURAN) d.pengaturan[k] = await this.wadah.baca(k); } // versi lama menyimpan tiga kunci terpisah
    this.data = { ...kosong(), ...d, pengaturan: { ...PENGATURAN, ...d.pengaturan } }; await this.simpan();
  }
  atur(k, v) { this.data.pengaturan[k] = v; return this.simpan(); }
  get(k) { return this.data.pengaturan[k]; }
  // tulisan yang berdekatan tetap berurutan, jadi yang terakhir selalu menang
  simpan() { if (this.terkunci) return this.antre; const s = JSON.stringify(this.data); return this.antre = this.antre.then(() => this.wadah.tulis(this.kunci, s)).catch(() => {}); }
}
