// Hidup matinya game di perangkat: dijeda saat pemain pindah aplikasi, dan pulih sendiri kalau grafisnya dimatikan perangkat.

// iOS dan Android menyembunyikan halaman saat aplikasinya ditinggalkan; di browser sama saat pindah tab
export function pantauJeda({ jeda, lanjut }) { document.addEventListener('visibilitychange', () => (document.hidden ? jeda() : lanjut())); if (document.hidden) jeda(); }

// Kalau memorinya sesak, perangkat boleh mematikan grafis kapan saja. Biasanya dinyalakan lagi dan game lanjut dari tempat yang sama.
// Kalau tidak kunjung menyala, halamannya dimuat ulang, paling sering sekali semenit supaya tidak berputar terus.
export function jagaGrafis(kanvas, { mati, hidup, tunggu = 6000, muatUlang = () => location.reload() }) {
  let jam = null; const KUNCI = 'nasgor-muat-ulang', cek = () => { jam = null; if (document.hidden) return mulai(); let lalu = 0; try { lalu = +sessionStorage.getItem(KUNCI) || 0; } catch { /* dilarang browser */ } if (Date.now() - lalu < 60000) return; try { sessionStorage.setItem(KUNCI, Date.now()); } catch { return; } muatUlang(); }, mulai = () => { clearTimeout(jam); jam = setTimeout(cek, tunggu); };
  kanvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); mati(); mulai(); }); kanvas.addEventListener('webglcontextrestored', () => { clearTimeout(jam); jam = null; hidup(); });
}
