// Service worker: membuat game bisa dibuka tanpa internet. Diisi oleh alat/luring.js saat build.
// Selama ada internet semuanya tetap diambil dari server, jadi versi baru langsung muncul saat dimuat ulang.
// Simpanannya baru dipakai kalau internet mati, atau servernya tidak menjawab dalam beberapa detik saat halaman dibuka.
const VERSI = '__VERSI__', SALURAN = '__SALURAN__', BERKAS = '__BERKAS__';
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
