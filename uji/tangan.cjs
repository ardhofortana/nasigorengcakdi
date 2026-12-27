// Pastikan tangan tidak pernah terpelintir di semua posisi aduk dan saat melempar: node uji/tangan.cjs
const { chromium } = require('playwright');
(async () => { const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), p = await b.newPage({ viewport: { width: 640, height: 360 } }); await p.goto('http://localhost:5199/#uji-ringan'); await p.waitForFunction(() => document.title === 'siap', null, { timeout: 45000 });
  const h = await p.evaluate(() => { const { THREE, kanan, kiri, k } = game, V = THREE.Vector3, o = { kanan: [9, 0, 0], kiri: [9, 0, 0] }, lalu = {}; game.isiSiap(); k.perbarui = () => {}; k.tekan = true;
    const catat = () => { for (const [n, l] of [['kanan', kanan], ['kiri', kiri]]) { const y = new V(0, 1, 0).applyQuaternion(l.kulit.quaternion), r = o[n]; r[0] = Math.min(r[0], y.y); r[1] = Math.max(r[1], l.tekuk * 57.3); if (lalu[n]) r[2] = Math.max(r[2], y.angleTo(lalu[n]) * 57.3); lalu[n] = y; } };
    for (let ring = 0; ring <= 4; ring++) game.maju(1.4, (t) => { const a = t / 1.4 * 6.283, r = 0.045 * ring; k.bidik.set(Math.cos(a) * r, Math.sin(a) * r); if (t > 0.12) catat(); });
    for (const api of [0, 2]) { k.aturApi(api); k.tekan = false; game.maju(0.4); k.padaLempar(); game.maju(1.6, catat); } return o; });
  for (const [n, [atas, tekuk, lompat]] of Object.entries(h)) console.log(atas > 0.1 && tekuk < 75 && lompat < 15 ? 'OK  ' : 'GAGAL', n, 'punggung tangan menghadap atas (min)', atas.toFixed(2), '| tekukan maks', tekuk.toFixed(0), '| putaran per frame maks', lompat.toFixed(1)); await b.close(); })();
