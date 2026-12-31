import * as THREE from 'three';
import { muatTekstur, ukuran } from './tampilan/bahan.js';
import { WAJAN, BILAH, RASA } from './inti/fisika.js';
import { buatWajan, buatKompor, buatSutil, DASAR } from './tampilan/wajan.js';
import { buatRombong, buatLampu } from './tampilan/rombong.js';
import { muatJalan, buatJalan } from './tampilan/jalan.js';
import { Pandangan, pakaiLensa } from './tampilan/pandangan.js';
import { Badan } from './tampilan/badan.js';
import { Kertas } from './tampilan/kertas.js';
import { Kresek } from './tampilan/kresek.js';
import { Bungkus, KAM } from './tampilan/bungkus.js';
import { Pembeli } from './tampilan/pembeli.js';
import { muatTangan, Lengan } from './tampilan/tangan.js';
import { Nasi } from './tampilan/nasi.js';
import { muatMakanan } from './tampilan/makanan.js';
import { muatLabel } from './tampilan/botol.js';
import { Genangan, Kucuran } from './tampilan/cairan.js';
import { buatBenda } from './tampilan/benda.js';
import { Ambil } from './tampilan/ambil.js';
import { Suara } from './tampilan/suara.js';
import { Api } from './tampilan/api.js';
import { Keran } from './tampilan/keran.js';
import { muatSemburan } from './tampilan/semburan.js';
import { Kontrol } from './tampilan/kontrol.js';
import { Area } from './tampilan/area.js';
import { Pendar, SOROT } from './tampilan/pendar.js';
import { Belajar } from './tampilan/belajar.js';
import { Hud } from './tampilan/hud.js';
import { Menu } from './tampilan/menu.js';
import { Panggung } from './tampilan/panggung.js';
import { pasangTeks } from './tampilan/pasangteks.js';
import { KATEGORI, kategoriDari, PELENGKAP } from './data/bahan.js';
import { t as teks, kalimatNilai } from './data/teks.js';
import { Simpanan, wadahBrowser, nomorBaru } from './perangkat/simpanan.js';
import { KUNCI } from './perangkat/saluran.js';
import { pantauJeda, jagaGrafis } from './perangkat/hidup.js';
import { Ketajaman } from './perangkat/ketajaman.js';
import { siapkanLuring } from './perangkat/luring.js';
import { Pintu } from './jaringan/pintu.js';
import { ServerLokal } from './jaringan/lokal.js';

const V = THREE.Vector3, $ = (s) => document.querySelector(s), uji = location.hash.startsWith('#uji'), minta = new URLSearchParams(location.search), mengukur = minta.has('ukur'); // ?ukur selalu memakai detail tinggi, ?lensa=24 mencoba lensa lain
pakaiLensa(+minta.get('lensa'));
pasangTeks(); const simpanan = await Simpanan.buka(wadahBrowser(), KUNCI);
const kasar = matchMedia('(pointer: coarse)').matches;
const ringan = location.hash === '#uji-ringan' || (mengukur ? 'tinggi' : simpanan.get('detail') ?? (kasar ? 'ringan' : 'tinggi')) === 'ringan';
const lunak = (t) => t * t * (3 - 2 * t), jepit = THREE.MathUtils.clamp;

let persen = 0; const maju = (d) => { persen = Math.min(1, persen + d); $('#isi').style.width = `${Math.round(persen * 100)}%`; };

async function mulai() {
  const kanvas = $('#layar');
  const panggung = new Panggung(kanvas, ringan), { r, adegan, kamera } = panggung;
  ukuran.anisotropi = Math.min(8, r.capabilities.getMaxAnisotropy()); ukuran.ringan = ringan;
  const unduh = async (u, b) => { const j = await (await fetch(u)).json(); maju(b); return j; };
  const [petaJalan, cahaya, tKanan, tKiri, tBungkus] = await Promise.all([muatJalan(ringan), unduh('./assets/cahaya.json', 0.3), ...['kanan', 'kiri'].map((n) => muatTangan(n, ringan ? 'ringan' : 'tinggi').then((t) => (maju(0.1), t))), muatTangan('kanan', ringan ? 'ringan' : 'tinggi'), muatTekstur((d) => maju(d * 0.4)), muatMakanan(), muatLabel(), muatSemburan(ringan)]);

  panggung.pantulan(cahaya.hdr); const jalan = buatJalan(petaJalan, ringan), pandangan = new Pandangan(kamera);
  const lampu = buatLampu(ringan), api = new Api(ringan), kompor = buatKompor(), wajan = buatWajan(), sutil = buatSutil(), nasi = new Nasi(ringan), { masak } = nasi, rombong = buatRombong(ringan), suara = new Suara(simpanan.get('suara') !== 'mati');
  api.grup.position.copy(DASAR).setY(0); adegan.add(rombong, jalan, lampu.grup, api.grup, kompor, wajan.grup, sutil.grup, nasi.grup); maju(0.1);
  const kanan = new Lengan(tKanan), kiri = new Lengan(tKiri, true); adegan.add(kanan.grup, kiri.grup); maju(0.1);
  const benda = buatBenda(rombong, ringan), genangan = new Genangan(masak, ringan), kucuran = new Kucuran(), keran = new Keran(), ambil = new Ambil({ kanan, kiri, benda, masak, nasi, kucuran, suara, keran, jumlah: nasi.f.kapasitas / 1700 }); const kertas = new Kertas(ringan), kresek = new Kresek(ringan, kertas); adegan.add(benda.luar, kucuran.mesh, keran.grup, kertas.grup, kresek.grup);
  // bibir wajan menyala selama ada bahan yang siap dimasukkan
  const cincin = new THREE.Mesh(new THREE.TorusGeometry(WAJAN.R + 0.003, 0.0032, 8, 112).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: new THREE.Color(SOROT).multiplyScalar(ringan ? 1 : 1.9), transparent: true, opacity: 0, depthWrite: false, fog: false })); cincin.position.y = WAJAN.D + 0.004; wajan.grup.add(genangan.grup, cincin);

  panggung.efek(); const { bloom } = panggung; let bungkus = null; addEventListener('resize', () => panggung.ubah()); panggung.ubah();

  // ---------- keadaan permainan ----------
  const k = new Kontrol(kanvas); let waktu = 0, lajuS = 24, geserP = 0, ayun = 0, tLempar = -1, sudahLempar = false, tekan = 0;
  let lampuRak = null; rombong.traverse((o) => { lampuRak ??= o.userData.lampuRak ?? null; }); const terangRak = lampuRak.intensity;
  const asal = { kanan: { p: new V(), a: new V() }, kiri: { p: new V(), a: new V() } }, badan = ambil.badan = new Badan(), bahu = { kanan: badan.kanan, kiri: badan.kiri };
  const wok = { p: DASAR.clone(), q: new THREE.Quaternion(), goyang: new V(), kecG: new V() }, wok0 = { p: DASAR.clone(), q: new THREE.Quaternion() };
  const GESER = 0.03; // telunjuk menjulur di atas gagang, jadi tangannya sedikit lebih ke ujung supaya telunjuk tetap di atas kayu
  const PEGANG = { x: 0.5, y: 0.14, z: 0.35 }; // sutil masuk dari kanan supaya gagangnya hampir searah lengan
  const alat = { p: new V(0.05, 0.05, 0), q: new THREE.Quaternion(), titik: new V(0.05, 0, 0.02), kec: new V(), putar: 0, miring: 0 }, alat0 = { p: alat.p.clone(), q: alat.q.clone() };
  const X = new V(), Y = new V(), Z = new V(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), a = new V(), b = new V(), c = new V(), SX = new V(1, 0, 0), mata = new THREE.Euler(0, 0, 0, 'YXZ'); let lihatX = 0, lihatY = 0;
  // tempat sutil ditinggal selama tangan kanan mengambil bahan: t = titik bilahnya di wajan, g = arah gagangnya. Direbahkan supaya lengan lewat di atasnya
  const TARUH = { tx: -0.1, tz: -0.03, gx: 0.4, gy: 0.12, gz: -0.03 };
  const ISTIRAHAT = new THREE.Vector2(-0.1, -0.04); let sepi = 9; const ndcLalu = new THREE.Vector2().copy(k.ndc); // tempat sutil menunggu kalau pemain diam: sisi jauh sebelah kiri, jadi tangannya di atas wajan dan tidak ada bahan yang tertutup lengan
  let antreLempar = 0, belajar = null; const bisaLempar = () => ambil.kiriSiap && !keran.perlu && badan.jauh < 0.25; const lemparkan = () => { tLempar = 0; antreLempar = 0; sudahLempar = false; belajar?.catat('lempar'); };
  k.padaLempar = () => { if (tLempar >= 0) return; if (bisaLempar()) lemparkan(); else antreLempar = 2.2; }; // tangan kiri kembali ke gagang dulu, baru melempar
  // satu sentuhan = satu pukulan sutil: diangkat dulu kalau sedang menempel, lalu turun paling sedikit sepersepuluh detik
  let ketuk = 0, tahan = 0; k.padaKetuk = () => { ketuk = tekan > 0.4 ? 0.09 : 0; tahan = ketuk + 0.1; };
  let pembeli = null; const bolehToleh = () => !bungkus.aktif && !pembeli.sibuk && (!ambil.aktif || (ambil.aktif.tahap === 'bawa' && !ambil.aktif.picu && !belajar.aktif)); /* selagi memegang bahan pun boleh menoleh, misalnya untuk menukarnya */ k.diLuar = (ndc) => !belajar?.aktif && !!pembeli && bolehToleh() && pandangan.luar(ndc); k.padaLihat = (dx, dy) => pandangan.geser(dx, dy);
  k.padaApi = (i) => { if (waktu > 0.1) ambil.putarKeran(i); else keran.pasang(i); document.querySelectorAll('[data-api]').forEach((e) => e.setAttribute('aria-pressed', e.dataset.api == i)); };
  document.querySelectorAll('[data-api]').forEach((e) => { // jari kedua pun bisa, sambil mengaduk; kalau jarinya digeser, itu bukan menekan tombol
    const putar = () => { suara.mulai(); k.aturApi(+e.dataset.api); e.blur(); }; let t = null; e.addEventListener('pointerdown', (v) => { t = [v.pointerId, v.clientX, v.clientY]; }); e.addEventListener('pointerup', (v) => { if (t?.[0] === v.pointerId && Math.hypot(v.clientX - t[1], v.clientY - t[2]) < 16) putar(); t = null; }); e.addEventListener('click', putar); }); $('#lempar').addEventListener('pointerdown', (e) => { e.preventDefault(); suara.mulai(); k.padaLempar(); }); $('#lempar').addEventListener('click', (e) => { if (!e.detail) { suara.mulai(); k.padaLempar(); } });
  // yang disentuh di titik itu: kotak terdekat yang kena sinar. Bahan dijawab dengan kategorinya
  const sinar = new THREE.Raycaster(), titikK = new V(), bisaKlik = [...benda.daftar, keran.benda], ndcA = new THREE.Vector2();
  const cari = (ndc) => { if (pembeli?.sibuk) return null; sinar.setFromCamera(ndc, kamera); let id = null, d = 9; const kena = []; for (const e of bisaKlik) for (const b of e.badan) if (sinar.ray.intersectBox(b, titikK)) { const j = titikK.distanceTo(sinar.ray.origin); kena.push([e, j]); d = Math.min(d, j); }
    { let m = 9; for (const [e, j] of kena) if (j < d + 0.15) { const l = sinar.ray.distanceToPoint(e.bidik); if (l < m) { m = l; id = e.id; } } } // dari mata yang rendah, bahan yang berjajar di rak saling menutupi: yang dipilih yang tengahnya paling dekat dengan sentuhan
    if (bungkus?.kr.siap && sinar.ray.intersectBox(kresek.kotak, titikK) && titikK.distanceTo(sinar.ray.origin) < d) id = 'kresek'; if (bungkus?.kr.diBungkusan(sinar.ray, titikK) && titikK.distanceTo(sinar.ray.origin) < d) { id = 'kresek'; d = titikK.distanceTo(sinar.ray.origin); } if (bungkus) for (const j in bungkus.pelengkap.kotak) if (sinar.ray.intersectBox(bungkus.pelengkap.kotak[j], titikK) && titikK.distanceTo(sinar.ray.origin) < d) { d = titikK.distanceTo(sinar.ray.origin); id = j; } const beli = pembeli?.kena(sinar.ray, titikK); if (beli && titikK.distanceTo(sinar.ray.origin) < d) return beli; if (id) return id;
    for (const e of bisaKlik) if (sinar.ray.intersectBox(e.kotak, titikK)) { const j = sinar.ray.distanceToPoint(e.bidik); if (j < d) { d = j; id = e.id; } } if (!id && bungkus?.siap && sinar.ray.intersectBox(bungkus.kotak, titikK)) id = 'kertas';
    return id || !k.sentuh || (sinar.ray.intersectPlane(k.bidang, titikK) && Math.hypot(titikK.x - wok.p.x, titikK.z - wok.p.z) < 0.31) ? id : area.dekat((ndc.x + 1) / 2 * innerWidth, (1 - ndc.y) / 2 * innerHeight); };
  k.cari = (ndc) => { const id = cari(ndc); return kategoriDari[id] ?? id; };
  // menyentuh bahan di rombong membuka daftar kategorinya di situ juga; yang dipilih langsung diambil tangan
  const ambilBahan = (id) => { k.lepaskan(); if (k.sentuh) k.diWajan = false; belajar.mainSendiri(); tPesan = Math.min(tPesan, 0.01); ambil.pilih(id); };
  const area = new Area({ benda, kamera, cari: (x, y) => k.cari(ndcA.set(x / innerWidth * 2 - 1, 1 - y / innerHeight * 2)), wajan: () => { const T = belajar.kotakWajan(); return [T.x, T.y, T.x + T.w, T.y + T.h]; }, padaPilih: ambilBahan, padaBuka: (a) => { suara.mulai(); k.sorot = null; const K = area.kotak(a); if ((K[0] + K[2]) / 2 > innerWidth * 0.9 && !belajar.aktif) pandangan.s = 1; /* dibuka lewat papan ketik saat raknya belum terlihat */ } });
  k.padaBenda = (id) => { if (pembeli.sibuk) return; if (id === 'serah' || id === 'pembeli') pembeli.sentuh(); else if (id === 'kertas') { belajar.mainSendiri(); bungkus.masuk(); } else if (id === 'kresek') bungkus.kr.mulai(); else if (id in PELENGKAP) bungkus.mintaLengkap(id); else if (id === 'keran') k.aturApi((k.api + 1) % 3); else if (belajar.bolehArea(id)) area.buka(id); }; k.padaMulai = () => suara.mulai(); k.bolehKunci = () => !ambil.aktif; addEventListener('pointerup', () => suara.mulai());
  // nama kategori di bawah kursor
  const hud = new Hud(masak), wadahT = $('#tanda'), pesanE = $('#pesan'); let tPesan = 0; const tulisan = (t, kelas = '') => { const s = document.createElement('span'); s.textContent = t; s.className = kelas; wadahT.append(s); return s; }, tanda = Object.entries(KATEGORI).map(([a, isi]) => { const K = isi.reduce((b, i) => b.union(benda.D[i].kotak), new THREE.Box3()); return [a, tulisan(teks(`kategori.${a}`)), new V((K.min.x + K.max.x) / 2, K.max.y + 0.02, a === 'botol' ? K.min.z : K.max.z)]; }), tandaK = tulisan(teks('tombol.keran')), tandaP = Object.keys(PELENGKAP).map((a) => [a, tulisan(teks(`pelengkap.${a}`))]), cara = tulisan('', 'cara');
  const pernahJ = {}; let itemLalu = null; ambil.selesai = (id) => belajar.catat(id); ambil.pesan = (t, lama = 2.2) => { pesanE.textContent = t; pesanE.classList.add('tampil'); tPesan = lama; };
  const kosongkan = (semua = false) => { if (semua) pembeli.putus(); bungkus.ulang(semua); if (semua) pintu.minta('meja_kosong'); ambil.kosongkan(); masak.kosongkan(); suara.main('dentang'); }; k.padaUlang = () => { if (belajar.aktif) belajar.mulai(); else kosongkan(); };
  // pesanan, kresek, dan uang selalu lewat pintu ini. Isinya sekarang server lokal; nanti diganti saluran ke server asli
  const server = new ServerLokal({ warung: simpanan.data.warung, simpan: (w) => { simpanan.data.warung = w; simpanan.simpan(); }, jam: () => Date.now() }), pintu = new Pintu({ saluran: server, nomorBaru }); pintu.minta('masuk').then((h) => { if (h.ok) { pembeli.uang = h.uang ?? 0; pembeli.tulisUang(); pembeli.terima(h.pesanan); } });
  // membungkus di meja tengah
  bungkus = new Bungkus({ ringan, adegan, kertas, kresek, nasi, masak, alat, sutil, kanan, kiri, kiriB: new Lengan(tBungkus, true), bahu, ambil, k, suara, kamera, pesan: ambil.pesan, ui: { balik: $('#balik'), porsi: $('#porsi'), isi: $('#porsi i'), angka: $('#angka') } });
  // pembeli: datang satu per satu, pesanannya dari server
  pembeli = new Pembeli({ ringan, adegan, kresek, bungkus, ambil, suara, kamera, pesan: ambil.pesan, boleh: () => !belajar.aktif && !belajar.tawaran, usir: () => belajar.aktif, ui: { pesanan: $('#pesanan'), wadahUang: $('#uang'), uang: $('#uang b'), tambah: $('#uang i') },
    serahkan: async (p, slot) => { const k = await kresekNo[slot]; const h = await pintu.minta('serahkan', { pesanan: p.no, kresek: k?.no }); if (h.ok) { uangServer = h.uang; } } });
  const kresekNo = [null, null]; let uangServer = null, buka = null, tDenyut = 0; pintu.dengar('pesanan', (p) => pembeli.terima(p));
  bungkus.padaKresek = (isi, slot) => { pembeli.isiSlot[slot] = null; kresekNo[slot] = pintu.minta('kresek_jadi', { bungkus: isi }).then((h) => (pembeli.isiSlot[slot] = h.ok ? h.kresek : null)); };
  bungkus.padaTaruh = async (slot) => { await kresekNo[slot]; if (bungkus.tahap === 'pilih' && pembeli.pas === slot) bungkus.keluar(); }; // pesanannya lengkap: kembali menghadap pembelinya
  bungkus.muatKresek = () => pembeli.kuota; bungkus.bolehIsi = (nilai) => { const ya = pembeli.bolehBungkus(nilai); if (!ya) ambil.pesan(pembeli.kalimat('pembeli.pesanannya')); return ya; };
  bungkus.padaJadi = (ray, titik) => { const id = pembeli.kena(ray, titik); if (id !== 'serah') return false; pembeli.sentuh(); return true; }; $('#pesanan').addEventListener('click', () => { suara.mulai(); if (!bungkus.aktif) pembeli.sentuh(); });
  const layani = (dt, paksa = false) => { const ya = pembeli.boleh() && (!uji || paksa); if (buka !== ya) { buka = ya; pintu.minta('buka', { ya }); } if ((tDenyut += dt) > 0.5) { tDenyut = 0; server.denyut(); if (uangServer !== null && !pembeli.sibuk) { pembeli.uang = uangServer; uangServer = null; pembeli.tulisUang(); } } };
  bungkus.padaMain = () => belajar.mainSendiri(); $('#balik').addEventListener('click', (e) => { suara.mulai(); e.currentTarget.blur(); bungkus.kembali(); });
  belajar = new Belajar({ badan, k, ambil, bungkus, masak, benda, area, kamera, wok, alat, kosongkan, lempar: $('#lempar'), pesan: ambil.pesan, kotakMeja: (n) => pendar.D[n].kotak(), kresek, padaBeres: () => suara.main('dentang', { volume: 0.35 }), padaTutup: () => simpanan.atur('belajar', 'sudah') });
  area.padaTolak = (id) => belajar.boleh(id);
  // yang bisa berpendar selama belajar
  const pendar = new Pendar(ringan, adegan, [kanan.grup, kiri.grup, bungkus.kiriB.grup, sutil.grup]); { const R = rombong.userData.pendar, B = new THREE.Box3(), P = kresek.kerja.position; for (const a in KATEGORI) pendar.daftar(a, R[a], () => KATEGORI[a].reduce((b, i) => b.union(benda.D[i].kotak), new THREE.Box3()));
    pendar.daftar('kertas', [kertas.lembar.mesh], () => bungkus.kotak, 0.9, 0.8); pendar.daftar('karet', [kertas.ikat], () => B.setFromCenterAndSize(titikK.copy(kertas.pPaku).setY(kertas.pPaku.y - 0.03), new V(0.07, 0.09, 0.07)), 1.6); pendar.daftar('kresek', [kresek.tumpuk], () => kresek.kotak, ringan ? 1 : 2.2); { const Q = bungkus.pelengkap; pendar.daftar('timun', [Q.papan, ...Q.timun.map((e) => e.b)], () => Q.kotak.timun, 1.5); pendar.daftar('cabai', [Q.tumpukan, Q.mangkuk], () => Q.kotak.cabai); }
    kresek.jadi.forEach((j, i) => pendar.daftar(`serah${i}`, [j.userData.badan.children[1]], () => pembeli.kotakKresek(i), 0.9));
    pendar.daftar('bungkusan', kertas.jadi.map((g) => g.children[0]), () => { B.makeEmpty(); for (const g of kertas.jadi) if (g.visible) B.union(new THREE.Box3().setFromCenterAndSize(titikK.copy(g.position).setY(0.075), new V(0.13, 0.16, 0.08))); return B; }); pendar.daftar('kantong', [kresek.kerja.userData.badan.children[1]], () => B.setFromCenterAndSize(titikK.copy(P).setY(P.y + 0.14), new V(0.3, 0.28, 0.2)), 0.8); }
  const menu = new Menu($('#gear'), $('#menu')); $('#cara').addEventListener('click', () => { suara.mulai(); menu.atur(false); belajar.sapa(); }); $('#ulang').addEventListener('click', () => { suara.mulai(); menu.atur(false); k.padaUlang(); });
  const tS = $('#suara'), tulisS = () => { tS.querySelector('b').textContent = teks(suara.nyala ? 'menu.nyala' : 'menu.mati'); tS.setAttribute('aria-pressed', suara.nyala); }; tulisS(); tS.addEventListener('click', () => { suara.mulai(); suara.aktifkan(!suara.nyala); simpanan.atur('suara', suara.nyala ? 'nyala' : 'mati'); tulisS(); tS.blur(); });
  const proy = new V(), pasangT = (el, p, tampil, bawah = false) => { if (tampil) { proy.copy(p).project(kamera); el.style.transform = `translate(${((proy.x + 1) / 2 * innerWidth).toFixed(1)}px,${Math.min((1 - proy.y) / 2 * innerHeight, bawah ? innerHeight - 44 : 1e4).toFixed(1)}px) translate(-50%,${bawah ? '9px' : '-100%'})`; } if (el._t !== tampil) { el._t = tampil; el.classList.toggle('tampil', tampil); } };
  function perbaruiTanda(dt) {
    const h = ambil.aktif; hud.maju(dt); area.pegang = h?.item && !h.picu && ['raih', 'cekal', 'bawa'].includes(h.tahap) ? h.item.id : null; area.maju(badan.tenang); for (const [a, e, p] of tanda) pasangT(e, p, k.sorot === a && !k.sentuh && !area.terbuka);
    pasangT(tandaK, keran.tanda, k.sorot === 'keran' && !k.sentuh); for (const [a, e] of tandaP) pasangT(e, titikK.copy(bungkus.pelengkap.bidik[a]).setY(0.07), k.sorot === a && !k.sentuh);
    // petunjuk menuang hanya untuk dua kali pertama tiap cara; setelah itu bibir wajan yang menyala sudah cukup
    document.body.classList.toggle('membawa', !!h?.item); const it = h?.item, caraT = it && h.tahap === 'bawa' && !h.picu && !h.pernah && (pernahJ[it.jenis] ?? 0) < 3; if (h?.tahap === 'bawa' && itemLalu !== it) { itemLalu = it; pernahJ[it.jenis] = (pernahJ[it.jenis] ?? 0) + 1; } if (!it) itemLalu = null;
    if (caraT) { const s = teks(k.sentuh ? 's.sentuh' : 's.klik').toLowerCase(), t = teks('ambil.cara', { nama: it.nama, s, apa: teks(`ambil.untuk.${it.jenis}`) }); if (cara.textContent !== t) cara.textContent = t; } pasangT(cara, titikK.set(DASAR.x, DASAR.y + WAJAN.D, DASAR.z + WAJAN.R), !!caraT, true); // tepat di bawah bibir dekat wajan, supaya isinya tidak tertutup
    belajar.maju(dt); pendar.atur(belajar.pendar ?? pembeli.pendar); pendar.maju(dt); pembeli.balon(); if (tPesan > 0 && (tPesan -= dt) <= 0) pesanE.classList.remove('tampil');
  }

  // lempar: wajan diangkat ke atas lewat gagangnya, berhenti mendadak supaya isinya melayang, lalu turun menangkap. [waktu, naik, sisi gagang lebih tinggi (rad)]
  const JEJAK = [[0, 0, 0], [0.26, 0.135, 0.13], [0.36, 0.142, 0.05], [0.56, 0.085, 0.0], [0.72, 0.04, 0.0], [0.92, 0, 0]], PUTAR = new V(wajan.sisi.z, 0, -wajan.sisi.x);
  const jejak = (t, i) => { let n = 0; while (n < JEJAK.length - 2 && t > JEJAK[n + 1][0]) n++; const A = JEJAK[n], B = JEJAK[n + 1], u = lunak(jepit((t - A[0]) / (B[0] - A[0]), 0, 1)); return A[i] + (B[i] - A[i]) * u; };

  // Ke mana badannya menghadap: ajakan permainan dulu (belajar, pembeli datang), lalu pilihan pemain (tepi layar atau geseran). Mengaduk selalu mengembalikannya ke wajan
  function menatap(dt) {
    const tx = area.terbuka ? lihatX : k.sentuh ? k.bidik.x * 2.2 : k.ndc.x, ty = area.terbuka ? lihatY : k.sentuh ? -k.bidik.y * 2 : k.ndc.y, teduh = 1 - 0.5 * Math.max(pandangan.a, pandangan.s); // selama daftar bahan terbuka kepala diam, supaya daftarnya mudah diklik
    lihatX += (tx * teduh - lihatX) * Math.min(1, dt * 3.2); lihatY += (ty * teduh - lihatY) * Math.min(1, dt * 3.2); const tekan = k.tekan || tLempar >= 0 || antreLempar > 0, bebas = bolehToleh();
    const ajak = !bebas ? null : belajar.aktif ? { s: belajar.toleh } : !tekan && !ambil.aktif && !area.terbuka && pandangan.sepi > 0.5 ? pembeli.ajak : null;
    // sutil yang terkunci (klik singkat) dilepas kalau kursornya dibawa ke tepi kanan: pemain ingin menoleh ke rak
    if (k.kunci && !k.sentuh && !k.diWajan && bebas && k.ndc.x > 0.92 && k.ndc.y < 0.8) k.lepaskan();
    pandangan.maju(dt, { ndc: k.ndc, sentuh: k.sentuh, boleh: bebas && !belajar.aktif, tahan: !!area.terbuka, kosong: !k.sorot && !k.diLuarLayar, diWajan: k.diWajan || (k.diLuarLayar && k.diBawah), tekan, keran: ambil.H.kiri.tahap.startsWith('kran') || keran.perlu, ajak, depan: pembeli.ada ? 'tamu' : 'jalan', hp: kamera.aspect > 1.9 ? 1 : 0 });
  }
  // benda yang sedang dituju tangan kanan, dan sikap khusus untuk meraihnya
  function raihan() {
    if (bungkus.sikap) return {}; if (pembeli.raihan) return { sasaran: pembeli.raihan, raih: 0.5 }; const h = ambil.H.kanan, it = h.item, sk = (h.tahap === 'pulang' ? h.lalu : it)?.sikap;
    return { sasaran: it && ['letak', 'raih', 'cekal', 'kembali'].includes(h.tahap) ? a.copy(it.rumah).setY(it.rumah.y + (it.pegang ?? 0) * 0.6) : null, geser: it?.sikap?.geser, raih: it?.sikap?.raih, angkat: sk?.bahu, tuang: h.tahap === 'bawa' ? 1 - pandangan.s : 0 };
  }

  function langkah(dt) {
    waktu += dt; k.perbarui(kamera, wok.p, !!ambil.aktif); bungkus.awal(dt); const apiKini = Math.round(keran.tingkat); api.tingkat = keran.tingkat; masak.api = apiKini; masak.aman = !!belajar?.aktif || bungkus.aktif; ambil.sekaliSaja = !!belajar?.aktif; // selama belajar dan selama membungkus nasinya tidak bisa gosong
    if (antreLempar > 0) { antreLempar -= dt; if (tLempar < 0 && bisaLempar()) lemparkan(); } ambil.melempar = tLempar >= 0;
    // wajan
    wok0.p.copy(wok.p); wok0.q.copy(wok.q); let ly = 0, lm = 0;
    if (tLempar >= 0) { tLempar += dt; ly = jejak(tLempar, 1); lm = jejak(tLempar, 2); if (!sudahLempar && tLempar > 0.235) { sudahLempar = true; nasi.f.lempar({ p: wok.p.toArray(), q: wok.q.toArray() }, 0.92 + 0.12 * Math.random()); const isi = nasi.f.n / nasi.f.kapasitas, mny = Math.min(1, isi * 3 + masak.adaMinyak); if (apiKini) { api.sambarkan([0, 0.45, 1.35][apiKini] * mny); if (mny > 0.3) suara.main('sambar', { volume: [0, 0.35, 1][apiKini] }); } if (nasi.f.n > 60) suara.main('lempar', { saat: 0.3, volume: Math.min(1, 0.4 + isi) }); } const t0 = tLempar - dt; if (t0 < 0.88 && tLempar >= 0.88) { suara.main('mendarat'); } if (tLempar > 0.95) tLempar = -1; }
    const dorong = tekan * Math.min(1, nasi.f.kontakSutil / 30); a.copy(alat.kec).multiplyScalar(dorong * 1.4).setY(0); wok.kecG.addScaledVector(a, dt).addScaledVector(wok.goyang, -dt * 260).multiplyScalar(Math.exp(-dt * 17)); wok.goyang.addScaledVector(wok.kecG, dt).clampLength(0, 0.006);
    wok.p.copy(DASAR).add(wok.goyang); wok.p.y += ly; wok.q.setFromAxisAngle(PUTAR, -lm); Q.setFromAxisAngle(Z.set(0, 0, 1), -wok.goyang.x * 2.2); wok.q.multiply(Q);
    wajan.grup.position.copy(wok.p); wajan.grup.quaternion.copy(wok.q);

    // sutil: mengejar titik bidik, terasa lebih berat saat menekan nasi
    alat0.p.copy(alat.p); alat0.q.copy(alat.q); const lempar = tLempar >= 0 && tLempar < 0.82, bw = ambil.aktif, L = lunak(ambil.letak), turun = (k.tekan || tahan > 0) && ketuk <= 0 && !lempar && !bw && ambil.letak < 0.35 ? 1 : 0; ketuk -= dt; tahan -= dt; tekan += (turun - tekan) * Math.min(1, dt * 15);
    const parkir = lempar; lajuS = parkir || bw || ambil.letak > 0.35 ? 7 : lajuS + (24 - lajuS) * Math.min(1, dt * 5); geserP += ((parkir ? 1 : 0) - geserP) * Math.min(1, dt * 7); const laju0 = Math.min(lajuS, 24 - 9 * dorong); sepi = k.tekan || (k.sentuh ? k.jarinya : !ndcLalu.equals(k.ndc)) ? 0 : sepi + dt; ndcLalu.copy(k.ndc); const santai = !k.tekan && (sepi > 1.1 || (!k.sentuh && !k.diWajan)); if (santai && k.sentuh) k.bidik.lerp(ISTIRAHAT, Math.min(1, dt * 3.5)); if (santai) a.set(ISTIRAHAT.x, 0, ISTIRAHAT.y); else a.set(k.bidik.x, 0, k.bidik.y); if (parkir) a.set(0.14, 0, 0.08); if (ambil.letak > 0.35 || bw) a.set(TARUH.tx, 0, TARUH.tz); const laju = santai && !parkir && !bw ? Math.min(laju0, 6) : laju0; b.copy(alat.titik); alat.titik.lerp(a, 1 - Math.exp(-dt * laju)); c.subVectors(alat.titik, b).divideScalar(Math.max(dt, 1e-3)); alat.kec.lerp(c, Math.min(1, dt * 16));
    const px = alat.titik.x, pz = alat.titik.z, Rs = WAJAN.Rs, ry = Rs - Math.sqrt(Rs * Rs - px * px - pz * pz); Y.set(-px, Rs - ry, -pz).normalize();
    // saat ditaruh, gagangnya menghadap pemain supaya tidak menghalangi jalan tangan ke bahan
    { const h = ambil.H.kanan, jauh = h.tahap === 'cekal' || h.tahap === 'bawa' || h.tahap === 'kembali' || ['letak', 'raih', 'pulang', 'buang'].includes(h.tahap); ayun += jepit((jauh ? 1 : 0) - ayun, -dt * 6.5, dt * 5); }
    const ay = lunak(ayun); a.set(PEGANG.x + px * 0.35, PEGANG.y, PEGANG.z + pz * 0.35 + 0.045 * geserP).lerp(c.set(TARUH.gx, TARUH.gy, TARUH.gz), ay).sub(c.set(px, ry, pz)); b.copy(Y).multiplyScalar(0.45); b.y += 0.55; b.normalize(); // bilah hanya setengah mengikuti lengkung wajan, supaya gagang tidak ikut rebah
    Z.copy(a).addScaledVector(b, -a.dot(b)).normalize(); X.crossVectors(b, Z); M.makeBasis(X, b, Z);
    // di sisi kanan wajan bilahnya lebih sedikit dimiringkan saat ditarik, supaya punggung tangan kanan tidak ikut terguling ke samping
    const vx = alat.kec.dot(X), vz = alat.kec.dot(Z), arahX = jepit(vx / 0.28, -1, 1), tarik = jepit(vz / 0.3, -1, 1), hl = Math.min(1, dt * 13), bergerak = Math.min(1, Math.hypot(vx, vz) / 0.08);
    alat.putar += ((-arahX * RASA.tegak * tekan) - alat.putar) * hl * (0.15 + 0.85 * bergerak); alat.miring += (((tarik > 0 ? -0.62 * (1 - 0.8 * jepit(px / 0.13, 0, 1)) * tarik : -0.2 * tarik) * tekan - 0.05) - alat.miring) * hl * (0.15 + 0.85 * bergerak);
    alat.q.setFromRotationMatrix(M).multiply(Q.setFromAxisAngle(SX, alat.miring)).multiply(Q.setFromAxisAngle(sutil.arah, alat.putar));
    // batang dan tangan harus lewat di atas bibir wajan; selain itu gagangnya tidak pernah berdiri tegak, supaya genggamannya tetap masuk akal
    { b.copy(sutil.arah).applyQuaternion(alat.q); const naik = Math.asin(jepit(b.y, -1, 1)), dt2 = Math.hypot(b.x, b.z) || 1, hx = b.x / dt2, hz = b.z / dt2, pr = px * hx + pz * hz, sisa = Math.sqrt(Math.max(0, pr * pr + WAJAN.R ** 2 - px * px - pz * pz)) - pr;
      const batang = Math.atan2(WAJAN.D + 0.014 - ry, Math.max(0.05, sisa)), genggam = Math.asin(jepit((WAJAN.D + 0.055 - ry) / 0.34, 0, 0.85)) * lunak(jepit(1.7 - Math.abs(sisa - 0.32) / 0.08, 0, 1)), perlu = Math.max(batang, genggam * (1 - ay)), atas = Math.max(0.6, perlu) * (1 - ay) + perlu * ay, putar = naik < perlu ? perlu - naik : naik > atas ? (atas - naik) * 0.85 : 0; if (putar) alat.q.premultiply(Q.setFromAxisAngle(c.set(-hz, 0, hx), putar)); }
    X.set(1, 0, 0).applyQuaternion(alat.q); Z.set(0, 0, 1).applyQuaternion(alat.q); a.set(0, 1, 0).applyQuaternion(alat.q); const jangkau = BILAH.lebar * Math.abs(X.dot(Y)) + BILAH.panjang * Math.abs(Z.dot(Y)) + 0.003 * Math.abs(a.dot(Y)) + 0.0025;
    alat.p.set(px, ry, pz).addScaledVector(Y, jangkau * (0.35 + 0.65 * 1)).add(DASAR).add(wok.goyang); alat.p.y += (1 - tekan) * RASA.layang * (1 - L) + ly + (lempar ? 0.055 * lunak(jepit(tLempar / 0.2, 0, 1)) * lunak(jepit((0.82 - tLempar) / 0.2, 0, 1)) : 0);
    bungkus.sutilnya(dt); sutil.grup.position.copy(alat.p); sutil.grup.quaternion.copy(alat.q);

    const W = { p: wok.p.toArray(), q: wok.q.toArray() }, S = { p: alat.p.toArray(), q: alat.q.toArray(), aktif: !lempar && !bungkus.sutilBebas }; nasi.f.maju(dt, { p: wok0.p.toArray(), q: wok0.q.toArray() }, W, { p: alat0.p.toArray(), q: alat0.q.toArray() }, S); masak.maju(dt, W, S, [alat.kec.x, alat.kec.y, alat.kec.z]); nasi.maju(dt, W);
    const penuh = nasi.f.n / nasi.f.kapasitas; api.isi = Math.min(1, penuh * 3 + masak.adaMinyak); api.desis = masak.desis; api.siraman = masak.siraman; masak.siraman = 0; api.uapKuat.value = 0.08 + 0.5 * masak.suhu * Math.min(1, penuh * 1.5) + 0.75 * masak.desis + api.kobar.value * 0.15; { const hg = Math.min(1, masak.rataHangus * 3.2); api.uapKuat.value += 0.55 * hg; api.semburan.hangus.value += (hg - api.semburan.hangus.value) * Math.min(1, dt * 3); } api.uapKuat.value *= 1 - 0.92 * bungkus.w; if (bloom) { bloom.strength = 0.32 - 0.26 * bungkus.w; bloom.radius = 0.55 - 0.3 * bungkus.w; } api.maju(dt, waktu); lampu.spot.intensity = 3.4 + 0.05 * Math.sin(waktu * 47); lampu.halo.scale.setScalar(lampu.lebar * jepit(kamera.position.distanceTo(lampu.halo.position) - 0.1, 0.35, 1));

    { const h = ambil.H.kanan, siap = h.tahap === 'bawa' && !h.picu && h.muatan > 0 && h.t > h.T * 0.5, m = cincin.material; m.opacity += ((siap || belajar.nyala ? 0.78 + 0.22 * Math.sin(waktu * 5) : 0) - m.opacity) * Math.min(1, dt * 12); cincin.visible = m.opacity > 0.01; }
    // tangan mengikuti gagang
    const K = asal.kanan, I = asal.kiri; K.a.copy(sutil.arah).applyQuaternion(alat.q).negate(); K.p.copy(sutil.pusat).applyQuaternion(alat.q).add(alat.p).addScaledVector(K.a, -GESER);
    I.p.copy(wajan.genggam).applyQuaternion(wok.q).add(wok.p); I.a.copy(wajan.arah).applyQuaternion(wok.q);
    menatap(dt); ambil.toleh = pandangan.s; badan.maju(dt, { pose: bungkus.sikap ?? pembeli.sikap ?? pandangan.pose, ...raihan(), lirikX: bungkus.aktif ? 0 : lihatX, lirikY: bungkus.aktif ? 0 : lihatY, naik: Math.sin(waktu * 1.35) * 0.0016 + ly * 0.12 }); ambil.kiriW = Math.max(badan.jauh, lunak(bungkus.kiriW));
    pembeli.maju(dt); ambil.maju(dt, { k, W, asal, bahu, waktu }); bungkus.tangan(dt); pembeli.susul(dt);
    // lampu rak meredup kalau lengan lewat tepat di depannya, supaya kulitnya tidak silau
    { let d = 9; const p = lampuRak.position; for (const [u, v] of [[kanan.S, kanan.E], [kanan.E, kanan.W]]) { b.subVectors(v, u); d = Math.min(d, a.copy(u).addScaledVector(b, jepit(c.subVectors(p, u).dot(b) / Math.max(1e-6, b.lengthSq()), 0, 1)).distanceTo(p)); } const t = terangRak * lunak(jepit((d - 0.07) / 0.2, 0.12, 1)); lampuRak.intensity += (t - lampuRak.intensity) * Math.min(1, dt * 9); }
    suara.maju(dt, { api: apiKini, besar: api.besar.value, desis: masak.desis, basah: masak.basah, tekan, kontak: nasi.f.kontakSutil * 1700 / nasi.f.kapasitas, vx: alat.kec.x, vz: alat.kec.z, x: px, z: pz, kucur: ambil.mengucur, letak: ambil.letak, digeser: k.digeser !== false });

    // kamera = mata penjual
    { const A = badan.arah; kamera.position.copy(badan.mata); kamera.quaternion.setFromEuler(mata.set(-A.pit + ly * 0.35, A.yaw, A.miring)); } kamera.updateMatrixWorld(); pembeli.jagaWajah(kamera); for (const L of [kanan, kiri, bungkus.kiriB]) L.sambungBadan(kamera);
  }
  function gambar() { r.info.reset(); nasi.gambar(); genangan.gambar(waktu); panggung.gambar(waktu); }
  // grafisnya mati lalu menyala lagi: isi wajan dan semua keadaan tetap, hanya gambarnya yang dibuat ulang
  let mati = false; jagaGrafis(kanvas, { mati: () => { mati = true; k.lepaskan(); suara.jeda(); ambil.pesan(teks('layar.pulih'), 30); }, hidup: () => { panggung.pantulan(); mati = false; suara.lanjut(); tPesan = 0.01; padaHidup(); } }); let padaHidup = () => {};

  k.padaApi(k.api); masak.suhu = 0.6;
  const tombol = $('#detail'); tombol.querySelector('b').textContent = teks(ringan ? 'menu.ringan' : 'menu.tinggi'); tombol.addEventListener('click', async () => { await simpanan.atur('detail', ringan ? 'tinggi' : 'ringan'); location.reload(); });
  const isiSiap = () => { nasi.siapSaji(DASAR.toArray()); for (let i = 0; i < 110; i++) langkah(1 / 50); };
  langkah(1 / 60); maju(1); document.body.classList.add('siap'); document.body.classList.toggle('sentuh', k.sentuh);
  if (uji) { window.game = { PANDANG: Object.keys(KAM), badan, sutil, TARUH, THREE, panggung, pembeli, layani, kresekNo, pandangan, ISTIRAHAT, simpanan, server, pintu, kalimatNilai, kertas, kresek, bungkus, D: WAJAN.D, genggam: wajan.genggam, keran, RASA, PEGANG, kanan, kiri, masak, ambil, benda, suara, genangan, kucuran, tanda: perbaruiTanda, ambilBahan, area, pendar, belajar, hud, cincin, isiSiap, r, k, kamera, adegan, nasi, api, wok, alat, lampu, langkah, gambar, maju: (s, f) => { const n = Math.round(s * 60); for (let i = 0; i < n; i++) { f?.(i / 60); langkah(1 / 60); } } }; document.title = 'siap'; return; }
  if (mengukur) { const { ukur } = await import('./tampilan/ukur.js'); window.hasilUkur = await ukur({ pembeli: await pembeli.pajang(), panggung, langkah, gambar, isiSiap, k, nasi, rombong, tangan: [kanan.grup, kiri.grup], tajamMaks: panggung.rasio, cepat: /ukur=cepat/.test(location.search) }); return; }

  siapkanLuring(); if (simpanan.get('belajar') !== 'sudah') belajar.sapa();
  setTimeout(() => pembeli.muat((g) => r.compileAsync(g, kamera, adegan)).catch((e) => console.warn('pembeli', e)), 1500);
  let lama = performance.now(), n = 0, t0 = lama; const ketajaman = new Ketajaman(panggung.rasio, ringan ? 0.75 : Math.min(1, panggung.rasio * 0.8)), angka = $('#fps'), rendah = $('#terendah'), riwayat = []; // 10 detik terakhir, supaya fps saat mengaduk tetap terbaca sesudahnya
  r.setAnimationLoop((t) => {
    if (mati) return;
    const dt = Math.min(0.05, Math.max(0.001, (t - lama) / 1000)); lama = t; langkah(dt); layani(dt); perbaruiTanda(dt); gambar(); n++;
    if (t - t0 > 1000) { const f = n * 1000 / (t - t0); angka.textContent = Math.round(f); riwayat.push(Math.round(f)); if (riwayat.length > 10) riwayat.shift(); rendah.textContent = teks('menu.terendah', { n: Math.min(...riwayat) }); n = 0; t0 = t; document.body.classList.toggle('sentuh', k.sentuh);
      const tajam = document.hidden ? null : ketajaman.catat(f); if (tajam) { panggung.tajam(tajam); gambar(); } }
  });
  padaHidup = () => { lama = t0 = performance.now(); n = 0; }; pantauJeda({ jeda: () => suara.jeda(), lanjut: () => { padaHidup(); if (!mati) suara.lanjut(); } });
}
mulai().catch((e) => { console.error(e); $('#muat p').textContent = teks('layar.gagal'); });
