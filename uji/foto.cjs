// node uji/foto.cjs <url> <file.png> [lebar] [tinggi]
const { chromium } = require('playwright');
(async () => { const [, , url, out, w = 1400, h = 900] = process.argv; const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: +w, height: +h } }); p.on('console', (m) => ['error', 'warning'].includes(m.type()) && console.log(m.type(), m.text().slice(0, 600))); p.on('pageerror', (e) => console.log('ERR', e.message, (e.stack || '').split('\n')[1]));
  await p.goto(url); await p.waitForFunction(() => document.title === 'siap', null, { timeout: 70000 }).catch(() => console.log('TIMEOUT')); await p.screenshot({ path: out }); await b.close(); })();
