// Mengambil kalimat dari berkas bahasa: t('menu.cara'), t('belajar.pilih', { nama: 'sawi' }).
import id from './teks/id.js';

export const BAHASA = { id }; let kini = id;
export const pakaiBahasa = (kode) => { kini = BAHASA[kode] ?? id; };
const cari = (o, kunci) => kunci.split('.').reduce((q, k) => q?.[k], o);
export function t(kunci, isi) {
  const s = cari(kini, kunci) ?? cari(id, kunci); if (s === undefined) return kunci; // kunci yang belum ada terlihat jelas, dan ditangkap uji/teks.mjs
  return isi && typeof s === 'string' ? s.replace(/\{(\w+)\}/g, (_, k) => isi[k] ?? '') : s;
}
const besar = (s) => s && s[0].toUpperCase() + s.slice(1), BISA_DITAMBAH = /^(mentah|tanpa|belum|kurang)/;
// kode dari inti/rasa.js menjadi satu kalimat pendek: ['mentah', 'kurang_asin'] -> "Masih belum matang dan kurang asin"
export const kalimatNilai = (sebab) => { const isi = sebab.map((k) => t(`nilai.sebab.${k}`)).join(t('nilai.dan')); return !isi ? '' : BISA_DITAMBAH.test(sebab[0]) ? t('nilai.masih', { isi }) : besar(isi); };
