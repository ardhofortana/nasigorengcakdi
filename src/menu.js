// Menu di balik ikon gear: cara masak, ulang, suara, detail, dan fps. Terbuka saat diklik, tertutup lagi begitu pemain menyentuh yang lain.
// Ikon Settings dari Lucide (lisensi ISC, lihat public/lisensi.txt).
export class Menu {
  constructor(gear, panel) {
    this.gear = gear; this.panel = panel; this.terbuka = false; gear.addEventListener('click', () => { this.atur(!this.terbuka); gear.blur(); });
    // sentuhan di wajan hanya menutup menu, tidak ikut menuang atau mengaduk; tombol lain tetap langsung bekerja
    addEventListener('pointerdown', (e) => { if (!this.terbuka || panel.contains(e.target) || gear.contains(e.target)) return; this.atur(false); if (e.target.id === 'layar') { e.stopPropagation(); e.preventDefault(); } }, true);
    addEventListener('keydown', (e) => { if (this.terbuka && e.code === 'Escape') { e.stopImmediatePropagation(); this.atur(false); } }, true);
  }
  atur(buka) { this.terbuka = buka; this.panel.hidden = !buka; this.gear.setAttribute('aria-expanded', buka); }
}
