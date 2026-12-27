# Memproyeksikan simulasi (.npz) dari sudut kamera game, tegak lurus arah pandang.
# Tiap piksel: nyala (R), suhu rata-rata nyala (G), tutupan asap (B), cahaya lampu yang sampai ke asap (L), gerak (mx, my).
import numpy as np, os
from scipy.ndimage import affine_transform, gaussian_filter
TUNDUK = .655 # kemiringan kamera game, radian
def muat(d): i = np.load(d + '/info.npz'); return dict(kotak=i['kotak'], fps=int(i['fps']), n=int(i['n']), sel=float(i['sel']))
def halus(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)

class Pandang:
    """bingkai = (x0, x1, u0, u1) dalam meter di bidang gambar yang melewati pusat bibir wajan"""
    def __init__(s, info, bingkai, W, H, langkah=None):
        s.i, s.b, s.W, s.H = info, bingkai, W, H; x0, x1, y0, y1, z0, z1 = info['kotak']; c = info['sel']; s.ds = langkah or c * .9
        sp, cp = np.sin(TUNDUK), np.cos(TUNDUK); sud = [y * cp - z * sp for y in (y0, y1) for z in (z0, z1)]; s.s0, s.S = min(sud), int(np.ceil((max(sud) - min(sud)) / s.ds))
        px, pu = (bingkai[1] - bingkai[0]) / W, (bingkai[3] - bingkai[2]) / H; s.px, s.pu = px, pu
        # keluaran (H dari atas, W, S) -> indeks kisi (x, y, z)
        s.M = np.array([[0, px / c, 0], [-pu * sp / c, 0, s.ds * cp / c], [-pu * cp / c, 0, -s.ds * sp / c]]); ut = bingkai[3] - pu / 2
        s.o = np.array([(bingkai[0] + px / 2 - x0) / c - .5, (ut * sp + (s.s0 + s.ds / 2) * cp - y0) / c - .5, (ut * cp - (s.s0 + s.ds / 2) * sp - z0) / c - .5])
    def ambil(s, a, orde=1): return affine_transform(a.astype(np.float32), s.M, s.o, output_shape=(s.H, s.W, s.S), order=orde, mode='constant', prefilter=orde > 1)
    def gambar(s, d, i, padat=7., terang=9., lampu=(.03, .52, .62), gerak=True):
        f = np.load(f'{d}/{i:03d}.npz'); fl, de = np.nan_to_num(f['flame'].astype(np.float32)), np.nan_to_num(f['density'].astype(np.float32)); F, D = np.clip(s.ambil(fl), 0, 1.2), np.clip(s.ambil(de), 0, None)
        # nyala tampak sebagai lembar tipis: paling terang di tepi reaksi, tetap ada isinya sedikit
        E = halus(.06, .30, F) * (.35 + .65 * np.exp(-((F - .42) / .26) ** 2)); sg = D * padat; T = np.exp(-np.cumsum(sg, 2) * s.ds); T = np.concatenate([np.ones_like(T[:, :, :1]), T[:, :, :-1]], 2)
        h = {}; w = T * E; R = w.sum(2) * s.ds * terang; h['R'] = R; h['G'] = (w * np.clip(F, 0, 1)).sum(2) / (w.sum(2) + 1e-5); a = T * (1 - np.exp(-sg * s.ds)); h['B'] = a.sum(2)
        # cahaya bohlam menembus asap: dihitung lurus dari atas, cukup untuk memberi bentuk pada gulungan
        if terang <= 1.: g = gaussian_filter(de, 1.); atas = np.flip(np.cumsum(np.flip(g, 2), 2), 2) * s.i['sel'] * padat * .55; L = s.ambil(np.exp(-atas)); h['L'] = (a * L).sum(2) / (a.sum(2) + 1e-5)
        if gerak:
            v = np.nan_to_num(f['velocity'].astype(np.float32)); wt = w * 6 + a + 1e-6; vx = s.ambil(gaussian_filter(v[..., 0], .7)); vu = s.ambil(gaussian_filter(v[..., 1] * np.sin(TUNDUK) + v[..., 2] * np.cos(TUNDUK), .7)); n = wt.sum(2); h['mx'], h['my'], h['mw'] = (vx * wt).sum(2) / n, (vu * wt).sum(2) / n, n
        return h
def warna_api(R, G):
    """warna di layar dari nyala dan suhunya; rumus yang sama dipakai di shader"""
    t = np.clip(G * .55 + (1 - np.exp(-R * .55)) * .75, 0, 1)[..., None]; c = np.array([1., .10, .012]) * (1 - halus(.0, .55, t)) + np.array([1., .36, .055]) * halus(.0, .55, t) * (1 - halus(.5, 1., t)) + np.array([1., .74, .34]) * halus(.5, 1., t)
    return c * (R[..., None] * 1.6)
def layar(c): c = np.clip(c, 0, None); return np.clip((c * (2.51 * c + .03)) / (c * (2.43 * c + .59) + .14), 0, 1) ** (1 / 2.2)
