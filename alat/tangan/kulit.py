# Lukis kulit: warna, normal, kasar. Semua dihitung dari posisi 3D istirahat, jadi tanpa sambungan.
import sys,json,numpy as np
from PIL import Image,ImageFilter
from genggam import Lengan,n1
nama,U=sys.argv[1],int(sys.argv[2]);rng=np.random.default_rng(3)
def atlas(uv):
    o=np.empty_like(uv);c=uv.mean(1)[:,0]<.15+.0 if False else uv[:,:,1].mean(1)>.5
    arm=c;h=~c;a=uv[arm];b=uv[h]
    lo,hi=b.min((0,1)),b.max((0,1));k=.655/(hi-lo).max();o[h]=(b-lo)*k+.008
    lo2,hi2=a.min((0,1)),a.max((0,1));t=(a-lo2)/(hi2-lo2);o[arm]=np.stack([.68+t[...,1]*.312,.008+t[...,0]*.984],-1)
    return o,arm
def raster(uv,tri,at,U):
    out=[np.zeros((U,U,a.shape[1]),np.float32) for a in at];isi=np.zeros((U,U),bool);q=uv*U-.5
    for t in range(len(tri)):
        a,b,c=q[t];x0,y0=np.floor(q[t].min(0)-.6).astype(int);x1,y1=np.ceil(q[t].max(0)+.6).astype(int);x0,y0=max(x0,0),max(y0,0);x1,y1=min(x1,U-1),min(y1,U-1)
        d=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])
        if abs(d)<1e-12 or x1<x0 or y1<y0:continue
        X,Y=np.meshgrid(np.arange(x0,x1+1),np.arange(y0,y1+1));w1=((X-a[0])*(c[1]-a[1])-(Y-a[1])*(c[0]-a[0]))/d;w2=((b[0]-a[0])*(Y-a[1])-(b[1]-a[1])*(X-a[0]))/d;w0=1-w1-w2;e=-.02;m=(w0>=e)&(w1>=e)&(w2>=e)
        if not m.any():continue
        W=np.stack([w0[m],w1[m],w2[m]],1)
        for o,s in zip(out,at):o[Y[m],X[m]]=W@s[tri[t]]
        isi[Y[m],X[m]]=1
    return out,isi
def H(i):
    n=(i[...,0].astype(np.int64)*73856093)^(i[...,1].astype(np.int64)*19349663)^(i[...,2].astype(np.int64)*83492791);n=(n^(n>>13))*1274126177&0x7fffffff;return ((n^(n>>16))&0xffff)/65535.
def noise(p):
    i=np.floor(p);f=p-i;f=f*f*(3-2*f);r=0
    for a in(0,1):
        for b in(0,1):
            for c in(0,1):r=r+H(i+np.array([a,b,c]))*(f[...,0] if a else 1-f[...,0])*(f[...,1] if b else 1-f[...,1])*(f[...,2] if c else 1-f[...,2])
    return r.astype(np.float32)
fb=lambda p,o=4:sum(noise(p*2.03**k+k*7.1)*.5**k for k in range(o))/sum(.5**k for k in range(o))
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
d=np.load(nama+'_h2.npz');uv,arm=atlas(d['uv']);(P3,N3),isi=raster(uv,d['tri'],[d['rest'],d['n_rest']],U)
P=P3[isi].astype(np.float64);N=N3[isi];N/=np.linalg.norm(N,axis=1)[:,None];L=Lengan();J=L.J;print('texel',len(P))
x,y,z=P.T;punggung=ss(-.15,.45,N[:,1]);tangan=1-ss(-.02,.03,z);h=np.zeros(len(P));mm=.001
sr=lambda r,g,b:(np.array([r,g,b])/255.)
lin=lambda c:np.where(c<=.04045,c/12.92,((c+.055)/1.055)**2.4)
warna=np.tile(lin(sr(166,116,86)),(len(P),1))
mix=lambda c,t:warna.__iadd__((lin(sr(*c))-warna)*np.clip(t,0,1)[:,None])
rough=np.full(len(P),.52)
low=fb(P*38);mid=fb(P*160)
warna*=(.80+.40*low)[:,None];mix((186,124,94),(mid-.5)*.9);mix((150,104,84),ss(.55,.8,fb(P*75+9.))*.35)
mix((203,146,114),(1-punggung)*tangan*.75);mix((176,122,90),(1-punggung)*(1-tangan)*.45)
# jarak ke garis patah di bidang punggung
def urat(pts,leb,ting,ton=.35,goy=.0016):
    q=np.array(pts,float);best=np.full(len(P),9.);xx=x+goy*(noise(np.stack([z*90,z*0+ting*1e5,z*0],1))-.5)*2;zz=z
    for a,b in zip(q[:-1],q[1:]):
        e=b-a;t=np.clip(((xx-a[0])*e[0]+(zz-a[1])*e[1])/(e@e),0,1);best=np.minimum(best,np.hypot(xx-a[0]-t*e[0],zz-a[1]-t*e[1]))
    g=np.exp(-(best/(leb*1.25))**2)*ss(.2,.6,N[:,1])*(.55+.45*ss(.35,.6,noise(P*55)));h.__iadd__(g*ting*(.55 if ton else .8));mix((128,100,84),g*ton*.6)
K={i:J['finger%d-1.R'%i][0] for i in range(2,6)}
for i in range(2,6): # urat otot
    k=K[i];urat([(k[0],k[2]+.012),(k[0]*.62,k[2]*.55),(k[0]*.35,-.012)],.0027,.00055,0,.0)
c23=(K[2]+K[3])/2;c34=(K[3]+K[4])/2;c45=(K[4]+K[5])/2
urat([(c23[0],c23[2]+.012),(c23[0]-.001,-.062),(-.017,-.038),(-.020,-.008),(-.017,.03),(-.009,.075),(-.014,.13),(-.004,.2)],.0015,.00062)
urat([(c34[0],c34[2]+.013),(.008,-.06),(-.003,-.045),(-.016,-.030)],.0014,.0005)
urat([(c45[0],c45[2]+.013),(.021,-.055),(.012,-.03),(.010,0),(.015,.05),(.009,.1),(.016,.17)],.0014,.0005)
urat([(-.009,.075),(.004,.10),(.009,.1)],.0011,.0003);urat([(.021,-.055),(.008,-.06)],.0012,.0004)
# lipatan buku jari
wj=L.w;dekat=None
for i in range(1,6):
    for j in(1,2,3):
        a,b=J['finger%d-%d.R'%(i,j)];dr=n1(b-a);r=P-a;s=r@dr;rad=np.linalg.norm(r-s[:,None]*dr,axis=1);lat=np.cross(dr,[0,1,0]) if i>1 else L.nt;lat=n1(lat);up=np.cross(lat,dr);up=up*np.sign(up@(np.array([0,1.,0]) if i>1 else -np.cross(L.nt,L.dt[2])) or 1)
        dl=N@up;u=r@lat
        if j==1 and i>1:
            m=np.exp(-((s)/.011)**2-(u/.0105)**2)*ss(.1,.6,N[:,1]);mix((139,82,60),m*.5)
            g=np.sin((s*1000+1.6*noise(P*420)+u*u*3e4)*2.1);h-=m*np.maximum(0,g)**2*.00016;rough+=m*.05;continue
        if j==1:continue
        m=ss(.0145,.0105,rad)*ss(.05,.55,dl)*np.exp(-(s/(.0068 if j==2 else .0045))**2);mix((128,76,56),m*.62)
        gel=s*1000+1.4*(noise(P*380)-.5)+(u*1000)**2*.028*np.sign(s);per=1.75 if j==2 else 1.3;g=np.abs(((gel/per)%1)-.5)*2;h-=m*(1-ss(0,.38,g))*(.00034 if j==2 else .0002);mix((96,54,40),m*(1-ss(0,.3,g))*.45)
        m2=ss(.0145,.0105,rad)*ss(.1,.6,-dl)*np.exp(-(np.abs(s)/.0011)**2);h-=m2*.0004;mix((150,88,66),m2*.6)
# siku: kulit lebih gelap dan berkerut di tonjolan tulang, garis lipatan di sisi dalam
SK=L.siku;lr=n1(-L.atas+np.array([0,0,1.]));dl=-lr;sm=n1(np.cross(lr,[0,1,0]));r=P-(SK+lr*.040);d=np.linalg.norm(r-(r@lr)[:,None]*lr*.4,axis=1);m=np.exp(-(d/.024)**2)*ss(-.1,.5,N@lr)
mix((118,72,54),m*.6);g=np.sin((r@sm)*1000*1.25+2.2*noise(P*260)+1.5*noise(P*90));h-=m*np.maximum(0,g)**2*.00042;mix((92,54,40),m*ss(.45,1,g)*.4);rough+=m*.10
r=P-SK;u=r@sm;m=ss(.1,.6,N@dl)*np.exp(-((r@np.array([0,1.,0]))/.030)**2)
for o,k in((-.004,.8),(.006,.45)):g=np.exp(-((u-o+.0016*(noise(P*70)-.5))/.0026)**2)*m*k;h-=g*.0002;mix((150,92,68),g*.22)
# ujung jari kemerahan
for i in range(1,6):
    a,b=J['finger%d-3.R'%i];dr=n1(b-a);s=((P-a)@dr)/np.linalg.norm(b-a);r=np.linalg.norm(P-(a+b)/2,axis=1);mix((192,112,88),ss(.2,.9,s)*ss(.024,.016,r)*.38)
# kuku
kuku=np.zeros(len(P))
for i in range(1,6):
    a,b=J['finger%d-3.R'%i];dr=n1(b-a);n=np.linalg.norm(b-a);lat=n1(np.cross(dr,[0,1,0])) if i>1 else n1(L.nt);up=np.cross(lat,dr);up*=np.sign(up@(np.array([0,1.,0]) if i>1 else -np.cross(L.nt,L.dt[2])))
    r=P-a;s=(r@dr)/n;u=(r@lat)*1000;v=r@up;u0,lu=(1.2,5.2) if i==1 else (-1.,{2:4.7,3:4.9,4:4.7,5:3.9}[i]);sc,ls=(.80,.215) if i==1 else (.735,.205)
    e=np.abs((s-sc)/ls)**3.2+np.abs((u-u0)/lu)**3;m=ss(1.12,.92,e)*ss(.0,.25,N@up)*(np.linalg.norm(r-(r@dr)[:,None]*dr,axis=1)<.013);kuku=np.maximum(kuku,m)
    warna+=(lin(sr(150,88,68))-warna)*(np.exp(-((e-1.15)/.22)**2)*ss(.0,.3,N@up)*.45*(np.abs(u-u0)<lu*1.3)*(np.abs(s-sc)<ls*1.3))[:,None]
    c=np.tile(lin(sr(212,158,136)),(len(P),1));c+=(lin(sr(228,192,176))-c)*(ss(.36,.22,np.hypot((s-(sc-ls))*2.6,(u-u0)/lu*.62)))[:,None];c+=(lin(sr(232,214,192))-c)*ss(sc+ls*.80,sc+ls*.90,s)[:,None]
    warna+=(c-warna)*m[:,None]
    h+=m*np.sin(u*9)*.000006
rough=rough*(1-kuku)+.24*kuku
# pori dan garis halus
mask=(.35+.65*punggung)*(1-kuku)
q=np.stack([x*900+z*500,y*900,z*900-x*500],1);a1=np.abs(noise(q)-.5)*2;q=np.stack([x*900-z*520,y*900,z*900+x*520],1)+31;a2=np.abs(noise(q)-.5)*2
gar=np.minimum(a1,a2);h-=(1-ss(0,.22,gar))*.000035*mask;warna*=(1-.10*(1-ss(0,.25,gar))*mask)[:,None]
por=noise(P*1500);h-=ss(.80,.95,por)*.00004*(1-kuku);warna*=(1-.13*ss(.78,.95,por)*(1-kuku))[:,None]
h+=(fb(P*220)-.5)*.00022*(1-kuku)
# bulu halus lengan
bul=noise(np.stack([x*2600+fb(P*30)*30,y*2600,z*170+x*300],1));m=ss(.86,.97,bul)*ss(.0,.07,z)*ss(-.1,.4,N[:,1]+.35*np.abs(N[:,0]));mix((58,36,26),m*.62)
# tahi lalat
for t in((-.012,.06),(.014,.12),(.006,-.05)):mix((70,40,30),ss(.0012,.0006,np.hypot(x-t[0],z-t[1]))*ss(0,.4,N[:,1])*.8)
np.savez(nama+'_kulit.npz',isi=isi,P=P.astype(np.float32),N=N.astype(np.float32),warna=warna.astype(np.float32),h=h.astype(np.float32),rough=rough.astype(np.float32),uv=uv)
print('selesai',h.min()*1000,h.max()*1000)
