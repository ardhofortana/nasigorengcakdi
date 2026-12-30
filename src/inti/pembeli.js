// Kapan pembeli berikutnya datang dan apa pesanannya. Ditentukan server; pemain hanya memberi tahu warungnya buka atau tidak.
import { benihDari, buatAcak } from './acak.js';
import { MENU } from '../data/resep.js';

export const JEDA = [14, 24], PERTAMA = 5; // detik sesudah pembeli sebelumnya membayar; pembeli pertama sesudah warung buka
export const PALING_BANYAK = 3; // bungkus dalam satu pesanan

// Satu menu tiap pesanan. Yang pertama selalu satu nasi goreng biasa, sesudah itu mulai bermacam-macam
export function isiPesanan(ke, acak) {
  if (!ke) return [{ menu: 'biasa' }]; const n = acak(), jumlah = ke < 3 ? 1 + (n < 0.4 ? 1 : 0) : n < 0.45 ? 1 : n < 0.82 ? 2 : PALING_BANYAK, menu = acak() < 0.35 && 'mawut' in MENU ? 'mawut' : 'biasa'; return Array.from({ length: jumlah }, () => ({ menu }));
}
// Pesanan yang harus masuk sekarang, atau null. Satu pembeli tiap kali: yang belum dilayani ditunggu dulu
export function pembeliBerikut(w, waktu) {
  if (!w.buka || w.pesanan.some((p) => !p.selesai)) return null; const terjual = w.terjual ?? 0, sejak = Math.max(w.buka, w.terakhir ?? 0), acak = buatAcak(benihDari(`${terjual}/${sejak}`)), jeda = w.buka > (w.terakhir ?? 0) ? PERTAMA : JEDA[0] + (JEDA[1] - JEDA[0]) * acak();
  return waktu - sejak >= jeda * 1000 ? isiPesanan(terjual, acak) : null;
}
