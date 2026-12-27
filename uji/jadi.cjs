// Uji hasil build dengan mouse dan papan tombol sungguhan: node uji/jadi.cjs <folder> <port>
const { chromium } = require('playwright');
(async () => { const [, , dir, port] = process.argv, b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), p = await b.newPage({ viewport: { width: 640, height: 360 } }), err = [], minta = [];
  p.on('pageerror', (e) => err.push(e.message)); p.on('console', (m) => m.type() === 'error' && err.push(m.text().slice(0, 300))); p.on('requestfailed', (r) => err.push('gagal ' + r.url())); p.on('request', (r) => minta.push(r.url()));
  const cek = (n, ok, d) => console.log(ok ? 'OK  ' : 'GAGAL', n, JSON.stringify(d ?? '')); await p.goto(`http://localhost:${port}/`); await p.waitForSelector('body.siap', { timeout: 45000 }); await p.waitForTimeout(3000);
  const foto = (n) => p.screenshot({ path: `${dir}/${n}.png` }); await foto('1'); await p.mouse.move(330, 220); await p.mouse.down(); for (let i = 0; i < 12; i++) await p.mouse.move(320 + Math.sin(i) * 60, 215 + Math.cos(i) * 20); await p.waitForTimeout(1500); await foto('2'); await p.mouse.up();
  await p.keyboard.press('3'); cek('tombol 3 = api besar', (await p.getAttribute('[data-api="2"]', 'aria-pressed')) === 'true'); await p.keyboard.press('Space'); await p.waitForTimeout(1500); await foto('3');
  cek('fps terbaca', /^\d+$/.test(await p.textContent('#fps')), await p.textContent('#fps')); await p.click('#detail'); await p.waitForSelector('body.siap', { timeout: 45000 }); cek('ganti detail', /ringan/.test(await p.textContent('#detail')));
  cek('tanpa galat', !err.length, err); cek('host luar hanya font', minta.every((u) => /localhost|fonts\.(googleapis|gstatic)|^blob|^data/.test(u))); await b.close(); })();
