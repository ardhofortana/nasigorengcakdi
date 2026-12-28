// Penilaian masakan, tanpa grafis: empat rasa dari takaran bumbu, dan kematangan dari mentah sampai gosong.
// Takaran dihitung dalam sentuhan: satu sentuhan tiap bumbu = pas untuk satu bungkus nasi. Nasinya dobel, bumbunya juga dobel.
export const RESEP = { asin: ['asin'], manis: ['kecap', 'tomat'], pedas: ['sambal'], gurih: ['bumbu', 'ikan'] };
export const BUMBU = Object.values(RESEP).flat(), takarKosong = () => Object.fromEntries(BUMBU.map((b) => [b, 0]));
export const TINGKAT_MATANG = ['Kurang matang', 'Matang', 'Gosong'], TINGKAT_RASA = ['Belum dibumbui', 'Tidak enak', 'Kurang enak', 'Biasa saja', 'Enak', 'Istimewa'];
const PAS = [0.66, 1.34], MELESET = [0.55, 1.46]; // di antara keduanya = meleset sedikit
const TUTUP = 1.08; // bumbu yang berlebih tidak bisa menggantikan pasangannya yang terlewat

// takar: sentuhan tiap bumbu, porsi: banyaknya nasi dalam bungkus
export function nilaiRasa(takar, porsi) {
  const kadar = {}, kurang = [], lebih = []; let jauh = 0, sedikit = 0, isi = 0;
  for (const [rasa, daftar] of Object.entries(RESEP)) {
    let jumlah = 0, tutup = 0; for (const b of daftar) { const c = takar[b] / porsi; isi += c; jumlah += c / daftar.length; tutup += Math.min(c, TUTUP) / daftar.length; }
    const r = kadar[rasa] = jumlah > PAS[1] ? jumlah : tutup; if (r >= PAS[0] && r <= PAS[1]) continue;
    (r < 1 ? kurang : lebih).push(rasa); if (r <= MELESET[0] || r >= MELESET[1]) jauh++; else sedikit++;
  }
  const tingkat = isi < 0.02 ? 0 : jauh ? Math.max(1, 4 - jauh) : sedikit > 2 ? 3 : sedikit ? 4 : 5;
  // satu keterangan saja: yang paling jauh dari pas
  const parah = [...kurang, ...lebih].sort((a, b) => Math.abs(kadar[b] - 1) - Math.abs(kadar[a] - 1))[0];
  return { tingkat, kadar, kurang, lebih, sebab: !tingkat ? 'belum dibumbui' : !parah ? '' : lebih.includes(parah) ? `terlalu ${parah}` : `kurang ${parah}` };
}

// Penanda kematangan 0..1, sepertiga tengah = matang. `matang` dan `hangus` rata-rata seluruh nasi.
export const HANGUS = 0.25; // rata-rata hangus yang sudah terhitung gosong
export function nilaiMatang(matang, hangus, gosong = false) {
  const dasar = matang < 0.4 ? matang / 1.2 : 1 / 3 + 0.13 * Math.min(1, (matang - 0.4) / 0.6), t = hangus < HANGUS ? dasar + (2 / 3 - dasar) * hangus / HANGUS : 2 / 3 + Math.min(1, (hangus - HANGUS) / 0.35) / 3, penanda = gosong ? Math.max(t, 0.72) : Math.min(t, 0.66);
  return { penanda, tingkat: gosong ? 2 : penanda < 1 / 3 ? 0 : 1 };
}

// Nilai lengkap satu masakan, dan pengingat pendek kalau ada yang belum pas. rata = bagian nasi yang sudah kena saus: tanpa diaduk rata, paling tinggi "Enak"
export const RATA = 0.72;
export function nilai({ matang, hangus, gosong, takar, porsi, rata = 1 }) {
  const m = nilaiMatang(matang, hangus, gosong), r = nilaiRasa(takar, porsi); if (r.tingkat === 5 && rata < RATA) { r.tingkat = 4; r.sebab = 'belum rata'; }
  const a = m.tingkat === 2 ? 'gosong' : m.tingkat === 0 ? 'belum matang' : '', s = [a, r.sebab].filter(Boolean).join(' dan ');
  return { matang: m.tingkat, penanda: m.penanda, rasa: r.tingkat, kadar: r.kadar, kurang: r.kurang, lebih: r.lebih, pas: m.tingkat === 1 && r.tingkat === 5, ingat: s && `${/^(kurang|belum)/.test(s) ? `Masih ${s}` : s[0].toUpperCase() + s.slice(1)}` };
}
