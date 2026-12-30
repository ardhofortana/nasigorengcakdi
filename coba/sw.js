// Service worker: membuat game bisa dibuka tanpa internet. Diisi oleh alat/luring.js saat build.
// Selama ada internet semuanya tetap diambil dari server, jadi versi baru langsung muncul saat dimuat ulang.
// Simpanannya baru dipakai kalau internet mati, atau servernya tidak menjawab dalam beberapa detik saat halaman dibuka.
const VERSI = "0dc447aa4dfa", SALURAN = "coba", BERKAS = ["assets/api/asap.json","assets/api/asap.webp","assets/api/asap_gerak.webp","assets/api/asap_kecil.webp","assets/api/kepul.json","assets/api/kepul.webp","assets/api/kepul_gerak.webp","assets/api/kepul_kecil.webp","assets/api/lidah.json","assets/api/lidah.webp","assets/api/lidah_gerak.webp","assets/api/lidah_kecil.webp","assets/api/sambar.json","assets/api/sambar.webp","assets/api/sambar_gerak.webp","assets/api/sambar_kecil.webp","assets/barlow-condensed-600-DepVgxBB.woff2","assets/barlow-condensed-700-v1xN8_Wq.woff2","assets/cahaya.json","assets/gagang.jpg","assets/index-Cyj19XhA.js","assets/index-DYg4ND42.css","assets/jalan.webp","assets/jalan_kecil.webp","assets/kayu_kasar.jpg","assets/kayu_kuning.jpg","assets/kayu_normal.jpg","assets/kulit_kanan_normal_1024.webp","assets/kulit_kanan_normal_2048.webp","assets/kulit_kanan_orm_1024.webp","assets/kulit_kanan_warna_1024.webp","assets/kulit_kanan_warna_2048.webp","assets/kulit_kiri_normal_1024.webp","assets/kulit_kiri_normal_2048.webp","assets/kulit_kiri_orm_1024.webp","assets/kulit_kiri_warna_1024.webp","assets/kulit_kiri_warna_2048.webp","assets/label.webp","assets/label_kertas.webp","assets/nasi.json","assets/orang/hijab.bin","assets/orang/hijab.json","assets/orang/kaus.bin","assets/orang/kaus.json","assets/suara/adu1.mp3","assets/suara/adu2.mp3","assets/suara/adu3.mp3","assets/suara/adu4.mp3","assets/suara/adu5.mp3","assets/suara/adu6.mp3","assets/suara/botol_ambil.mp3","assets/suara/botol_taruh.mp3","assets/suara/desis.mp3","assets/suara/desis_basah.mp3","assets/suara/iris.mp3","assets/suara/jalan.mp3","assets/suara/karet.mp3","assets/suara/keran.mp3","assets/suara/kerisik.mp3","assets/suara/kertas_ambil.mp3","assets/suara/kertas_lipat.mp3","assets/suara/ketuk1.mp3","assets/suara/ketuk2.mp3","assets/suara/ketuk3.mp3","assets/suara/ketuk4.mp3","assets/suara/ketuk5.mp3","assets/suara/kompor.mp3","assets/suara/kresek_ambil.mp3","assets/suara/kresek_ikat.mp3","assets/suara/kresek_isi.mp3","assets/suara/kucur.mp3","assets/suara/lempar.mp3","assets/suara/letup.mp3","assets/suara/motor.mp3","assets/suara/nasi.mp3","assets/suara/sambar.mp3","assets/suara/siram.mp3","assets/suara/telur_buka.mp3","assets/suara/telur_ketuk.mp3","assets/tangan_kanan.json","assets/tangan_kiri.json","assets/teks-Ddyg1fmP.js","assets/ukur-BviUSXEA.js","index.html","lisensi.txt"];
const AWALAN = `nasgor-${SALURAN}-`, NAMA = AWALAN + VERSI, TUNGGU = 4000, AKAR = new URL('./', self.location.href).href;
const luring = new Set(); // halaman yang dibuka dari simpanan: semua berkasnya juga dari situ, supaya versinya tidak tercampur

self.addEventListener('install', (e) => e.waitUntil((async () => {
  const c = await caches.open(NAMA), antre = ['./', ...BERKAS.filter((f) => f !== 'index.html')]; // empat sekaligus, supaya tidak berebut dengan game yang sedang dimainkan
  await Promise.all(Array.from({ length: 4 }, async () => { while (antre.length) { const f = antre.shift(), r = await fetch(new Request(f, { cache: 'no-cache' })); if (!r.ok) throw new Error(`${f} ${r.status}`); await c.put(new URL(f, AKAR).href, r); } }));
  await self.skipWaiting();
})()));
self.addEventListener('activate', (e) => e.waitUntil((async () => { for (const n of await caches.keys()) if (n.startsWith(AWALAN) && n !== NAMA) await caches.delete(n); await self.clients.claim(); })()));

const dariSimpanan = async (url) => (await caches.open(NAMA)).match(url, { ignoreSearch: true });
// halamannya selalu ditanyakan ke server, tidak memakai cache 10 menit dari GitHub Pages, jadi versi baru tidak pernah tertahan
async function halaman(e) {
  let jam; try { return await Promise.race([fetch(e.request.url, { cache: 'no-cache', credentials: 'same-origin', redirect: 'manual' }), new Promise((_, x) => { jam = setTimeout(() => x(new Error('lama')), TUNGGU); })]); } catch (g) { const r = await dariSimpanan(AKAR); if (!r) throw g; luring.add(e.resultingClientId); return r; } finally { clearTimeout(jam); }
}
async function berkas(e) { if (luring.has(e.clientId)) { const r = await dariSimpanan(e.request.url); if (r) return r; } try { return await fetch(e.request); } catch (g) { const r = await dariSimpanan(e.request.url); if (r) return r; throw g; } }
self.addEventListener('fetch', (e) => {
  const { request: q } = e; if (q.method !== 'GET' || !q.url.startsWith(AKAR)) return; const sisa = q.url.slice(AKAR.length);
  if (SALURAN !== 'coba' && sisa.startsWith('coba/')) return; // link percobaan mengurus dirinya sendiri
  e.respondWith(q.mode === 'navigate' ? halaman(e) : berkas(e));
});
