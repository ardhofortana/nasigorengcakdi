// Belajar memasak: satu porsi nasi goreng dengan urutan yang benar. Tiap langkah menunggu pemain melakukannya sendiri.
// Kotak kuning menyorot yang harus disentuh, kartunya menjelaskan apa dan kenapa.
import * as THREE from 'three';
import { WAJAN } from './fisika.js';

export const LANGKAH = [
  { bahan: ['minyak'], judul: 'Tuang minyak', isi: 'Minyak dipanaskan dulu supaya telur dan nasi tidak lengket.' },
  { bahan: ['telur'], judul: 'Pecahkan telur', isi: 'Telur masuk paling awal, selagi wajannya masih kosong.' },
  { aduk: 2.2, judul: 'Orak-arik telurnya', isi: 'Aduk sampai telurnya pecah kecil-kecil.' },
  { bahan: ['bumbu'], judul: 'Masukkan bumbu halus', isi: 'Bumbu bawang ditumis sebelum nasi, supaya harumnya keluar.' },
  { aduk: 1.8, judul: 'Tumis sampai harum', isi: 'Ratakan bumbunya dengan telur.' },
  { bahan: ['nasi'], kali: 2, judul: 'Masukkan nasi putih', isi: 'Dua centong untuk satu porsi.' },
  { aduk: 3, judul: 'Urai nasinya', isi: 'Aduk sampai butirnya terpisah satu-satu.' },
  { bahan: ['ayam'], judul: 'Lempar ayam suwir', isi: 'Ayamnya sudah matang, jadi cukup dipanaskan bersama nasi.' },
  { bahan: ['sawi', 'kol', 'tauge'], judul: 'Lempar sayurnya', isi: 'Sayur masuk belakangan supaya tetap renyah.' },
  { bahan: ['sambal'], judul: 'Kucurkan saus sambal', isi: 'Ini yang membuat nasinya oranye. Tahan kalau mau lebih pedas.' },
  { bahan: ['kecap'], judul: 'Tambah kecap manis', isi: 'Sedikit saja, untuk rasa gurih manis.' },
  { api: 2, judul: 'Besarkan apinya', isi: 'Api besar memberi aroma khas nasi goreng kaki lima.' },
  { lempar: 2, judul: 'Lempar wajannya', isi: 'Nasinya kena api dari segala sisi.' },
  { aduk: 3.5, rata: true, judul: 'Aduk sampai warnanya rata', isi: 'Tarik nasi yang masih putih dari pinggir ke tengah.' },
];
const jepit = THREE.MathUtils.clamp, h = (nama, kelas, induk, isi) => { const e = document.createElement(nama); if (kelas) e.className = kelas; if (isi) e.textContent = isi; induk?.append(e); return e; };

export class Belajar {
  constructor(o) {
    Object.assign(this, o, { aktif: false, i: 0, n: 0, jeda: 0, sudah: new Set() });
    const w = this.wadah = h('div', '', document.body); w.id = 'belajar';
    w.insertAdjacentHTML('beforeend', '<svg class="gelap" aria-hidden="true"><path fill-rule="evenodd"/></svg>'); this.gelap = w.querySelector('path'); this.kotak = h('div', 'kotak', w);
    const k = this.kartu = h('div', 'ajaran', w); k.setAttribute('role', 'status'); this.ke = h('small', '', k); this.judul = h('b', '', k); this.isi = h('p', '', k); this.cara = h('p', 'lakukan', k); this.bar = h('i', '', h('div', 'maju', k)); const t = h('div', 'pilihan', k); this.ya = h('button', 'ya', t); this.tidak = h('button', 'tidak', t);
    this.ya.addEventListener('click', () => { const f = this.padaYa; this.ya.blur(); f?.(); }); this.tidak.addEventListener('click', () => { this.tidak.blur(); this.padaTidak?.(); });
    // selama kartu pembuka atau penutup tampil, papan tombol hanya untuk kartunya
    addEventListener('keydown', (e) => { if (!this.kipas.beku || e.code === 'Tab' || e.ctrlKey || e.metaKey || e.altKey) return; e.stopImmediatePropagation(); if (e.repeat) return; const t = e.code === 'Escape' ? this.tidak : ['Enter', 'Space'].includes(e.code) ? (document.activeElement === this.tidak ? this.tidak : this.ya) : null; if (t) { e.preventDefault(); t.click(); } }, true);
  }
  get langkah() { return LANGKAH[this.i]; }
  // kartu pembuka dan penutup, di tengah layar
  sapa() { this.sampul('Belajar masak nasi goreng', 'Satu porsi, dengan urutan yang benar. Ikuti kotak kuningnya.', 'Mulai', () => this.mulai(), 'Lewati', () => this.tutup()); }
  sampul(judul, isi, ya, padaYa, tidak, padaTidak) {
    this.aktif = false; this.kipas.tutup(); this.kipas.beku = true; this.kipas.hanya = null; this.k.lepaskan(); this.wadah.className = 'tampil sampul'; document.body.classList.add('belajar'); this.ke.textContent = ''; this.judul.textContent = judul; this.isi.textContent = isi; this.cara.textContent = ''; this.ya.textContent = ya; this.tidak.textContent = tidak; this.padaYa = padaYa; this.padaTidak = padaTidak;
    this.kartu.style.transform = ''; this.gelap.setAttribute('d', 'M0 0H9999V9999H0Z'); this.kotakLalu = null; this.ya.focus({ preventScroll: true });
  }
  mulai() { this.kipas.beku = false; this.kosongkan(); this.k.aturApi(1); this.aktif = true; this.wadah.className = 'tampil'; document.body.classList.add('belajar'); this.tidak.textContent = 'Lewati'; this.padaTidak = () => this.tutup(); this.ganti(0); }
  tutup(selesai = false) { this.aktif = this.kipas.beku = false; this.kipas.hanya = null; this.wadah.className = ''; document.body.classList.remove('belajar'); this.kipas.tutup(); this.padaTutup(selesai); }
  ganti(i) {
    this.i = i; this.n = 0; this.jeda = 0; this.sudah.clear(); this.nasi0 = this.masak.jumlah.nasi; if (i >= LANGKAH.length) { this.sampul('Nasi gorengmu jadi!', 'Urutannya: minyak, telur, bumbu, nasi, ayam, sayur, saus, kecap, lalu api besar. Sekarang kamu bebas meracik sendiri.', 'Lanjut main', () => this.tutup(true), 'Ulangi belajar', () => this.mulai()); return; }
    const L = this.langkah; this.wadah.classList.remove('beres'); this.ke.textContent = `Langkah ${i + 1} dari ${LANGKAH.length}`; this.judul.textContent = L.judul; this.isi.textContent = L.isi;
  }
  // dipanggil game: bahan masuk ke wajan, atau wajan dilempar
  catat(apa) { if (!this.aktif || this.jeda) return; const L = this.langkah; if (L.bahan?.includes(apa)) this.sudah.add(apa); else if (L.lempar && apa === 'lempar') this.n++; }
  // bahan yang boleh diambil sekarang; null = bebas
  get perlu() { return this.jeda ? [] : (this.langkah.bahan ?? []).filter((b) => b === 'nasi' || !this.sudah.has(b)); }
  boleh(id) { if (!this.aktif || this.perlu.includes(id)) return true; const L = this.langkah; this.pesan(L.bahan ? `Sekarang giliran ${this.benda.D[this.perlu[0] ?? L.bahan[0]].nama.toLowerCase()} dulu` : `Sekarang: ${L.judul.toLowerCase()}`); return false; }

  maju(dt) {
    if (!this.aktif) return; const L = this.langkah, { k, ambil, kipas } = this, sentuh = k.sentuh, H = ambil.H.kanan;
    if (this.jeda) { if ((this.jeda -= dt) <= 0) this.ganti(this.i + 1); if (this.jeda <= 0) return; } let u = 0, kerja = '', T;
    if (L.bahan) {
      const cari = this.perlu, id = cari[0], pegang = H.item && L.bahan.includes(H.item.id) && ['letak', 'raih', 'cekal', 'bawa'].includes(H.tahap);
      if (L.bahan[0] === 'nasi') { const c = this.benda.D.nasi.butir * ambil.k * 0.94; this.n = Math.floor((this.masak.jumlah.nasi - this.nasi0) / c + 0.02); u = this.n / L.kali; } else u = this.sudah.size / L.bahan.length;
      kipas.saran = id ?? null; const nama = id ? this.benda.D[id].nama : '';
      if (kipas.terbuka && id) { T = this.kotakKipas(id); kerja = `Pilih ${nama}`; } else if (pegang) { T = this.kotakWajan(); kerja = `${sentuh ? 'Sentuh' : 'Klik'} wajan untuk ${{ telur: 'memecahnya', jumput: 'melempar', botol: 'menuang' }[H.item.jenis] ?? 'memasukkan'}`; } else { T = this.kotakIkon(this.ikon.bahan, 'bahan'); kerja = `${sentuh ? 'Sentuh' : 'Klik'} ikon bahan${id ? `, pilih ${nama}` : ''}`; }
    } else if (L.aduk) {
      if (k.tekan && !ambil.aktif && Math.hypot(this.alat.kec.x, this.alat.kec.z) > 0.05) this.n += dt; u = this.n / L.aduk;
      // langkah terakhir selesai kalau nasinya memang sudah oranye merata; batas waktunya supaya tidak pernah macet
      if (L.rata) { if ((this.cekRata = (this.cekRata ?? 0) - dt) <= 0) { this.cekRata = 0.25; this.putih = this.masak.ringkas().putih ?? 0; } u = Math.max(this.n / 14, Math.min(u, (1 - this.putih) / 0.9)); } T = this.kotakWajan(); kerja = sentuh ? 'Geser jari di wajan' : 'Tahan klik, lalu gerakkan di wajan';
    } else if (L.api) { u = k.api === L.api ? 1 : 0; T = this.kotakIkon(document.querySelector(`[data-api="${L.api}"]`), 'api'); kerja = sentuh ? 'Sentuh Besar' : 'Klik Besar'; }
    else { u = this.n / L.lempar; T = this.kotakIkon(this.ikon.lempar, 'lempar'); kerja = `${sentuh ? 'Sentuh ikon wajan' : 'Klik ikon wajan atau tekan Spasi'}, dua kali`; }
    kipas.hanya = this.perlu; if (!this.jeda && u >= 0.999) { this.jeda = 0.8; this.wadah.classList.add('beres'); this.judul.textContent = 'Sip!'; kerja = ''; this.padaBeres(); }
    if (!this.jeda) { if (this.cara.textContent !== kerja) this.cara.textContent = kerja; this.bar.style.width = `${Math.round(jepit(u, 0, 1) * 100)}%`; } else this.bar.style.width = '100%';
    document.body.dataset.sorot = T.letak; this.pasang(T);
  }
  kotakIkon(e, letak) { const r = e.getBoundingClientRect(), p = letak === 'api' ? 5 : 9; return { x: r.left - p, y: r.top - p, w: r.width + 2 * p, h: r.height + 2 * p, r: letak === 'api' ? 11 : 22, letak }; }
  kotakKipas(id) { const K = this.kipas, i = K.daftar.findIndex((d) => d.id === id), a = K.derajat(i), rad = a * Math.PI / 180, m = (K.r0 + K.r1) / 2 - 2, w = K.r1 - K.r0 + 44, t = K.step * Math.PI / 180 * m + 12; return { x: K.x - m * Math.cos(rad) - w / 2, y: K.y - m * Math.sin(rad) - t / 2, w, h: t, r: 10, a, letak: 'kipas' }; }
  kotakWajan() { const v = this._v ??= new THREE.Vector3(); let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (let i = 0; i < 20; i++) { const s = i / 16 * 2 * Math.PI, bawah = i >= 16; v.set(bawah ? (i - 17.5) * 0.08 : Math.cos(s) * WAJAN.R, bawah ? 0.01 : WAJAN.D, bawah ? 0.1 : Math.sin(s) * WAJAN.R).applyQuaternion(this.wok.q).add(this.wok.p).project(this.kamera); const x = (v.x + 1) / 2 * innerWidth, y = (1 - v.y) / 2 * innerHeight; a = Math.min(a, x); c = Math.max(c, x); b = Math.min(b, y); d = Math.max(d, y); } a = Math.max(8, a - 10); b = Math.max(8, b - 10); c = Math.min(innerWidth - 8, c + 10); d = Math.min(innerHeight - 8, d + 10); return { x: a, y: b, w: c - a, h: d - b, r: 26, letak: 'wajan' }; }
  pasang(T) {
    const L = this.kotakLalu, W = innerWidth, Hh = innerHeight; if (L && L.letak === T.letak && Math.abs(L.x - T.x) + Math.abs(L.y - T.y) + Math.abs(L.w - T.w) + Math.abs(L.h - T.h) + Math.abs((L.a ?? 0) - (T.a ?? 0)) * 3 < 3 && L.W === W && L.tinggi === this.kartu.offsetHeight) return;
    const pindah = L?.letak !== T.letak, a = (T.a ?? 0) * Math.PI / 180, mx = T.x + T.w / 2, my = T.y + T.h / 2, { r } = T, w = T.w / 2, t = T.h / 2, q = (x, y) => `${(mx + x * Math.cos(a) - y * Math.sin(a)).toFixed(1)} ${(my + x * Math.sin(a) + y * Math.cos(a)).toFixed(1)}`;
    this.gelap.setAttribute('d', `M0 0H${W}V${Hh}H0ZM${q(r - w, -t)}L${q(w - r, -t)}Q${q(w, -t)} ${q(w, r - t)}L${q(w, t - r)}Q${q(w, t)} ${q(w - r, t)}L${q(r - w, t)}Q${q(-w, t)} ${q(-w, t - r)}L${q(-w, r - t)}Q${q(-w, -t)} ${q(r - w, -t)}Z`);
    Object.assign(this.kotak.style, { width: `${T.w}px`, height: `${T.h}px`, borderRadius: `${r}px`, transform: `translate(${T.x}px,${T.y}px) rotate(${T.a ?? 0}deg)` }); if (pindah) { this.kotak.classList.remove('muncul'); void this.kotak.offsetWidth; this.kotak.classList.add('muncul'); }
    // kartunya di sebelah yang disorot, tidak menutupinya
    const cw = this.kartu.offsetWidth, ch = this.kartu.offsetHeight, K = this.kipas; let x, y;
    if (T.letak === 'bahan') { x = T.x + T.w - cw; y = T.y - ch - 14; } else if (T.letak === 'lempar') { x = T.x; y = T.y - ch - 14; } else if (T.letak === 'kipas') { x = K.x - K.r1 - 34 - cw; y = Hh / 2 - ch / 2; } else if (T.letak === 'api') { x = T.x + T.w / 2 - cw / 2; y = T.y > Hh / 2 ? T.y - ch - 14 : T.y + T.h + 14; } else { x = W * 0.61; y = Hh * 0.43 - ch / 2; } // wajan ikut bergeser saat kepala menoleh, kartunya diam supaya enak dibaca
    x = jepit(x, 14, W - cw - 14); y = jepit(y, 12, Hh - ch - 12); this.kartu.style.transform = `translate(${x.toFixed(0)}px,${y.toFixed(0)}px)`; this.kotakLalu = { ...T, W, tinggi: ch };
  }
}
