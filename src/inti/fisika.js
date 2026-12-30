// Fisika butiran nasi: bola-bola kecil (gumpalan butir) di dalam wajan,
// didorong bilah sutil, dan dilempar oleh gerakan wajan.
// Tidak bergantung pada grafis, jadi bisa diuji sendiri (uji/fisika.mjs).

export const WAJAN = { R: 0.3, D: 0.14 }; // jari-jari bibir dan kedalaman
WAJAN.Rs = (WAJAN.R ** 2 + WAJAN.D ** 2) / (2 * WAJAN.D);
export const BILAH = { lebar: 0.05, tebal: 0.003, panjang: 0.056 }; // setengah ukuran

// Kisi pencari tetangga: kotak selebar 2,3 jari-jari di sekitar wajan. Butir yang tercecer jauh masuk ke kotak paling pinggir
const KX = 66, KY = 50, KZ = 66, LANGKAH_X = KY * KZ, LUAR = [];
for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (let d = -1; d <= 1; d++) LUAR.push(a * LANGKAH_X + b * KZ + d);
const TIDUR = 60, serupa = (A, B) => { for (let i = 0; i < 3; i++) if (Math.abs(A.p[i] - B.p[i]) > 2e-6) return false; for (let i = 0; i < 4; i++) if (Math.abs(A.q[i] - B.q[i]) > 2e-6) return false; return true; };
const TETANGGA = Int32Array.from(LUAR), jepitKotak = (v, n) => (v < 1 ? 1 : v > n - 2 ? n - 2 : v | 0);
// Angka penentu rasa: gesekan antarbutir, ke wajan, ke bilah, batas diam (m/s), tegaknya bilah saat mendorong (rad),
// jangkauan tambahan di tepi bilah (m), dan tinggi sutil melayang saat tidak menekan (m): lebih rendah dari 5 cm sudah menyenggol nasi
export const RASA = { butir: 0.55, wajan: 0.34, bilah: 0.6, diam: 0.035, tegak: 1.24, tepi: 0.027, layang: 0.055 };
const putar = (q, x, y, z, o) => { // o = q * v
  const [a, b, c, w] = q, tx = 2 * (b * z - c * y), ty = 2 * (c * x - a * z), tz = 2 * (a * y - b * x);
  o[0] = x + w * tx + b * tz - c * ty; o[1] = y + w * ty + c * tx - a * tz; o[2] = z + w * tz + a * ty - b * tx; return o;
};
// matriks putar 3x3 dari kuaternion; kebalikannya dibaca menurut kolom. Ditulis tanpa larik sementara karena dipakai ribuan kali per frame
const matriks = (q, m) => {
  const a = q[0], b = q[1], c = q[2], w = q[3], xx = a * a * 2, yy = b * b * 2, zz = c * c * 2, xy = a * b * 2, xz = a * c * 2, yz = b * c * 2, wx = w * a * 2, wy = w * b * 2, wz = w * c * 2;
  m[0] = 1 - yy - zz; m[1] = xy - wz; m[2] = xz + wy; m[3] = xy + wz; m[4] = 1 - xx - zz; m[5] = yz - wx; m[6] = xz - wy; m[7] = yz + wx; m[8] = 1 - xx - yy; return m;
};
const MW = new Float64Array(9), MWa = new Float64Array(9), MS = new Float64Array(9), MSa = new Float64Array(9);
const campur = (A, B, t) => {
  const s = A.q[0] * B.q[0] + A.q[1] * B.q[1] + A.q[2] * B.q[2] + A.q[3] * B.q[3] < 0 ? -1 : 1;
  const q = [0, 1, 2, 3].map((i) => A.q[i] * (1 - t) + B.q[i] * t * s), l = Math.hypot(...q);
  return { p: [0, 1, 2].map((i) => A.p[i] + (B.p[i] - A.p[i]) * t), q: q.map((v) => v / l), aktif: B.aktif };
};

export class Butiran {
  constructor(n, r, acak) {
    this.kapasitas = n; this.n = n; this.r = r; this.acak = acak; // n = butir yang sedang ada di permainan
    this.x = new Float64Array(n * 3); this.x0 = new Float64Array(n * 3); this.v = new Float64Array(n * 3); // presisi ganda: angka JavaScript memang begitu, jadi tidak perlu diubah bolak-balik
    this.q = new Float32Array(n * 4); this.w = new Float64Array(n * 3); this.kena = new Uint8Array(n);
    this.gelap = new Float32Array(n); this._g = new Float32Array(n);
    this.kepala = new Int32Array(KX * LANGKAH_X).fill(-1); this.lanjut = new Int32Array(n); this.kotak = new Int32Array(n);
    this.pasang = new Int32Array(n * 24); this.np = 0;
    this.jatuh = new Float32Array(n);
    this.kontakSutil = 0; this.sisa = 0; this.tenang = 0;
  }

  kosongkan() { this.tenang = 0; this.n = 0; this.np = 0; this.kontakSutil = 0; }

  // Satu butir baru masuk; hasilnya nomor butir, atau -1 bila wajan sudah penuh
  tambah(px, py, pz, vx = 0, vy = 0, vz = 0) {
    if (this.n >= this.kapasitas) return -1; this.tenang = 0; const i = this.n++, j = i * 3, k = i * 4, { acak } = this;
    this.x[j] = this.x0[j] = px; this.x[j + 1] = this.x0[j + 1] = py; this.x[j + 2] = this.x0[j + 2] = pz; this.v[j] = vx; this.v[j + 1] = vy; this.v[j + 2] = vz;
    const q = [acak() - 0.5, acak() - 0.5, acak() - 0.5, acak() - 0.5], l = Math.hypot(...q); for (let m = 0; m < 4; m++) this.q[k + m] = q[m] / l;
    this.w[j] = (acak() - 0.5) * 12; this.w[j + 1] = (acak() - 0.5) * 12; this.w[j + 2] = (acak() - 0.5) * 12; this.kena[i] = 0; this.gelap[i] = 0; this.jatuh[i] = 0; return i;
  }

  // Butir ke-i diambil dari wajan; tempatnya diisi butir terakhir
  buang(i) {
    const l = --this.n; this.np = this.tenang = 0; if (i === l) return; for (const a of [this.x, this.x0, this.v, this.w]) a.copyWithin(i * 3, l * 3, l * 3 + 3); this.q.copyWithin(i * 4, l * 4, l * 4 + 4); for (const a of [this.kena, this.gelap, this._g, this.jatuh]) a[i] = a[l];
  }

  isi(pusat) {
    this.n = this.kapasitas; this.tenang = 0; const { n, x, acak } = this;
    for (let i = 0; i < n; i++) {
      const a = acak() * 6.283, d = 0.14 * Math.sqrt(acak());
      x[i * 3] = pusat[0] + Math.cos(a) * d; x[i * 3 + 1] = pusat[1] + 0.04 + acak() * 0.16; x[i * 3 + 2] = pusat[2] + Math.sin(a) * d;
      const q = [acak() - 0.5, acak() - 0.5, acak() - 0.5, acak() - 0.5], l = Math.hypot(...q); for (let k = 0; k < 4; k++) this.q[i * 4 + k] = q[k] / l;
    }
    this.v.fill(0);
  }

  // Majukan simulasi. Posisi wajan dan sutil diberikan di awal dan akhir frame.
  maju(dt, W0, W1, S0, S1) {
    // dua langkah per frame di 60 FPS. Paling banyak empat: kalau perangkatnya kewalahan, menambah langkah justru membuatnya makin lambat
    const h = 1 / 120; this.sisa = Math.min(this.sisa + dt, h * 4.5);
    const m = Math.floor(this.sisa / h + 1e-6); if (!m) return 0; this.sisa = Math.max(0, this.sisa - m * h);
    if (S0.aktif !== S1.aktif || (S1.aktif && !serupa(S0, S1)) || !serupa(W0, W1)) this.tenang = 0; else if (this.tenang > TIDUR) { this.kontakSutil = 0; return m; } // semua butir sudah diam: tidak ada yang perlu dihitung
    let wa = W0, sa = S0;
    for (let k = 1; k <= m; k++) { const wb = campur(W0, W1, k / m), sb = campur(S0, S1, k / m); this.sub(h, wa, wb, sa, sb); wa = wb; sa = sb; }
    this.hitungGelap(); return m;
  }

  sub(h, Wa, W, Sa, S) {
    const { n, r, x, x0, v, kepala, lanjut, pasang, kena } = this, R = WAJAN.R, D = WAJAN.D, Rs = WAJAN.Rs;
    const U = putar(W.q, 0, 1, 0, [0, 0, 0]);
    const wx = W.p[0], wy = W.p[1], wz = W.p[2];
    for (let i = 0, j = 0; i < n; i++, j += 3) {
      v[j + 1] -= 9.81 * h;
      // di atas bibir wajan: dituntun pelan ke tengah supaya tidak berhamburan
      const dx = x[j] - wx, dy = x[j + 1] - wy, dz = x[j + 2] - wz, hh = dx * U[0] + dy * U[1] + dz * U[2];
      const ax = dx - U[0] * hh, ay = dy - U[1] * hh, az = dz - U[2] * hh, rho = Math.sqrt(ax * ax + ay * ay + az * az);
      if (hh > D * 0.6 && rho > R * 0.72) { const f = (rho - R * 0.72) * 60 * h / rho; v[j] -= ax * f; v[j + 2] -= az * f; }
      x0[j] = x[j]; x0[j + 1] = x[j + 1]; x0[j + 2] = x[j + 2];
      x[j] += v[j] * h; x[j + 1] += v[j + 1] * h; x[j + 2] += v[j + 2] * h; kena[i] = 0;
    }
    // cari tetangga
    const c = 2.3 * r, ic = 1 / c, lim = c * c, kotak = this.kotak, maks = pasang.length - 2, ax = KX / 2 - wx * ic, ay = 12 - wy * ic, az = KZ / 2 - wz * ic; let np = 0;
    for (let i = 0, j = 0; i < n; i++, j += 3) {
      const xi = x[j], yi = x[j + 1], zi = x[j + 2], k = jepitKotak(xi * ic + ax, KX) * LANGKAH_X + jepitKotak(yi * ic + ay, KY) * KZ + jepitKotak(zi * ic + az, KZ);
      for (let e = 0; e < 27; e++) for (let t = kepala[k + TETANGGA[e]]; t !== -1; t = lanjut[t]) {
        const u = t * 3, ex = xi - x[u], ey = yi - x[u + 1], ez = zi - x[u + 2];
        if (ex * ex + ey * ey + ez * ez < lim && np < maks) { pasang[np++] = i; pasang[np++] = t; }
      }
      lanjut[i] = kepala[k]; kepala[k] = i; kotak[i] = k;
    }
    for (let i = 0; i < n; i++) kepala[kotak[i]] = -1; // cukup kotak yang terpakai yang dikosongkan
    this.np = np;
    const dd = 2 * r, dd2 = dd * dd; let ks = 0;
    const hx = BILAH.lebar + RASA.tepi, hy = BILAH.tebal + r, hz = BILAH.panjang + RASA.tepi, jang = (hx + hz) ** 2;
    matriks(W.q, MW); matriks(Wa.q, MWa); matriks(S.q, MS); matriks(Sa.q, MSa); const w0 = MW[0], w1 = MW[1], w2 = MW[2], w3 = MW[3], w4 = MW[4], w5 = MW[5], w6 = MW[6], w7 = MW[7], w8 = MW[8], wax = Wa.p[0], way = Wa.p[1], waz = Wa.p[2];
    const cx = wx + w1 * Rs, cy = wy + w4 * Rs, cz = wz + w7 * Rs, batas = Rs - r, batas2 = batas * batas, sx = S.p[0], sy = S.p[1], sz = S.p[2], sax = Sa.p[0], say = Sa.p[1], saz = Sa.p[2]; // c = pusat bola yang membentuk mangkuk wajan
    for (let it = 0; it < 3; it++) {
      for (let k = 0; k < np; k += 2) {
        const i = pasang[k] * 3, t = pasang[k + 1] * 3;
        let ex = x[i] - x[t], ey = x[i + 1] - x[t + 1], ez = x[i + 2] - x[t + 2]; const q2 = ex * ex + ey * ey + ez * ez;
        if (q2 >= dd2 || q2 < 1e-12) continue;
        const l = Math.sqrt(q2), pen = dd - l, f = pen * 0.5 / l; ex *= f; ey *= f; ez *= f;
        x[i] += ex; x[i + 1] += ey; x[i + 2] += ez; x[t] -= ex; x[t + 1] -= ey; x[t + 2] -= ez;
        // gesekan antarbutir
        const nx = ex / (pen * 0.5), ny = ey / (pen * 0.5), nz = ez / (pen * 0.5);
        let tx = x[i] - x0[i] - x[t] + x0[t], ty = x[i + 1] - x0[i + 1] - x[t + 1] + x0[t + 1], tz = x[i + 2] - x0[i + 2] - x[t + 2] + x0[t + 2];
        const vn = tx * nx + ty * ny + tz * nz; tx -= vn * nx; ty -= vn * ny; tz -= vn * nz;
        const tl = Math.sqrt(tx * tx + ty * ty + tz * tz); if (tl > 1e-9) { const g = Math.min(1, pen * RASA.butir / tl) * 0.5; x[i] -= tx * g; x[i + 1] -= ty * g; x[i + 2] -= tz * g; x[t] += tx * g; x[t + 1] += ty * g; x[t + 2] += tz * g; }
        kena[pasang[k]] = kena[pasang[k + 1]] = 1;
      }
      // bilah sutil
      if (S.aktif) for (let i = 0, j = 0; i < n; i++, j += 3) {
        const ex = x[j] - sx, ey = x[j + 1] - sy, ez = x[j + 2] - sz; if (ex * ex + ey * ey + ez * ez > jang) continue;
        const a = MS[0] * ex + MS[3] * ey + MS[6] * ez, b = MS[1] * ex + MS[4] * ey + MS[7] * ez, d = MS[2] * ex + MS[5] * ey + MS[8] * ez; if (Math.abs(a) > hx || Math.abs(b) > hy + 0.012 || Math.abs(d) > hz) continue;
        const fx = x0[j] - sax, fy = x0[j + 1] - say, fz = x0[j + 2] - saz, a0 = MSa[0] * fx + MSa[3] * fy + MSa[6] * fz, b0 = MSa[1] * fx + MSa[4] * fy + MSa[7] * fz, d0 = MSa[2] * fx + MSa[5] * fy + MSa[8] * fz;
        const sisi = b0 >= 0 ? 1 : -1, py = hy - sisi * b; if (py <= 0) continue;
        if (it === 0) ks++;
        const px = hx - Math.abs(a), pz = hz - Math.abs(d); let nx = 0, ny = 0, nz = 0, pen = py;
        if (px * 2 < py && Math.abs(a0) > hx) { nx = Math.sign(a); pen = px; } else if (pz * 2 < py && Math.abs(d0) > hz) { nz = Math.sign(d); pen = pz; } else ny = sisi;
        // gesekan: ikut terbawa bilah
        let tx = a - a0, ty = b - b0, tz = d - d0; const vn = tx * nx + ty * ny + tz * nz; tx -= vn * nx; ty -= vn * ny; tz -= vn * nz;
        const tl = Math.sqrt(tx * tx + ty * ty + tz * tz), g = tl > 1e-9 ? Math.min(1, pen * RASA.bilah / tl) : 0, ux = nx * pen - tx * g, uy = ny * pen - ty * g, uz = nz * pen - tz * g;
        x[j] += MS[0] * ux + MS[1] * uy + MS[2] * uz; x[j + 1] += MS[3] * ux + MS[4] * uy + MS[5] * uz; x[j + 2] += MS[6] * ux + MS[7] * uy + MS[8] * uz; kena[i] = 1;
      }
      // mangkuk wajan
      for (let i = 0, j = 0; i < n; i++, j += 3) {
        const qx = x[j] - cx, qy = x[j + 1] - cy, qz = x[j + 2] - cz, l2 = qx * qx + qy * qy + qz * qz; if (l2 <= batas2) continue; // belum menyentuh dinding: jaraknya sama saja walau wajan miring
        const ex = x[j] - wx, ey = x[j + 1] - wy, ez = x[j + 2] - wz, a = w0 * ex + w3 * ey + w6 * ez, b = w1 * ex + w4 * ey + w7 * ez, d = w2 * ex + w5 * ey + w8 * ez;
        if (b < D + 0.004 && a * a + d * d < (R + r) * (R + r)) {
          const l = Math.sqrt(l2), pen = l - batas, nx = -a / l, ny = -(b - Rs) / l, nz = -d / l, fx = x0[j] - wax, fy = x0[j + 1] - way, fz = x0[j + 2] - waz;
          let tx = a - (MWa[0] * fx + MWa[3] * fy + MWa[6] * fz), ty = b - (MWa[1] * fx + MWa[4] * fy + MWa[7] * fz), tz = d - (MWa[2] * fx + MWa[5] * fy + MWa[8] * fz); const vn = tx * nx + ty * ny + tz * nz; tx -= vn * nx; ty -= vn * ny; tz -= vn * nz;
          const tl = Math.sqrt(tx * tx + ty * ty + tz * tz), g = tl > 1e-9 ? Math.min(1, pen * RASA.wajan / tl) : 0, ux = a + nx * pen - tx * g, uy = b + ny * pen - ty * g, uz = d + nz * pen - tz * g;
          x[j] = wx + w0 * ux + w1 * uy + w2 * uz; x[j + 1] = wy + w3 * ux + w4 * uy + w5 * uz; x[j + 2] = wz + w6 * ux + w7 * uy + w8 * uz; kena[i] = 1;
        }
      }
    }
    this.kontakSutil = ks;
    const ih = 1 / h, q = this.q, w = this.w; let cepat = 0, tercecer = false;
    for (let i = 0, j = 0, k = 0; i < n; i++, j += 3, k += 4) {
      let a = (x[j] - x0[j]) * ih, b = (x[j + 1] - x0[j + 1]) * ih, d = (x[j + 2] - x0[j + 2]) * ih; const sp = Math.sqrt(a * a + b * b + d * d); if (sp > cepat) cepat = sp;
      const f = sp > 3.6 ? 3.6 / sp : sp < RASA.diam ? 0.55 : kena[i] ? 0.994 : 0.999; a *= f; b *= f; d *= f; if (S.aktif) { if (b > 0.6) b = 0.6; const m = a * a + d * d; if (m > 0.8) { const e = Math.sqrt(0.8 / m); a *= e; d *= e; } } v[j] = a; // saat diaduk nasi tidak terlontar keluar wajan
      v[j + 1] = b; v[j + 2] = d;
      // putaran butir: menggelinding saat menyentuh, bebas saat di udara
      if (kena[i]) { const u = 0.35 / r, z = 0.25; w[j] += (d * u - w[j]) * z; w[j + 1] *= 1 - z; w[j + 2] += (-a * u - w[j + 2]) * z; }
      const wl = Math.abs(w[j]) + Math.abs(w[j + 1]) + Math.abs(w[j + 2]);
      if (wl > 0.4) {
        const e = 0.5 * h, wx_ = w[j] * e, wy_ = w[j + 1] * e, wz_ = w[j + 2] * e, qa = q[k], qb = q[k + 1], qc = q[k + 2], qd = q[k + 3];
        let na = qa + wx_ * qd + wy_ * qc - wz_ * qb, nb = qb + wy_ * qd + wz_ * qa - wx_ * qc, nc = qc + wz_ * qd + wx_ * qb - wy_ * qa, nd = qd - wx_ * qa - wy_ * qb - wz_ * qc; const l = 1 / Math.sqrt(na * na + nb * nb + nc * nc + nd * nd);
        q[k] = na * l; q[k + 1] = nb * l; q[k + 2] = nc * l; q[k + 3] = nd * l;
      }
      // tercecer keluar: jatuhkan lagi ke wajan setelah sebentar
      const lx = x[j] - wx, lz = x[j + 2] - wz;
      if (x[j + 1] < wy - 0.03 || lx * lx + lz * lz > 0.16) {
        if (x[j + 1] < -0.13 + r) { x[j + 1] = -0.13 + r; v[j] *= 0.8; v[j + 1] = 0; v[j + 2] *= 0.8; }
        tercecer = true; if ((this.jatuh[i] += h) > 1.2) { this.jatuh[i] = 0; const t = this.acak() * 6.28, m = 0.08 * this.acak(); x[j] = wx + Math.cos(t) * m; x[j + 1] = wy + 0.12; x[j + 2] = wz + Math.sin(t) * m; v[j] = v[j + 1] = v[j + 2] = 0; }
      } else this.jatuh[i] = 0;
    }
    if (cepat > 0.15 || tercecer) this.tenang = 0; else if (++this.tenang > TIDUR) v.fill(0, 0, n * 3); // butir yang masih di udara pasti lebih cepat dari ini dalam 60 langkah
  }

  // Lempar: wajan diangkat lalu berhenti, jadi nasi terus melayang ke atas; yang di tengah paling tinggi, dan butirnya merenggang
  lempar(W, kuat = 1) {
    this.tenang = 0;
    const { n, x, v, w, acak } = this, U = putar(W.q, 0, 1, 0, [0, 0, 0]);
    for (let i = 0, j = 0; i < n; i++, j += 3) {
      const dx = x[j] - W.p[0], dy = x[j + 1] - W.p[1], dz = x[j + 2] - W.p[2]; if (dx * dx + dz * dz > 0.1 || dy > 0.16 || dy < -0.02) continue;
      const tengah = Math.max(0, 1 - (dx * dx + dz * dz) / 0.034), a = acak();
      if (a < 0.1) continue; // sebagian kecil tertinggal
      const vy = (1.3 + 0.42 * tengah + 0.85 * (a - 0.45)) * kuat, T = 2 * vy / 9.81;
      v[j] = -dx * 0.3 / T + (acak() - 0.5) * 0.3; v[j + 1] = vy; v[j + 2] = -dz * 0.3 / T + (acak() - 0.5) * 0.3;
      w[j] = 9 + acak() * 14; w[j + 1] = (acak() - 0.5) * 12; w[j + 2] = (acak() - 0.5) * 12;
    }
    return U;
  }

  // Butir yang tertimbun dibuat lebih gelap
  hitungGelap() {
    const { n, x, pasang, np, gelap, _g } = this; _g.fill(0);
    for (let k = 0; k < np; k += 2) { const i = pasang[k], t = pasang[k + 1], dy = (x[i * 3 + 1] - x[t * 3 + 1]) / (2 * this.r); if (dy > 0.15) _g[t] += dy; else if (dy < -0.15) _g[i] -= dy; }
    for (let i = 0; i < n; i++) gelap[i] += (Math.min(1, _g[i] / 2.6) - gelap[i]) * 0.25;
  }
}
