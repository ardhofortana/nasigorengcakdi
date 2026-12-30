// Simpanan, pintu, dan server lokal, tanpa layar: node uji/warung.mjs
import { Simpanan, VERSI, NAIK, nomorBaru } from '../src/perangkat/simpanan.js';
import { Pintu } from '../src/jaringan/pintu.js';
import { ServerLokal } from '../src/jaringan/lokal.js';
import { jalankan, warungBaru } from '../src/inti/warung.js';
import { Isi, nilaiBungkus, catatanSah } from '../src/inti/bungkusan.js';
import { BUMBU } from '../src/inti/rasa.js';
import { buatAcak, benihDari } from '../src/inti/acak.js';
import { MENU, MUAT } from '../src/data/resep.js';
import { pembeliBerikut, isiPesanan, JEDA, PERTAMA } from '../src/inti/pembeli.js';
let gagal = 0; const cek = (n, ok, d = '') => { if (!ok) gagal++; console.log(ok ? 'ok  ' : 'SALAH', n, ok ? '' : JSON.stringify(d)); };
const wadah = (isi = {}) => ({ isi, async baca(k) { return isi[k] ?? null; }, async tulis(k, s) { isi[k] = s; } });

// ---- simpanan
{ const w = wadah(), s = await Simpanan.buka(w); cek('simpanan baru bernomor versi dan punya nomor pemain', s.data.versi === VERSI && /^[0-9a-f-]{36}$/.test(s.data.pemain), s.data); await s.atur('detail', 'ringan'); const u = await Simpanan.buka(w); cek('dibuka lagi: pengaturan dan nomor pemainnya sama', u.get('detail') === 'ringan' && u.data.pemain === s.data.pemain, u.data); }
{ const s = await Simpanan.buka(wadah({ detail: 'tinggi', suara: 'mati', belajar: 'sudah' })); cek('pengaturan versi lama ikut pindah', s.get('detail') === 'tinggi' && s.get('suara') === 'mati' && s.get('belajar') === 'sudah', s.data); }
{ const w = wadah({ nasgor: '{"versi":1,"penga' }), s = await Simpanan.buka(w); cek('berkas rusak disisihkan, bukan ditimpa', s.data.versi === VERSI && w.isi['nasgor.rusak'] === '{"versi":1,"penga', w.isi); }
{ const asli = JSON.stringify({ versi: VERSI + 1, pemain: 'x', pengaturan: { detail: 'ringan' }, baru: 7 }), w = wadah({ nasgor: asli }), s = await Simpanan.buka(w); await s.atur('suara', 'mati'); cek('data dari game yang lebih baru dibaca tapi tidak ditulis ulang', s.get('detail') === 'ringan' && s.get('suara') === 'mati' && w.isi.nasgor === asli, w.isi); }
cek('setiap versi lama punya langkah naiknya', Array.from({ length: VERSI - 1 }, (_, i) => i + 1).every((v) => typeof NAIK[v] === 'function'));
{ const w = { async baca() { return null; }, async tulis() { throw new Error('penuh'); } }, s = await Simpanan.buka(w); await s.atur('suara', 'mati'); cek('penyimpanan penuh tidak menghentikan game', s.get('suara') === 'mati'); }

// ---- satu bungkusan yang pas
const bungkus = (o = {}) => { const q = new Isi(), m = { porsi: 1, rataMatang: 0.8, rataHangus: 0, rata: 1, gosong: false, takar: Object.fromEntries(BUMBU.map((b) => [b, 1])) }; for (let i = 0; i < 4; i++) q.sendok(m, 160); return { ...q.catatan, ...o }; };
cek('bungkusan pas: matang dan istimewa', nilaiBungkus(bungkus()).pas && nilaiBungkus(bungkus()).rasa === 5, nilaiBungkus(bungkus()));
cek('catatan yang dikarang ditolak', !catatanSah(null) && !catatanSah({}) && !catatanSah(bungkus({ n: -1 })) && !catatanSah(bungkus({ matang: 1e9 })) && !catatanSah(bungkus({ cabai: 1.5 })) && !catatanSah(bungkus({ takar: { asin: 1 } })) && !catatanSah(bungkus({ rata: NaN })) && catatanSah(bungkus()));

// ---- server lokal lewat pintu
const buat = (o = {}) => { let simpan = null, jam = 1000; const srv = new ServerLokal({ warung: o.warung, simpan: (w) => { simpan = w; }, jam: () => ++jam }), pintu = new Pintu({ saluran: o.saluran?.(srv) ?? srv, nomorBaru, tunggu: async () => {}, coba: o.coba }); return { srv, pintu, get simpan() { return simpan; } }; };
{ const G = buat(), P = G.pintu, dapat = []; P.dengar('pesanan', (p) => dapat.push(p)); await P.minta('masuk');
  const k = await P.minta('kresek_jadi', { bungkus: [bungkus(), bungkus({ mi: 300 })] }); cek('kresek jadi: nilainya dihitung server', k.ok && k.kresek.isi[0].nilai.rasa === 5 && k.kresek.isi[1].nilai.mawut, k);
  const q = await P.minta('kresek_jadi', { bungkus: [{ ...bungkus({ takar: Object.fromEntries(BUMBU.map((b) => [b, 0])) }), nilai: { rasa: 5 } }] }); cek('nilai kiriman pemain diabaikan', q.ok && q.kresek.isi[0].nilai.rasa === 0, q);
  cek('lima bungkus sekresek ditolak', (await P.minta('kresek_jadi', { bungkus: Array(5).fill(bungkus()) })).galat === 'isi_tidak_sah'); cek('pemain tidak bisa membuat pesanan sendiri', (await P.minta('pesanan_masuk', { isi: [{ menu: 'biasa' }] })).galat === 'bukan_hakmu');
  G.srv.kabarkan('p1', { isi: [{ menu: 'mawut' }, { menu: 'biasa' }] }); cek('pesanan dari server sampai ke game', dapat.length === 1 && dapat[0].harga === MENU.mawut.harga + MENU.biasa.harga, dapat);
  cek('kresek yang salah ditolak dan uangnya tetap', (await P.minta('serahkan', { pesanan: dapat[0].no, kresek: q.kresek.no })).galat === 'isi_tidak_cocok' && G.simpan.uang === 0); const b = await P.minta('serahkan', { pesanan: dapat[0].no, kresek: k.kresek.no }); cek('kresek yang benar dibayar menurut harga server', b.ok && b.dibayar === dapat[0].harga && G.simpan.uang === b.dibayar && G.simpan.buku.length === 1, b);
  cek('pesanan yang sama tidak bisa dibayar dua kali', (await P.minta('serahkan', { pesanan: dapat[0].no, kresek: k.kresek.no })).galat === 'pesanan_tidak_ada' && G.simpan.uang === b.dibayar); cek('perintah asing ditolak', (await P.minta('constructor')).galat === 'tidak_dikenal' && (await P.minta('tambah_uang', { jumlah: 1e9 })).galat === 'tidak_dikenal');
  const H = buat({ warung: JSON.parse(JSON.stringify(G.simpan)) }); await H.pintu.minta('masuk'); cek('dibuka lagi: uang tetap, meja kosong', H.simpan.uang === b.dibayar && H.simpan.kresek.length === 0 && H.simpan.pesanan.length === 0, H.simpan); }
{ // jawabannya hilang di jalan: server sudah mengerjakan, game mengirim ulang
  let n = 0; const G = buat({ saluran: (srv) => ({ padaPesan: (f) => srv.padaPesan(f), async kirim(t) { const j = await srv.kirim(t); if (n++ % 3 !== 2) throw new Error('putus'); return j; } }) }), P = G.pintu; const k = await P.minta('kresek_jadi', { bungkus: [bungkus()] }); G.srv.kabarkan('a', { isi: [{ menu: 'biasa' }] }); const b = await P.minta('serahkan', { pesanan: G.simpan.pesanan[0].no, kresek: k.kresek.no }); cek('sinyal putus: dikirim ulang, dihitung sekali', b.ok && G.simpan.uang === MENU.biasa.harga && G.simpan.buku.length === 1 && n === 6, [b, n]); }
{ const G = buat({ coba: 3, saluran: () => ({ async kirim() { throw new Error('mati'); } }) }); const q = await G.pintu.minta('masuk'); cek('server mati: gagal dengan baik, tidak macet', q.galat === 'putus' && G.pintu.tertunda === 0, q); }
{ const G = buat(), urut = []; const p = ['masuk', 'kresek_jadi', 'meja_kosong'].map((j) => G.pintu.minta(j, { bungkus: [bungkus()] }).then(() => urut.push(j))); await Promise.all(p); cek('urutan permintaan terjaga', urut.join() === 'masuk,kresek_jadi,meja_kosong', urut); for (let i = 0; i < 3; i++) await G.pintu.minta('kresek_jadi', { bungkus: [bungkus()] }); cek('meja memuat dua kresek, yang paling lama hilang dulu', G.simpan.kresek.length === 2 && G.simpan.kresek[0].no < G.simpan.kresek[1].no, G.simpan.kresek.map((k) => k.no)); }
{ const G = buat(); for (let i = 0; i < 260; i++) await G.pintu.minta('meja_kosong'); cek('ingatan permintaan tidak menumpuk', G.simpan.sudah.length === 50, G.simpan.sudah.length); }
{ const w = warungBaru(), a = JSON.stringify(w); jalankan(w, { id: '1', jenis: 'kresek_jadi', isi: { bungkus: [bungkus()] } }, { waktu: 1 }); cek('keadaan lama tidak diubah di tempat', JSON.stringify(w) === a); }
{ const a = buatAcak(benihDari('pesanan-7')), b = buatAcak(benihDari('pesanan-7')), c = buatAcak(benihDari('pesanan-8')), A = Array.from({ length: 2000 }, a), B = Array.from({ length: 2000 }, b); cek('acak berbenih bisa diulang dan merata', A.every((x, i) => x === B[i] && x >= 0 && x < 1) && A[0] !== c() && Math.abs(A.reduce((p, q) => p + q) / 2000 - 0.5) < 0.03); }
// ---- pembeli
{ let jam = 1e6; const srv = new ServerLokal({ jam: () => jam }), P = new Pintu({ saluran: srv, nomorBaru }), dapat = [], tunggu = (d) => { for (let i = 0; i < d * 4; i++) { jam += 250; srv.denyut(); } }; P.dengar('pesanan', (p) => dapat.push({ ...p, jam })); await P.minta('masuk'); tunggu(60); cek('warung belum buka: tidak ada pembeli', !dapat.length, dapat);
  await P.minta('buka', { ya: true }); const t0 = jam; tunggu(60); cek('buka: satu pembeli datang, memesan satu nasi goreng biasa', dapat.length === 1 && dapat[0].isi.length === 1 && dapat[0].isi[0].menu === 'biasa' && dapat[0].jam - t0 <= PERTAMA * 1000 + 250, dapat);
  const m = await P.minta('masuk'); cek('dibuka lagi: pesanan yang belum dilayani masih ada', m.pesanan?.no === dapat[0].no && m.uang === 0, m); await P.minta('buka', { ya: true }); tunggu(60); cek('pembeli berikutnya menunggu yang ini selesai', dapat.length === 1);
  const jual = async () => { const p = dapat.at(-1), k = await P.minta('kresek_jadi', { bungkus: p.isi.map((b) => bungkus(b.menu === 'mawut' ? { mi: 300 } : {})) }); return P.minta('serahkan', { pesanan: p.no, kresek: k.kresek.no }); }; let b = await jual(); const t1 = jam; cek('dibayar sesuai harga', b.ok && b.uang === MENU.biasa.harga, b); tunggu(JEDA[1] + 1); cek('sesudah membayar, pembeli berikutnya datang dalam jedanya', dapat.length === 2 && dapat[1].jam - t1 >= JEDA[0] * 1000 && dapat[1].jam - t1 <= JEDA[1] * 1000 + 250, dapat.map((p) => p.jam - t1));
  b = await jual(); await P.minta('buka', { ya: false }); tunggu(90); cek('warung ditutup: tidak ada yang datang', dapat.length === 2 && b.ok); cek('pesanan yang selesai tidak menumpuk', srv.warung.pesanan.length === 0 && srv.warung.terjual === 2, srv.warung.pesanan); }
{ const a = buatAcak(5), S = Array.from({ length: 600 }, (_, i) => isiPesanan(i, a)), J = [1, 2, 3].map((n) => S.filter((s) => s.length === n).length); cek('pesanan bermacam-macam tapi selalu muat satu kresek dan satu menu', J.every((n) => n > 60) && S.every((s) => s.length <= MUAT && s.every((b) => b.menu === s[0].menu)) && S.some((s) => s[0].menu === 'mawut'), J); }
{ const w = { ...warungBaru(), buka: 1000, terjual: undefined, terakhir: undefined }; cek('simpanan lama tanpa hitungan pembeli tetap jalan', pembeliBerikut(w, 1000 + PERTAMA * 1000)?.length === 1 && pembeliBerikut(w, 2000) === null); }
process.exit(gagal ? 1 : 0);
