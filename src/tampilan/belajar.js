// Belajar memasak, membungkus, lalu memasukkannya ke kresek: satu porsi nasi goreng dengan urutan yang benar. Tiap langkah menunggu pemain melakukannya sendiri.
// Petunjuknya balon percakapan kuning yang ekornya menunjuk benda yang harus disentuh (balon.js). Begitu disentuh, balonnya hilang lalu pindah ke sasaran berikutnya.
// Bendanya sendiri dan bibir wajan berpendar biru (pendar.js); pilihan di daftar, ikon, dan panah geser kuning. Tombol Lewati selalu di pojok kanan atas.
import * as THREE from 'three';
import { WAJAN } from '../inti/fisika.js';
import { KATEGORI, kategoriDari } from './area.js';
import { LIPAT } from './bungkus.js';
import { Balon } from './balon.js';

export const LANGKAH = [
  { bahan: ['minyak'] },
  { bahan: ['telur'] },
  { aduk: 2.2, teks: 'Aduk telurnya', cara: true },
  { bahan: ['bumbu'] },
  { aduk: 1.8, teks: 'Aduk bumbunya' },
  { bahan: ['nasi'], kali: 2 },
  { aduk: 3, teks: 'Aduk nasinya' },
  { bahan: ['ayam'] },
  { bahan: ['sawi', 'kol', 'tauge'] },
  { bahan: ['sambal'] },
  { bahan: ['kecap'] },
  { bahan: ['asin', 'ikan', 'tomat'] },
  { api: 2, teks: 'Besarkan apinya' },
  { lempar: 2, teks: 'Lempar 2 kali' },
  { aduk: 3.5, rata: true, teks: 'Aduk sampai oranye' },
  { bungkus: 'kertas', teks: 'kertasnya\nuntuk membungkus' },
  { bungkus: 'porsi', teks: 'untuk\nmenaruh satu sutil' },
  { bungkus: 'timun', teks: 'timunnya' },
  { bungkus: 'cabai', teks: 'cabai rawitnya' },
  { bungkus: 'bawah', teks: 'Geser ke bawah' },
  { bungkus: 'atas', teks: 'Geser ke atas' },
  { bungkus: 'kanan', teks: 'Geser ke kanan' },
  { bungkus: 'kiri', teks: 'Geser ke kiri' },
  { bungkus: 'tutup', teks: 'Tutup, geser ke bawah' },
  { bungkus: 'karet', teks: 'Ambil karet' },
  { bungkus: 'kresek' },
  { bungkus: 'isi' },
  { bungkus: 'ikat' },
];
export const MASAK = LANGKAH.findIndex((l) => l.bungkus), BUNGKUS = LANGKAH.length - MASAK;
// tiga langkah kresek dibaca dari keadaannya, jadi teksnya tetap benar walau pemain membatalkan kreseknya
const KRESEK = { kresek: 'kreseknya', isi: 'bungkusannya', ikat: 'kresek' }, langkahKresek = (B) => (!['krAmbil', 'krBuka', 'krIsi', 'krIkat'].includes(B.tahap) ? 'kresek' : B.kr.isi.length ? 'ikat' : 'isi');
// begitu juga langkah melipat: kalau pemain membuka lipatannya lagi atau kembali ke wajan, petunjuknya ikut mundur
const langkahMeja = (B, apa) => { if (KRESEK[apa]) return langkahKresek(B); if (apa !== 'kertas' && !B.aktif) return 'kertas'; return (LIPAT.includes(apa) || apa === 'karet') && (B.tahap === 'lipat' || B.tahap === 'cukup') ? LIPAT[B.i] : apa; };
const jepit = THREE.MathUtils.clamp, h = (nama, kelas, induk) => { const e = document.createElement(nama); if (kelas) e.className = kelas; induk?.append(e); return e; };

export class Belajar {
  constructor(o) {
    Object.assign(this, o, { aktif: false, tawaran: null, nyala: false, pendar: null, ikonP: null, i: 0, n: 0, jeda: 0, sudah: new Set() });
    const w = this.wadah = h('div', '', document.body); w.id = 'belajar'; w.insertAdjacentHTML('beforeend', '<svg id="geser" fill="none" stroke="#ffd23f" stroke-width="5.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path/><circle fill="#ffd23f" stroke="none"/></svg>'); this.panah = w.lastChild;
    const g = this.balon = new Balon(w, () => this.wakili()); this.kartu = g.e; this.judul = g.judul; this.ya = g.ya; this.tidak = g.tidak; this.lewati = h('button', 'lewati', w); this.ke = h('small', '', this.lewati); this.lewati.append('Lewati tutorial');
    this.ya.addEventListener('click', () => { const f = this.padaYa; this.ya.blur(); f?.(); }); this.tidak.addEventListener('click', () => { this.tidak.blur(); this.padaTidak?.(); }); this.lewati.addEventListener('click', () => { this.lewati.blur(); this.tutup(); });
    // selama tawaran di awal atau akhir tampil: Enter atau Spasi = ya, Esc = tidak
    addEventListener('keydown', (e) => { if (!this.tawaran || e.repeat || e.ctrlKey || e.metaKey || e.altKey || this.area.terbuka) return; const t = e.code === 'Escape' ? this.tidak : ['Enter', 'Space'].includes(e.code) ? (document.activeElement === this.tidak ? this.tidak : this.ya) : null; if (t) { e.preventDefault(); e.stopImmediatePropagation(); t.click(); } }, true);
  }
  get langkah() { return LANGKAH[this.i]; }
  sapa() { this.tawarkan('awal', 'Belajar masak dulu?', 'Mulai', () => this.mulai(), 'Lewati', () => this.tutup()); }
  // tawaran di awal dan akhir. Gamenya tetap bisa dimainkan di belakangnya; mulai memasak sendiri = tidak perlu diajari
  tawarkan(jenis, judul, ya, padaYa, tidak, padaTidak) {
    this.aktif = this.nyala = false; this.lepasBungkus(); this.tawaran = jenis; this.lama = 0; this.padam(); this.wadah.className = 'tampil tawaran'; document.body.classList.add('belajar'); document.body.dataset.sorot = ''; this.teksT = judul; this.ya.textContent = ya; this.tidak.textContent = tidak; this.padaYa = padaYa; this.padaTidak = padaTidak;
  }
  // semua petunjuk dimatikan: tidak ada yang berpendar, daftar bahan bebas lagi
  padam() { const { area } = this; area.tutup(); area.hanya = area.saran = null; this.pendar = this.sasaran = null; this.sinariIkon(null); }
  sinariIkon(e) { if (e === this.ikonP) return; this.ikonP?.classList.remove('pendar'); e?.classList.add('pendar'); this.ikonP = e; }
  lepasBungkus() { this.bungkus.tahan = this.bungkus.paksa = false; this.bungkus.hanya = this.bungkus.tunggu = null; this.panah.classList.remove('ada'); }
  mainSendiri() { if (this.tawaran) this.tutup(this.tawaran === 'akhir'); }
  mulai() { this.tawaran = null; this.kosongkan(true); this.k.aturApi(1); this.aktif = true; this.wadah.className = 'tampil'; document.body.classList.add('belajar'); this.ganti(0); }
  tutup(selesai = false) { this.aktif = this.nyala = false; this.tawaran = null; this.padam(); this.lepasBungkus(); this.balon.maju(0, null); this.wadah.className = ''; document.body.classList.remove('belajar'); this.padaTutup(selesai); }
  ganti(i) {
    this.i = i; this.n = 0; this.jeda = 0; this.sudah.clear(); this.nasi0 = this.masak.jumlah.nasi; if (i >= LANGKAH.length) { this.tawarkan('akhir', 'Satu kresek jadi!', 'Main bebas', () => this.tutup(true), 'Ulangi', () => this.mulai()); return; }
    this.ke.textContent = i < MASAK ? `${i + 1}/${MASAK}` : `${i - MASAK + 1}/${BUNGKUS}`; this.bungkus.tahan = i < MASAK; this.bungkus.paksa = i >= MASAK; this.bungkus.hanya = KRESEK[LANGKAH[i].bungkus] ? 'kresek' : null; this.bungkus.tunggu = { kertas: 'timun', porsi: 'timun', timun: 'timun', cabai: 'cabai' }[LANGKAH[i].bungkus] ?? null; // belum boleh melipat sebelum timun dan cabainya
  }
  // dipanggil game: bahan masuk ke wajan, atau wajan dilempar
  catat(apa) { if (!this.aktif || this.jeda) return; const L = this.langkah; if (L.bahan?.includes(apa)) this.sudah.add(apa); else if (L.lempar && apa === 'lempar') this.n++; }
  // bahan yang boleh diambil sekarang; null = bebas
  get perlu() { return this.jeda ? [] : (this.langkah.bahan ?? []).filter((b) => b === 'nasi' || !this.sudah.has(b)); }
  boleh(id) { if (!this.aktif || this.perlu.includes(id)) return true; this.tolak(); return false; }
  // kategori yang disentuh: hanya yang berisi bahan giliran ini, dan hanya kalau tangannya belum memegangnya
  bolehArea(a) { if (!this.aktif) return true; if (this.memegang) { this.pesan(this.k.sentuh ? 'Sentuh wajannya' : 'Klik wajannya'); return false; } if (KATEGORI[a].isi.some((i) => this.perlu.includes(i))) return true; this.tolak(); return false; }
  get memegang() { const H = this.ambil.H.kanan; return !!H.item && this.perlu.includes(H.item.id) && ['letak', 'raih', 'cekal', 'bawa'].includes(H.tahap); }
  tolak() { this.balon.goyang(); const L = this.langkah; this.pesan(L.bahan ? `Sekarang giliran ${this.benda.D[this.perlu[0] ?? L.bahan[0]].nama.toLowerCase()} dulu` : `Sekarang: ${this.kata(L).toLowerCase()}`); }
  kata(L) { const s = this.k.sentuh ? 'Sentuh' : 'Klik'; if (KRESEK[L.bungkus]) { const a = langkahKresek(this.bungkus); return a === 'ikat' ? `Cukup? ${s} ${KRESEK.ikat}` : `${s} ${KRESEK[a]}`; } if (!L.bungkus) return L.teks; const a = langkahMeja(this.bungkus, L.bungkus), { teks } = LANGKAH.find((l) => l.bungkus === a); return a === 'kertas' && L.bungkus !== a ? `${s} kertasnya lagi` : a === 'porsi' && this.bungkus.bar > 0.1 ? 'Lagi, sampai\nbarnya penuh' : ['kertas', 'timun', 'cabai', 'porsi'].includes(a) ? `${s} ${teks}` : teks; }

  maju(dt) {
    if (this.tawaran === 'akhir' && (this.lama += dt) > 12) this.tutup(true); if (this.tawaran) this.balon.maju(dt, this.balonTawaran()); if (!this.aktif) return; const L = this.langkah, { k, ambil, area } = this;
    if (this.jeda) { if ((this.jeda -= dt) <= 0) this.ganti(this.i + 1); if (this.jeda <= 0) return; } let u = 0, teks = L.teks, T, kunci = this.i, tunda = 0.12, tampak = true; const s = k.sentuh ? 'Sentuh' : 'Klik';
    if (L.bahan) {
      const id = this.perlu[0];
      if (L.kali) { const c = this.benda.D[L.bahan[0]].butir * ambil.k * 0.94; this.n = Math.floor((this.masak.jumlah.nasi - this.nasi0) / c + 0.02); u = this.n / L.kali; } else u = this.sudah.size / L.bahan.length;
      area.saran = id ?? null; const D = this.benda.D, nama = id && D[id].nama.toLowerCase(); teks = id ? `${s} ${nama}${L.kali && this.n ? ' lagi' : ''}` : ''; tampak = !!id && ['siap', 'pulang'].includes(ambil.H.kanan.tahap);
      if (area.terbuka && id) { T = this.diDaftar(id); teks = `Pilih ${nama}`; } else if (this.memegang) { T = this.kotakWajan(); tampak = ambil.H.kanan.tahap === 'bawa' && !ambil.H.kanan.picu; teks = `${s} wajan${{ botol: '\nuntuk menuang', telur: ' untuk\nmemecah telurnya' }[D[id].jenis] ?? '\nuntuk memasukkan'}`; } else { const e = D[id ?? L.bahan[0]], [x, y] = this.bungkus.layar(e.bidik); T = { x, y, w: 0, h: 0, letak: 'benda', pendar: tampak && kategoriDari[id], kotak: this.kotakLayar(e.kotak) }; } kunci += `${T.letak}${id}${this.n}`;
    } else if (L.aduk) {
      if (k.tekan && !ambil.aktif && Math.hypot(this.alat.kec.x, this.alat.kec.z) > 0.05) this.n += dt; u = this.n / L.aduk; if (L.cara) teks = k.sentuh ? 'Geser jari untuk\nmengaduk telurnya' : 'Tahan klik, lalu\naduk telurnya'; tampak = !k.tekan && ambil.H.kanan.tahap === 'siap'; if (this.n) tunda = 0.7;
      // langkah terakhir selesai kalau nasinya memang sudah oranye merata; batas waktunya supaya tidak pernah macet
      if (L.rata) { if ((this.cekRata = (this.cekRata ?? 0) - dt) <= 0) { this.cekRata = 0.25; this.putih = this.masak.ringkas().putih ?? 0; } u = Math.max(this.n / 14, Math.min(u, (1 - this.putih) / 0.9)); } T = this.kotakWajan();
    } else if (L.bungkus) {
      // selesainya dibaca dari keadaan bungkusannya, bukan dari kejadian, jadi geseran secepat apa pun tidak terlewat
      const B = this.bungkus, no = this.i - MASAK; teks = this.kata(L); u = B.capai > no ? 1 : L.bungkus === 'porsi' ? Math.min(0.99, B.bar) : 0; T = this.petaBungkus(B, u >= 1 || this.jeda ? null : L.bungkus); tampak = T.letak === 'meja' || !!T.geser; kunci += `${T.apa}${L.bungkus === 'porsi' && B.aktif ? Math.round(B.bar * 4) : ''}`; if (T.apa === 'porsi' && B.bar > 0.1) tunda = 1.1;
    } else if (L.api) { u = k.api === L.api ? 1 : 0; T = this.kotakIkon(document.querySelector(`[data-api="${L.api}"]`), 'api'); tampak = !ambil.aktif; }
    else { u = this.n / L.lempar; T = this.kotakIkon(this.lempar, 'lempar'); tampak = !ambil.aktif; teks = this.n ? 'Sekali lagi' : `${s} untuk\nmelempar wajan`; kunci += `l${this.n}`; if (this.n) tunda = 1.3; }
    area.hanya = this.perlu; if (!this.jeda && u >= 0.999) { this.jeda = L.bungkus ? 0.32 : 0.5; this.padaBeres(); }
    this.nyala = T.letak === 'wajan' && !this.jeda; document.body.dataset.sorot = T.letak; this.pendar = (!this.jeda && T.pendar) || null; this.sinariIkon(this.jeda ? null : T.ikon ?? null); this.sasaran = T;
    this.balon.maju(dt, this.jeda || !tampak || !teks ? null : { kunci, teks, tunda, ujung: this.ujung(T), jaga: () => this.jaga(T), ketuk: !L.aduk && !T.geser, bar: L.aduk && this.n ? jepit(u, 0, 1) : 0 });
  }
  // balonnya sendiri yang disentuh: dianggap menyentuh yang ditunjuknya
  wakili() { const T = this.sasaran; if (!this.aktif || this.jeda || !T) return; if (T.ikon) T.ikon.click(); else if (T.letak === 'daftar') this.area.pilih(this.perlu[0]); else if (T.letak !== 'tiada') this.k.ketukDi(T.x + T.w / 2, T.y + T.h / 2); }
  // tawaran di awal menunjuk wajannya, tawaran di akhir menunjuk kresek yang baru jadi
  balonTawaran() {
    const j = this.tawaran === 'akhir' && this.kresek.jadi.find((g) => g.visible), v = this._w ??= new THREE.Vector3(); let T = { ...this.kotakWajan(), letak: 'wajan' };
    if (j) { const [x, y] = this.bungkus.layar(v.copy(j.position).setY(0.2)); T = { x, y, w: 0, h: 0, letak: 'meja', kotak: [x - 40, y, x + 40, y + 90] }; } return { kunci: `tawaran${this.tawaran}`, teks: this.teksT, ujung: this.ujung(T).filter((u) => u[2] === 'atas'), jaga: () => this.jaga(T), tunda: 0.1 };
  }
  // tempat ekornya boleh menunjuk: [x, y, letak balon terhadap bendanya, seberapa tidak disukai]
  ujung(T) {
    if (T.letak === 'wajan') return [[-90, 'atas'], [-60, 'atas'], [-120, 'atas'], [-35, 'atas'], [-145, 'atas'], [-10, 'kanan'], [190, 'kiri']].map(([s, sisi]) => { const v = this._v.set(Math.cos(s / 57.3) * WAJAN.R * 0.84, WAJAN.D * 0.8, Math.sin(s / 57.3) * WAJAN.R * 0.84).applyQuaternion(this.wok.q).add(this.wok.p).project(this.kamera); return [(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight, sisi]; });
    if (T.geser) { const [x, y] = T.geser[0]; return [[x, y - 14, 'atas'], [x + 14, y, 'kanan'], [x - 14, y, 'kiri'], [x, y + 14, 'bawah']]; }
    const [a, b, c, d] = T.kotak ?? [T.x, T.y, T.x + T.w, T.y + T.h], x = (a + c) / 2, y = (b + d) / 2, p = Math.min(16, (c - a) * 0.2), q = Math.min(14, (d - b) * 0.2); return [[x, b + q, 'atas'], [c - p, y, 'kanan'], [a + p, y, 'kiri'], [x, d - q, 'bawah']];
  }
  // yang sebaiknya tidak tertutup balon, dengan bobotnya: sasarannya sendiri paling berat, lalu tombol dan indikator, lalu wajan dan bahan lain
  jaga(T) {
    const J = []; for (const [s, b] of [['#hud', 6], ['#belajar.tampil:not(.tawaran) .lewati', 10], ['#gear', 10], ['#balik', 10], ['#porsi', 8], ['#lempar', 4], ['.api', 4], ['#pesan.tampil', 4], ['#daftar', 12]]) { const r = document.querySelector(s)?.getBoundingClientRect(); const m = b >= 6 ? 10 : 0; if (r?.width) J.push([[r.left - m, r.top - m, r.right + m, r.bottom + m], b]); }
    if (T.kotak) J.push([T.kotak, 8]); const meja = this.bungkus.aktif, D = this.benda.D, dorong = (k, b) => { const K = k && this.kotakLayar(k); if (K) J.push([K, b]); }; if (!meja) { const W = this.kotakWajan(); const x = W.w * 0.12, y = W.h * 0.14; J.push([[W.x + x, W.y + y, W.x + W.w - x, W.y + W.h - y], T.letak === 'wajan' ? 5 : 2.5]); /* wajannya bulat, sudut kotaknya kosong */ for (const id in D) dorong(D[id].kotak, 1.6); }
    if (T.geser) { const [[a, b], [c, d]] = T.geser; J.push([[Math.min(a, c) - 24, Math.min(b, d) - 6, Math.max(a, c) + 24, Math.max(b, d) + 24], 9]); } if (T.letak !== 'meja' || T.apa !== 'kertas') dorong(this.bungkus.kotak, meja ? 2 : 0.6); if (meja) for (const n of ['timun', 'cabai']) dorong(this.kotakMeja(n), 1.6); return J;
  }
  // kotak dunia menjadi kotak di layar: [kiri, atas, kanan, bawah], atau null kalau ada di belakang kamera
  kotakLayar({ min, max }) { const o = [1e9, 1e9, -1e9, -1e9], v = this._v ??= new THREE.Vector3(); for (let k = 0; k < 8; k++) { v.set(k & 1 ? max.x : min.x, k & 2 ? max.y : min.y, k & 4 ? max.z : min.z).project(this.kamera); if (v.z > 1) return null; const x = (v.x + 1) / 2 * innerWidth, y = (1 - v.y) / 2 * innerHeight; o[0] = Math.min(o[0], x); o[1] = Math.min(o[1], y); o[2] = Math.max(o[2], x); o[3] = Math.max(o[3], y); } return o; }
  // kertas, karet, kresek, atau bungkusan yang berpendar, atau panah arah menggeser; hilang selama tangannya sedang bergerak sendiri
  petaBungkus(B, apa) {
    if (apa) apa = langkahMeja(B, apa); const boleh = KRESEK[apa] ? (apa === 'kresek' ? B.kr.siap && B.t > 0.35 : B.tahap === 'krIsi' && B.kr.t > 0.5 && !B.kr.gp && !B.kr.antre.length && !B.kr.usai) : apa === 'kertas' ? B.siap : apa === 'porsi' ? B.tahap === 'sendok' && !B.sk && !B.antre : apa === 'karet' ? B.tahap === 'karet' && B.t > 0.3 : apa === 'timun' || apa === 'cabai' ? B.tahap === 'cukup' && B.t > 0.3 : B.bisaLipat && !B.mulaiJari && B.t > 0.5, g = boleh ? B.petunjuk(apa) : null, k = innerHeight < 480 ? 0.78 : 1, e = this.panah; e.classList.toggle('ada', !!g?.panah);
    if (g?.panah) { const [[a, b], [c, d]] = g.panah, w = Math.atan2(d - b, c - a), t = 17 * k, s = `M${a} ${b}L${c} ${d}M${c - t * Math.cos(w - 0.5)} ${d - t * Math.sin(w - 0.5)}L${c} ${d}L${c - t * Math.cos(w + 0.5)} ${d - t * Math.sin(w + 0.5)}`; if (this.s !== s) { this.s = s; e.style.strokeWidth = 5.5 * k; e.children[0].setAttribute('d', s); e.children[0].style.setProperty('--p', Math.hypot(c - a, d - b) + 4 * t); e.children[1].setAttribute('r', 11 * k); e.children[1].setAttribute('cx', a); e.children[1].setAttribute('cy', b); } }
    const n = { porsi: 'kertas', isi: 'bungkusan', ikat: 'kantong' }[apa] ?? apa; if (g?.titik) return { x: g.titik[0], y: g.titik[1], w: 0, h: 0, apa, letak: 'meja', pendar: n, kotak: n === 'kertas' ? null : this.kotakLayar(this.kotakMeja(n)) }; return { x: 0, y: 0, w: 0, h: 0, letak: 'tiada', apa, geser: g?.panah };
  }
  kotakIkon(e, letak) { const r = e.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height, letak, ikon: e }; }
  diDaftar(id) { const r = (this.area.tombol.find((b) => b.dataset.id === id) ?? this.area.e).getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height, letak: 'daftar' }; }
  kotakWajan() { const v = this._v ??= new THREE.Vector3(); let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (let i = 0; i < 20; i++) { const s = i / 16 * 2 * Math.PI, bawah = i >= 16; v.set(bawah ? (i - 17.5) * 0.08 : Math.cos(s) * WAJAN.R, bawah ? 0.01 : WAJAN.D, bawah ? 0.1 : Math.sin(s) * WAJAN.R).applyQuaternion(this.wok.q).add(this.wok.p).project(this.kamera); const x = (v.x + 1) / 2 * innerWidth, y = (1 - v.y) / 2 * innerHeight; a = Math.min(a, x); c = Math.max(c, x); b = Math.min(b, y); d = Math.max(d, y); } a = Math.max(8, a - 10); b = Math.max(8, b - 10); c = Math.min(innerWidth - 8, c + 10); d = Math.min(innerHeight - 8, d + 10); return { x: a, y: b, w: c - a, h: d - b, letak: 'wajan' }; }
}
