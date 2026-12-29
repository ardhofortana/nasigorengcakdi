// Satu-satunya jalan antara game dan server. Tampilan hanya mengenal pintu ini: sekarang isinya server lokal (lokal.js),
// nanti tinggal diganti saluran ke server asli tanpa mengubah tampilannya.
//   saluran.kirim(teks) -> Promise<teks>; teksnya JSON, jadi tidak ada benda atau fungsi yang ikut terkirim
export const PROTOKOL = 1;

export class Pintu {
  constructor({ saluran, nomorBaru, tunggu = (ms) => new Promise((f) => setTimeout(f, ms)), coba = 6 }) { Object.assign(this, { saluran, nomorBaru, tunggu, coba, pendengar: {}, antre: Promise.resolve(), tertunda: 0 }); saluran.padaPesan?.((s) => this.terima(s)); }
  // Permintaan dikirim satu per satu menurut urutannya. Kalau salurannya putus, permintaan yang sama dicoba lagi dengan nomor yang sama,
  // jadi uangnya tidak pernah dihitung dua kali. Hasilnya { ok, ... }; tidak pernah melempar galat.
  minta(jenis, isi = {}) { const teks = JSON.stringify({ protokol: PROTOKOL, id: this.nomorBaru(), jenis, isi }); this.tertunda++; const p = this.antre.then(() => this.antar(teks)).finally(() => { this.tertunda--; }); this.antre = p; return p; }
  async antar(teks) {
    for (let i = 0; i < this.coba; i++) { try { return JSON.parse(await this.saluran.kirim(teks)); } catch { if (i < this.coba - 1) await this.tunggu(Math.min(8000, 250 * 2 ** i)); } } return { ok: false, galat: 'putus' };
  }
  // kabar dari server yang tidak diminta, misalnya pembeli datang
  dengar(jenis, f) { (this.pendengar[jenis] ??= new Set()).add(f); return () => this.pendengar[jenis].delete(f); }
  terima(s) { let m; try { m = JSON.parse(s); } catch { return; } for (const f of this.pendengar[m.jenis] ?? []) f(m.isi); }
}
