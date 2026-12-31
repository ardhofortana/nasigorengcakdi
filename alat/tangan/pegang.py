# Genggaman baru: semua sendi jari dan letak gagang dicari sekaligus, sampai tiap ruas menyentuh benda tanpa menembus
# python pegang.py <nama> ; hasil <nama>.json dan <nama>.npz
import sys,json,time,numpy as np
from genggam import Lengan,n1,rot
from scipy.optimize import least_squares
R=np.radians;L=Lengan();dom=L.w.argmax(1);rng=np.random.default_rng(1)
jari=[(i,j) for i in range(1,6) for j in(1,2,3)];pad_ibu=np.cross(L.nt,L.dt[2])
ii=L.pilih[(dom[L.pilih]>0)&(L.V[L.pilih,2]<.03)];wd=dom[ii];N0=L.N[ii]
grup={}
for i,j in jari:
    m=np.where(wd==L.idx['finger%d-%d.R'%(i,j)])[0];n=N0[m]@pad_ibu if i==1 else -N0[m][:,1];grup[i,j]=(m,m[n>.35])
telapak=np.where(np.isin(wd,[L.idx['metacarpal%d.R'%k] for k in range(1,5)]))[0];tel_b=telapak[N0[telapak][:,1]<-.4]
JR={1:(.0105,.0095,.0085),2:(.0088,.0080,.0070),3:(.0088,.0080,.0070),4:(.0085,.0077,.0068),5:(.0078,.0068,.0060)}
def sendi(M):
    P={}
    for i,j in jari:
        n='finger%d-%d.R'%(i,j);h,t=L.J[n];A=M[L.idx[n]];P[i,j]=((A@np.r_[h,1])[:3],(A@np.r_[t,1])[:3])
    return P
def jarakruas(a,b):
    u=np.linspace(0,1,5)[:,None];p=a[0]*(1-u)+a[1]*u;q=b[0]*(1-u)+b[1]*u;return np.sqrt(((p[:,None]-q[None])**2).sum(2)).min()
pas=[((i,a),(i+1,b)) for i in(2,3,4) for a in(1,2,3) for b in(1,2,3) if abs(a-b)<2]+[((1,a),(i,b)) for a in(2,3) for i in(2,3,4) for b in(1,2,3)]
def bentuk(c):
    if c['jenis']=='bola':return lambda v,g:np.linalg.norm(v-g[:3],axis=1)-c['r']
    def f(v,g):
        a=n1(np.array([np.cos(g[2]),np.sin(g[3]),np.sin(g[2])]));d=v-np.array([c.get('x',0),g[0],g[1]]);return np.linalg.norm(d-(d@a)[:,None]*a,axis=1)-c['r']
    return f
def cari(c,ulang=3):
    jar=bentuk(c);q0=np.r_[R(np.array(c['jari'],float).ravel()),R(np.array(c['ibu'],float)),R(c.get('cekung',10))];g0=np.array(c['g'],float).copy();ng=len(g0);sud=c['jenis']!='bola'
    if sud:g0[2:]=R(g0[2:])
    sq=np.r_[np.tile(R([c.get('smcp',16),c.get('spip',20),16,4]),4),R([16,16,20,16,18]),R(6)];sg=np.array([.012,.02,R(c.get('smir',7)),R(7)]) if sud else np.array([.012,.012,.012])
    lo=np.r_[np.tile(R([-12,0,0,-14]),4),q0[16:21]-R([45,45,45,40,40]),R(0)];hi=np.r_[np.tile(R([92,112,74,14]),4),q0[16:21]+R([45,45,45,45,60]),R(22)];lo[19:21]=R(-12);hi[19]=R(60);hi[20]=R(82)
    sent=c['sentuh'];tek=c.get('tekan',.0014)
    def f(z):
        q,g=z[:22],z[22:];M=L.mats(np.r_[q,np.zeros(5)]);v=L.kulit(M,ii);d=jar(v,g);r=[]
        for k,w in sent.items():
            m=tel_b if k=='telapak' else grup[k][1];e=np.sort(d[m])[:6 if k!='telapak' else 14].mean()+tek;r.append(w*e/.0011)
        for k in jari:
            e=np.minimum(0,d[grup[k][0]]+tek*1.7);r.append(np.sqrt((e**2).sum()+1e-16)/.0006)
        e=np.minimum(0,d[telapak]+tek*2.2);r.append(np.sqrt((e**2).sum()+1e-16)/.0008)
        P=sendi(M)
        for a,b in pas:
            s=JR[a[0]][a[1]-1]+JR[b[0]][b[1]-1]-.0008;r.append(min(0,jarakruas(P[a],P[b])-s)/.0008)
        for a,b,s in c.get('dekat',[]):r.append(max(0,jarakruas(P[a],P[b])-s)/.0016)
        r+=list((q-q0)/sq*.55);r+=list((g-g0)/sg*.45)
        t=q[:16].reshape(4,4);r+=list((t[:,2]-.62*t[:,1])/R(14)*.5);r+=list(np.diff(t[1:,1])/R(14)*.5);r+=list(np.diff(t[:,3])/R(5)*.4)
        return np.array(r)
    best=None
    for k in range(ulang):
        z0=np.clip(np.r_[q0+rng.normal(size=22)*sq*.35*(k>0),g0+rng.normal(size=ng)*sg*.3*(k>0)],np.r_[lo,g0-4*sg]+1e-6,np.r_[hi,g0+4*sg]-1e-6);s=least_squares(f,z0,bounds=(np.r_[lo,g0-4*sg],np.r_[hi,g0+4*sg]),max_nfev=22,diff_step=1e-4,x_scale=np.r_[sq,sg])
        if best is None or s.cost<best.cost:best=s
    z=best.x;M=L.mats(np.r_[z[:22],np.zeros(5)]);d=jar(L.kulit(M,ii),z[22:]);lap={k:round(float(np.sort(d[grup[k][1]])[:6].mean()*1000),1) for k in jari if len(grup[k][1])};return z,best.cost,lap,round(float(d.min()*1000),1)
