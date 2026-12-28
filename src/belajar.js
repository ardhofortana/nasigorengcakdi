// Belajar memasak, membungkus, lalu memasukkannya ke kresek: satu porsi nasi goreng dengan urutan yang benar. Tiap langkah menunggu pemain melakukannya sendiri.
// Sebaris teks pendek di atas tengah, di depan jalan yang gelap, supaya bahan dan wajannya tidak pernah tertutup.
// Yang harus disentuh berpendar biru: bendanya di rombong (pendar.js), pilihannya di daftar, ikonnya, atau bibir wajannya. Saat melipat ada panah geser.
import * as THREE from 'three';
import { WAJAN } from './fisika.js';
import { KATEGORI, kategoriDari } from './area.js';
import { LIPAT } from './bungkus.js';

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
  { bungkus: 'kertas', teks: 'kertasnya' },
  { bungkus: 'porsi', teks: '= satu sutil' },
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
    const w = this.wadah = h('div', '', document.body); w.id = 'belajar'; w.insertAdjacentHTML('beforeend', '<svg id="geser" fill="none" stroke="var(--sorot)" stroke-width="5.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path/><circle fill="var(--sorot)" stroke="none"/></svg>'); this.panah = w.lastChild;
    const k = this.kartu = h('div', 'ajaran', w); this.ke = h('small', '', k); this.judul = h('b', '', k); this.judul.setAttribute('role', 'status'); this.ya = h('button', 'ya', k); this.tidak = h('button', 'tidak', k); this.bar = h('i', '', k);
    this.ya.addEventListener('click', () => { const f = this.padaYa; this.ya.blur(); f?.(); }); this.tidak.addEventListener('click', () => { this.tidak.blur(); this.padaTidak?.(); });
    // selama tawaran di awal atau akhir tampil: Enter atau Spasi = ya, Esc = tidak
    addEventListener('keydown', (e) => { if (!this.tawaran || e.repeat || e.ctrlKey || e.metaKey || e.altKey || this.area.terbuka) return; const t = e.code === 'Escape' ? this.tidak : ['Enter', 'Space'].includes(e.code) ? (document.activeElement === this.tidak ? this.tidak : this.ya) : null; if (t) { e.preventDefault(); e.stopImmediatePropagation(); t.click(); } }, true);
  }
  get langkah() { return LANGKAH[this.i]; }
  sapa() { this.tawarkan('awal', 'Belajar masak dulu?', 'Mulai', () => this.mulai(), 'Lewati', () => this.tutup()); }
  // tawaran di awal dan akhir. Gamenya tetap bisa dimainkan di belakangnya; mulai memasak sendiri = tidak perlu diajari
  tawarkan(jenis, judul, ya, padaYa, tidak, padaTidak) {
    this.aktif = this.nyala = false; this.lepasBungkus(); this.tawaran = jenis; this.lama = 0; this.padam(); this.wadah.className = 'tampil tawaran'; document.body.classList.add('belajar'); document.body.dataset.sorot = ''; this.ke.textContent = ''; this.judul.textContent = judul; this.ya.textContent = ya; this.tidak.textContent = tidak; this.padaYa = padaYa; this.padaTidak = padaTidak;
  }
  // semua petunjuk dimatikan: tidak ada yang berpendar, daftar bahan bebas lagi
  padam() { const { area } = this; area.tutup(); area.hanya = area.saran = null; this.pendar = this.sasaran = null; this.sinariIkon(null); }
  sinariIkon(e) { if (e === this.ikonP) return; this.ikonP?.classList.remove('pendar'); e?.classList.add('pendar'); this.ikonP = e; }
  lepasBungkus() { this.bungkus.tahan = this.bungkus.paksa = false; this.bungkus.hanya = this.bungkus.tunggu = null; this.panah.classList.remove('ada'); }
  mainSendiri() { if (this.tawaran) this.tutup(this.tawaran === 'akhir'); }
  mulai() { this.tawaran = null; this.kosongkan(true); this.k.aturApi(1); this.aktif = true; this.wadah.className = 'tampil'; document.body.classList.add('belajar'); this.tidak.textContent = 'Lewati'; this.padaTidak = () => this.tutup(); this.ganti(0); }
  tutup(selesai = false) { this.aktif = this.nyala = false; this.tawaran = null; this.padam(); this.lepasBungkus(); this.wadah.className = ''; document.body.classList.remove('belajar'); this.padaTutup(selesai); }
  ganti(i) {
    this.i = i; this.n = 0; this.jeda = 0; this.sudah.clear(); this.nasi0 = this.masak.jumlah.nasi; if (i >= LANGKAH.length) { this.tawarkan('akhir', 'Satu kresek jadi!', 'Main bebas', () => this.tutup(true), 'Ulangi', () => this.mulai()); return; }
    this.wadah.classList.remove('beres'); this.ke.textContent = i < MASAK ? `${i + 1}/${MASAK}` : `${i - MASAK + 1}/${BUNGKUS}`; this.bungkus.tahan = i < MASAK; this.bungkus.paksa = i >= MASAK; this.bungkus.hanya = KRESEK[LANGKAH[i].bungkus] ? 'kresek' : null; this.bungkus.tunggu = { kertas: 'timun', porsi: 'timun', timun: 'timun', cabai: 'cabai' }[LANGKAH[i].bungkus] ?? null; // belum boleh melipat sebelum timun dan cabainya
  }
  // dipanggil game: bahan masuk ke wajan, atau wajan dilempar
  catat(apa) { if (!this.aktif || this.jeda) return; const L = this.langkah; if (L.bahan?.includes(apa)) this.sudah.add(apa); else if (L.lempar && apa === 'lempar') this.n++; }
  // bahan yang boleh diambil sekarang; null = bebas
  get perlu() { return this.jeda ? [] : (this.langkah.bahan ?? []).filter((b) => b === 'nasi' || !this.sudah.has(b)); }
  boleh(id) { if (!this.aktif || this.perlu.includes(id)) return true; this.tolak(); return false; }
  // kategori yang disentuh: hanya yang berisi bahan giliran ini, dan hanya kalau tangannya belum memegangnya
  bolehArea(a) { if (!this.aktif) return true; if (this.memegang) { this.pesan(this.k.sentuh ? 'Sentuh wajannya' : 'Klik wajannya'); return false; } if (KATEGORI[a].isi.some((i) => this.perlu.includes(i))) return true; this.tolak(); return false; }
  get memegang() { const H = this.ambil.H.kanan; return !!H.item && this.perlu.includes(H.item.id) && ['letak', 'raih', 'cekal', 'bawa'].includes(H.tahap); }
  tolak() { const L = this.langkah; this.pesan(L.bahan ? `Sekarang giliran ${this.benda.D[this.perlu[0] ?? L.bahan[0]].nama.toLowerCase()} dulu` : `Sekarang: ${this.kata(L).toLowerCase()}`); }
  kata(L) { const s = this.k.sentuh ? 'Sentuh' : 'Klik'; if (KRESEK[L.bungkus]) { const a = langkahKresek(this.bungkus); return a === 'ikat' ? `Cukup? ${s} ${KRESEK.ikat}` : `${s} ${KRESEK[a]}`; } if (!L.bungkus) return L.teks; const a = langkahMeja(this.bungkus, L.bungkus), { teks } = LANGKAH.find((l) => l.bungkus === a); return a === 'kertas' && L.bungkus !== a ? `${s} kertasnya lagi` : ['kertas', 'timun', 'cabai', 'porsi'].includes(a) ? `${s} ${teks}` : teks; }

  maju(dt) {
    if (this.tawaran === 'akhir' && (this.lama += dt) > 12) this.tutup(true); if (!this.aktif) return; const L = this.langkah, { k, ambil, area } = this;
    if (this.jeda) { if ((this.jeda -= dt) <= 0) this.ganti(this.i + 1); if (this.jeda <= 0) return; } let u = 0, teks = L.teks, T;
    if (L.bahan) {
      const id = this.perlu[0];
      if (L.kali) { const c = this.benda.D[L.bahan[0]].butir * ambil.k * 0.94; this.n = Math.floor((this.masak.jumlah.nasi - this.nasi0) / c + 0.02); u = this.n / L.kali; } else u = this.sudah.size / L.bahan.length;
      area.saran = id ?? null; teks = id ? `Pilih ${this.benda.D[id].nama.toLowerCase()}${L.kali && this.n ? ' lagi' : ''}` : '';
      if (area.terbuka && id) T = this.diDaftar(id); else if (this.memegang) { T = this.kotakWajan(); teks = k.sentuh ? 'Sentuh wajan' : 'Klik wajan'; } else { const [x, y] = this.bungkus.layar(this.benda.D[id ?? L.bahan[0]].bidik); T = { x, y, w: 0, h: 0, letak: 'benda', pendar: id && kategoriDari[id] }; }
    } else if (L.aduk) {
      if (k.tekan && !ambil.aktif && Math.hypot(this.alat.kec.x, this.alat.kec.z) > 0.05) this.n += dt; u = this.n / L.aduk; if (L.cara) teks = `${k.sentuh ? 'Geser jari' : 'Tahan klik'}, ${teks.toLowerCase()}`;
      // langkah terakhir selesai kalau nasinya memang sudah oranye merata; batas waktunya supaya tidak pernah macet
      if (L.rata) { if ((this.cekRata = (this.cekRata ?? 0) - dt) <= 0) { this.cekRata = 0.25; this.putih = this.masak.ringkas().putih ?? 0; } u = Math.max(this.n / 14, Math.min(u, (1 - this.putih) / 0.9)); } T = this.kotakWajan();
    } else if (L.bungkus) {
      // selesainya dibaca dari keadaan bungkusannya, bukan dari kejadian, jadi geseran secepat apa pun tidak terlewat
      const B = this.bungkus, no = this.i - MASAK; teks = this.kata(L); u = B.capai > no ? 1 : L.bungkus === 'porsi' ? Math.min(0.99, B.bar) : 0; T = this.petaBungkus(B, u >= 1 || this.jeda ? null : L.bungkus);
    } else if (L.api) { u = k.api === L.api ? 1 : 0; T = this.kotakIkon(document.querySelector(`[data-api="${L.api}"]`), 'api'); }
    else { u = this.n / L.lempar; T = this.kotakIkon(this.lempar, 'lempar'); }
    area.hanya = this.perlu; if (!this.jeda && u >= 0.999) { this.jeda = L.bungkus ? 0.32 : 0.8; this.wadah.classList.add('beres'); this.padaBeres(); } // barisnya jadi hijau sebentar, teksnya tetap
    if (!this.jeda && teks && this.judul.textContent !== teks) this.judul.textContent = teks; this.bar.style.width = `${this.jeda ? 100 : Math.round(jepit(u, 0, 1) * 100)}%`; this.nyala = T.letak === 'wajan' && !this.jeda; document.body.dataset.sorot = T.letak; this.pendar = (!this.jeda && T.pendar) || null; this.sinariIkon(this.jeda ? null : T.ikon ?? null); this.sasaran = T;
  }
  // kertas, karet, kresek, atau bungkusan yang berpendar, atau panah arah menggeser; hilang selama tangannya sedang bergerak sendiri
  petaBungkus(B, apa) {
    if (apa) apa = langkahMeja(B, apa); const boleh = KRESEK[apa] ? (apa === 'kresek' ? B.kr.siap && B.t > 0.35 : B.tahap === 'krIsi' && B.kr.t > 0.5 && !B.kr.gp && !B.kr.antre.length && !B.kr.usai) : apa === 'kertas' ? B.siap : apa === 'porsi' ? B.tahap === 'sendok' && !B.sk && !B.antre : apa === 'karet' ? B.tahap === 'karet' && B.t > 0.3 : apa === 'timun' || apa === 'cabai' ? B.tahap === 'cukup' && B.t > 0.3 : B.bisaLipat && !B.mulaiJari && B.t > 0.5, g = boleh ? B.petunjuk(apa) : null, k = innerHeight < 480 ? 0.78 : 1, e = this.panah; e.classList.toggle('ada', !!g?.panah);
    if (g?.panah) { const [[a, b], [c, d]] = g.panah, w = Math.atan2(d - b, c - a), t = 17 * k, s = `M${a} ${b}L${c} ${d}M${c - t * Math.cos(w - 0.5)} ${d - t * Math.sin(w - 0.5)}L${c} ${d}L${c - t * Math.cos(w + 0.5)} ${d - t * Math.sin(w + 0.5)}`; if (this.s !== s) { this.s = s; e.style.strokeWidth = 5.5 * k; e.children[0].setAttribute('d', s); e.children[0].style.setProperty('--p', Math.hypot(c - a, d - b) + 4 * t); e.children[1].setAttribute('r', 11 * k); e.children[1].setAttribute('cx', a); e.children[1].setAttribute('cy', b); } }
    if (g?.titik) return { x: g.titik[0], y: g.titik[1], w: 0, h: 0, letak: 'meja', pendar: { porsi: 'kertas', isi: 'bungkusan', ikat: 'kantong' }[apa] ?? apa }; return { x: 0, y: 0, w: 0, h: 0, letak: 'tiada' };
  }
  kotakIkon(e, letak) { const r = e.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height, letak, ikon: e }; }
  diDaftar(id) { const r = (this.area.tombol.find((b) => b.dataset.id === id) ?? this.area.e).getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height, letak: 'daftar' }; }
  kotakWajan() { const v = this._v ??= new THREE.Vector3(); let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (let i = 0; i < 20; i++) { const s = i / 16 * 2 * Math.PI, bawah = i >= 16; v.set(bawah ? (i - 17.5) * 0.08 : Math.cos(s) * WAJAN.R, bawah ? 0.01 : WAJAN.D, bawah ? 0.1 : Math.sin(s) * WAJAN.R).applyQuaternion(this.wok.q).add(this.wok.p).project(this.kamera); const x = (v.x + 1) / 2 * innerWidth, y = (1 - v.y) / 2 * innerHeight; a = Math.min(a, x); c = Math.max(c, x); b = Math.min(b, y); d = Math.max(d, y); } a = Math.max(8, a - 10); b = Math.max(8, b - 10); c = Math.min(innerWidth - 8, c + 10); d = Math.min(innerHeight - 8, d + 10); return { x: a, y: b, w: c - a, h: d - b, letak: 'wajan' }; }
}
