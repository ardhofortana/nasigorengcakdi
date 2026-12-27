# Menyusun hasil simulasi menjadi lembar gambar bergerak (flipbook) untuk game.
# python3 lembar.py <sambar|lidah|asap|kepul> <folder simulasi> <folder tujuan>
# Hasil: <nama>.webp dan <nama>_kecil.webp (gambar), <nama>_gerak.webp (arah gerak antarframe), <nama>.json
import sys, json, os, numpy as np
from multiprocessing import Pool
from PIL import Image
from scipy.ndimage import gaussian_filter, map_coordinates
from proyeksi import *
nama, sumber, tujuan = sys.argv[1:4]
# bingkai (m), petak lembar, ukuran petak, frame awal, langkah, silang (0 = sekali main), paduan nyala/padat
A = dict(
    sambar=dict(b=(-.60, .60, -.10, .92), kisi=(6, 5), W=320, awal=2, langkah=1, silang=0, terang=7., padat=6.),
    lidah=dict(b=(-.50, .50, -.10, .54), kisi=(8, 6), W=288, awal=18, langkah=1, silang=14, terang=8., padat=4.),
    asap=dict(b=(-.44, .44, -.13, .82), kisi=(6, 6), W=256, awal=38, langkah=2, silang=22, terang=0., padat=7.),
    kepul=dict(b=(-.52, .52, -.14, .86), kisi=(6, 6), W=256, awal=1, langkah=1, silang=0, terang=0., padat=8.),
)[nama]
info = muat(sumber); kx, ky = A['kisi']; N = kx * ky; W = A['W']; H = int(round(W * (A['b'][3] - A['b'][2]) / (A['b'][1] - A['b'][0]) / 4)) * 4; API = A['terang'] > 0
P = Pandang(info, A['b'], W, H)
def satu(i):
    h = P.gambar(sumber, i, padat=A['padat'], terang=A['terang'] or 1.); w = h['mw']; b = lambda a: gaussian_filter(a, 5, truncate=2.5); n = b(w) + 1e-7; g = np.stack([b(h['mx'] * w) / n, b(h['my'] * w) / n], -1) # gerak dilebarkan sedikit ke luar bentuknya
    return (warna_api(h['R'], h['G']) if API else np.stack([h['B'] * h['L'], h['B']], -1)), g
def cocok(G, M): # satuan kecepatan simulasi dicari dari gambarnya: pengali yang paling tepat membawa satu frame ke frame berikutnya
    Y, X = np.mgrid[0:H, 0:W].astype(np.float32); I = [i for i in range(3, len(G) - 1, max(1, len(G) // 7))]; Q = [gaussian_filter(np.sqrt(np.clip(G[i].sum(-1), 0, None)), .8) for i in range(len(G))]; hasil = []
    for s in np.r_[0, np.geomspace(.004, 2, 44)]: hasil.append((sum(((map_coordinates(Q[i], [Y + M[i + 1, ..., 1] * s, X - M[i + 1, ..., 0] * s], order=1) - Q[i + 1]) ** 2).mean() for i in I), s))
    e0 = hasil[0][0]; e, s = min(hasil); return s, e / e0
if __name__ == '__main__':
    n, s, l = N * A['langkah'], A['silang'], A['langkah']; F = [A['awal'] + i * l for i in range(N + (s + l - 1) // l)]; assert F[-1] <= info['n'], (F[-1], info['n'])
    with Pool(3) as p: D = p.map(satu, F, chunksize=2)
    G = np.stack([d[0] for d in D]); M = np.stack([d[1] for d in D])
    M[..., 0] *= 1 / P.px; M[..., 1] *= 1 / P.pu; M *= l / info['fps']; sk, sisa = cocok(G, M); M *= sk; print(nama, 'pengali gerak', round(float(sk), 4), 'sisa beda', round(float(sisa), 2)) # dalam piksel per petak
    # putaran: ujung akhir dilebur ke awal supaya sambungannya tidak terlihat
    for j in range(len(F) - N):
        t = (j + 1) / (len(F) - N + 1); t = t * t * (3 - 2 * t); G[j] = G[N + j] * (1 - t) + G[j] * t; M[j] = M[N + j] * (1 - t) + M[j] * t
    G, M = G[:N], M[:N]; pinggir = np.ones((H, W)); u = (np.arange(W) + .5) / W; v = (np.arange(H) + .5) / H; pinggir *= halus(0, .07, np.minimum(u, 1 - u))[None]; pinggir *= halus(0, .10, v)[:, None]; pinggir *= halus(0, .02, 1 - v)[:, None]; G *= pinggir[None, :, :, None]
    lembar = lambda a, w, h: a.reshape(ky, kx, h, w, -1).transpose(0, 2, 1, 3, 4).reshape(ky * h, kx * w, -1)
    j = dict(kisi=[kx, ky], bingkai=A['b'], fps=info['fps'] / l, putar=bool(s))
    if API:
        maks = float(np.percentile(G.max(-1), 99.97)); j['maks'] = round(maks, 3); E = np.sqrt(np.clip(G / maks, 0, 1)); L = lembar(E, W, H); j['terang'] = [round(float(x), 4) for x in G.sum((1, 2, 3)) / G.sum((1, 2, 3)).max()]
        im = Image.fromarray((L * 255 + .5).astype(np.uint8)); simpan = dict(quality=88, method=6)
    else: # cahaya x tutupan di RGB, tutupan di alfa
        L = np.clip(lembar(G, W, H), 0, 1); a = (L[..., 1:] ** .5 * 255 + .5).astype(np.uint8); w = (np.repeat(L[..., :1], 3, 2) ** .5 * 255 + .5).astype(np.uint8); im = Image.fromarray(np.concatenate([w, a], 2), 'RGBA'); simpan = dict(quality=80, method=6, alpha_quality=80)
    im.save(f'{tujuan}/{nama}.webp', **simpan); im.resize((im.width // 2, im.height // 2), Image.LANCZOS).save(f'{tujuan}/{nama}_kecil.webp', **simpan)
    # gerak: pergeseran selama satu petak, dalam bagian petak; x di setengah atas, y di setengah bawah
    g = np.stack([M[..., 0] / W, M[..., 1] / H], -1); ada = G.max(-1) > .01 * G.max(); q = 8; g = g[:, :H // q * q, :W // q * q].reshape(N, H // q, q, W // q, q, 2).mean((2, 4)); sk = float(np.percentile(np.abs(np.stack([M[..., 0] / W, M[..., 1] / H], -1)[ada]), 99.5)); j['gerak'] = round(sk, 5)
    g8 = (np.clip(g / max(sk, 1e-6), -1, 1) * 127 + 128).astype(np.uint8); Image.fromarray(np.concatenate([lembar(g8[..., :1], W // q, H // q), lembar(g8[..., 1:], W // q, H // q)], 0)[..., 0]).save(f'{tujuan}/{nama}_gerak.webp', quality=90, method=6)
    json.dump(j, open(f'{tujuan}/{nama}.json', 'w')); print(nama, im.size, 'petak', (W, H), {k: v for k, v in j.items() if k != 'terang'}, [os.path.getsize(f'{tujuan}/{nama}{e}') // 1024 for e in ('.webp', '_kecil.webp', '_gerak.webp')], 'KB')
