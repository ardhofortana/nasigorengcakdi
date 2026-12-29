# python jadi.py <panorama.exr> <folder aset> : panorama terang-gelap asli -> gambar untuk game (jalan.webp dan versi HP)
# Isinya cahaya dibagi TERANG lalu dipadatkan seperti sRGB; jalan.js mengalikannya kembali, supaya lampu tetap menyala di atas putih.
import sys, os; sys.path.append(os.environ.get('PIP', ''))
import numpy as np, OpenEXR; from PIL import Image
KALI, TERANG = float(os.environ.get('KALI', 1.6)), 3.0
c = OpenEXR.File(sys.argv[1]).channels(); a = (next(iter(c.values())).pixels if len(c) == 1 else np.stack([next(v.pixels for k, v in c.items() if k.endswith(x)) for x in 'RGB'], -1))[..., :3].astype(np.float32) * KALI
# pendar kecil di sekitar lampu ikut dicetak di gambar, jadi game tidak perlu menghitungnya
import cv2; w = a.shape[1] / 3072; h = np.clip(a - 1.3, 0, 8)
for sebar, kuat in ((7, .16), (24, .10), (70, .05)): a = a + cv2.GaussianBlur(h, (0, 0), sebar * w) * kuat
a = np.clip(a / TERANG, 0, 1); a = np.where(a < .0031308, a * 12.92, 1.055 * a ** (1 / 2.4) - .055); a = a * 255 + np.random.default_rng(1).uniform(-.5, .5, a.shape) # derau setengah tingkat supaya langit gelap tidak bergaris
b = Image.fromarray(np.clip(a + .5, 0, 255).astype(np.uint8))
for nama, lebar, mutu in (('jalan', 3072, 84), ('jalan_kecil', 2048, 80)):
    g = b.resize((lebar, round(b.height * lebar / b.width)), Image.LANCZOS) if b.width != lebar else b; g.save(f'{sys.argv[2]}/{nama}.webp', quality=mutu, method=6); print(nama, g.size, os.path.getsize(f'{sys.argv[2]}/{nama}.webp') // 1024, 'KB')
