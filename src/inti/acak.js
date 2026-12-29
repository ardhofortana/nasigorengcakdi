// Angka acak yang bisa diulang: benih yang sama selalu memberi urutan yang sama, jadi server dan HP bisa menghitung hasil yang sama.
export function buatAcak(benih) {
  let a = benih >>> 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
// teks apa pun menjadi benih, misalnya nomor pesanan
export const benihDari = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; };
