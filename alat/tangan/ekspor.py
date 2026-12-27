# Geometri ringkas untuk game: posisi 16 bit, normal 8 bit, uv 16 bit
# Pakai: ekspor.py <nama> [pose tambahan ...]; semua pose memakai urutan titik yang sama
import sys,json,base64,numpy as np
from kulit_atlas import atlas
nama=sys.argv[1];d=np.load(nama+'_h1.npz');uv,_=atlas(d['uv']);tri=d['tri'];k=np.c_[tri.ravel(),np.round(uv.reshape(-1,2)*65535).astype(int)]
u,inv=np.unique(k,axis=0,return_inverse=True);inv=inv.ravel();P=d['v'][u[:,0]];N=d['n_v'][u[:,0]];lo,hi=P.min(0),P.max(0);S=float((hi-lo).max());j=json.load(open(nama+'.json'))
b=lambda a:base64.b64encode(a.tobytes()).decode()
o=dict(n=len(u),lo=lo.tolist(),skala=S,pos=b(np.round((P-lo)/S*65535).astype('<u2')),nor=b(np.round(N*127).astype('i1')),uv=b(u[:,1:].astype('<u2')),idx=b(inv.astype('<u2')),titik=j['q'],arah=j['a'],r=j['r'])
o['pose']={}
for p in sys.argv[2:]:
    h=np.load(p+'_h1.npz');assert len(h['v'])==len(d['v']);Q=h['v'][u[:,0]];l2=Q.min(0);s2=float((Q.max(0)-l2).max());k2=json.load(open(p+'.json'));o['pose'][p]=dict(lo=l2.tolist(),skala=s2,pos=b(np.round((Q-l2)/s2*65535).astype('<u2')),nor=b(np.round(h['n_v'][u[:,0]]*127).astype('i1')),titik=k2['q'],arah=k2['a'],r=k2['r'])
f=__import__('os').path.dirname(__import__('os').path.abspath(__file__))+'/../../public/assets/tangan_'+nama+'.json';json.dump(o,open(f,'w'));print(nama,len(u),len(tri),len(open(f).read())//1024,'KB')
z=d['v'][:,2]
for a in(.02,.08,.14,.2,.24,.28):m=np.abs(z-a)<.008;q=d['v'][m];print('z%.2f'%a,'x',q[:,0].min().round(3),q[:,0].max().round(3),'y',q[:,1].min().round(3),q[:,1].max().round(3))
