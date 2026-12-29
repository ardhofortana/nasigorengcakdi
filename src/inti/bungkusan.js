// Isi satu bungkusan: campuran semua sendokannya. Yang disimpan ukurannya, bukan nilainya, jadi server bisa menghitung nilainya sendiri.
import { nilai, takarKosong } from './rasa.js';

export class Isi {
  constructor() { Object.assign(this, { n: 0, mi: 0, timun: 0, cabai: 0, matang: 0, hangus: 0, gosong: 0, rata: 0, takar: takarKosong() }); }
  // n butir disendok dari masakan ini
  sendok(m, n) { const p = m.porsi; this.n += n; this.matang += n * m.rataMatang; this.hangus += n * m.rataHangus; this.rata += n * m.rata; this.gosong += m.gosong ? n : 0; for (const b in this.takar) this.takar[b] += n * m.takar[b] / p; }
  // data polos yang boleh dikirim ke server
  get catatan() { const { n, mi, timun, cabai, matang, hangus, gosong, rata, takar } = this; return { n, mi, timun, cabai, matang, hangus, gosong, rata, takar: { ...takar } }; }
}

export function nilaiBungkus(q) {
  const n = q.n || 1; return { mawut: q.mi > 0.05 * n, timun: q.timun, cabai: q.cabai, ...nilai({ matang: q.matang / n, hangus: q.hangus / n, gosong: q.gosong > 0.25 * n, takar: q.takar, porsi: n, rata: q.rata / n }) };
}

// catatan dari luar tidak dipercaya begitu saja: bentuk dan besarnya harus masuk akal
const angka = (x, maks) => typeof x === 'number' && Number.isFinite(x) && x >= 0 && x <= maks;
export const catatanSah = (q) => !!q && angka(q.n, 1e5) && q.n > 0 && ['mi', 'matang', 'hangus', 'gosong', 'rata'].every((k) => angka(q[k], q.n * 1.001)) && ['timun', 'cabai'].every((k) => angka(q[k], 99) && Number.isInteger(q[k])) && !!q.takar && Object.keys(takarKosong()).every((b) => angka(q.takar[b], 1e8));
