// Server di dalam game: memakai aturan yang sama dengan server asli nanti, tapi menyimpan warungnya di perangkat ini.
import { jalankan, warungBaru, VERSI_WARUNG } from '../inti/warung.js';
import { pembeliBerikut } from '../inti/pembeli.js';
import { PROTOKOL } from './pintu.js';

export class ServerLokal {
  // `simpan(warung)` dipanggil setiap ada perubahan; `jam()` dalam milidetik
  constructor({ warung, simpan = () => {}, jam }) { this.warung = warung?.versi === VERSI_WARUNG ? warung : warungBaru(); this.simpan = simpan; this.jam = jam; this.pendengar = new Set(); }
  padaPesan(f) { this.pendengar.add(f); }
  async kirim(teks) { const m = JSON.parse(teks); if (m.protokol !== PROTOKOL) return JSON.stringify({ ok: false, galat: 'versi_berbeda' }); return JSON.stringify(this.kerjakan(m, false)); }
  kerjakan(m, server) { const { warung, hasil } = jalankan(this.warung, m, { waktu: this.jam(), server }); this.warung = warung; this.simpan(warung); return hasil; }
  // dipanggil sekali-sekali selama game berjalan; server asli nanti memakai jamnya sendiri
  denyut() { const isi = pembeliBerikut(this.warung, this.jam()); if (isi) this.kabarkan(`pembeli-${this.jam()}-${this.warung.nomor}`, { isi }); }
  // yang datang dari server sendiri, bukan dari pemain: pembeli memesan
  kabarkan(id, isi) { const hasil = this.kerjakan({ id, jenis: 'pesanan_masuk', isi }, true); if (hasil.ok) { const s = JSON.stringify({ jenis: 'pesanan', isi: hasil.pesanan }); for (const f of this.pendengar) f(s); } return hasil; }
}
