# Ganti pose di <nama>.json saja, tanpa menjahit ulang bajunya: python ganti_pose.py kaus|hijab <folder> <pose> L|R   (hanya lengan sisi itu)
import os,sys,json,numpy as np
n,OUT,p,sisi=sys.argv[1:5];import orang
import bpy
from mathutils import Matrix
t,semua=orang.semua(n);j=json.load(open(f'{OUT}/{n}.json'));T=semua[p];R=T.R if hasattr(T,'R') else T
nama=list(t.nama);d=dict(np.load(os.environ.get('KERJA','.')+'/'+n+'.npz'));induk=dict(zip([str(x) for x in d['nama']],[str(x) for x in d['induk']]));pakai=j['tulang'];lama=j['pose'][p][:];beda=0
for i,a in enumerate(pakai):
    if not (a.endswith('.'+sisi) and a.split('.')[0].startswith(('clavicle','upperarm','lowerarm','wrist','finger'))):continue
    # tulang perantara yang dibuang ikut dikalikan
    M=R[a];b=induk[a]
    while b and b not in pakai:M=R[b]@M;b=induk[b]
    w=Matrix(M.tolist()).to_quaternion().normalized();q=np.array([w.x,w.y,w.z,w.w]);o=np.array(lama[i*4:i*4+4])
    if q@o<0:q=-q
    beda=max(beda,np.degrees(2*np.arccos(min(1,abs(q@o)))));j['pose'][p][i*4:i*4+4]=[round(float(x),5) for x in q]
json.dump(j,open(f'{OUT}/{n}.json','w'),separators=(',',':'));print(n,p,sisi,'beda terbesar %.1f derajat'%beda)
