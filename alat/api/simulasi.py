# Simulasi api dan asap wajan di Blender (perlu Blender lengkap, bukan modul bpy; simulasi gas di modul itu rusak).
# blender -b --factory-startup -t 2 -P simulasi.py -- <sambar|lidah|asap|kepul> <petak> <folder keluaran>
# Satuan meter, pusat bibir wajan di (0,0,0). Sumbu y menjauhi pemain, z ke atas. Hasilnya satu berkas .npz per frame.
import bpy, sys, os, glob, math, random, time, numpy as np
nama, petak, keluar = sys.argv[-3], int(sys.argv[-2]), os.path.abspath(sys.argv[-1]); os.makedirs(keluar, exist_ok=True)
R = 0.3; random.seed(5)
# kotak: (x0,x1,y0,y1,z0,z1), jumlah frame, fps
ATUR = {
    'sambar': dict(kotak=(-.60, .60, -.30, .56, -.06, .92), n=46, fps=30, vort=.35, api=dict(burning_rate=1.05, flame_smoke=.35, flame_vorticity=.7, flame_ignition=1.3, flame_max_temp=2.6)),
    'lidah': dict(kotak=(-.50, .50, -.10, .50, -.06, .56), n=84, fps=30, vort=.25, api=dict(burning_rate=1.7, flame_smoke=.12, flame_vorticity=.6, flame_ignition=1.3, flame_max_temp=2.3)),
    'asap': dict(kotak=(-.46, .46, -.40, .48, -.06, .90), n=136, fps=24, vort=.12, api={}),
    'kepul': dict(kotak=(-.54, .54, -.46, .54, -.06, .92), n=54, fps=24, vort=.22, api={}),
}[nama]
bpy.ops.wm.read_factory_settings(use_empty=True); s = bpy.context.scene; s.frame_start, s.frame_end, s.render.fps = 1, ATUR['n'], ATUR['fps']
x0, x1, y0, y1, z0, z1 = ATUR['kotak']; bpy.ops.mesh.primitive_cube_add(size=1, location=((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2)); d = bpy.context.object; d.scale = (x1 - x0, y1 - y0, z1 - z0); bpy.ops.object.transform_apply(location=False, scale=True)
o = d.modifiers.new('F', 'FLUID'); o.fluid_type = 'DOMAIN'; o = o.domain_settings; o.domain_type = 'GAS'; o.resolution_max = petak; o.use_adaptive_domain = False
o.cache_directory = keluar + '/cache'; o.cache_type = 'ALL'; o.cache_frame_start, o.cache_frame_end = 1, ATUR['n']; o.cache_data_format = 'OPENVDB'; o.vorticity = ATUR['vort']; o.use_adaptive_timesteps = True; o.timesteps_max = 5; o.timesteps_min = 1; o.cfl_condition = 3
for k, v in ATUR['api'].items(): setattr(o, k, v)
for b in ('front', 'back', 'left', 'right', 'top', 'bottom'): setattr(o, f'use_collision_border_{b}', False)
if nama in ('asap', 'kepul'): o.use_dissolve_smoke = True; o.dissolve_speed = 70 if nama == 'asap' else 46; o.use_dissolve_smoke_log = True; o.alpha = .5; o.beta = 1.3

def sumber(p, r, jenis, pipih=1., **kw):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=r, segments=20, ring_count=12, location=p); f = bpy.context.object; f.scale[2] = pipih; bpy.ops.object.transform_apply(location=False, scale=True); m = f.modifiers.new('F', 'FLUID'); m.fluid_type = 'FLOW'; w = m.flow_settings; w.flow_type = jenis; w.flow_behavior = 'INFLOW'; w.surface_distance = .6
    for k, v in kw.items(): setattr(w, k, v)
    return w
def kunci(w, prop, daftar):
    for fr, v in daftar: setattr(w, prop, v); w.keyframe_insert(prop, frame=fr)

def pusaran(kuat, ukuran, letak=(0, 0, .3), benih=1): # angin tak beraturan supaya lidah api dan asap tidak lurus
    bpy.ops.object.effector_add(type='TURBULENCE', location=letak); f = bpy.context.object.field; f.strength, f.size, f.flow, f.seed, f.noise = kuat, ukuran, 0, benih, .4
PUTAR = float(os.environ.get('PUSARAN', 1))

if nama == 'sambar': # menyala dari kanan belakang lalu menjalar sepanjang bibir belakang, condong ke arah wajan
    N = 22; pusaran(4.6 * PUTAR, .10, benih=3); pusaran(5.5 * PUTAR, .30, benih=8)
    for i in range(N):
        u = i / (N - 1); a = math.radians(12 + 150 * u + random.uniform(-3, 3)); kuat = max(.25, .4 + .8 * math.exp(-((u - .3) / .25) ** 2) + random.uniform(-.32, .32)); mulai = 1 + round(9 * abs(u - .28) + random.uniform(0, 2.5)); r = R * random.uniform(.93, 1.05); lama = round(7 + 9 * kuat + random.uniform(-2, 4))
        w = sumber((math.cos(a) * r, math.sin(a) * r, -.015), random.uniform(.011, .024), 'FIRE', use_initial_velocity=True, velocity_factor=0., velocity_normal=0., velocity_coord=(-math.cos(a) * random.uniform(.2, .9), -math.sin(a) * random.uniform(.3, 1.), 1.3 + 1.2 * kuat))
        kunci(w, 'fuel_amount', [(1, 0.), (mulai, 0.), (mulai + 2, 1.7 * kuat), (mulai + lama * .5, 1.25 * kuat), (mulai + lama, .5 * kuat), (mulai + lama + 9, 0.)]); kunci(w, 'use_inflow', [(1, True), (mulai + lama + 9, False)])
elif nama == 'lidah': # menyala terus dan rendah, seolah api kompor meluber lewat bibir wajan
    N = 30; pusaran(3.4 * PUTAR, .075, benih=4); pusaran(2.6 * PUTAR, .25, benih=9)
    for i in range(N):
        u = i / (N - 1); a = math.radians(-8 + 196 * u + random.uniform(-2, 2)); w = sumber((math.cos(a) * R * 1.03, math.sin(a) * R * 1.03, -.03), random.uniform(.009, .017), 'FIRE', use_initial_velocity=True, velocity_factor=0., velocity_normal=0., velocity_coord=(math.cos(a) * .12, math.sin(a) * .12, random.uniform(.55, 1.05))); kunci(w, 'fuel_amount', [(f, random.uniform(.2, 1.35)) for f in range(1, ATUR['n'] + 9, 7)])
elif nama == 'asap': # naik dari permukaan nasi
    pusaran(.75 * PUTAR, .13, benih=5); pusaran(.5 * PUTAR, .4, benih=11)
    for i in range(12):
        a, r = i * 2.4, .03 + .11 * math.sqrt(i / 12); w = sumber((math.cos(a) * r, math.sin(a) * r, -.045), random.uniform(.016, .036), 'SMOKE', .5, density=.8, temperature=random.uniform(.3, .7), use_initial_velocity=True, velocity_factor=0., velocity_normal=0., velocity_coord=(0, 0, .22))
        kunci(w, 'density', [(f, random.choice((0., .2, .6, 1.2))) for f in range(1, ATUR['n'] + 9, 8)])
else: # kepulan tebal sesaat ketika cairan kena wajan panas
    pusaran(4 * PUTAR, .12, benih=6); pusaran(3 * PUTAR, .35, benih=2)
    for i in range(11):
        a, r = i * 2.4, .02 + .07 * math.sqrt(i / 11); w = sumber((math.cos(a) * r, math.sin(a) * r, -.045), random.uniform(.016, .034), 'SMOKE', .5, density=1.6, temperature=random.uniform(.6, 1.3), use_initial_velocity=True, velocity_factor=0., velocity_normal=0., velocity_coord=(math.cos(a) * .35, math.sin(a) * .35, random.uniform(.5, .95)))
        kunci(w, 'density', [(1, random.uniform(.8, 1.8)), (6, random.uniform(.6, 1.5)), (12, random.uniform(.1, .6)), (22, 0.)]); kunci(w, 'use_inflow', [(1, True), (22, False)])
for x in bpy.context.selected_objects: x.select_set(False)
bpy.context.view_layer.objects.active = d; d.select_set(True); t = time.time(); bpy.ops.fluid.bake_all(); print(nama, petak, 'simulasi', round(time.time() - t, 1), 'detik')

import openvdb as vdb
sel = max(x1 - x0, y1 - y0, z1 - z0) / petak; ukur = [round((b - a) / sel) for a, b in ((x0, x1), (y0, y1), (z0, z1))]
for i, f in enumerate(sorted(glob.glob(keluar + '/cache/data/*.vdb') or glob.glob(keluar + '/cache/**/*.vdb', recursive=True))):
    h = {}; ada = {g.name for g in vdb.readAllGridMetadata(f)}
    for g in ('flame', 'density'):
        a = np.zeros(ukur, np.float32)
        if g in ada: vdb.read(f, g).copyToArray(a)
        h[g] = a.astype(np.float16)
    a = np.zeros(ukur + [3], np.float32)
    if 'velocity' in ada: vdb.read(f, 'velocity').copyToArray(a)
    h['velocity'] = a.astype(np.float16); np.savez(f'{keluar}/{i:03d}.npz', **h)
np.savez(keluar + '/info.npz', kotak=ATUR['kotak'], fps=ATUR['fps'], n=ATUR['n'], sel=sel); print(nama, 'selesai', round(time.time() - t, 1), 'detik')
