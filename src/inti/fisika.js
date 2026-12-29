// Fisika butiran nasi: bola-bola kecil (gumpalan butir) di dalam wajan,
// didorong bilah sutil, dan dilempar oleh gerakan wajan.
// Tidak bergantung pada grafis, jadi bisa diuji sendiri (uji/fisika.mjs).

export const WAJAN = { R: 0.3, D: 0.14 }; // jari-jari bibir dan kedalaman
WAJAN.Rs = (WAJAN.R ** 2 + WAJAN.D ** 2) / (2 * WAJAN.D);
export const BILAH = { lebar: 0.05, tebal: 0.003, panjang: 0.056 }; // setengah ukuran

const HASH = 8192;
// Angka penentu rasa: gesekan antarbutir, ke wajan, ke bilah, batas diam (m/s), tegaknya bilah saat mendorong (rad),
// dan jangkauan tambahan di tepi bilah (m)
export const RASA = { butir: 0.55, wajan: 0.34, bilah: 0.6, diam: 0.035, tegak: 1.24, tepi: 0.027 };
const putar = (q, x, y, z, o) => { // o = q * v
  const [a, b, c, w] = q, tx = 2 * (b * z - c * y), ty = 2 * (c * x - a * z), tz = 2 * (a * y - b * x);
  o[0] = x + w * tx + b * tz - c * ty; o[1] = y + w * ty + c * tx - a * tz; o[2] = z + w * tz + a * ty - b * tx; return o;
};
const balik = (q, x, y, z, o) => putar([-q[0], -q[1], -q[2], q[3]], x, y, z, o);
const campur = (A, B, t) => {
  const s = A.q[0] * B.q[0] + A.q[1] * B.q[1] + A.q[2] * B.q[2] + A.q[3] * B.q[3] < 0 ? -1 : 1;
  const q = [0, 1, 2, 3].map((i) => A.q[i] * (1 - t) + B.q[i] * t * s), l = Math.hypot(...q);
  return { p: [0, 1, 2].map((i) => A.p[i] + (B.p[i] - A.p[i]) * t), q: q.map((v) => v / l), aktif: B.aktif };
};

export class Butiran {
  constructor(n, r, acak = Math.random) {
    this.kapasitas = n; this.n = n; this.r = r; this.acak = acak; // n = butir yang sedang ada di permainan
    this.x = new Float32Array(n * 3); this.x0 = new Float32Array(n * 3); this.v = new Float32Array(n * 3);
    this.q = new Float32Array(n * 4); this.w = new Float32Array(n * 3); this.kena = new Uint8Array(n);
    this.gelap = new Float32Array(n); this._g = new Float32Array(n);
    this.kepala = new Int32Array(HASH); this.lanjut = new Int32Array(n);
    this.pasang = new Int32Array(n * 24); this.np = 0;
    this.jatuh = new Float32Array(n);
    this.kontakSutil = 0; this.sisa = 0;
  }

  kosongkan() { this.n = 0; this.np = 0; this.kontakSutil = 0; }

  // Satu butir baru masuk; hasilnya nomor butir, atau -1 bila wajan sudah penuh
  tambah(px, py, pz, vx = 0, vy = 0, vz = 0) {
    if (this.n >= this.kapasitas) return -1; const i = this.n++, j = i * 3, k = i * 4, { acak } = this;
    this.x[j] = this.x0[j] = px; this.x[j + 1] = this.x0[j + 1] = py; this.x[j + 2] = this.x0[j + 2] = pz; this.v[j] = vx; this.v[j + 1] = vy; this.v[j + 2] = vz;
    const q = [acak() - 0.5, acak() - 0.5, acak() - 0.5, acak() - 0.5], l = Math.hypot(...q); for (let m = 0; m < 4; m++) this.q[k + m] = q[m] / l;
    this.w[j] = (acak() - 0.5) * 12; this.w[j + 1] = (acak() - 0.5) * 12; this.w[j + 2] = (acak() - 0.5) * 12; this.kena[i] = 0; this.gelap[i] = 0; this.jatuh[i] = 0; return i;
  }

  // Butir ke-i diambil dari wajan; tempatnya diisi butir terakhir
  buang(i) {
    const l = --this.n; this.np = 0; if (i === l) return; for (const a of [this.x, this.x0, this.v, this.w]) a.copyWithin(i * 3, l * 3, l * 3 + 3); this.q.copyWithin(i * 4, l * 4, l * 4 + 4); for (const a of [this.kena, this.gelap, this._g, this.jatuh]) a[i] = a[l];
  }

  isi(pusat) {
    this.n = this.kapasitas; const { n, x, acak } = this;
    for (let i = 0; i < n; i++) {
      const a = acak() * 6.283, d = 0.14 * Math.sqrt(acak());
      x[i * 3] = pusat[0] + Math.cos(a) * d; x[i * 3 + 1] = pusat[1] + 0.04 + acak() * 0.16; x[i * 3 + 2] = pusat[2] + Math.sin(a) * d;
      const q = [acak() - 0.5, acak() - 0.5, acak() - 0.5, acak() - 0.5], l = Math.hypot(...q); for (let k = 0; k < 4; k++) this.q[i * 4 + k] = q[k] / l;
    }
    this.v.fill(0);
  }

  // Majukan simulasi. Posisi wajan dan sutil diberikan di awal dan akhir frame.
  maju(dt, W0, W1, S0, S1) {
    const h = 1 / 150; this.sisa = Math.min(this.sisa + dt, h * 6);
    const m = Math.floor(this.sisa / h); if (!m) return 0; this.sisa -= m * h;
    let wa = W0, sa = S0;
    for (let k = 1; k <= m; k++) { const wb = campur(W0, W1, k / m), sb = campur(S0, S1, k / m); this.sub(h, wa, wb, sa, sb); wa = wb; sa = sb; }
    this.hitungGelap(); return m;
  }

  sub(h, Wa, W, Sa, S) {
    const { n, r, x, x0, v, kepala, lanjut, pasang, kena } = this, R = WAJAN.R, D = WAJAN.D, Rs = WAJAN.Rs;
    const o = this._o ??= [0, 0, 0], U = putar(W.q, 0, 1, 0, [0, 0, 0]);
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
    const c = 2.3 * r, ic = 1 / c, lim = c * c; kepala.fill(-1); let np = 0; const maks = pasang.length - 2;
    const kunci = (a, b, d) => ((a * 73856093) ^ (b * 19349663) ^ (d * 83492791)) & (HASH - 1);
    for (let i = 0, j = 0; i < n; i++, j += 3) {
      const gx = Math.floor(x[j] * ic), gy = Math.floor(x[j + 1] * ic), gz = Math.floor(x[j + 2] * ic);
      for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (let d = -1; d <= 1; d++) {
        for (let t = kepala[kunci(gx + a, gy + b, gz + d)]; t !== -1; t = lanjut[t]) {
          const u = t * 3, ex = x[j] - x[u], ey = x[j + 1] - x[u + 1], ez = x[j + 2] - x[u + 2];
          if (ex * ex + ey * ey + ez * ez < lim && np < maks) { pasang[np++] = i; pasang[np++] = t; }
        }
      }
      const k = kunci(gx, gy, gz); lanjut[i] = kepala[k]; kepala[k] = i;
    }
    this.np = np;
    const dd = 2 * r, dd2 = dd * dd; let ks = 0;
    const hx = BILAH.lebar + RASA.tepi, hy = BILAH.tebal + r, hz = BILAH.panjang + RASA.tepi, jang = (hx + hz) ** 2;
    const cqx = -W.q[0], cqy = -W.q[1], cqz = -W.q[2], cqw = W.q[3], iw = [cqx, cqy, cqz, cqw];
    const l0 = [0, 0, 0], l1 = [0, 0, 0], s = [0, 0, 0];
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
        const ex = x[j] - S.p[0], ey = x[j + 1] - S.p[1], ez = x[j + 2] - S.p[2]; if (ex * ex + ey * ey + ez * ez > jang) continue;
        balik(S.q, ex, ey, ez, l1); if (Math.abs(l1[0]) > hx || Math.abs(l1[1]) > hy + 0.012 || Math.abs(l1[2]) > hz) continue;
        balik(Sa.q, x0[j] - Sa.p[0], x0[j + 1] - Sa.p[1], x0[j + 2] - Sa.p[2], l0);
        const sisi = l0[1] >= 0 ? 1 : -1, py = hy - sisi * l1[1]; if (py <= 0) continue;
        if (it === 0) ks++;
        const px = hx - Math.abs(l1[0]), pz = hz - Math.abs(l1[2]); let nx = 0, ny = 0, nz = 0, pen = py;
        if (px * 2 < py && Math.abs(l0[0]) > hx) { nx = Math.sign(l1[0]); pen = px; } else if (pz * 2 < py && Math.abs(l0[2]) > hz) { nz = Math.sign(l1[2]); pen = pz; } else ny = sisi;
        // gesekan: ikut terbawa bilah
        let tx = l1[0] - l0[0], ty = l1[1] - l0[1], tz = l1[2] - l0[2]; const vn = tx * nx + ty * ny + tz * nz; tx -= vn * nx; ty -= vn * ny; tz -= vn * nz;
        const tl = Math.hypot(tx, ty, tz), g = tl > 1e-9 ? Math.min(1, pen * RASA.bilah / tl) : 0;
        putar(S.q, nx * pen - tx * g, ny * pen - ty * g, nz * pen - tz * g, s); x[j] += s[0]; x[j + 1] += s[1]; x[j + 2] += s[2]; kena[i] = 1;
      }
      // mangkuk wajan
      for (let i = 0, j = 0; i < n; i++, j += 3) {
        const [a, b, d] = putar(iw, x[j] - wx, x[j + 1] - wy, x[j + 2] - wz, o), ey = b - Rs, l = Math.sqrt(a * a + ey * ey + d * d), rho2 = a * a + d * d;
        const batas = Rs - r;
        if (l > batas && b < D + 0.004 && rho2 < (R + r) * (R + r)) {
          const pen = l - batas, nx = -a / l, ny = -ey / l, nz = -d / l;
          balik(Wa.q, x0[j] - Wa.p[0], x0[j + 1] - Wa.p[1], x0[j + 2] - Wa.p[2], l0);
          let tx = a - l0[0], ty = b - l0[1], tz = d - l0[2]; const vn = tx * nx + ty * ny + tz * nz; tx -= vn * nx; ty -= vn * ny; tz -= vn * nz;
          const tl = Math.hypot(tx, ty, tz), g = tl > 1e-9 ? Math.min(1, pen * RASA.wajan / tl) : 0;
          putar(W.q, a + nx * pen - tx * g, b + ny * pen - ty * g, d + nz * pen - tz * g, s); x[j] = wx + s[0]; x[j + 1] = wy + s[1]; x[j + 2] = wz + s[2]; kena[i] = 1;
        }
      }
    }
    this.kontakSutil = ks;
    const ih = 1 / h, q = this.q, w = this.w;
    for (let i = 0, j = 0, k = 0; i < n; i++, j += 3, k += 4) {
      let a = (x[j] - x0[j]) * ih, b = (x[j + 1] - x0[j + 1]) * ih, d = (x[j + 2] - x0[j + 2]) * ih; const sp = Math.sqrt(a * a + b * b + d * d);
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
        if ((this.jatuh[i] += h) > 1.2) { this.jatuh[i] = 0; const t = this.acak() * 6.28, m = 0.08 * this.acak(); x[j] = wx + Math.cos(t) * m; x[j + 1] = wy + 0.12; x[j + 2] = wz + Math.sin(t) * m; v[j] = v[j + 1] = v[j + 2] = 0; }
      } else this.jatuh[i] = 0;
    }
  }

  // Lempar: wajan diangkat lalu berhenti, jadi nasi terus melayang ke atas; yang di tengah paling tinggi, dan butirnya merenggang
  lempar(W, kuat = 1) {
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
