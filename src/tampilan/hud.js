// Indikator Kematangan dan Rasa di kiri atas, menurut desain HUD-Masak: tiga ruas dengan penanda yang bergeser, dan lima ruas yang terisi.
// Ikon Soup dan Star dari Lucide (lisensi ISC, lihat public/lisensi.txt).
import { TINGKAT_MATANG, TINGKAT_RASA } from '../inti/rasa.js';

const ABU = '#cfc3aa', WARNA_MATANG = ['#FFDA55', '#57E58A', '#FF685C'], WARNA_RASA = [ABU, '#FF685C', '#FF9E49', '#FFDA55', '#A2E761', '#57E58A'];
const IKON = {
  matang: '<path d="M12 21a9 9 0 0 0 9-9H3a9 9 0 0 0 9 9Z"/><path d="M7 21h10"/><path d="M19.5 12 22 6"/><path d="M16.25 3c.27.1.8.53.75 1.36-.06.83-.93 1.2-1 2.02-.05.78.34 1.24.73 1.62"/><path d="M11.25 3c.27.1.8.53.74 1.36-.05.83-.93 1.2-.98 2.02-.06.78.33 1.24.72 1.62"/><path d="M6.25 3c.27.1.8.53.75 1.36-.06.83-.93 1.2-1 2.02-.05.78.34 1.24.74 1.62"/>',
  rasa: '<polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>',
};

export class Hud {
  constructor(masak) {
    this.masak = masak; this.jeda = 0; const e = this.e = document.createElement('div'); e.id = 'hud'; e.setAttribute('role', 'group'); e.setAttribute('aria-label', 'Kualitas masakan');
    const baris = (id, nama, n, tambahan = '') => `<div class="h"><svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${IKON[id]}</svg><b>${nama}</b><em role="status"></em><div class="ruas">${'<i></i>'.repeat(n)}${tambahan}</div></div>`;
    e.innerHTML = baris('matang', 'Kematangan', 3, '<u></u>') + baris('rasa', 'Rasa', 5); document.body.append(e);
    const [m, r] = e.children; this.m = { kata: m.querySelector('em'), ruas: [...m.querySelectorAll('i')], penanda: m.querySelector('u') }; this.r = { kata: r.querySelector('em'), ruas: [...r.querySelectorAll('i')] }; this.tulis();
  }
  maju(dt) { if ((this.jeda -= dt) <= 0) { this.jeda = 0.12; this.tulis(); } }
  // selama belum ada nasi keduanya abu-abu: belum ada yang bisa dinilai
  tulis() {
    const ada = this.masak.pokok > 0, q = this.masak.nilai, m = ada ? q.matang : -1, r = ada ? q.rasa : 0; this.m.penanda.style.left = `${(q.penanda * 100).toFixed(1)}%`;
    if (m !== this.mLalu) { this.mLalu = m; this.m.kata.textContent = ada ? TINGKAT_MATANG[m] : 'Belum ada nasi'; this.m.kata.style.color = ada ? WARNA_MATANG[m] : ABU; this.m.ruas.forEach((e, i) => { e.style.background = i === m ? WARNA_MATANG[m] : ''; }); this.m.penanda.hidden = !ada; }
    if (r !== this.rLalu) { this.rLalu = r; this.r.kata.textContent = TINGKAT_RASA[r]; this.r.kata.style.color = WARNA_RASA[r]; this.r.ruas.forEach((e, i) => { e.style.background = i < r ? WARNA_RASA[r] : ''; }); }
  }
}
