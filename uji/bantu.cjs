// Pembantu uji: menoleh seperti pemain sungguhan sebelum menyentuh sesuatu yang belum terlihat.
//   const T = require('./bantu.cjs')(p, hp, cdp); await T.layar('nasi') = letak nasi di layar (piksel), badannya sudah menoleh ke situ
//   Tujuan: id bahan, 'wajan', 'kertas', 'kresek', atau titik dunia [x, y, z]. Mouse dibawa ke tepi layar, jari menggeser layar; tidak ada yang disetel langsung.
module.exports = (p, hp, cdp) => {
  const letak = (t) => p.evaluate((t) => { const G = game, P = t === 'kresek' && G.bungkus.kr.titik(t), V = G.THREE.Vector3, v = Array.isArray(t) ? new V(...t) : t === 'wajan' || !t ? new V(0, 0.03, 0.02) : t === 'kertas' ? new V(0.46, 0, 0.14) : P ? new V() : G.benda.D[t].bidik.clone(); G.kamera.updateMatrixWorld(); v.project(G.kamera); const x = P ? P[0] : (v.x + 1) / 2 * innerWidth, y = P ? P[1] : (1 - v.y) / 2 * innerHeight, e = document.elementFromPoint(x, y); return { x, y, tombol: !!e?.closest('button, #menu'), w: innerWidth, h: innerHeight, s: G.pandangan.s, a: G.pandangan.a }; }, t);
  // game.maju dipakai supaya hasilnya tidak bergantung kecepatan mesin; berhenti begitu badannya tenang
  const tenang = () => p.evaluate(() => { for (let i = 0; i < 40; i++) { game.maju(0.05); if (i > 5 && game.badan.tenang) break; } game.tanda(0.1); });
  const seret = async (x0, y0, x1, y1) => { const kirim = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] }); await kirim('touchStart', x0, y0); for (let i = 1; i <= 5; i++) { await kirim('touchMove', x0 + (x1 - x0) * i / 5, y0 + (y1 - y0) * i / 5); await p.evaluate(() => game.maju(0.034)); } await kirim('touchEnd'); };
  const ada = (q, tepi = 0.985) => !q.tombol && q.x > q.w * (1 - tepi) && q.x < q.w * tepi && q.y > q.h * 0.012 && q.y < q.h * tepi;
  const rak = async () => { const { w, h, s } = await letak(); if (s) return; if (hp) await seret(w * 0.94, h * 0.72, w * 0.44, h * 0.72); else await p.mouse.move(w * 0.99, h * 0.5); await tenang(); };
  // mengangkat kepala: kursor ke tepi atas, atau jari menggeser layar ke bawah
  const angkat = async () => { const { w, h, a } = await letak(); if (a) return; if (hp) await seret(w * 0.93, h * 0.3, w * 0.93, h * 0.8); else await p.mouse.move(w * 0.3, h * 0.02); await tenang(); };
  const masak = async () => { const { w, h, s, a } = await letak(); if (!s && !a) return; if (hp) { if (s) await seret(w * 0.45, h * 0.66, w * 0.95, h * 0.66); if (a) await seret(w * 0.9, h * 0.6, w * 0.9, h * 0.08); } else await p.mouse.move(w * 0.02, h * 0.5); await tenang(); };
  const layar = async (t = 'wajan') => { let q; // tunggu badannya diam (misalnya setelah mengambil botol), lalu menoleh kalau belum terlihat
    for (let i = 0; i < 4; i++) { if (!(await p.evaluate(() => game.badan.tenang))) await tenang(); if (t === 'wajan') await masak(); q = await letak(t); if (ada(q)) return [q.x, q.y]; if (t === 'wajan') await tenang(); else await (!q.s ? rak() : t === 'kresek' && !q.a ? angkat() : masak()); }
    throw Error(`${t} tidak terlihat walau sudah menoleh: ${JSON.stringify(q)} ${await p.evaluate(() => { const { k, ambil, area, badan, bungkus, belajar, pembeli } = game; return JSON.stringify({ tekan: k.tekan, kunci: k.kunci, ndc: k.ndc.toArray().map((x) => +x.toFixed(2)), diWajan: k.diWajan, tangan: ambil.H.kanan.tahap, kiri: ambil.H.kiri.tahap, daftar: area.terbuka, tenang: badan.tenang, bungkus: bungkus.tahap, belajar: !!belajar.aktif, pembeli: pembeli.tahap }); })}`); };
  return { layar, letak, rak, angkat, masak, tenang, seret };
};
