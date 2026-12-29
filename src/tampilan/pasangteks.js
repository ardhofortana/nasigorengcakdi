// Mengisi kalimat di index.html dari berkas bahasa: data-teks = isinya, data-nama = nama untuk pembaca layar (dan judul kecil di tombol).
import { t } from '../data/teks.js';
export function pasangTeks(akar = document) {
  for (const e of akar.querySelectorAll('[data-teks]')) e.innerHTML = t(e.dataset.teks); // boleh berisi <kbd>; sumbernya hanya berkas bahasa kita sendiri
  for (const e of akar.querySelectorAll('[data-nama]')) { const s = t(e.dataset.nama); e.setAttribute('aria-label', s); if (e.tagName === 'BUTTON') e.title = s; }
}
