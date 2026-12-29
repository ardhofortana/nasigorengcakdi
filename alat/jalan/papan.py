# Spanduk, stiker, papan gang, dan lubang hias pintu untuk latar jalan. Semua isinya karangan: tanpa merek, usaha asli, atau nomor telepon.
# python -I papan.py <huruf.ttf> <folder keluaran>
import sys, random, math
from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageChops
HURUF, OUT = sys.argv[1], sys.argv[2]; acak = random.Random(7)
F = lambda n: ImageFont.truetype(HURUF, n)
def tulis(d, xy, s, n, warna, lebar=None, jangkar='mm', garis=0, warna_garis=None):
    f = F(n)
    while lebar and f.getlength(s) > lebar and n > 8: n -= 2; f = F(n)
    d.text(xy, s, font=f, fill=warna, anchor=jangkar, stroke_width=garis, stroke_fill=warna_garis)
def usang(im, kuat=0.35, benih=1):  # pudar, bernoda air, berkerut
    r = random.Random(benih); w, h = im.size; n = Image.effect_noise((w // 24 + 2, h // 24 + 2), 90).resize((w, h), Image.BICUBIC); m = Image.effect_noise((w // 5 + 2, h // 90 + 2), 80).resize((w, h), Image.BICUBIC)
    g = Image.blend(n, m, 0.5).point(lambda v: 255 - max(0, (v - 128)) * 0.8 * kuat); k = im.convert('RGB'); k = ImageChops.multiply(k, Image.merge('RGB', [g, g, g.point(lambda v: v * 0.97)]))
    d = ImageDraw.Draw(k, 'RGBA')
    for _ in range(int(60 * kuat)): x = r.uniform(0, w); y = r.uniform(0, h); L = r.uniform(h * .05, h * .4); d.line([(x, y), (x + r.uniform(-6, 6), y + L)], fill=(70, 55, 40, r.randint(8, 34)), width=r.randint(1, 5))
    return k.filter(ImageFilter.GaussianBlur(0.7))
def simpan(im, n): im.save(f'{OUT}/{n}.png')

# papan gang: huruf timbul jingga di atas pelat pucat
im = Image.new('RGB', (2048, 230), (196, 186, 160)); d = ImageDraw.Draw(im); d.rectangle([8, 8, 2040, 222], outline=(120, 108, 88), width=8)
tulis(d, (1030, 122), 'GANG BUNTU LOR  1 - 26', 190, (62, 40, 20), 1880); tulis(d, (1024, 114), 'GANG BUNTU LOR  1 - 26', 190, (222, 128, 30), 1880); simpan(usang(im, 0.5, 3), 'gang')
im = Image.new('RGB', (256, 256), (32, 92, 150)); d = ImageDraw.Draw(im); d.rectangle([8, 8, 248, 248], outline=(230, 236, 240), width=6); tulis(d, (128, 96), 'RT 04', 88, (240, 244, 246)); tulis(d, (128, 176), 'RW 07', 88, (240, 244, 246)); simpan(usang(im, 0.4, 4), 'rt')

# stiker iklan tiang listrik
L = ['SEDOT WC', 'BOR SUMUR', 'SERVIS AC', 'BADUT ULTAH', 'KURSUS SETIR', 'TUKANG LEDENG', 'KOS PUTRI', 'JUAL TANAH']
im = Image.new('RGB', (1024, 1536), (128, 126, 120)); d = ImageDraw.Draw(im)
for i in range(52):
    w, h = acak.randint(170, 270), acak.randint(110, 190); s = Image.new('RGBA', (w, h), acak.choice([(232, 230, 222, 255), (238, 236, 228, 255), (226, 222, 206, 255), (240, 214, 60, 255), (206, 214, 222, 255)])); e = ImageDraw.Draw(s); k = acak.choice(L).split(' '); t = acak.choice([(20, 20, 22), (20, 20, 22), (150, 22, 20), (18, 40, 110)])
    for j, x in enumerate(k): tulis(e, (w / 2, h * (j + 0.55) / (len(k) + 0.1)), x, int(h * .5), t, w * .9)
    s = s.rotate(acak.uniform(-5, 5), expand=True); im.paste(s, (acak.randint(-40, 900), acak.randint(-40, 1440)), s)
d = ImageDraw.Draw(im)
for i in range(420): x, y = acak.uniform(0, 1024), acak.uniform(0, 1536); r = acak.uniform(3, 20); c = acak.randint(110, 142); d.polygon([(x + r * acak.uniform(.4, 1.3) * math.cos(a), y + r * acak.uniform(.4, 1.6) * math.sin(a)) for a in [0, 1, 2, 3, 4, 5]], fill=(c, c - 2, c - 8))
simpan(usang(im, 0.6, 5), 'stiker')

# poster belanja: kotak-kotak barang dengan harga
im = Image.new('RGB', (1600, 1500), (236, 234, 230)); d = ImageDraw.Draw(im); barang = ['Beras', 'Minyak', 'Gula', 'Telur', 'Kopi', 'Teh', 'Mi', 'Susu', 'Sabun', 'Kecap', 'Tepung', 'Garam', 'Snack', 'Sirup', 'Biskuit']
for q in range(4):
    x0 = q * 400; d.rectangle([x0 + 6, 6, x0 + 392, 1492], outline=(196, 30, 34), width=9); d.rectangle([x0 + 14, 14, x0 + 384, 120], fill=(206, 32, 36) if q % 2 == 0 else (28, 64, 158)); tulis(d, (x0 + 200, 68), 'HEMAT!' if q % 2 == 0 else 'PROMO', 100, (252, 226, 40), 340)
    for r in range(6):
        for c in range(3):
            x, y = x0 + 26 + c * 122, 138 + r * 222; d.rectangle([x, y, x + 112, y + 208], fill=(248, 247, 244), outline=(190, 188, 184)); w = tuple(acak.choice([(200, 40, 36), (230, 170, 30), (40, 120, 70), (44, 88, 170), (150, 70, 30), (228, 110, 40), (120, 60, 140), (236, 220, 190)])); b = acak.randint(0, 2)
            if b == 0: d.rounded_rectangle([x + 34, y + 34, x + 78, y + 138], 12, fill=w); d.rectangle([x + 46, y + 16, x + 66, y + 36], fill=w); d.rectangle([x + 36, y + 70, x + 76, y + 104], fill=(245, 240, 226))
            elif b == 1: d.rounded_rectangle([x + 18, y + 40, x + 94, y + 134], 10, fill=w); d.ellipse([x + 32, y + 60, x + 80, y + 108], fill=(246, 236, 210))
            else: d.polygon([(x + 22, y + 134), (x + 30, y + 30), (x + 82, y + 30), (x + 90, y + 134)], fill=w); d.rectangle([x + 34, y + 62, x + 78, y + 92], fill=(250, 246, 236))
            tulis(d, (x + 56, y + 153), acak.choice(barang), 24, (40, 40, 44)); d.rounded_rectangle([x + 8, y + 164, x + 104, y + 202], 8, fill=(206, 26, 30)); tulis(d, (x + 56, y + 184), f'{acak.randint(3, 38)}.{acak.choice(["500", "900", "000"])}', 38, (255, 240, 70))
simpan(usang(im, 0.45, 6), 'belanja')

# spanduk putih kosong yang robek (alfa)
im = Image.new('RGB', (1500, 700), (218, 217, 213)); d = ImageDraw.Draw(im)
for i in range(90): x, y = acak.uniform(200, 1500), acak.uniform(0, 700); P = [(x, y)]; a = acak.uniform(0, 6.28); [P.append((P[-1][0] + 26 * math.cos(a := a + acak.uniform(-.7, .7)), P[-1][1] + 26 * math.sin(a))) for _ in range(acak.randint(3, 9))]; d.line(P, fill=(150, 148, 142), width=2)
im = usang(im, 0.7, 8).convert('RGBA'); m = Image.new('L', im.size, 255); e = ImageDraw.Draw(m); P = [(0, 700), (0, 120)]; x, y = 0, 120
while y < 640: x = 90 + 150 * abs(math.sin(y / 97)) + acak.uniform(-26, 26); y += acak.uniform(14, 34); P.append((x, y))
P += [(P[-1][0] + 60, 700)]; e.polygon(P, fill=0); B = [(0, 700)]; x = 0
while x < 1500: B.append((x, 640 + 24 * math.sin(x / 210) + acak.uniform(-7, 7))); x += 22
e.polygon(B + [(1500, 700)], fill=0); im.putalpha(m); simpan(im, 'robek')

def spanduk(nama, ukuran, latar, baris, kuat=.4, benih=9, tepi=None):
    im = Image.new('RGB', ukuran, latar); d = ImageDraw.Draw(im); w, h = ukuran
    if tepi: d.rectangle([5, 5, w - 6, h - 6], outline=tepi, width=max(6, w // 90))
    for s, y, n, c, *lat in baris:
        if lat: d.rectangle([w * .05, h * y - n * .56, w * .95, h * y + n * .52], fill=lat[0])
        tulis(d, (w / 2, h * y), s, n, c, w * .9)
    simpan(usang(im, kuat, benih), nama)
M, B_, P_, K_ = (196, 24, 30), (24, 50, 140), (246, 244, 238), (250, 214, 40)
spanduk('sembako', (1100, 1000), (232, 230, 224), [('SEMBAKO', .13, 170, M), ('Beras  -  Telur  -  Gula', .3, 84, (40, 44, 60)), ('Gas  -  Galon  -  Minyak', .42, 84, (40, 44, 60)), ('Es batu  -  Jajan', .54, 84, (40, 44, 60)), ('MELAYANI GROSIR', .72, 110, P_, B_), ('Buka sampai malam', .88, 84, M)], .5, 10)
spanduk('tegak', (420, 1400), (222, 236, 240), [('KOPI', .1, 180, (30, 30, 34)), ('SUSU', .23, 180, (30, 30, 34)), ('ES', .36, 180, (30, 30, 34)), ('mulai', .5, 80, (30, 30, 34)), ('5.000', .59, 170, M), ('GORENGAN', .78, 110, P_, M), ('hangat', .9, 90, (30, 30, 34))], .4, 11)
spanduk('pulsa', (560, 1500), (240, 238, 236), [('PULSA', .07, 190, P_, M), ('KUOTA', .17, 150, B_), ('10 GB', .27, 130, (30, 30, 36)), ('23.000', .36, 170, M), ('18 GB', .47, 130, (30, 30, 36)), ('35.000', .56, 170, M), ('TOKEN', .68, 150, P_, B_), ('LISTRIK', .77, 140, B_), ('KARTU BARU', .87, 110, M), ('10.000', .95, 120, M)], .4, 12, M)
spanduk('kios', (1500, 420), (206, 28, 40), [('KIOS PULSA', .32, 200, P_), ('Aksesoris HP  -  Isi Token  -  Transfer', .74, 96, K_)], .35, 13, P_)
spanduk('kuota', (1100, 620), (236, 238, 242), [('PAKET DATA', .18, 160, B_), ('10   12   17   18', .5, 210, M), ('ribu saja', .8, 120, P_, B_)], .4, 14)
spanduk('usaha', (1500, 300), (222, 164, 52), [('TOKO  ALAT  LISTRIK', .36, 150, (52, 24, 18)), ('Lampu  -  Kabel  -  Stop Kontak', .78, 74, (52, 24, 18))], .5, 15)
# lubang hias pintu lipat: kuncup empat daun berderet. putih = lubang
im = Image.new('L', (512, 256), 0); d = ImageDraw.Draw(im)
for j in range(2):
    for i in range(4):
        x, y = 64 + i * 128, 64 + j * 128
        for a, b in [(0, -26), (0, 26), (-26, 0), (26, 0)]: d.ellipse([x + a - 15, y + b - 15, x + a + 15, y + b + 15], fill=255)
im.save(f'{OUT}/lubang.png')
# paving tulang ikan 1,6 m x 1,6 m, bisa disambung
u = 64; im = Image.new('RGB', (1024, 1024), (44, 40, 36)); d = ImageDraw.Draw(im); W = {}
for j in range(-1, 17):
    for i in range(-1, 17):
        k = (i - j) % 4
        if k not in (0, 2): continue
        a = (i % 16, j % 16); c = W.setdefault(a, acak.randint(88, 138)); r = acak.randint(-6, 6) if a not in W else 0; w = (c + 8, c - 4, c - 14); g = 3
        B2 = [(i, j, i + 2, j + 1)] if k == 0 else [(i, j - 1, i + 1, j + 1)]
        for x0, y0, x1, y1 in B2: d.rounded_rectangle([x0 * u + g, y0 * u + g, x1 * u - g, y1 * u - g], 7, fill=w)
n = Image.effect_noise((1024, 1024), 46).convert('RGB'); im = ImageChops.multiply(im, n.point(lambda v: min(255, v + 100))); im.save(f'{sys.argv[3]}/paving_diff.jpg', quality=92)
