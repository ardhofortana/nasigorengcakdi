// Untuk mesin yang lambat, misalnya di GitHub: semua batas waktu tunggu dikali LAMBAT. Yang diperiksa tetap sama, hanya sabarnya yang ditambah.
// Dipasang oleh uji/semua.sh lewat NODE_OPTIONS=--require; tanpa LAMBAT tidak berbuat apa-apa.
const K = +process.env.LAMBAT || 1;
if (K > 1 && /uji[\\/][^\\/]+\.cjs$/.test(process.argv[1] ?? '')) {
  const { chromium } = require('playwright'), buka = chromium.launch.bind(chromium);
  const halaman = (p) => { p.setDefaultTimeout(30000 * K); for (const n of ['waitForFunction', 'waitForSelector', 'goto', 'reload', 'getAttribute']) { const f = p[n].bind(p); p[n] = (...a) => { const o = a.at(-1); if (o && typeof o === 'object' && o.timeout) a[a.length - 1] = { ...o, timeout: o.timeout * K }; return f(...a); }; } const t = p.waitForTimeout.bind(p); p.waitForTimeout = (ms) => t(ms >= 500 ? ms * K : ms); return p; };
  const lapis = (x) => { const f = x.newPage.bind(x); x.newPage = async (...a) => halaman(await f(...a)); return x; };
  chromium.launch = async (...a) => { const b = lapis(await buka(...a)), c = b.newContext.bind(b); b.newContext = async (...a) => lapis(await c(...a)); return b; };
}
