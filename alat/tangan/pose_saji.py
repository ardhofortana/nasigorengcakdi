# Varian pose_genggam: telunjuk menjulur di atas gagang, seperti memegang sutil untuk menyajikan
# Genggaman penuh pada gagang silinder: semua ruas jari melingkar, ibu jari menekan dari sisi lawan
# Pakai: pose_genggam.py <nama> <jari-jari gagang> <miring derajat> [naik derajat] [benih]
# miring = sudut gagang terhadap garis melintang telapak; makin besar, gagang makin searah lengan
import sys,json,numpy as np
from scipy.optimize import minimize
from genggam import Lengan
L=Lengan();rd=np.radians;n1=lambda v:v/np.linalg.norm(v)
nama,R,mir=sys.argv[1],float(sys.argv[2]),float(sys.argv[3]);naik0=float(sys.argv[4]) if len(sys.argv)>4 else 10.;benih=int(sys.argv[5]) if len(sys.argv)>5 else 3
dom=L.w.argmax(1);P=L.pilih;ax={i:n1(np.cross([1.,0,0],n1(L.J['finger%d-2.R'%i][1]-L.J['finger%d-2.R'%i][0]))) for i in range(2,6)}
ruas={}
for i in range(2,6):
    v=ax[i] if ax[i][1]<0 else -ax[i]
    for j in(1,2,3):ii=P[dom[P]==L.idx['finger%d-%d.R'%(i,j)]];ruas[i,j]=ii[(L.N[ii]@v)>.45]
nI=np.cross(L.nt,L.dt[2]);nI=n1(nI)
for j in(2,3):
    ii=P[dom[P]==L.idx['finger1-%d.R'%j]];ruas[1,j]=ii[(L.N[ii]@nI)>.45]
ii=P[np.isin(dom[P],[L.idx['metacarpal%d.R'%k] for k in range(1,5)])];ruas['telapak']=ii[(L.N[ii][:,1]<-.4)]
nama_r=list(ruas);semua=np.concatenate([ruas[k] for k in nama_r]);bagi=np.cumsum([0]+[len(ruas[k]) for k in nama_r])
A0=rd(np.array([34,26,12,-15, 56,76,38,0, 62,76,38,3, 68,72,36,7],float));I0=rd(np.array([26,16,8,14,24],float))
def susun(t):x=np.zeros(27);x[:22]=t[:22];return x
def gagang(t):
    m,n=rd(mir)+t[24],t[25];return np.array([t[26]*.1,t[22]*.1,t[23]*.1]),n1(np.array([np.cos(m)*np.cos(n),np.sin(n),np.sin(m)*np.cos(n)]))
def kecil(d,k):return np.partition(d,min(k,len(d)-1))[:k].mean()
def biaya(t,rinci=False):
    x=susun(t);M=L.mats(x);q,a=gagang(t);v=L.kulit(M,semua);d=v-q;d=np.linalg.norm(d-(d@a)[:,None]*a,axis=1)-R;e=0;c={}
    for k,(b0,b1) in enumerate(zip(bagi[:-1],bagi[1:])):
        n=nama_r[k];c[n]=kecil(d[b0:b1],8 if n!='telapak' else 14)
        if n=='telapak':w,wl=5e5,1.5e6
        elif n[0]==2:w,wl={1:(0,1.2e6),2:(3e4,1.2e6),3:(4e5,1.2e6)}[n[1]]
        elif n[0]==1:w,wl=(4e5,1e6) if n[1]==3 else (2e4,1e6)
        else:w,wl={1:(4e4,1.2e6),2:(2.5e5,1.2e6),3:(3.5e5,1.2e6)}[n[1]]
        g=c[n]+.0009;e+=(w if g>0 else wl)*g*g
    b=x[:16].reshape(4,4);s=np.r_[[14,22,10,20],np.tile([10,8,0,30],3),[9,9,16,8,8]];e+=((x[:21]-np.r_[A0,I0])**2*s).sum()+((b[:,2]-.5*b[:,1])**2).sum()*26+(np.diff(b[1:,0])-rd(6))@(np.diff(b[1:,0])-rd(6))*10+(np.diff(b[1:,1])**2).sum()*8
    J=lambda n,u:(M[L.idx[n]]@np.r_[L.J[n][0]*(1-u)+L.J[n][1]*u,1])[:3]
    ib=np.array([J('finger1-2.R',u) for u in(.4,.8)]+[J('finger1-3.R',u) for u in(.3,.7,1)]);jr=np.array([J('finger%d-%d.R'%(i,j),u) for i in(2,3) for j in(1,2,3) for u in(.1,.5,.9)])
    dd=np.linalg.norm(ib[:,None]-jr[None],axis=2);e+=(np.minimum(0,dd-.0185)**2).sum()*8e5
    for i in(2,3,4):
        for j in(2,3):
            for u in(.2,.8):e+=min(0,np.linalg.norm(J('finger%d-%d.R'%(i,j),u)-J('finger%d-%d.R'%(i+1,j),u))-.0165)**2*6e5
    # gagang harus di dalam lingkaran jari: ruas tengah di depannya, ujung jari di sisi luarnya
    y=n1(np.array([0,1.,0])-a*a[1]);z=n1(np.array([0,0,1.])-a*a[2]);z=n1(z-y*(z@y))
    r=J('finger2-3.R',.6)-q;e+=min(0,(r@y)-.2*(R+.006))**2*3e5 # telunjuk di punggung gagang
    for i in range(3,6):
        r=J('finger%d-3.R'%i,.8)-q;s2=J('finger%d-2.R'%i,.6)-q;e+=(min(0,-(r@y)-.75*(R+.007))**2+min(0,-(s2@z)-.8*(R+.007))**2)*5e5
    r=J('finger1-3.R',.75)-q;e+=min(0,(r@z)-.35*(R+.006))**2*3e5+min(0,-(r@y)-.1*R)**2*3e5
    e+=(t[24]/rd(6))**2*2+((t[25]-rd(naik0))/rd(8))**2*2+((x[21]-rd(9))/rd(5))**2+(t[26]/.12)**2
    return (e,c,q,a) if rinci else e
lo=np.r_[rd([0,5,2,-24]),np.tile(rd([15,30,8,-12]),3),rd([-5,-20,-25,-5,-5]),rd(2),[-.9,-1.1],rd([-10,-6]),-.25];hi=np.r_[np.tile(rd([88,108,66,14]),4),rd([62,55,40,50,68]),rd(16),[-.2,-.5],rd([10,32]),.25];best=None
for s in range(benih):
    g=np.random.default_rng(s);t0=np.r_[A0,I0,rd(9),[-(.030+R)/.1,-.88],[0,rd(naik0)],0.];t0[:21]+=g.normal(0,.1*(s>0),21);t0=np.clip(t0,lo,hi)
    o=minimize(biaya,t0,method='L-BFGS-B',bounds=list(zip(lo,hi)),options=dict(maxiter=140,maxfun=9000))
    if best is None or o.fun<best.fun:best=o
t=best.x;e,c,q,a=biaya(t,True);x=susun(t);print(nama,'biaya',round(e,1),'pusat',q.round(4),'arah',a.round(3));print(np.degrees(x[:16]).reshape(4,4).round(0).tolist(),'ibu',np.degrees(x[16:21]).round(0),'sela mm',{str(k):round(v*1000,1) for k,v in c.items()})
v=np.zeros_like(L.V);v[P]=L.kulit(L.mats(x),P,True);json.dump(dict(x=x.tolist(),q=q.tolist(),a=a.tolist(),r=R),open(nama+'.json','w'))
np.savez(nama+'.npz',v=v,pilih=P,F=np.array([[f[0] for f in g]+([-1] if len(g)==3 else []) for g in L.F]),T=np.array([[f[1] for f in g]+([-1] if len(g)==3 else []) for g in L.F]),VT=L.VT,rest=L.V,w=L.w)
