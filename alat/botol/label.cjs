// Cetak lembar label botol: node alat/botol/label.cjs <keluaran.png>
const { chromium } = require('playwright'), path = require('path');
(async () => { const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 2048, height: 2046 } }); await p.goto('file://' + path.join(__dirname, 'label.html')); await p.evaluate(() => document.fonts.ready); await p.screenshot({ path: process.argv[2] }); await b.close(); })();
