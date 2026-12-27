# Peta normal dari tinggi + gabung bayangan sela -> gambar akhir
import sys,json,numpy as np
from PIL import Image
nama,U=sys.argv[1],int(sys.argv[2]);d=np.load(nama+'_kulit.npz');isi=d['isi'];g=lambda a:(lambda o:(o.__setitem__(isi,a),o)[1])(np.zeros((U,U)+a.shape[1:],np.float32))
P,h,w,r=g(d['P']),g(d['h']),g(d['warna']),g(d['rough'])
def isi_tepi(a,m,n=10):
    a=a.copy();m=m.copy()
    for _ in range(n):
        s=np.zeros_like(a);c=np.zeros(m.shape,np.float32)
        for dx,dy in((1,0),(-1,0),(0,1),(0,-1)):
            mm=np.roll(m,(dy,dx),(0,1));s+=np.roll(a,(dy,dx),(0,1))*(mm[...,None] if a.ndim==3 else mm);c+=mm
        b=(~m)&(c>0);a[b]=s[b]/(c[b][:,None] if a.ndim==3 else c[b]);m|=b
    return a
P,h2,w,r=[isi_tepi(a,isi) for a in(P,h,w,r)]
du=np.linalg.norm(np.roll(P,-1,1)-np.roll(P,1,1),axis=2);dv=np.linalg.norm(np.roll(P,-1,0)-np.roll(P,1,0),axis=2);med=np.median(du[isi]);du=np.clip(du,med*.2,med*6);dv=np.clip(dv,med*.2,med*6)
nx=-(np.roll(h2,-1,1)-np.roll(h2,1,1))/du;ny=-(np.roll(h2,-1,0)-np.roll(h2,1,0))/dv
isi2=isi&np.roll(isi,1,0)&np.roll(isi,-1,0)&np.roll(isi,1,1)&np.roll(isi,-1,1);nx[~isi2]=0;ny[~isi2]=0;k=1.15;n=np.stack([nx*k,ny*k,np.ones_like(nx)],2);n/=np.linalg.norm(n,axis=2)[...,None]
try:ao=np.asarray(Image.open(nama+'_ao.png').convert('L').resize((U,U),3),np.float32)/255;ao=isi_tepi(np.flipud(ao),isi)
except FileNotFoundError:ao=np.ones((U,U),np.float32)
a=np.clip(ao*1.12,0,1)[...,None];w=w*(1-(1-a)*np.array([.62,.80,.86]))
s=np.where(w<=.0031308,w*12.92,1.055*np.clip(w,0,1)**(1/2.4)-.055);sv=lambda a,f,**q:Image.fromarray((np.clip(np.flipud(a),0,1)*255+.5).astype(np.uint8)).save(f,**q)
sv(s,nama+'_warna.png');sv(n*.5+.5,nama+'_normal.png');sv(np.stack([ao,r,r*0],2),nama+'_orm.png')
