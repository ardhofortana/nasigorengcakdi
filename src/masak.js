// Proses masak, tanpa grafis: panas, cairan di dasar wajan, dan bumbu yang menular antarbutir.
// Bisa diuji sendiri lewat uji/masak.mjs.
//
// Cairan (minyak, telur mentah, saus, kecap, bumbu) disimpan sebagai tebal lapisan (mm) pada petak-petak
// kecil di permukaan wajan. Benda padat (nasi, gumpalan telur, sayur, ayam) adalah butir fisika.
import { WAJAN, BILAH } from './fisika.js';
import { nilai, takarKosong, HANGUS } from './rasa.js';

export const JENIS = { nasi: 0, telur: 1, sawi: 2, kol: 3, tauge: 4, ayam: 5, mi: 6 }, NAMA = Object.keys(JENIS);
export const CAIR = ['minyak', 'telur', 'saus', 'kecap', 'bumbu'];
const LEBAR = 0.4; // sisi petak cairan (m)
const jepit = (x, a, b) => (x < a ? a : x > b ? b : x);

export class Masakan {
  constructor(f, petak = 64) {
    this.f = f; const n = f.kapasitas, N = this.N = petak, m = N * N; this.sel = LEBAR / N; this.lebar = LEBAR; this.luas = this.sel ** 2 * 1e6; // mm2
    this.jenis = new Uint8Array(n); this.saus = new Float32Array(n); this.kecap = new Float32Array(n); this.bumbu = new Float32Array(n); this.minyak = new Float32Array(n); this.panas = new Float32Array(n); this.matang = new Float32Array(n); this.umur = new Float32Array(n); this.hangus = new Float32Array(n); this.lama = new Float32Array(n); // lama = detik menempel diam di wajan
    this.satu = 640 / 1700 * n; this.aman = false; this.takar = takarKosong(); // butir nasi dalam satu bungkus (dua centong); aman = tidak bisa gosong; sentuhan tiap bumbu
    this.kap = 1.05 * (0.0059 / f.r) ** -3 * 39.06; // mm3 saus yang membuat satu butir oranye penuh
    for (const k of CAIR) this[`c_${k}`] = new Float32Array(m);
    this.setengah = new Float32Array(m); // kematangan telur di petak
    this.kuning = new Float32Array(m); // bagian kuning telur
    this.kerak = new Float32Array(m); this.alas = new Float32Array(m); this.dalam = new Uint8Array(m); this._t = new Float32Array(m); this.daftar = [];
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const x = (i + 0.5) * this.sel - LEBAR / 2, z = (j + 0.5) * this.sel - LEBAR / 2, r2 = x * x + z * z, k = j * N + i; this.alas[k] = (WAJAN.Rs - Math.sqrt(WAJAN.Rs ** 2 - r2)) * 1000; if (r2 < (LEBAR / 2 - this.sel) ** 2) { this.dalam[k] = 1; this.daftar.push(k); } }
    this.daftar = Int32Array.from(this.daftar); this.suhu = 0.2; this.api = 1; this.basah = 0; this.siraman = 0; this.telurTunggu = 0; this.jumlah = {}; this.kejadian = []; this.kosongkan();
  }

  kosongkan() {
    this.f.kosongkan(); for (const k of CAIR) this[`c_${k}`].fill(0); this.setengah.fill(0); this.kuning.fill(0); this.kerak.fill(0); this.basah = 0; this.telurTunggu = 0; this.desis = 0; this.sentuh = 0; this.genang = 0;
    this.utuh = []; // kuning telur yang belum pecah: {x, z, r}
    for (const k of Object.keys(JENIS)) this.jumlah[k] = 0; this.kejadian.length = 0; this.takar = takarKosong(); this.lantai = 1; this.rataMatang = this.rataHangus = this.rata = 0; this.gosong = false;
  }

  petak(x, z) { const i = Math.floor((x + LEBAR / 2) / this.sel), j = Math.floor((z + LEBAR / 2) / this.sel); if (i < 0 || j < 0 || i >= this.N || j >= this.N) return -1; const k = j * this.N + i; return this.dalam[k] ? k : -1; }

  // Butir padat baru, posisi dunia. `sifat` mengisi nilai awalnya.
  tambah(jenis, p, v, sifat = {}) {
    const i = this.f.tambah(p[0], p[1], p[2], v[0], v[1], v[2]); if (i < 0) return -1;
    this.jenis[i] = JENIS[jenis]; this.saus[i] = sifat.saus ?? 0; this.kecap[i] = sifat.kecap ?? 0; this.bumbu[i] = sifat.bumbu ?? 0; this.minyak[i] = sifat.minyak ?? 0; this.panas[i] = sifat.panas ?? 0.12; this.matang[i] = sifat.matang ?? 0; this.umur[i] = this.hangus[i] = this.lama[i] = 0; this.jumlah[jenis]++;
    this.suhu = Math.max(0.12, this.suhu - (jenis === 'telur' ? 0 : 0.00028)); this.basah = Math.min(1.5, this.basah + { nasi: 0.0007, telur: 0.0008, sawi: 0.007, kol: 0.007, tauge: 0.007, ayam: 0.003, mi: 0.002 }[jenis] * (1700 / this.f.kapasitas)); return i;
  }

  buang(i) { const l = this.f.n - 1; if (this.jenis[i] === JENIS.nasi || this.jenis[i] === JENIS.mi) { const s = 1 - 1 / this.pokok; for (const b in this.takar) this.takar[b] *= s; this.lantai = s ? this.lantai * s : 1; } // nasi dan mi yang diambil membawa bumbunya, jadi rasa sisanya tetap
    this.jumlah[NAMA[this.jenis[i]]]--; for (const a of [this.jenis, this.saus, this.kecap, this.bumbu, this.minyak, this.panas, this.matang, this.umur, this.hangus, this.lama]) a[i] = a[l]; this.f.buang(i); }
  // nasi dan mi dihitung sama: mi boleh ditambahkan (nasi goreng mawut), boleh juga tidak
  get pokok() { return this.jumlah.nasi + this.jumlah.mi; }
  // isinya cukup, jadi boleh dibungkus, walau belum matang atau rasanya belum pas
  get cukup() { return this.pokok >= 0.05 * this.f.kapasitas; }
  // bumbu masuk ke wajan; 1 = satu sentuhan
  bumbuMasuk(id, sentuhan) { if (id in this.takar) this.takar[id] += sentuhan; }
  // banyaknya nasi dan mi dalam bungkus. Sebelum nasinya masuk, takarannya dianggap untuk satu bungkus
  get porsi() { return Math.max(this.lantai, this.pokok / this.satu); }
  get nilai() { return nilai({ matang: this.rataMatang, hangus: this.rataHangus, gosong: this.gosong, takar: this.takar, porsi: this.porsi, rata: this.rata }); }

  // Cairan jatuh di (x, z) relatif wajan sebanyak `ml`. Kalau ada makanan di bawahnya, sebagian besar melapisi makanan itu dulu.
  tuang(jenis, x, z, ml, W, jari = 0.014) {
    let mm3 = ml * 1000; const { f } = this;
    if (jenis === 'saus' || jenis === 'kecap') {
      const kena = this._k ??= []; kena.length = 0; let atas = -1; const px = W.p[0] + x, pz = W.p[2] + z, j2 = (jari * 1.5) ** 2;
      for (let i = 0, j = 0; i < f.n; i++, j += 3) { const dx = f.x[j] - px, dz = f.x[j + 2] - pz; if (dx * dx + dz * dz < j2) { kena.push(i); atas = Math.max(atas, f.x[j + 1]); } }
      if (kena.length > 2) { // lapisan paling atas menampung, sisanya menetes di sela-sela
        const a = this[jenis]; let muat = 0; for (const i of kena) if (f.x[i * 3 + 1] > atas - f.r * 5) muat += Math.max(0, 2.4 - a[i]);
        const beri = Math.min(muat, mm3 * 0.86 / this.kap); if (muat > 0) for (const i of kena) if (f.x[i * 3 + 1] > atas - f.r * 5) a[i] += beri * Math.max(0, 2.4 - a[i]) / muat; mm3 -= beri * this.kap;
      }
    }
    this.sebar(jenis, x, z, mm3, jari); this.suhu = Math.max(0.12, this.suhu - ml * (jenis === 'minyak' ? 0.0006 : 0.0022)); if (jenis !== 'minyak') { this.basah = Math.min(1.5, this.basah + ml * 0.05); this.siraman += ml * jepit((this.suhu - 0.28) * 2, 0, 1); }
  }

  sebar(jenis, x, z, mm3, jari) {
    const c = this[`c_${jenis}`], s = this.sel, R = Math.ceil(jari / s) + 1, i0 = Math.floor((x + LEBAR / 2) / s), j0 = Math.floor((z + LEBAR / 2) / s), daftar = []; let jml = 0;
    for (let j = j0 - R; j <= j0 + R; j++) for (let i = i0 - R; i <= i0 + R; i++) { if (i < 0 || j < 0 || i >= this.N || j >= this.N) continue; const k = j * this.N + i; if (!this.dalam[k]) continue; const dx = (i + 0.5) * s - LEBAR / 2 - x, dz = (j + 0.5) * s - LEBAR / 2 - z, w = Math.exp(-(dx * dx + dz * dz) / (jari * jari)); daftar.push(k, w); jml += w; }
    if (!jml) return; const t = mm3 / this.luas / jml;
    for (let q = 0; q < daftar.length; q += 2) { const k = daftar[q], d = t * daftar[q + 1]; if (jenis === 'telur' && d > 0) { const l = c[k]; this.setengah[k] *= l / (l + d); } c[k] += d; }
  }

  // Sesendok bumbu halus: bubur bawang menumpuk lunak, minyak rendamannya merembes ke sekelilingnya
  bumbui(x, z, ml, W) { this.tuang('bumbu', x, z, ml, W, 0.0135); this.sebar('minyak', x, z, ml * 260, 0.025); this.siraman += 5 * jepit((this.suhu - 0.28) * 2, 0, 1); }

  // Isi telur jatuh utuh: putih melebar, kuning masih bulat
  telur(x, z) { this.tuang('telur', x, z, 46, null, 0.026); this.utuh.push({ x, z, r: 0.0165, umur: 0 }); this.kejadian.push('telur'); }

  maju(dt, W, S, kecSutil) {
    if (dt <= 0) return; const { f, N } = this, target = [0.5, 0.78, 1][this.api], isi = f.n / f.kapasitas;
    this.suhu += (target - this.suhu) * dt * (0.55 - 0.25 * isi); const T = this.suhu; this.basah *= Math.exp(-dt * (0.12 + 0.42 * T));
    this.alir(dt, W); this.sutil(dt, W, S, kecSutil); this.butir(dt, W, T); this.masakCairan(dt, T);
    const olah = jepit(this.sentuh / (f.kapasitas * 0.11), 0, 1), g = jepit(this.genang / 220, 0, 1), minyak = this.adaMinyak;
    this.desis += (jepit((T - 0.28) * 1.6, 0, 1) * jepit(0.10 * minyak + 0.34 * olah + 0.30 * g + this.basah * 0.75, 0, 1) - this.desis) * Math.min(1, dt * 7);
  }

  // Cairan mencari tempat rendah; wajan yang miring membuatnya berpindah
  alir(dt, W) {
    const { N, alas, dalam, daftar, c_minyak: o, c_telur: e, c_saus: s, c_kecap: k, c_bumbu: b, setengah: m, kuning: y } = this, q = W.q, mx = 2 * (q[0] * q[1] + q[3] * q[2]) * this.sel * 1000, mz = 2 * (q[1] * q[2] - q[3] * q[0]) * this.sel * -1000;
    const ulang = 2, laju = Math.min(1.3, dt * 60); let ada = 0; for (let a = 0; a < daftar.length; a++) { const i = daftar[a]; if (o[i] + e[i] + s[i] + k[i] > 0.02) { ada = 1; break; } } if (!ada) return;
    for (let u = 0; u < ulang; u++) for (let a = 0; a < daftar.length; a++) {
      const i = daftar[a], hi = o[i] + e[i] + s[i] + k[i] + b[i];
      for (let d = 0; d < 2; d++) {
        const j = d ? i + N : i + 1; if (!dalam[j]) continue; const hj = o[j] + e[j] + s[j] + k[j] + b[j]; if (hi + hj < 0.04) continue;
        const beda = alas[i] + hi - alas[j] - hj + (d ? mz : mx), dari = beda > 0 ? i : j, ke = beda > 0 ? j : i, h = beda > 0 ? hi : hj; if (h < 0.05) continue;
        const f = Math.min(0.2, Math.abs(beda) * 0.085) * laju; // bagian yang pindah
        // lapisan tipis lengket, tidak ikut mengalir
        if (o[dari] > 0.07) { const g = (o[dari] - 0.07) * f; o[dari] -= g; o[ke] += g; }
        if (s[dari] > 0.25) { const g = (s[dari] - 0.25) * f * 0.4; s[dari] -= g; s[ke] += g; }
        if (k[dari] > 0.16) { const g = (k[dari] - 0.16) * f * 0.65; k[dari] -= g; k[ke] += g; }
        const cair = Math.max(0, 1 - m[dari] * 2.6); if (e[dari] > 0.5 && cair > 0) { const g = (e[dari] - 0.5) * f * 0.55 * cair, l = e[ke], y1 = y[dari] * g / e[dari]; m[ke] = (m[ke] * l + m[dari] * g) / (l + g); e[dari] -= g; e[ke] += g; y[dari] -= y1; y[ke] += y1; }
      }
    }
    for (const t of this.utuh) { const l = Math.hypot(t.x, t.z), i = this.petak(t.x, t.z), c = i < 0 ? 1 : Math.max(0, 1 - m[i] * 3); t.umur += dt; if (l > 0.02) { const g = Math.min(l, 0.05 * c * dt); t.x -= t.x / l * g; t.z -= t.z / l * g; } }
    for (let i = 0; i < this.utuh.length; i++) for (let j = 0; j < i; j++) { const A = this.utuh[i], B = this.utuh[j], dx = A.x - B.x, dz = A.z - B.z, l = Math.hypot(dx, dz) || 1e-4, p = A.r + B.r - l; if (p > 0) { A.x += dx / l * p / 2; A.z += dz / l * p / 2; B.x -= dx / l * p / 2; B.z -= dz / l * p / 2; } }
  }

  // Bilah sutil menyeret cairan dan memecah telur yang mulai mengeras
  sutil(dt, W, S, v) {
    this.gesek = 0; if (!S.aktif) return; const px = S.p[0] - W.p[0], pz = S.p[2] - W.p[2], kec = Math.hypot(v[0], v[2]); if (S.p[1] - W.p[1] > 0.075 + (px * px + pz * pz) / (2 * WAJAN.Rs) || kec < 0.02) return;
    const { sel: s, N, dalam } = this, q = S.q, ax = 1 - 2 * (q[1] ** 2 + q[2] ** 2), az = 2 * (q[0] * q[2] - q[3] * q[1]), la = Math.hypot(ax, az) || 1, ux = ax / la, uz = az / la, dx = v[0] / kec, dz = v[2] / kec, L = BILAH.lebar + 0.006, T = 0.017, R = Math.ceil(L / s) + 1;
    const i0 = Math.floor((px + LEBAR / 2) / s), j0 = Math.floor((pz + LEBAR / 2) / s), pindah = Math.min(0.85, kec * dt / s * 0.9), ti = Math.round(dx * 1.45), tj = Math.round(dz * 1.45), kerik = Math.min(1, kec / 0.25);
    for (let j = j0 - R; j <= j0 + R; j++) for (let i = i0 - R; i <= i0 + R; i++) {
      if (i < 1 || j < 1 || i >= N - 1 || j >= N - 1) continue; const k = j * N + i; if (!dalam[k]) continue;
      const x = (i + 0.5) * s - LEBAR / 2 - px, z = (j + 0.5) * s - LEBAR / 2 - pz, a = x * ux + z * uz, b = -x * uz + z * ux; if (Math.abs(a) > L || Math.abs(b) > T) continue;
      const t = (j + tj) * N + i + ti, ok = t >= 0 && t < N * N && dalam[t];
      if (ok) for (const n of ['minyak', 'saus', 'kecap', 'bumbu']) { const c = this[`c_${n}`], g = c[k] * pindah * (n === 'minyak' ? 0.55 : 0.8); if (g > 0) { c[k] -= g; c[t] += g; this.gesek += g; } }
      const e = this.c_telur[k]; this.kerak[k] *= 1 - 0.25 * dt * kerik;
      if (e > 0.02) {
        const m = this.setengah[k];
        if (m > 0.16 || (m > 0.04 && f_ada(this.f))) { const g = e * Math.min(1, dt * 16 * kerik), y = this.kuning[k] * g / e; this.c_telur[k] -= g; this.kuning[k] -= y; this.telurTunggu += g * this.luas; this._mt = (this._mt ?? m) * 0.8 + m * 0.2; if (this.c_telur[k] < 0.06) this.c_telur[k] = 0; }
        else if (ok) { const g = e * pindah * 0.5, l = this.c_telur[t], y = this.kuning[k] * g / e; this.setengah[t] = (this.setengah[t] * l + m * g) / (l + g || 1); this.c_telur[k] -= g; this.c_telur[t] += g; this.kuning[k] -= y; this.kuning[t] += y; }
      }
    }
    for (let i = this.utuh.length - 1; i >= 0; i--) { const t = this.utuh[i]; if (Math.hypot(t.x - px, t.z - pz) < L * 0.8 + t.r) { this.pecahkan(t); this.utuh.splice(i, 1); } }
    // tiap cukup telur terkumpul di depan bilah, jadilah satu gumpalan
    const isi = 4 / 3 * Math.PI * (this.f.r * 1000) ** 3 * 0.95; let n = 0;
    while (this.telurTunggu > isi && n < 7) { this.telurTunggu -= isi; n++; const a = (Math.random() * 2 - 1) * BILAH.lebar, x = px + ux * a + dx * 0.02, z = pz + uz * a + dz * 0.02, y = WAJAN.Rs - Math.sqrt(Math.max(0.01, WAJAN.Rs ** 2 - x * x - z * z)); this.tambah('telur', [W.p[0] + x, W.p[1] + y + this.f.r * (1.1 + n * 0.6), W.p[2] + z], [v[0] * 0.8, 0.12, v[2] * 0.8], { matang: this._mt ?? 0.3, panas: 0.6 }); }
  }
  pecahkan(t) { const n = this.sel, R = Math.ceil(0.03 / n); for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) { const d = Math.hypot(i, j) * n; if (d > 0.03) continue; const k = this.petak(t.x + i * n, t.z + j * n); if (k >= 0 && this.c_telur[k] > 0.1) this.kuning[k] = Math.min(this.c_telur[k], this.kuning[k] + 3.4 * Math.exp(-((d / 0.016) ** 2))); } }

  // Tiap butir: panas, matang, menyerap cairan di bawahnya, dan menulari tetangganya
  butir(dt, W, T) {
    const { f, jenis, saus, kecap, bumbu, minyak, panas, matang, c_minyak, c_saus, c_kecap, c_bumbu, c_telur } = this, { x, v, r, n, pasang, np } = f, Rs = WAJAN.Rs, q = [-W.q[0], -W.q[1], -W.q[2], W.q[3]], batas = (Rs - r * 1.45) ** 2, luas = this.luas, kap = this.kap; let sentuh = 0;
    const serap = 1 - Math.exp(-dt * 1.4), hangat = 1 - Math.exp(-dt * 0.9), dingin = 1 - Math.exp(-dt * 0.05), telur = JENIS.telur, nasi = JENIS.nasi, mie = JENIS.mi;
    // hangus: hanya butir yang menempel di wajan panas. Cepat kalau didiamkan, pelan kalau terus diaduk tapi sudah terlalu lama; api kecil tidak menghanguskan
    const { hangus, lama } = this, bakar = this.aman || T <= 0.52 ? 0 : dt * ((T - 0.5) / 0.5) ** 2.5 * (1 - 0.55 * Math.min(1, this.basah)); let jm = 0, jh = 0, jn = 0, jr = 0;
    for (let i = 0, j = 0; i < n; i++, j += 3) {
      this.umur[i] += dt; const ex = x[j] - W.p[0], ey = x[j + 1] - W.p[1], ez = x[j + 2] - W.p[2];
      const tx = 2 * (q[1] * ez - q[2] * ey), ty = 2 * (q[2] * ex - q[0] * ez), tz = 2 * (q[0] * ey - q[1] * ex), a = ex + q[3] * tx + q[1] * tz - q[2] * ty, b = ey + q[3] * ty + q[2] * tx - q[0] * tz, c = ez + q[3] * tz + q[0] * ty - q[1] * tx;
      const l2 = a * a + (b - Rs) ** 2 + c * c;
      if (l2 > batas && b < 0.11) {
        sentuh++; panas[i] += (T - panas[i]) * hangat; const k = this.petak(a, c), gerak = Math.min(1, Math.hypot(v[j], v[j + 1], v[j + 2]) / 0.12);
        lama[i] = gerak < 0.25 ? lama[i] + dt : Math.max(0, lama[i] - dt * 6); if (bakar) hangus[i] = Math.min(1, hangus[i] + bakar * matang[i] * (0.015 * jepit((lama[i] - 2.5) / 5, 0, 1) + (matang[i] >= 1 ? 0.007 : 0)));
        if (k >= 0) {
          const g = serap * (0.25 + 1.9 * gerak), am = (arr, sat, maks) => { const h = arr[k]; if (h < 0.004) return 0; const t = Math.min(h, Math.max(0, h * Math.min(0.9, g)), Math.max(0, maks) * kap / luas); arr[k] -= t; return t * luas / kap * sat; };
          saus[i] += am(c_saus, 1, 2 - saus[i]); kecap[i] += am(c_kecap, 1, 2 - kecap[i]); bumbu[i] += am(c_bumbu, 1, 2 - bumbu[i]); minyak[i] += am(c_minyak, 1, (jenis[i] === nasi ? 0.7 : 0.35) - minyak[i]);
          if (jenis[i] === nasi && c_telur[k] > 0.3 && this.setengah[k] < 0.5 && gerak > 0.4) { const t = Math.min(c_telur[k], 0.25); c_telur[k] -= t; this.kuning[k] *= 0.9; this.telurTunggu += t * luas; }
        }
      } else { panas[i] += (0.1 - panas[i]) * dingin; lama[i] = Math.max(0, lama[i] - dt * 2); }
      // kelebihan saus menetes
      if (saus[i] > 1.7) { const k = this.petak(a, c), t = (saus[i] - 1.7) * serap; saus[i] -= t; if (k >= 0) c_saus[k] += t * kap / luas; }
      if (kecap[i] > 1.7) { const k = this.petak(a, c), t = (kecap[i] - 1.7) * serap; kecap[i] -= t; if (k >= 0) c_kecap[k] += t * kap / luas; }
      const p = panas[i] > 0.3 ? (panas[i] - 0.3) / 0.7 : 0, y = jenis[i]; if (p > 0) matang[i] = Math.min(1, matang[i] + dt * p * (y === telur ? 0.5 : y === nasi ? 0.045 : y === mie ? 0.07 : y === JENIS.ayam ? 0.1 : 0.16)); if (y === nasi || y === mie) { jm += matang[i]; jh += hangus[i]; jn++; if (this.saus[i] + this.kecap[i] * 1.5 > 0.2) jr++; }
    }
    this.rataMatang = jn ? jm / jn : 0; this.rataHangus = jn ? jh / jn : 0; this.rata = jn ? jr / jn : 0; if (this.rataHangus >= HANGUS) this.gosong = true; // yang sudah gosong tidak bisa diselamatkan dengan nasi baru
    this.sentuh = sentuh;
    // bumbu berpindah hanya kalau butir saling bergesek, jadi yang tidak teraduk tetap putih
    for (let k = 0; k < np; k += 2) {
      const i = pasang[k], t = pasang[k + 1]; if (i >= n || t >= n) continue; const a = i * 3, b = t * 3, ex = v[a] - v[b], ey = v[a + 1] - v[b + 1], ez = v[a + 2] - v[b + 2], u = ex * ex + ey * ey + ez * ez;
      const dp = (panas[i] - panas[t]) * Math.min(0.3, dt * 0.8); panas[i] -= dp; panas[t] += dp; if (u < 1e-5) continue;
      const g = Math.min(0.42, Math.sqrt(u) * dt * 60); let d = (saus[i] - saus[t]) * g; saus[i] -= d; saus[t] += d; d = (kecap[i] - kecap[t]) * g; kecap[i] -= d; kecap[t] += d; d = (bumbu[i] - bumbu[t]) * g; bumbu[i] -= d; bumbu[t] += d; d = (minyak[i] - minyak[t]) * g; minyak[i] -= d; minyak[t] += d;
    }
  }

  masakCairan(dt, T) {
    const { daftar, c_minyak: o, c_telur: e, c_saus: s, c_kecap: k, c_bumbu: b, setengah: m, kerak: r } = this, p = Math.max(0, T - 0.3) / 0.7, me = dt * p * 0.55, uap = 1 - Math.exp(-dt * 0.12 * p); let g = 0, mi = 0;
    for (let a = 0; a < daftar.length; a++) { const i = daftar[a]; if (e[i] > 0) { m[i] = Math.min(1, m[i] + me / (0.6 + e[i] * 0.16)); if (m[i] < 0.9) g++; } else m[i] = 0; const h = s[i] + k[i] + b[i]; if (h > 0.004) { const t = h * uap; s[i] *= 1 - uap; k[i] *= 1 - uap; b[i] *= 1 - uap * 0.4; r[i] = Math.min(0.5, r[i] + t * 0.35); if (h > 0.05) g++; } if (o[i] > 0.05) mi++; }
    this.genang = g * (4096 / (this.N * this.N)); this.adaMinyak = jepit(mi * (4096 / (this.N * this.N)) / 300, 0, 1);
  }

  // Ringkasan untuk uji dan petunjuk langkah
  ringkas() { const { f, jenis } = this, h = { n: f.n, suhu: +this.suhu.toFixed(2), desis: +this.desis.toFixed(2) }, a = [0, 0, 0, 0, 0]; let n = 0, v = 0; for (let i = 0; i < f.n; i++) if (jenis[i] === 0) { n++; a[0] += this.saus[i]; a[1] += this.saus[i] ** 2; a[2] += this.kecap[i]; a[3] += this.matang[i]; if (this.saus[i] < 0.15) a[4]++; } if (n) { v = Math.sqrt(Math.max(0, a[1] / n - (a[0] / n) ** 2)); Object.assign(h, { nasi: n, saus: +(a[0] / n).toFixed(2), rataan: +(v / (a[0] / n + 1e-6)).toFixed(2), putih: +(a[4] / n).toFixed(2), kecap: +(a[2] / n).toFixed(2) }); } for (const c of CAIR) h[`ml_${c}`] = +(this[`c_${c}`].reduce((p, q) => p + q, 0) * this.luas / 1000).toFixed(1); return h; }
}
const f_ada = (f) => f.n > 200;
