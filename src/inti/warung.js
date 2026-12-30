// Aturan warung: pesanan, kresek, dan uang. Dijalankan server lokal di dalam game sekarang, dan server asli nanti, dengan kode yang sama.
// Hanya data polos dan tanpa jam atau acak sendiri; keduanya diberikan pemanggilnya, jadi hasilnya bisa diulang dan diperiksa.
import { MENU, MUAT, MEJA_KRESEK } from '../data/resep.js';
import { catatanSah, nilaiBungkus } from './bungkusan.js';

export const VERSI_WARUNG = 1;
export const warungBaru = () => ({ versi: VERSI_WARUNG, nomor: 0, uang: 0, kresek: [], pesanan: [], buku: [], sudah: [], buka: 0, terjual: 0, terakhir: 0 });
const INGAT = 50, BUKU = 500; // permintaan dan catatan uang terakhir yang disimpan
const tolak = (galat) => ({ ok: false, galat });

export const menuBungkus = (nilai) => (nilai.mawut ? 'mawut' : 'biasa');
export const hargaPesanan = (isi) => isi.reduce((n, b) => n + MENU[b.menu].harga, 0);
// kresek ini isinya persis yang dipesan? Urutannya bebas
export const cocok = (pesanan, kresek) => { const a = pesanan.isi.map((b) => b.menu).sort(), b = kresek.isi.map((q) => menuBungkus(q.nilai)).sort(); return a.length === b.length && a.every((m, i) => m === b[i]); };

const PERINTAH = {
  // pemain membuka game: mejanya kosong lagi, uangnya tetap, dan pembeli yang belum dilayani masih menunggu
  masuk(w) { w.kresek = []; w.pesanan = w.pesanan.filter((p) => !p.selesai); w.buka = 0; return { uang: w.uang, pesanan: w.pesanan[0] ?? null }; },
  // warung menerima pembeli atau tidak (misalnya selama belajar memasak)
  buka(w, { ya }, { waktu }) { if (!ya) w.buka = 0; else w.buka ||= waktu; return {}; },
  // kresek sudah diikat. Yang dikirim hanya ukurannya; nilainya dihitung di sini supaya tidak bisa dikarang
  kresek_jadi(w, { bungkus }, { waktu }) {
    if (!Array.isArray(bungkus) || !bungkus.length || bungkus.length > MUAT || !bungkus.every(catatanSah)) return tolak('isi_tidak_sah');
    const k = { no: ++w.nomor, waktu, isi: bungkus.map((catatan) => ({ catatan, nilai: nilaiBungkus(catatan) })) }; w.kresek.push(k); while (w.kresek.length > MEJA_KRESEK) w.kresek.shift(); return { kresek: k };
  },
  meja_kosong(w) { w.kresek = []; return {}; },
  // pesanan baru; kapan dan apa isinya ditentukan server, bukan pemain
  pesanan_masuk(w, { isi }, { waktu, server }) {
    if (!server) return tolak('bukan_hakmu'); if (!Array.isArray(isi) || !isi.length || isi.length > MUAT || !isi.every((b) => b?.menu in MENU)) return tolak('isi_tidak_sah');
    const p = { no: ++w.nomor, waktu, isi: isi.map((b) => ({ menu: b.menu })), harga: hargaPesanan(isi), selesai: false }; w.pesanan.push(p); return { pesanan: p };
  },
  // kresek diserahkan ke pembeli dan dibayar menurut harga di server
  serahkan(w, { pesanan, kresek }, { waktu }) {
    const p = w.pesanan.find((e) => e.no === pesanan && !e.selesai), k = w.kresek.find((e) => e.no === kresek); if (!p) return tolak('pesanan_tidak_ada'); if (!k) return tolak('kresek_tidak_ada'); if (!cocok(p, k)) return tolak('isi_tidak_cocok');
    p.selesai = true; w.terjual = (w.terjual ?? 0) + 1; w.terakhir = waktu; w.pesanan = w.pesanan.filter((e) => !e.selesai); w.kresek = w.kresek.filter((e) => e !== k); w.uang += p.harga; w.buku.push({ no: ++w.nomor, waktu, jenis: 'jual', pesanan: p.no, jumlah: p.harga }); if (w.buku.length > BUKU) w.buku.splice(0, w.buku.length - BUKU); return { dibayar: p.harga, uang: w.uang, nilai: k.isi.map((q) => q.nilai) };
  },
};

// Menjalankan satu permintaan { id, jenis, isi }. Permintaan yang sama (id sama) hanya dihitung sekali, jadi aman dikirim ulang saat sinyal putus.
export function jalankan(warung, permintaan, lingkungan) {
  const { id, jenis, isi } = permintaan ?? {}; if (typeof id !== 'string' || !Object.hasOwn(PERINTAH, jenis)) return { warung, hasil: tolak('tidak_dikenal') };
  const lama = warung.sudah.find((e) => e.id === id); if (lama) return { warung, hasil: lama.hasil };
  const w = structuredClone(warung), q = PERINTAH[jenis](w, isi ?? {}, lingkungan), hasil = q.ok === false ? q : { ok: true, ...q }, tujuan = hasil.ok ? w : structuredClone(warung); // yang ditolak tidak mengubah apa pun
  tujuan.sudah.push({ id, hasil }); if (tujuan.sudah.length > INGAT) tujuan.sudah.splice(0, tujuan.sudah.length - INGAT); return { warung: tujuan, hasil };
}
