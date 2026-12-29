# python lihat.py <masuk.exr> <keluar.jpg> [terang]: pratinjau dengan nada warna ACES seperti di game
import sys, os; sys.path.append(os.environ.get("PIP", ""))
import numpy as np, OpenEXR; from PIL import Image
def baca(p): c = OpenEXR.File(p).channels(); return (next(v.pixels for v in c.values()) if len(c) == 1 else np.stack([next(v.pixels for k, v in c.items() if k.endswith(x)) for x in 'RGB'], -1))[..., :3].astype(np.float32)
a = baca(sys.argv[1]) * float(sys.argv[3] if len(sys.argv) > 3 else 1) / .6
M1 = np.array([[.59719, .35458, .04823], [.076, .90834, .01566], [.0284, .13383, .83777]], np.float32); M2 = np.array([[1.60475, -.53108, -.07367], [-.10208, 1.10813, -.00605], [-.00327, -.07276, 1.07602]], np.float32)
a = a @ M1.T; a = (a * (a + .0245786) - .000090537) / (a * (.983729 * a + .4329510) + .238081); a = np.clip(a @ M2.T, 0, 1); a = np.where(a < .0031308, a * 12.92, 1.055 * a ** (1 / 2.4) - .055); Image.fromarray((a * 255).astype(np.uint8)).save(sys.argv[2], quality=90)
