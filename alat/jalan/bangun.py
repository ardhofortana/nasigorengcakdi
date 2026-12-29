# Jalan malam di depan rombong, dilihat dari mata penjual. Suasananya mengikuti foto acuan pengguna; nama, papan, dan spanduknya karangan.
# blender -b --factory-startup -P bangun.py -- <tekstur> <papan> <model> <keluaran.exr> <mode: sudut|foto|pano> [lebar] [sampel] [potongan i/n]
import bpy, sys, math, random, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import alat3d as A
from alat3d import *
arg = sys.argv[sys.argv.index('--') + 1:]; A.TX, A.PAPAN, A.MODEL, KELUAR, MODE = arg[:5]; LEBAR = int(arg[5]) if len(arg) > 5 else 960; SAMPEL = int(arg[6]) if len(arg) > 6 else 24; BAGI = arg[7] if len(arg) > 7 else '1/1'
kosongkan(); acak = random.Random(5); MATA = V((0.15, -0.85, 1.735)); PUTAR = math.radians(9)  # seluruh jalan diputar sedikit ke kanan supaya ruas kirinya terlihat menjauh

# ---- bahan
kuning = bahan('kuning', (.80, .47, .115), 'painted_plaster_wall', 2.2, noda=.35, garis=.3, bawah=.5); kuningGang = bahan('kuningGang', (.82, .50, .13), 'painted_plaster_wall', 2.2, noda=.3, garis=.25, bawah=.3, kedua=(.23, .20, .055), batas=1.05)
krem = bahan('krem', (.80, .60, .28), 'painted_plaster_wall', 2, noda=.35, garis=.4); abu = bahan('abu', (.55, .53, .5), 'plaster_grey_04', 2.4, noda=.5, garis=.5, bawah=.6); putihTua = bahan('putihTua', (.75, .74, .7), 'plaster_grey_04', 2.4, noda=.5, garis=.5, bawah=.8)
hitam = bahan('hitam', (.022, .021, .024), None, kasar=.42, noda=.2); besi = bahan('besi', (.5, .49, .45), None, kasar=.5, karat=.3); besiPutih = bahan('besiPutih', (.62, .6, .55), None, kasar=.5, karat=.22, garis=.3)
genteng = bahan('genteng', (.42, .28, .22), 'clay_roof_tiles_02', 1.6, noda=.5); asbes = bahan('asbes', (.42, .40, .37), 'plaster_grey_04', 1.6, noda=.6, garis=.5); sengCokelat = bahan('sengCokelat', (.24, .115, .075), None, kasar=.6, karat=.35, noda=.5)
plafon = bahan('plafon', (.62, .5, .34), 'plaster_grey_04', 2, noda=.4); kayuTua = bahan('kayuTua', (.075, .04, .028), None, kasar=.7, noda=.5); merahTua = bahan('merahTua', (.19, .04, .032), None, kasar=.55, noda=.35)
pintuBiru = bahan('pintuBiru', (.075, .27, .50), None, kasar=.45, noda=.3, garis=.3, karat=.06, bawah=.35, metal=.0, lubang=2.02); pintuTua = bahan('pintuTua', (.05, .125, .30), None, kasar=.55, noda=.45, garis=.5, karat=.5, bawah=.5); gerbangBiru = bahan('gerbangBiru', (.10, .28, .42), None, kasar=.5, noda=.4, karat=.4, bawah=.5)
ubin = bahan('ubin', (.72, .70, .66), 'painted_plaster_wall', 1.2, kasar=.22, noda=.3, garis=.3, bawah=.5); batuHitam = bahan('batuHitam', (.035, .032, .032), 'plaster_grey_04', .8, kasar=.4)
aspal = bahan('aspal', (.62, .60, .58), 'asphalt_02', 3.1, kasar=.82, noda=.4, basah=1, benjol=.5); beton = bahan('beton', (.62, .6, .56), 'concrete_floor_01', 2.2, noda=.55, benjol=.4, basah=1); paving = bahan('paving', (.78, .72, .66), 'paving', 1.6, kasar=.75, noda=.45, benjol=.6, basah=1); batu = bahan('batu', (.4, .39, .37), 'plaster_grey_04', 1.2, noda=.6, garis=.3); catPutih = bahan('catPutih', (.6, .59, .56), 'concrete_floor_01', 2, noda=.75)
tiangHitam = bahan('tiangHitam', (.018, .018, .02), None, kasar=.35); tiangCokelat = bahan('tiangCokelat', (.13, .068, .04), None, kasar=.6, karat=.7); tiangBeton = bahan('tiangBeton', (.56, .55, .52), 'plaster_grey_04', 1.4, noda=.45, garis=.4); tiangBiru = bahan('tiangBiru', (.035, .055, .085), None, kasar=.35, noda=.3)
karet = bahan('karet', (.012, .012, .013), None, kasar=.5, noda=0); terpal = bahan('terpal', (.16, .17, .18), None, kasar=.55, noda=.5); kaca = bahan('kaca', (.02, .025, .03), None, kasar=.08, noda=0); jingga = bahan('jingga', (.62, .10, .02), None, kasar=.5, noda=.3, bawah=.2); bambu = bahan('bambu', (.36, .24, .11), None, kasar=.6, noda=.4)
G = lambda n, **k: bahan('g_' + n, (1, 1, 1), None, gambar=n, kasar=.55, noda=0, **k)
sinar = lambda n, w, k: bahan(n, w, None, noda=0, pancar=k)

# ---- jalan, trotoar, dan selokan
lembar((-60, -6, 0), (120, 0, 0), (0, 12.7, 0), aspal); kotak(-60, 60, 6.7, 6.95, -.1, .07, beton, .015); lembar((-60, 6.95, .05), (57.75, 0, 0), (0, 1.8, 0), beton); lembar((.95, 6.95, .05), (60, 0, 0), (0, 1.8, 0), beton)
for x0 in (-7.3, 5.6): # tutup selokan berkisi
    kotak(x0, x0 + 1.5, 5.7, 6.15, -.2, .004, hitam)
    for i in range(26): kotak(x0 + .03 + i * .056, x0 + .06 + i * .056, 5.73, 6.12, .0, .012, tiangCokelat)
lembar((-2.3, 6.95, .055), (3.3, 0, 0), (0, 36, 0), paving); kotak(-2.3, -2.12, 6.95, 42, .0, .075, batu); kotak(.74, .98, 6.95, 42, .0, .085, batu)
for i in range(7): s = -2.0 + i * .4; jala('garis', [(s, 11.2, .06), (s + .2, 11.2, .06), (s + .42, 11.9, .06), (s + .2, 11.9, .06)], [(0, 1, 2, 3)], catPutih)

# ---- ruko kuning: pintu lipat biru muda, papan usaha, balkon berpagar hitam
kotak(-7.0, -2.32, 8.5, 22, 0, 3.05, kuning); kotak(-7.0, -2.32, 8.95, 22, 3.05, 6.0, kuning); lembar((-2.315, 8.5, 0), (0, 13.5, 0), (0, 0, 6.0), kuningGang)
kotak(-6.62, -2.98, 8.44, 8.54, .05, 2.34, hitam); lipat(-6.6, -3.0, 8.40, .06, 2.3, pintuBiru, .135, .05); kotak(-6.72, -6.6, 8.3, 8.5, 0, 2.42, kuning); kotak(-3.0, -2.86, 8.3, 8.5, 0, 2.42, kuning); kotak(-6.72, -2.86, 8.34, 8.5, 2.3, 2.4, besi); kotak(-4.83, -4.77, 8.35, 8.41, .95, 1.2, besi, .008)
lembar((-6.4, 8.44, 2.44), (3.0, 0, 0), (0, 0, .4), G('usaha')); kotak(-7.15, -2.5, 7.35, 8.95, 2.9, 3.3, krem, .02); kotak(-7.2, -2.45, 7.3, 8.95, 3.28, 3.36, krem, .01)
for a, b, z in ((3.42, 3.48, 0), (4.22, 4.3, 0), (4.05, 4.09, 0)): kotak(-7.12, -2.52, 7.4, 7.46, a, b, hitam); kotak(-2.58, -2.52, 7.4, 8.95, a, b, hitam); kotak(-7.12, -7.06, 7.4, 8.95, a, b, hitam)
for i in range(47): x = -7.08 + i * .0965; kotak(x, x + .026, 7.42, 7.445, 3.44, 4.24, hitam)
for i in range(15): y = 7.5 + i * .1; kotak(-2.565, -2.54, y, y + .026, 3.44, 4.24, hitam)
for x in (-7.12, -5.6, -4.06, -2.58): kotak(x - .02, x + .06, 7.38, 7.46, 3.3, 4.34, hitam)
for x0, w, z1 in ((-6.3, .8, 5.2), (-3.6, .8, 5.4)): kotak(x0, x0 + w, 8.88, 8.97, 3.4, z1, merahTua); kotak(x0 + .08, x0 + w - .08, 8.86, 8.9, 3.9, z1 - .1, kaca)
kotak(-5.2, -4.1, 8.88, 8.97, 4.0, 5.2, merahTua); kotak(-5.12, -4.18, 8.86, 8.9, 4.08, 5.12, sinar('jendela', (1, .62, .28), .8)); [kotak(x, x + .03, 8.84, 8.9, 4.05, 5.15, merahTua) for x in (-4.82, -4.5)]
P = [(-7.7, 6.9, 5.75), (-1.75, 6.9, 5.75), (-1.75, 15, 7.6), (-7.7, 15, 7.6)]; jala('atap', P, [(0, 1, 2, 3)], genteng); lembar((-7.7, 6.92, 5.7), (5.95, 0, 0), (0, 2.2, .06), plafon); kotak(-7.72, -1.73, 6.86, 6.93, 5.62, 5.8, kayuTua)
model('exterior_aircon_unit', (-3.0, 7.75, 3.36), tinggi=.62, putar=math.pi)
# samping gang: jendela merah tua, kanopi kecil, pipa, rumah berikutnya
def jendela(y0, y1, z0, z1, terang=None, kanopi=True):
    x = -2.3; kotak(x, x + .05, y0, y1, z0, z1, merahTua); n = max(2, round((y1 - y0) / .42)); w = (y1 - y0) / n
    for i in range(n): kotak(x + .02, x + .06, y0 + i * w + .04, y0 + (i + 1) * w - .04, z0 + (z1 - z0) * .42, z1 - .05, terang or kaca); kotak(x + .02, x + .06, y0 + i * w + .04, y0 + (i + 1) * w - .04, z0 + .05, z0 + (z1 - z0) * .38, putihTua if z0 < .5 else kaca)
    if kanopi: jala('kanopi', [(x, y0 - .15, z1 + .32), (x, y1 + .15, z1 + .32), (x + .62, y1 + .15, z1 + .08), (x + .62, y0 - .15, z1 + .08)], [(0, 1, 2, 3), (3, 2, 1, 0)], sengCokelat); [kotak(x, x + .55, y, y + .03, z1 + .06, z1 + .09, kayuTua) for y in (y0 - .1, y1 + .07)]
jendela(9.4, 9.95, 1.35, 2.0); jendela(10.4, 11.9, .25, 2.25, sinar('jendela2', (1, .62, .28), .42)); jendela(13.2, 13.9, 1.4, 2.0); jendela(9.6, 10.4, 3.9, 5.1, None, False); jendela(16, 17.4, .3, 2.2)
for i, y in enumerate((8.85, 9.0, 9.15)): pipa([(-2.2, y, .08), (-2.2, y, 1.95 - i * .1), (-2.3, y, 2.05 - i * .1)], .022, besiPutih, 8)
kotak(-3.4, -2.05, 22, 27, 0, 5.2, krem); kotak(-3.4, -1.5, 22.2, 24.4, 2.7, 3.0, bahan('hijauMuda', (.42, .5, .2), 'painted_plaster_wall', 2)); [kotak(-1.55, -1.52, 22.25 + i * .15, 22.28 + i * .15, 3.0, 3.8, hitam) for i in range(15)]; kotak(-3.4, -2.2, 27, 34, 0, 3.4, bahan('hijauPudar', (.4, .58, .5), 'painted_plaster_wall', 2, noda=.4)); kotak(-3.4, -2.1, 34, 42, 0, 3.0, putihTua)
lembar((-3.6, 21.8, 5.1), (2.0, 0, -.5), (0, 5.6, 0), genteng); kotak(-3.5, 2.5, 42, 43, 0, 3.6, abu); kotak(-1.6, -.4, 41.9, 42.05, 0, 2.2, merahTua)
kotak(.98, 1.35, 9.4, 22, 0, 3.1, putihTua); kotak(1.35, 2.7, 9.1, 16, 0, 4.4, bahan('kolomBiru', (.06, .13, .3), 'painted_plaster_wall', 2, noda=.5, garis=.5, bawah=.6)); kotak(.98, 1.36, 9.1, 9.4, 0, 2.3, putihTua); kotak(.98, 1.3, 22, 30, 0, 4.6, abu); kotak(.98, 1.3, 30, 42, 0, 3.0, krem); [model('potted_plant_0%d' % n, (.8 - .1 * (i % 2), 13.5 + i * 1.6, .06), tinggi=.55 + .2 * (i % 3), putar=i) for i, n in enumerate((4, 1, 2, 4, 1))]; [model('potted_plant_0%d' % n, (-2.0, 18.4 + i * .8, .06), tinggi=.6, putar=i * 2) for i, n in enumerate((2, 4, 1))]

# ---- gapura gang: pilar ubin, rangka baja, atap seng cokelat, papan huruf jingga
def pilar(x0, x1, y0, y1):
    kotak(x0, x1, y0, y1, .3, 2.72, ubin); n = 9; [kotak(x0 - .003, x1 + .003, y0 - .003, y1 + .003, .3 + i * .27, .305 + i * .27, bahan('nat', (.3, .29, .27), None)) for i in range(n)]
    m = (x0 + x1) / 2; w = (x1 - x0) * .2; [kotak(m - w, m + w, y0 - .022 - .008 * (i % 2), y0, .34 + i * .056, .388 + i * .056, batuHitam) for i in range(42)]; kotak(x0 - .05, x1 + .05, y0 - .06, y1 + .05, 0, .32, batuHitam, .02); [kotak(x0 - .055, x1 + .055, y0 - .066, y0 - .05, .05 + i * .05, .08 + i * .05, hitam) for i in range(5)]; kotak(x0 - .04, x1 + .04, y0 - .05, y1 + .04, 2.7, 2.8, hitam, .008)
pilar(-3.0 + .1, -2.28, 7.72, 8.3); batang = lambda a, b, r=.026: pipa([a, b], r, besiPutih, 6)
for y in (7.55, 8.6):
    batang((-3.2, y, 3.28), (1.35, y, 3.28)); batang((-3.2, y, 3.62), (1.35, y, 3.62)); [batang((-3.2 + i * .455, y, 3.28 if i % 2 else 3.62), (-2.745 + i * .455, y, 3.62 if i % 2 else 3.28), .014) for i in range(10)]; [batang((x, y, 2.75), (x, y, 3.62)) for x in (-2.8, -2.4)]; batang((1.3, y, .1), (1.3, y, 3.7), .038)
[batang((-3.2 + i * .65, 6.75, 4.2), (-3.2 + i * .65, 9.2, 3.68), .022) for i in range(8)]; [batang((-3.3, 6.95 + i * .55, 4.18 - i * .117), (1.5, 6.95 + i * .55, 4.18 - i * .117), .02) for i in range(5)]; gelombang((-3.35, 6.7, 4.25), (4.9, 0, 0), (0, 2.55, -.54), sengCokelat, .15, .025); [batang((x, 7.55, 3.62), (x, 6.95, 4.12), .02) for x in (-3.2, -1.7, -.2, 1.3)]
lembar((-1.95, 7.46, 2.86), (3.15, 0, 0), (0, 0, .355), G('gang')); kotak(-1.98, 1.23, 7.47, 7.52, 2.83, 3.245, besi); [batang((x, 7.5, 3.2), (x, 7.52, 3.4), .012) for x in (-1.7, -.4, .95)]; lembar((-2.78, 7.5, 2.93), (.3, 0, 0), (0, 0, .3), G('rt')); kotak(-2.79, -2.47, 7.505, 7.52, 2.92, 3.24, besi)
for i in range(16): batang((-1.9 + i * .2, 7.52, 2.84), (-1.9 + i * .2, 7.54, 2.55 + .1 * math.sin(i * 2.1)), .004)

# ---- tiang listrik dan kabel semrawut
pipa([(1.18, 7.25, 0), (1.05, 7.3, 3.5), (.93, 7.35, 8.5)], .055, tiangHitam, 14); pipa([(1.42, 7.45, 0), (1.36, 7.45, 4), (1.3, 7.45, 9)], [.075, .07, .06], tiangCokelat, 14); pipa([(1.58, 7.62, 0), (1.56, 7.6, 9)], .06, tiangCokelat, 14); pipa([(1.92, 7.35, 0), (1.92, 7.35, 9.5)], [.165, .125], tiangBeton, 24); pipa([(2.3, 7.5, 0), (2.33, 7.48, 8)], .062, tiangBiru, 14)
pipa([(1.42, 7.36, .9 + i * .02) for i in range(0, 90, 89)], .04, karet, 8)
for z0, z1, a0, a1, r in ((1.5, 2.55, 3.5, 5.9, .158), (.55, 1.3, 3.7, 5.6, .165)): # tempelan iklan melingkari tiang beton
    T, U = [], []; n = 12
    for z in (z0, z1): T += [V((1.92 + (r + .004) * math.cos(a0 + (a1 - a0) * i / n), 7.35 + (r + .004) * math.sin(a0 + (a1 - a0) * i / n), z)) for i in range(n + 1)]; U += [(i / n * .34 + (.5 if z0 < 1 else 0), (.1 if z == z0 else .1 + (z1 - z0) * .6)) for i in range(n + 1)]
    jala('stiker', T, [(i, i + 1, n + 2 + i, n + 1 + i) for i in range(n)], G('stiker'), U, True)
pipa([(1.09, 7.27, 1.5), (1.085, 7.27, 1.85)], .062, bahan('pitaBiru', (.03, .2, .55), None, kasar=.35), 14); pipa([(1.36, 7.45, 2.95), (1.36, 7.45, 3.15)], .083, bahan('pitaBiru2', (.03, .16, .6), None), 14)
for x, y, z, R in ((1.5, 7.3, 1.25, .17), (2.42, 7.4, 2.35, .3), (1.28, 7.3, 3.2, .16), (2.44, 7.38, 2.5, .24)): gulungan((x, y - .08, z), R, .011, karet, 7, (.12, 0, .2))
kotak(1.02, 1.2, 7.1, 7.28, 3.75, 4.2, hitam, .02); kotak(1.7, 1.95, 7.0, 7.16, 4.4, 4.85, besi, .02); [pipa([(.4 + i * .22, 7.1, 4.15), (.62 + i * .22, 7.1, 4.2)], .07, karet, 10) for i in (0,)]
for i in range(34): # bentangan ke kiri, kanan, dan seberang
    p = acak.choice([(1.0, 7.33), (1.34, 7.45), (1.58, 7.6), (1.92, 7.3), (2.33, 7.48)]); z = acak.uniform(4.0, 6.4); s = acak.choice([-1, -1, 1, 1, 0]); tj = (acak.uniform(-24, -14), acak.uniform(5.8, 7.4), acak.uniform(4.6, 7)) if s < 0 else (acak.uniform(15, 24), acak.uniform(5.8, 7.6), acak.uniform(4.6, 7)) if s > 0 else (acak.uniform(-7, 8), -3, acak.uniform(5, 6.6)); kabel((p[0], p[1], z), tj, acak.uniform(.25, .95), acak.choice([.006, .008, .012, .016]), karet, 26)
for i in range(12): a = (acak.uniform(1.0, 2.3), 7.35, acak.uniform(3.0, 5.2)); kabel(a, acak.choice([(-2.6, 8.4, 3.2), (-3.4, 8.9, 5.4), (3.2, 8.4, 4.1), (.98, 12, 3.1), (-2.3, 12.5, 4.4), (1.3, 8.6, 3.6)]), acak.uniform(.15, .6), .006, karet)
for i in range(9): a = (acak.uniform(1.0, 2.4), 7.3, acak.uniform(2.6, 4.4)); kabel(a, (a[0] + acak.uniform(-.4, .5), 7.32, a[2] - acak.uniform(.4, 1.6)), acak.uniform(.1, .5), .007, karet)

# ---- ruko tua: pintu lipat biru tua berkarat, spanduk robek, poster belanja, atap asbes
kotak(2.55, 60, 8.75, 9.4, 0, .3, batu); kotak(2.5, 11.2, 7.75, 8.75, 0, .3, beton, .03); kotak(2.9, 6.4, 7.35, 7.8, 0, .16, beton, .03); kotak(2.62, 11.2, 8.9, 16, .3, 4.3, abu); lipat(2.85, 7.9, 8.68, .31, 2.72, pintuTua, .17, .07); lipat(8.25, 10.6, 8.68, .31, 2.9, pintuTua, .17, .07); kotak(5.62, 5.86, 8.6, 8.7, .32, 2.7, bahan('selot', (.17, .12, .03), None, karat=.7, noda=.5)); kotak(5.6, 5.95, 8.58, 8.66, 1.42, 1.56, besi, .01)
[kotak(x, x + .2, 8.5, 8.8, .3, 4.3, bahan('kolomBiru', (.06, .13, .3), 'painted_plaster_wall', 2, noda=.5, garis=.5, bawah=.6)) for x in (2.62, 7.95, 10.65)]; kotak(2.8, 10.9, 8.6, 8.72, 2.72, 2.86, merahTua); kotak(2.8, 8, 8.72, 8.8, 2.86, 4.3, kayuTua); [kotak(2.8, 8, 8.66, 8.7, 2.92 + i * .09, 2.97 + i * .09, kayuTua) for i in range(5)]
kibar = lambda k, f: (lambda s, t: (0, -k * (.5 + .5 * math.sin(s * f + t * 2.2)) * (1.1 - t), 0)); lembar((2.82, 8.42, 2.95), (2.5, .02, .1), (0, -.06, 1.12), bahan('robek', (1, 1, 1), None, gambar='robek', kasar=.6, noda=0, alfa=True), (24, 10), kibar(.09, 9)); lembar((5.25, 8.3, 2.08), (2.35, 0, .02), (0, -.05, 2.05), G('belanja'), (30, 16), kibar(.08, 17)); lembar((7.66, 8.3, 2.15), (.58, 0, 0), (0, -.03, 1.93), G('tegak'), (6, 8), kibar(.05, 5)); lembar((8.75, 8.22, 2.0), (1.85, 0, 0), (0, -.02, 1.7), G('sembako'), (16, 10), kibar(.06, 8))
lembar((4.35, 8.05, 1.8), (3.7, 0, .06), (0, .35, .32), terpal, (40, 8), lambda s, t: (0, 0, -.07 * math.sin(s * 14) ** 2 * (1 - t) - .05 * math.sin(s * 5))); pipa([(3.85, 8.02, 1.8), (8.15, 8.02, 1.86)], .014, bambu, 8); pipa([(4.2, 8.3, 2.12), (8.1, 8.3, 2.2)], .012, bambu, 8)
gelombang((2.35, 7.25, 4.22), (9.3, 0, 0), (0, 4.6, 1.25), asbes, .177, .03); kotak(2.4, 11.6, 7.32, 7.42, 4.05, 4.17, kayuTua); [kotak(x, x + .07, 7.3, 9, 4.1, 4.2, kayuTua) for x in (2.6, 4.2, 5.8, 7.4, 9, 10.6)]
kotak(5.6, 6.95, 7.86, 7.95, 4.0, 4.06, putihTua); kotak(5.65, 6.9, 7.87, 7.93, 3.955, 3.995, sinar('neon', (.78, .95, 1), 14))
kotak(8.6, 9.7, 7.1, 7.75, 0, .15, beton, .02); kotak(8.7, 9.7, 7.35, 7.75, .15, .24, beton, .02); pipa([(9.9, 7.2, 0), (9.9, 7.2, .85), (9.9, 8.6, 1.1)], .02, jingga, 8); kotak(8.1, 8.5, 7.5, 8.1, .3, .48, bahan('batuBiru', (.08, .16, .34), 'plaster_grey_04', 1, noda=.6), .02)
# sampah dan pecahan
for i in range(46): x = acak.choice([acak.uniform(2.6, 11), acak.uniform(-7, 12)]); s = acak.uniform(.012, .05); telur((x, acak.uniform(6.95, 7.7), s * .6 + .05), (s * acak.uniform(1, 1.8), s, s * .7), batu if i % 5 else putihTua, (0, 0, acak.uniform(0, 6)), .7, 8)
telur((6.0, 7.15, .13), (.2, .13, .09), batu, (0, .1, .4), .5); [model('trashbag', (11.0 + i * .5, 7.6 - .2 * i, .05), tinggi=.4, putar=i * 2) for i in range(2)]; model('metal_trash_can', (-7.35, 7.7, .05), tinggi=.75); model('plastic_crate_02', (7.2, 7.95, .3), tinggi=.28, putar=.3); model('cardboard_box_01', (7.65, 8.2, .3), tinggi=.32, putar=.2); pipa([(6.85, 8.0, .3), (6.85, 8.0, .56)], .1, putihTua, 16)
[model('didelta_spinosa', (2.15 + .3 * i, 7.0 + .16 * (i % 2), .03), tinggi=.62 + .16 * (i % 2), putar=i * 2.1) for i in range(4)]; [model('weed_plant_02', (x, 7.0, .04), tinggi=.17, putar=x, hanya=int(abs(x) * 3)) for x in (-6.9, -3.6, 4.4, 9.9, 10.4)]

# ---- kerucut jalan
pipa([(-6.35, 7.0, .05), (-6.35, 7.0, .1)], .2, jingga, 4); pipa([(-6.35, 7.0, .1), (-6.35, 7.0, .72)], [.14, .035], jingga, 20); pipa([(-6.35, 7.0, .36), (-6.35, 7.0, .47)], [.097, .079], putihTua, 20)

# ---- kios pulsa dan deretan toko ke kiri
kotak(-11.2, -7.2, 9.2, 15, 0, 3.0, abu); kotak(-12.5, -7.05, 9.0, 16, 3.0, 5.3, putihTua); [kotak(-11.6, -9.2, 8.9, 9.02, 3.6 + i * .16, 3.72 + i * .16, abu) for i in range(8)]; kotak(-10.9, -8.0, 7.9, 9.2, 2.45, 2.55, besi); dalam = sinar('kios', (.95, .97, 1), .1); kotak(-10.85, -8.05, 9.1, 9.2, .1, 2.45, dalam); kotak(-10.95, -10.8, 7.9, 9.2, .05, 2.5, merahTua); kotak(-8.1, -7.98, 7.9, 9.2, .05, 2.5, besi)
lembar((-10.95, 7.86, 2.45), (2.98, 0, 0), (0, -.03, .82), G('kios', pancar=.22)); lembar((-10.6, 7.84, 1.62), (1.75, 0, 0), (0, 0, .85), G('kuota', pancar=.12)); kotak(-10.8, -8.8, 7.95, 8.35, .1, 1.02, merahTua, .01); kotak(-10.8, -8.8, 7.93, 8.37, 1.02, 1.06, kaca); lembar((-7.92, 7.72, .08), (.78, .1, 0), (0, 0, 2.2), G('pulsa', pancar=.05)); kotak(-7.94, -7.12, 7.8, 7.88, .05, 2.3, besi)
for r in range(6):
    for c in range(24): x = -10.7 + c * .108; kotak(x, x + .085, 8.95, 9.05, .35 + r * .34, .35 + r * .34 + acak.uniform(.16, .28), sinar('b%d' % acak.randint(0, 6), [(.8, .1, .08), (.1, .3, .75), (.9, .7, .1), (.1, .5, .25), (.85, .85, .85), (.75, .3, .08), (.5, .1, .5)][acak.randint(0, 6)], .12))
x = -11.4
for i in range(11):
    w, t = acak.uniform(3.2, 5), acak.uniform(2.9, 4.2); c = [(.5, .46, .38), (.3, .42, .44), (.62, .48, .3), (.45, .44, .42), (.55, .32, .24)][i % 5]; y = 8.6 + acak.uniform(-.3, .4); kotak(x - w, x, y, y + 7, 0, t, bahan('toko%d' % (i % 5), c, 'plaster_grey_04', 2.4, noda=.5, garis=.5, bawah=.6)); buka = i % 3 == 1; (kotak(x - w + .5, x - .5, y - .03, y, .1, 2.4, sinar('toko', (1, .72, .4), .9)) if buka else lipat(x - w + .5, x - .5, y - .06, .06, 2.4, [gerbangBiru, pintuTua, bahan('hijauTua', (.06, .2, .14), None, karat=.3, garis=.4)][i % 3], .15, .05)); gelombang((x - w - .1, y - 1.3, 2.75), (w + .2, 0, 0), (0, 1.6, .3), asbes if i % 2 else sengCokelat, .17, .03)
    if buka: lampu((x - w / 2, y - .5, 2.3), (1, .75, .45), 26, .1)
    x -= w + acak.uniform(0, .5)
for i in range(5): x = -14 - i * 11; pipa([(x, 6.9, 0), (x, 6.9, 8)], [.14, .1], tiangBeton, 12); [kabel((x + a * .3, 6.9, 7.2 + a * .3), (x + 11 + a * .3, 6.9, 7.1 + a * .3), .5, .012, karet) for a in range(3)]

# ---- sebelah kanan: tembok poster, gerbang biru, garasi hitam, rumah berbalkon putih
kotak(11.2, 12.6, 8.6, 8.8, 0, 2.1, putihTua); lembar((11.35, 8.58, .7), (1.0, 0, 0), (0, 0, 1.2), G('stiker')); kotak(12.6, 14.7, 8.65, 8.75, .05, 2.2, gerbangBiru); [kotak(12.6 + i * .26, 12.63 + i * .26, 8.6, 8.66, .05, 2.2, gerbangBiru) for i in range(9)]; kotak(14.7, 17, 8.6, 8.8, 0, 2.2, putihTua); kotak(17, 21, 8.65, 8.75, 0, 2.2, hitam); kotak(11.6, 22, 11, 18, 0, 3.4, putihTua); kotak(11.4, 22, 10.2, 18, 3.4, 3.65, putihTua); [telur((11.6 + i * .24, 10.35, 3.95), (.06, .06, .3), putihTua, n=8) for i in range(40)]; kotak(11.4, 22, 10.28, 10.42, 4.25, 4.35, putihTua); kotak(12, 22, 12.2, 18, 3.6, 6.2, putihTua); gelombang((11, 9.8, 6.2), (11, 0, 0), (0, 8, .6), asbes, .18, .03)
kotak(21, 60, 8.8, 14, 0, 3.6, abu)
def pohon(p, tinggi, lebar, n, m):
    pipa([p, (p[0] + .1, p[1], p[2] + tinggi * .5), (p[0] - .1, p[1], p[2] + tinggi * .8)], [.16, .1, .05], kayuTua, 8); T, F = [], []
    for i in range(n):
        a, b, r = acak.uniform(0, 6.28), acak.uniform(-1, 1), acak.uniform(.45, 1) ** .5; q = math.sqrt(1 - b * b); g = 1 + .25 * math.sin(a * 3 + b * 5); c = V((p[0] + lebar * r * q * math.cos(a) * g, p[1] + lebar * r * q * math.sin(a) * g, p[2] + tinggi * .78 + tinggi * .36 * r * b * g)); u = V((acak.gauss(0, 1), acak.gauss(0, 1), acak.gauss(0, .6))).normalized() * .09; v = u.cross(V((acak.gauss(0, 1), acak.gauss(0, 1), acak.gauss(0, 1)))).normalized() * .035; k = len(T); T += [c - u, c + v, c + u, c - v]; F.append((k, k + 1, k + 2, k + 3))
    jala('daun', T, F, m)
daun = bahan('daun', (.055, .12, .03), None, kasar=.45, noda=.4); pohon((15.6, 9.6, 0), 4.6, 1.7, 9000, daun); pohon((9.5, 17, 0), 8.0, 2.4, 9000, daun); pohon((-15.5, 10.5, 0), 6.5, 2.6, 9000, daun); pohon((23, 7.8, 0), 6, 2.6, 9000, daun)

# ---- cahaya malam
w = bpy.data.worlds.new('malam'); bpy.context.scene.world = w; w.use_nodes = True; N, L = w.node_tree.nodes, w.node_tree.links; c = N.new('ShaderNodeTexCoord'); s = N.new('ShaderNodeSeparateXYZ'); r = N.new('ShaderNodeValToRGB'); L.new(c.outputs['Generated'], s.inputs[0]); L.new(s.outputs[2], r.inputs[0]); L.new(r.outputs[0], N['Background'].inputs[0]); e = r.color_ramp.elements; e[0].position = 0; e[0].color = (.036, .026, .024, 1); e[1].position = .55; e[1].color = (.006, .0085, .017, 1); N['Background'].inputs[1].default_value = 1.0
NATRIUM, HANGAT, DINGIN = (1, .69, .40), (1, .74, .46), (.80, .93, 1)
pipa([(1.92, 7.35, 6.6), (1.92, 6.2, 7.3), (1.92, 4.6, 7.4)], .035, besi, 8); kotak(1.78, 2.06, 4.0, 4.7, 7.3, 7.42, besi, .03); lampu((1.92, 4.35, 7.2), NATRIUM, 900, .12, (.6, 5.6, 0), 2.5)
lampu((-14, 5.0, 7.2), NATRIUM, 800, .12, (-14, 5.5, 0), 2.6); lampu((-25, 5.0, 7.2), NATRIUM, 800, .12, (-25, 5.5, 0), 2.6); lampu((17, 5.0, 7.2), NATRIUM, 700, .12, (17, 5.5, 0), 2.6)
lampu((6.28, 7.8, 3.92), DINGIN, 20, arah=(6.28, 8.2, 0), ukuran=(1.25, .05))
telur((-4.8, 8.1, 2.76), (.035, .035, .05), sinar('bohlam', (1, .74, .42), 60), n=12); lampu((-4.8, 7.9, 2.68), (1, .88, .70), 75, .05); telur((-5.4, 8.5, 5.35), (.05, .05, .06), sinar('bohlam', (1, .74, .42), 60), n=12); lampu((-5.4, 8.35, 5.25), HANGAT, 26, .06)
lampu((-9.4, 8.5, 2.35), DINGIN, 24, arah=(-9.4, 8.0, 0), ukuran=(2.2, .1)); kotak(-10.4, -8.5, 8.48, 8.52, 2.4, 2.44, sinar('neon2', (.8, .94, 1), 18))
for y, x, w_, d in ((9.2, -2.1, HANGAT, 55), (17.6, -2.0, DINGIN, 34), (25, .8, HANGAT, 60), (33, -1.9, DINGIN, 60), (40, .6, HANGAT, 70)): telur((x, y, 2.75), (.05, .05, .06), sinar('bohlam' if w_ is HANGAT else 'neonB', w_, 60), n=12); lampu((x + (.12 if x < 0 else -.12), y - .1, 2.68), w_, d, .06)
lampu((13.6, 8.2, 2.6), HANGAT, 26, .06); telur((13.6, 8.4, 2.55), (.05, .05, .06), sinar('bohlam', (1, .74, .42), 60), n=12)
for a, y, z, m in ((-22, 4.6, .85, sinar('sorot', (1, .93, .8), 240)), (-31, 4.4, .85, sinar('sorot', (1, .93, .8), 240)), (-19, 5.6, .75, sinar('ekor', (1, .05, .02), 30)), (-27, 5.7, .75, sinar('ekor', (1, .05, .02), 30))): telur((a, y, z), (.06, .06, .06), m, n=10)
Rz = Matrix.Translation(MATA) @ Matrix.Rotation(PUTAR, 4, 'Z') @ Matrix.Translation(-MATA) # rombong tetap menghadap lurus, jadi ikut diputar kebalikannya
b = lampu(Rz @ V((.1, .36, 1.5)), (1, .7, .4), 13, .03); o = kotak(-.75, 1.5, -.5, .62, 0, .97, hitam, arah=Rz); o.visible_camera = False

# ---- kamera dan render
s = bpy.context.scene; s.render.engine = 'CYCLES'; C = s.cycles; C.device = 'CPU'; C.samples = SAMPEL; C.use_adaptive_sampling = True; C.adaptive_threshold = .03; C.max_bounces = 5; C.diffuse_bounces = 3; C.glossy_bounces = 3; C.sample_clamp_indirect = 3; C.caustics_reflective = C.caustics_refractive = False; C.use_denoising = True; C.denoiser = 'OPENIMAGEDENOISE'; s.view_settings.view_transform = 'Raw'; s.render.image_settings.file_format = 'OPEN_EXR'; s.render.image_settings.color_depth = '16'
k = bpy.data.cameras.new('k'); o = bpy.data.objects.new('k', k); s.collection.objects.link(o); s.camera = o; o.location = MATA; k.clip_end = 300; k.clip_start = .02
if MODE == 'sudut': # pratinjau dari sudut kamera game
    k.angle = math.radians(92); o.rotation_euler = (math.pi / 2 - .12, 0, PUTAR - math.radians(8)); s.render.resolution_x, s.render.resolution_y = LEBAR, LEBAR * 9 // 16
elif MODE == 'foto': # pratinjau siang-siangan seperti foto acuan, untuk memeriksa bentuk
    k.angle = math.radians(92); o.location = (.3, 1.6, 2.3); o.rotation_euler = (math.pi / 2 + .02, 0, math.radians(float(arg[8]) if len(arg) > 8 else 0)); s.render.resolution_x, s.render.resolution_y = LEBAR, LEBAR * 9 // 16; N['Background'].inputs[1].default_value = 45
else: # panorama: kiri 58 derajat sampai kanan 82 derajat, turun 62 sampai naik 26; jalan.js memakai sudut yang sama
    k.type = 'PANO'; q = k if hasattr(k, 'panorama_type') else k.cycles; q.panorama_type = 'EQUIRECTANGULAR'; q.longitude_min, q.longitude_max, q.latitude_min, q.latitude_max = [math.radians(a) for a in (-58, 82, -62, 26)]; o.rotation_euler = (math.pi / 2, 0, PUTAR); s.render.resolution_x, s.render.resolution_y = LEBAR, round(LEBAR * 88 / 140)
i, n = map(int, BAGI.split('/'))
if n > 1: s.render.use_border = True; s.render.use_crop_to_border = True; s.render.border_min_x, s.render.border_max_x, s.render.border_min_y, s.render.border_max_y = (i - 1) / n, i / n, 0, 1
s.render.threads_mode = 'FIXED'; s.render.threads = int(os.environ.get('UTAS', '4')); s.render.filepath = KELUAR; print('benda', len(s.objects), 'segi', sum(len(o.data.polygons) for o in s.objects if o.type == 'MESH')); bpy.ops.render.render(write_still=True); print('selesai', KELUAR)
