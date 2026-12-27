# Buat label tampak lama dipakai: noda minyak, lecet, pudar, tepi sobek, dan kertas berkerut
import sys,numpy as np
from PIL import Image,ImageDraw
src,out=sys.argv[1:3];im=np.asarray(Image.open(src).convert('RGB').resize((2048,2048),Image.LANCZOS),np.float32)/255;S=2048;r=np.random.default_rng(5)
def noise(sx,sy,o=5):
    a=np.zeros((S,S),np.float32);t=0
    for k in range(o):
        w,h=max(2,int(sx*2**k)),max(2,int(sy*2**k));a+=np.asarray(Image.fromarray(r.random((min(h,S),min(w,S))).astype(np.float32)).resize((S,S),Image.BICUBIC))*.55**k;t+=.55**k
    return a/t
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1));lin=im**2.2
Y,X=np.mgrid[:S,:S];ch=S/3;v=(Y%ch)/ch;u=(X%1024)/1024;tepi=np.minimum(v,1-v)
pudar=noise(6,6);g=lin.mean(2,keepdims=True);lin=lin+(g*.6+lin*.4-lin)*(ss(.45,.75,pudar)*.45)[...,None];lin*=(.80+.36*noise(40,40))[...,None]
minyak=ss(.54,.66,noise(9,9));lin*=1-minyak[...,None]*np.array([.18,.30,.48])
alir=ss(.60,.72,noise(60,5))*ss(.9,.2,v);lin*=1-alir[...,None]*np.array([.25,.5,.65])
lecet=ss(.685,.74,noise(120,24))*ss(.42,.6,noise(5,5))+ss(.035,.0,tepi+.03*(noise(70,40)-.5))*.8;lecet=np.clip(lecet,0,1);kertas=np.array([.78,.70,.56])*(.7+.4*noise(90,90))[...,None];lin+=(kertas-lin)*(lecet*.85)[...,None]
gores=np.zeros((S,S),np.float32)
q=Image.new('L',(S,S));D=ImageDraw.Draw(q)
for _ in range(150):
    x,y=r.uniform(0,S,2);a=r.normal(1.2,.6);l=r.uniform(20,150);D.line([x,y,x+np.cos(a)*l,y+np.sin(a)*l],fill=int(r.uniform(90,230)),width=int(r.integers(1,3)))
gores=np.asarray(q,np.float32)/255;lin+=(kertas-lin)*(gores*.6)[...,None]
alpha=(tepi+.016*(noise(90,60)-.5)>.008).astype(np.float32)
h=noise(14,10)*1.0+.35*noise(3,60)-lecet*.12+np.abs(noise(9,16)-.5)*-1.2;h=h.astype(np.float32);h=sum(np.roll(h,(i,j),(0,1)) for i in(-2,0,2) for j in(-2,0,2))/9;k=26;nx=-(np.roll(h,-1,1)-np.roll(h,1,1))*k;ny=(np.roll(h,-1,0)-np.roll(h,1,0))*k;n=np.stack([nx,ny,np.ones_like(nx)],2);n/=np.linalg.norm(n,axis=2)[...,None]
rough=np.clip(.62-.30*minyak+.25*lecet-.2*alir,0,1)
c=np.dstack([np.clip(lin,0,1)**(1/2.2),alpha]);Image.fromarray((c*255+.5).astype(np.uint8),'RGBA').save(out+'/label.webp',quality=88,method=5)
Image.fromarray((np.dstack([n[...,0]*.5+.5,n[...,1]*.5+.5,rough])*255+.5).astype(np.uint8)).resize((1024,1024),Image.LANCZOS).save(out+'/label_kertas.webp',quality=86,method=5)
