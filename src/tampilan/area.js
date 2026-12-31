// Memilih bahan dengan menyentuh rombongnya langsung. Bahan dibagi empat kategori menurut letaknya; menyentuh salah satunya
// membuka daftar nama tepat di sebelah benda itu, di sisi yang tidak menutupi wajan, indikator, dan ikon.
import * as THREE from 'three';
import { KATEGORI, kategoriDari } from '../data/bahan.js';
import { t } from '../data/teks.js';

const URUT = Object.keys(KATEGORI), SELA = 10, TEPI = 6, jepit = THREE.MathUtils.clamp, tindih = (a, b) => Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0])) * Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1]));

export class Area {
  // `cari(x, y)` = kategori di titik layar itu, `wajan()` = kotak wajan di layar
  constructor({ benda, kamera, cari, wajan, padaPilih, padaBuka = () => {} }) {
    Object.assign(this, { benda, kamera, wajan, padaPilih, padaBuka, terbuka: null, saran: null, pegang: null, hanya: null, padaTolak: () => {}, sorot: -1, waktu: 0 }); this._v = new THREE.Vector3();
    const e = this.e = document.createElement('div'); e.id = 'daftar'; e.setAttribute('role', 'menu'); e.hidden = true; document.body.append(e);
    e.addEventListener('click', (v) => { const b = v.target.closest('button'); if (b && performance.now() - this.waktu > 170) this.pilih(b.dataset.id); }); e.addEventListener('contextmenu', (v) => v.preventDefault()); // sentuhan yang membuka daftar tidak boleh sekaligus memilih
    // menyentuh di luar daftar menutupnya. Sentuhan di wajan hanya menutup, tidak ikut menuang; kategori lain langsung berganti
    addEventListener('pointerdown', (v) => { if (!this.terbuka || e.contains(v.target) || v.target.closest?.('#belajar')) return; const kini = this.terbuka, layar = v.target.id === 'layar', a = layar ? cari(v.clientX, v.clientY) : null; this.tutup(); if (layar && (!KATEGORI[a] || a === kini)) { v.stopPropagation(); v.preventDefault(); } }, true);
    // B = buka kategori, panah kiri kanan = kategori lain, panah atas bawah = pilihan, Enter = ambil
    addEventListener('keydown', (v) => {
      if (v.ctrlKey || v.metaKey || v.altKey) return; if (v.code === 'KeyB' && !v.repeat && !document.body.classList.contains('membungkus')) { if (this.terbuka) this.tutup(); else { this.buka(kategoriDari[this.saran] ?? 'botol'); this.tandai(0); } return; } if (!this.terbuka) return;
      const n = this.tombol.length, y = { ArrowDown: 1, ArrowUp: -1 }[v.code], x = { ArrowRight: 1, ArrowLeft: -1 }[v.code]; if (y) this.tandai(this.sorot < 0 ? (y > 0 ? 0 : n - 1) : (this.sorot + y + n) % n); else if (x) { this.buka(URUT[(URUT.indexOf(this.terbuka) + x + URUT.length) % URUT.length]); this.tandai(0); } else if (v.code === 'Escape') this.tutup(); else if ((v.code === 'Enter' || v.code === 'Space') && this.sorot >= 0) this.pilih(this.tombol[this.sorot].dataset.id); else return; v.preventDefault(); v.stopImmediatePropagation();
    }, true); addEventListener('resize', () => this.tutup());
  }
  // kotak sebuah kategori di layar: [kiri, atas, kanan, bawah]
  kotak(a) { const o = [1e9, 1e9, -1e9, -1e9], v = this._v; for (const i of KATEGORI[a]) { const { min, max } = this.benda.D[i].kotak; for (let k = 0; k < 8; k++) { v.set(k & 1 ? max.x : min.x, k & 2 ? max.y : min.y, k & 4 ? max.z : min.z).project(this.kamera); const x = (v.x + 1) / 2 * innerWidth, y = (1 - v.y) / 2 * innerHeight; o[0] = Math.min(o[0], x); o[1] = Math.min(o[1], y); o[2] = Math.max(o[2], x); o[3] = Math.max(o[3], y); } } return o; }
  // jari yang meleset sedikit tetap masuk ke kategori terdekat
  dekat(x, y, jauh = 14) { let id = null; for (const a of URUT) { const K = this.kotak(a), j = Math.hypot(Math.max(K[0] - x, 0, x - K[2]), Math.max(K[1] - y, 0, y - K[3])); if (j < jauh) { jauh = j; id = a; } } return id; }

  buka(a) {
    this.terbuka = a; this.sorot = -1; this.waktu = performance.now(); const { e, benda } = this, isi = KATEGORI[a], muat = Math.floor((innerHeight - 2 * TEPI + 2) / 40), baris = isi.length > Math.min(7, muat) ? Math.ceil(isi.length / 2) : isi.length;
    e.setAttribute('aria-label', t(`kategori.${a}`)); e.style.gridTemplateRows = `repeat(${baris},38px)`; this.tombol = isi.map((id, i) => { const b = document.createElement('button'); b.type = 'button'; b.setAttribute('role', 'menuitem'); b.dataset.id = id; b.textContent = id === this.pegang ? t('ambil.taruh') : benda.D[id].nama; b.tabIndex = -1; b.style.animationDelay = `${(baris - 1 - i % baris) * 14}ms`; b.classList.toggle('saran', id === this.saran); return b; }); e.replaceChildren(...this.tombol); e.hidden = false; document.body.classList.add('memilih'); this.tempatkan(a); this.padaBuka(a);
  }
  // coba keempat sisinya, lalu pakai yang paling sedikit menutupi benda itu sendiri, wajan, ikon, dan kategori lain
  tempatkan(a) {
    const K = this.kotak(a), w = this.e.offsetWidth, h = this.e.offsetHeight, W = innerWidth, H = innerHeight, tx = (K[0] + K[2]) / 2 - w / 2, ty = (K[1] + K[3]) / 2 - h / 2, jaga = [[this.wajan(), 3]]; for (const [s, b] of [['#lempar', 3], ['.api', 3], ['#hud', 2], ['#gear', 3], ['#belajar .lewati', 3]]) { const r = document.querySelector(s)?.getBoundingClientRect(); if (r?.width) jaga.push([[r.left, r.top, r.right, r.bottom], b]); } let baik = null; const G = this.pojok(); // tepat di bawah tombol di pojok kanan atas, bukan menyentuhnya
    for (const [x0, y0, b] of [[K[2] + SELA, ty, 0], [K[2] + SELA, K[3] - h, 1], [K[0] - SELA - w, ty, 5], [K[0] - SELA - w, K[3] - h, 5], [tx, K[1] - SELA - h, 1], [tx, K[3] + SELA, 1]]) {
      const x = jepit(x0, TEPI, W - w - TEPI); let y = jepit(y0, TEPI, H - h - TEPI); if (G && x + w > G.left - 6 && y < G.bottom + 6 && y + h < H - (G.bottom + 6 - y)) y = G.bottom + 6; y = this.naik(x, y, w, h); const R = [x, y, x + w, y + h]; let n = b * 400 + 2.5 * tindih(R, K) + Math.hypot(x - x0, y - y0) * 8; for (const [j, q] of jaga) n += q * tindih(R, j); for (const l of URUT) if (l !== a) n += 0.35 * tindih(R, this.kotak(l)); if (!baik || n < baik.n) baik = { n, x, y };
    }
    this.letak = { x: baik.x, y: baik.y, w, h, cx: (K[0] + K[2]) / 2, cy: (K[1] + K[3]) / 2 }; this.pasang();
  }
  // tombol yang sedang tampil di pojok kanan atas: ikon gear, atau Lewati selama belajar
  pojok() { for (const s of ['#gear', '#belajar .lewati']) { const r = document.querySelector(s)?.getBoundingClientRect(); if (r?.width) return r; } return null; }
  // di layar pendek, daftar yang menyentuh ikon api dari atas digeser naik sedikit, asal masih muat
  naik(x, y, w, h) { const r = document.querySelector('.api')?.getBoundingClientRect(); return r?.width && x < r.right && x + w > r.left && y < r.top && y + h > r.top - 4 && r.top - 4 - h >= TEPI ? r.top - 4 - h : y; }
  // selama badan masih menoleh, daftarnya ikut bendanya; begitu berhenti, tempatnya dipilih lagi
  maju(tenang) { if (!this.terbuka) return; if (!tenang) this.geser = true; else if (this.geser) { this.geser = false; this.tempatkan(this.terbuka); } this.pasang(); }
  pasang() {
    const K = this.kotak(this.terbuka), L = this.letak, G = this.pojok(); let y = jepit(L.y + (K[1] + K[3]) / 2 - L.cy, TEPI, innerHeight - L.h - TEPI); const x = jepit(L.x + (K[0] + K[2]) / 2 - L.cx, TEPI, innerWidth - L.w - TEPI);
    if (G && x + L.w > G.left - 6 && y < G.bottom + 6) y = Math.min(G.bottom + 6, innerHeight - L.h - TEPI); y = this.naik(x, y, L.w, L.h); this.e.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`;
  }
  tandai(i) { this.sorot = i; this.tombol.forEach((b, j) => b.classList.toggle('kena', j === i)); }
  tutup() { if (!this.terbuka) return; this.terbuka = null; this.e.hidden = true; document.body.classList.remove('memilih'); }
  pilih(id) { if (this.hanya && !this.hanya.includes(id)) { this.padaTolak(id); return; } this.tutup(); this.padaPilih(id); }
}
