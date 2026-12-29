# Alat bantu pemodelan untuk bangun.py: bahan bernoda, kotak, pipa, kabel, pintu lipat. Satuan meter; X ke kanan, Y menjauhi penjual, Z ke atas.
import bpy, math, random, os
from mathutils import Vector as V, Matrix
TX = PAPAN = MODEL = ''; acak = random.Random(11); BAHAN = {}

def kosongkan():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    for a in ('io_scene_gltf2',):
        try: bpy.ops.preferences.addon_enable(module=a)
        except Exception: pass

def bahan(nama, warna=(.5, .5, .5), tex=None, skala=1., kasar=.8, noda=.45, karat=0., bawah=0., metal=0., gambar=None, alfa=False, lubang=False, benjol=.25, pancar=None, garis=0., basah=0., kedua=None, batas=0.):
    """warna dikali tekstur (diproyeksikan dari tiga arah), lalu diberi noda, karat, garis lelehan, dan percikan kotor di bawah. `kedua` = warna di bawah tinggi `batas`"""
    if nama in BAHAN: return BAHAN[nama]
    m = BAHAN[nama] = bpy.data.materials.new(nama); m.use_nodes = True; t = m.node_tree; N, L = t.nodes, t.links; P = N['Principled BSDF']; P.inputs['Roughness'].default_value = kasar; P.inputs['Metallic'].default_value = metal
    pos = N.new('ShaderNodeNewGeometry').outputs['Position']
    def kali(a, b, f=1., mode='MULTIPLY'):
        x = N.new('ShaderNodeMix'); x.data_type = 'RGBA'; x.blend_type = mode; x.clamp_result = False
        if isinstance(f, (int, float)): x.inputs[0].default_value = f
        else: L.new(f, x.inputs[0])
        for i, s in ((6, a), (7, b)):
            if isinstance(s, tuple): x.inputs[i].default_value = (*s[:3], 1)
            else: L.new(s, x.inputs[i])
        return x.outputs[2]
    def derau(sk, a, b, rentang=(1, 1, 1), detail=5):
        g = N.new('ShaderNodeVectorMath'); g.operation = 'MULTIPLY'; L.new(pos, g.inputs[0]); g.inputs[1].default_value = rentang; n = N.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = sk; n.inputs['Detail'].default_value = detail; L.new(g.outputs[0], n.inputs['Vector']); r = N.new('ShaderNodeMapRange'); r.inputs[1].default_value = a; r.inputs[2].default_value = b; L.new(n.outputs[0], r.inputs[0]); return r.outputs[0]
    abu = lambda s, lo: kali((1, 1, 1), (lo, lo, lo), s, 'MIX')
    c = warna; tinggi = None
    if tex or gambar:
        i = N.new('ShaderNodeTexImage'); i.image = bpy.data.images.load(gambar and f'{PAPAN}/{gambar}.png' or f'{TX}/{tex}_diff.jpg', check_existing=True)
        if tex:
            i.projection = 'BOX'; i.projection_blend = .15; g = N.new('ShaderNodeVectorMath'); g.operation = 'SCALE'; L.new(pos, g.inputs[0]); g.inputs[3].default_value = 1 / skala; L.new(g.outputs[0], i.inputs['Vector']); tinggi = i.outputs[0]
        else: i.extension = 'EXTEND'
        c = kali(i.outputs[0], warna)
        if alfa: L.new(i.outputs[1], P.inputs['Alpha'])
    z = N.new('ShaderNodeSeparateXYZ'); L.new(pos, z.inputs[0]); z = z.outputs[2]
    if kedua:
        r = N.new('ShaderNodeMapRange'); r.inputs[1].default_value = batas - .012; r.inputs[2].default_value = batas + .012; L.new(z, r.inputs[0]); k2 = kali(i.outputs[0], kedua) if tex else kedua; c = kali(k2, c, r.outputs[0], 'MIX')
    if noda: c = kali(c, abu(derau(1.1, .42, .78), 1 - noda)); c = kali(c, abu(derau(7, .5, .8), 1 - noda * .5))
    if garis: c = kali(c, abu(derau(1, .52, .72, (7, 7, .45)), 1 - garis))
    if karat: f = derau(2.6, .62 - karat * .16, .66 - karat * .12, (1, 1, .5), 9); c = kali(c, kali((.16, .058, .022), (.05, .024, .014), derau(14, .4, .6), 'MIX'), f, 'MIX')
    if bawah:
        r = N.new('ShaderNodeMapRange'); r.inputs[1].default_value = 0; r.inputs[2].default_value = bawah; L.new(z, r.inputs[0]); a = N.new('ShaderNodeMath'); a.operation = 'MULTIPLY_ADD'; L.new(r.outputs[0], a.inputs[0]); a.inputs[1].default_value = -1; L.new(derau(5, .2, .7), a.inputs[2]); a.use_clamp = True; c = kali(c, (.2, .17, .13), a.outputs[0])
    if lubang:
        u = N.new('ShaderNodeUVMap'); g = N.new('ShaderNodeVectorMath'); g.operation = 'MULTIPLY'; L.new(u.outputs[0], g.inputs[0]); g.inputs[1].default_value = (1 / .56, 1 / .28, 1); i2 = N.new('ShaderNodeTexImage'); i2.image = bpy.data.images.load(f'{PAPAN}/lubang.png', check_existing=True); i2.image.colorspace_settings.name = 'Non-Color'; L.new(g.outputs[0], i2.inputs['Vector']); s = N.new('ShaderNodeSeparateXYZ'); L.new(u.outputs[0], s.inputs[0]); a = N.new('ShaderNodeMath'); a.operation = 'GREATER_THAN'; L.new(s.outputs[1], a.inputs[0]); a.inputs[1].default_value = lubang; b = N.new('ShaderNodeMath'); b.operation = 'LESS_THAN'; L.new(s.outputs[1], b.inputs[0]); b.inputs[1].default_value = lubang + .28; q = N.new('ShaderNodeMath'); q.operation = 'MULTIPLY'; L.new(a.outputs[0], q.inputs[0]); L.new(b.outputs[0], q.inputs[1]); w = N.new('ShaderNodeMath'); w.operation = 'MULTIPLY'; L.new(q.outputs[0], w.inputs[0]); L.new(i2.outputs[0], w.inputs[1]); c = kali(c, (.006, .006, .008), w.outputs[0], 'MIX')
    if isinstance(c, tuple): P.inputs['Base Color'].default_value = (*c[:3], 1)
    else: L.new(c, P.inputs['Base Color'])
    if basah: # genangan tipis: gelap dan licin
        f = derau(.55, .5, .6, (1, 1.5, 1), 4); L.new(kali(c, (.42, .42, .44), f), P.inputs['Base Color']); r = N.new('ShaderNodeMapRange'); L.new(f, r.inputs[0]); r.inputs[3].default_value = kasar; r.inputs[4].default_value = .06; L.new(r.outputs[0], P.inputs['Roughness'])
    if benjol and tinggi is not None: b = N.new('ShaderNodeBump'); b.inputs['Strength'].default_value = benjol; b.inputs['Distance'].default_value = .012; L.new(tinggi, b.inputs['Height']); L.new(b.outputs[0], P.inputs['Normal'])
    if pancar:
        if isinstance(c, tuple): P.inputs['Emission Color'].default_value = (*c[:3], 1)
        else: L.new(c, P.inputs['Emission Color'])
        P.inputs['Emission Strength'].default_value = pancar
    return m

def jala(nama, titik, muka, m, uv=None, halus=False):
    d = bpy.data.meshes.new(nama); d.from_pydata([tuple(p) for p in titik], [], muka); d.update(); o = bpy.data.objects.new(nama, d); bpy.context.scene.collection.objects.link(o); d.materials.append(m)
    if uv: l = d.uv_layers.new(); [setattr(l.data[i], 'uv', uv[v.vertex_index]) for i, v in enumerate(d.loops)]
    if halus: d.polygons.foreach_set('use_smooth', [True] * len(d.polygons))
    return o
KOTAK = [(0, 3, 2, 1), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]
def kotak(x0, x1, y0, y1, z0, z1, m, bulat=0, arah=None):
    """arah=(asal, sudut): kotak ditulis dalam sumbu gang (x = menjauhi dinding kiri, y = menyusuri gang)"""
    P = [V(p) for p in [(x0, y0, z0), (x1, y0, z0), (x1, y1, z0), (x0, y1, z0), (x0, y0, z1), (x1, y0, z1), (x1, y1, z1), (x0, y1, z1)]]
    if arah: P = [arah @ p for p in P]
    o = jala('kotak', P, KOTAK, m)
    if bulat: b = o.modifiers.new('b', 'BEVEL'); b.width = bulat; b.segments = 2
    return o
def lembar(p, u, v, m, n=(1, 1), lekuk=None):
    """persegi berteksur: p = sudut kiri bawah, u dan v = sisinya; lekuk(s, t) = geseran"""
    p, u, v = V(p), V(u), V(v); nx, ny = n; T, U = [], []
    for j in range(ny + 1):
        for i in range(nx + 1): s, t = i / nx, j / ny; T.append(p + u * s + v * t + (V(lekuk(s, t)) if lekuk else V())); U.append((s, t))
    return jala('lembar', T, [(j * (nx + 1) + i, j * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i) for j in range(ny) for i in range(nx)], m, U, True)
def pipa(P, r, m, n=12, tutup=True):
    """tabung mengikuti titik P; r angka atau daftar"""
    P = [V(p) for p in P]; T, F = [], []; atas = V((0, 0, 1))
    for i, p in enumerate(P):
        d = (P[min(i + 1, len(P) - 1)] - P[max(i - 1, 0)]).normalized(); a = d.cross(atas if abs(d.z) < .95 else V((1, 0, 0))).normalized(); b = d.cross(a); q = r[i] if isinstance(r, (list, tuple)) else r
        T += [p + (a * math.cos(k * 6.28319 / n) + b * math.sin(k * 6.28319 / n)) * q for k in range(n)]
    for i in range(len(P) - 1): F += [(i * n + k, i * n + (k + 1) % n, (i + 1) * n + (k + 1) % n, (i + 1) * n + k) for k in range(n)]
    if tutup: F += [tuple(range(n))[::-1], tuple(range((len(P) - 1) * n, len(P) * n))]
    return jala('pipa', T, F, m, None, n > 6)
def kabel(a, b, turun, r, m, n=18): a, b = V(a), V(b); return pipa([a.lerp(b, i / n) - V((0, 0, turun * 4 * (i / n) * (1 - i / n))) for i in range(n + 1)], r, m, 5, False)
def gulungan(p, R, r, m, lilit=5, miring=(0, 0, 0)):
    q = Matrix.Rotation(miring[0], 4, 'X') @ Matrix.Rotation(miring[2], 4, 'Z'); P = []
    for i in range(lilit * 26 + 1): a = i / 26 * 6.28319; k = R * (1 + .07 * math.sin(i * .31)); P.append(V(p) + q @ V((k * math.cos(a), .02 * math.sin(i * .17), k * math.sin(a) * 1.15)))
    return pipa(P, r, m, 6, False)
def lipat(x0, x1, y, z0, z1, m, jarak=.13, dalam=.045, datar=.3, arah=None):
    """pintu lipat: lembaran bergelombang tegak"""
    n = max(2, round((x1 - x0) / jarak)); X = []
    for i in range(n): a = x0 + (x1 - x0) * i / n; w = (x1 - x0) / n; X += [(a, 0), (a + w * datar, 0), (a + w * .5, dalam), (a + w * (.5 + datar), dalam)]
    X.append((x1, 0)); T, U = [], []
    for z in (z0, z1): T += [V((x, y + d, z)) for x, d in X]; U += [(x - x0, z - z0) for x, _ in X]
    if arah: T = [arah @ p for p in T]
    k = len(X); return jala('lipat', T, [(i, i + 1, k + i + 1, k + i) for i in range(k - 1)], m, U)
def gelombang(p, u, v, m, jarak=.076, tinggi=.018):
    """lembaran atap bergelombang; gelombangnya menyusuri u"""
    p, u, v = V(p), V(u), V(v); n = V(u).cross(v).normalized(); k = round(u.length / jarak) * 6; T = [p + u * (i / k) + v * j + n * tinggi * math.sin(i / 6 * 6.28319) for j in (0, 1) for i in range(k + 1)]
    return jala('atap', T, [(i, i + 1, k + 2 + i, k + 1 + i) for i in range(k)], m, None, True)
def telur(p, s, m, putar=(0, 0, 0), pangkat=1., n=20):
    """elipsoid, atau kotak membulat kalau pangkat < 1"""
    f = lambda a: math.copysign(abs(a) ** pangkat, a); R = Matrix.Rotation(putar[2], 3, 'Z') @ Matrix.Rotation(putar[1], 3, 'Y') @ Matrix.Rotation(putar[0], 3, 'X'); T, F = [], []
    for j in range(n // 2 + 1):
        b = -math.pi / 2 + math.pi * j / (n // 2)
        for i in range(n): a = i * 6.28319 / n; T.append(V(p) + R @ V((s[0] * f(math.cos(b)) * f(math.cos(a)), s[1] * f(math.cos(b)) * f(math.sin(a)), s[2] * f(math.sin(b)))))
    for j in range(n // 2): F += [(j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i) for i in range(n)]
    return jala('telur', T, F, m, None, True)
def lampu(p, warna, daya, jari=.05, arah=None, sudut=None, ukuran=None):
    d = bpy.data.lights.new('l', 'AREA' if ukuran else 'SPOT' if sudut else 'POINT'); d.color = warna; d.energy = daya
    if ukuran: d.shape = 'RECTANGLE'; d.size, d.size_y = ukuran
    else: d.shadow_soft_size = jari
    if sudut and not ukuran: d.spot_size = sudut; d.spot_blend = .8
    o = bpy.data.objects.new('l', d); o.location = p; bpy.context.scene.collection.objects.link(o)
    if arah: o.rotation_euler = (V(arah) - V(p)).to_track_quat('-Z', 'Y').to_euler()
    return o
_muat = {}
def model(nama, p, besar=1., putar=0., tinggi=None, hanya=None):
    """benda dari Poly Haven (CC0); tinggi = disamakan ke tinggi itu"""
    if (nama, hanya) not in _muat:
        lama = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=f'{MODEL}/{nama}/{nama}.gltf'); baru = [o for o in bpy.data.objects if o not in lama]; bpy.context.view_layer.update(); L = [(o.data, o.matrix_world.copy()) for o in baru if o.type == 'MESH']
        if hanya is not None: L = [L[hanya % len(L)]]
        for o in baru: bpy.data.objects.remove(o)
        K = [w @ v.co for d, w in L for v in d.vertices]; lo = V([min(k[i] for k in K) for i in range(3)]); hi = V([max(k[i] for k in K) for i in range(3)]); _muat[(nama, hanya)] = (L, V(((lo.x + hi.x) / 2, (lo.y + hi.y) / 2, lo.z)), hi.z - lo.z)
    L, dasar, t = _muat[(nama, hanya)]; s = tinggi / t if tinggi else besar; M = Matrix.Translation(p) @ Matrix.Rotation(putar, 4, 'Z') @ Matrix.Scale(s, 4) @ Matrix.Translation(-dasar)
    for d, w in L: o = bpy.data.objects.new(nama, d); o.matrix_world = M @ w; bpy.context.scene.collection.objects.link(o)
