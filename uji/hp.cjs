// Uji sentuh di ukuran HP: node uji/hp.cjs <folder>
const { chromium } = require('playwright');
(async () => { const dir = process.argv[2], b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const c = await b.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 }), p = await c.newPage(); p.on('pageerror', (e) => console.log('ERR', e.message));
  await p.goto('http://localhost:5199/#uji-ringan'); await p.waitForFunction(() => document.title === 'siap', null, { timeout: 60000 });
  const cek = (n, ok, d) => console.log(ok ? 'OK  ' : 'GAGAL', n, JSON.stringify(d ?? ''));
  const s = await c.newCDPSession(p), sentuh = (type, x, y) => s.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
  const a = await p.evaluate(() => { game.isiSiap(); game.maju(0.3); return [game.k.bidik.x, game.k.tekan]; });
  await sentuh('touchStart', 600, 200); for (let i = 1; i <= 6; i++) await sentuh('touchMove', 600 - i * 10, 200 + i * 4);
  const d = await p.evaluate(() => { game.maju(0.5); return [game.k.bidik.x, game.k.tekan, game.nasi.f.kontakSutil]; }); cek('geser jari menggerakkan sutil dan menekan', d[0] < a[0] - 0.05 && d[1] && !a[1], { a, d });
  await p.evaluate(() => { document.body.classList.toggle('sentuh', game.k.sentuh); game.gambar(); }); await p.screenshot({ path: `${dir}/aduk.png` });
  await sentuh('touchEnd'); cek('angkat jari melepas sutil', !(await p.evaluate(() => game.k.tekan)));
  await p.tap('#lempar'); const y = await p.evaluate(() => { game.maju(0.43); let m = -9; const f = game.nasi.f; for (let i = 0; i < f.n; i++) m = Math.max(m, f.x[i * 3 + 1]); game.gambar(); return m; }); cek('tombol Lempar menerbangkan nasi', y > 0.15, y); await p.screenshot({ path: `${dir}/lempar.png` });
  await p.tap('[data-api="2"]'); cek('tombol api', (await p.evaluate(() => game.k.api)) === 2);
  await p.setViewportSize({ width: 390, height: 844 }); cek('layar tegak meminta putar HP', await p.isVisible('#putar')); await b.close(); })();
