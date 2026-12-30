# Tubuh + rangka MakeHuman (CC0): bentuk, IK lengan, jari, dan matriks tiap tulang. Orang menghadap +z, kaki di y=0
import json,sys,numpy as np
import types
for _n in('scipy','scipy.optimize'):sys.modules.setdefault(_n,types.ModuleType(_n)) # genggam.py mengimpornya, tapi di sini tidak dipakai
sys.modules['scipy.optimize'].minimize=None
import anatomi
from genggam import Lengan
n1=lambda v:np.asarray(v,float)/np.linalg.norm(v)
def rot(ax,a):
    x,y,z=n1(ax);c,s=np.cos(a),np.sin(a);C=1-c
    return np.array([[c+x*x*C,x*y*C-z*s,x*z*C+y*s],[y*x*C+z*s,c+y*y*C,y*z*C-x*s],[z*x*C-y*s,z*y*C+x*s,c+z*z*C]])
def rv(R):
    a=np.arccos(np.clip((np.trace(R)-1)/2,-1,1));
    if a<1e-7:return np.zeros(3)
    w=np.array([R[2,1]-R[1,2],R[0,2]-R[2,0],R[1,0]-R[0,1]])/(2*np.sin(a));return w*a
def Rv(w,t=1.):
    a=np.linalg.norm(w)*t;return np.eye(3) if a<1e-7 else rot(w,a)
class Tubuh:
    def __init__(s,target,tinggi):
        V=[];F=[];g=''
        for l in open(anatomi.S+'base.obj'):
            p=l.split()
            if not p:continue
            if p[0]=='v':V.append([float(a) for a in p[1:4]])
            elif p[0]=='g':g=p[1]
            elif p[0]=='f' and g=='body':F.append([int(q.split('/')[0])-1 for q in p[1:]])
        V=np.array(V)
        for n,w in target+[('r-hand-fingers-length-incr',.6)]:
            for l in open(anatomi.S+n+'.target'):
                p=l.split()
                if len(p)==4 and p[0].isdigit():V[int(p[0])]+=w*np.array([float(a) for a in p[1:]])
        rig=json.load(open(anatomi.S+'default.mhskel'));u=sorted({i for f in F for i in f});k=tinggi/np.ptp(V[u][:,1]);dy=V[u][:,1].min();V[:,1]-=dy;V*=k
        s.k=k;s.b=rig['bones'];s.J={a:V[v].mean(0) for a,v in rig['joints'].items()};s.nama=list(s.b);s.i={n:i for i,n in enumerate(s.nama)}
        W=json.load(open(anatomi.S+'default_weights.mhw'))['weights'];w=np.zeros((len(V),len(s.nama)),np.float32)
        for n,l in W.items():
            if n in s.i:
                for i,q in l:w[i,s.i[n]]+=q
        m=-np.ones(len(V),int);m[u]=np.arange(len(u));s.V=V[u];s.F=[[m[i] for i in f] for f in F];w=w[u];s.w=w/np.maximum(w.sum(1,keepdims=True),1e-9);s.R={n:np.eye(3) for n in s.nama} # rotasi lokal
    H=lambda s,n:s.J[s.b[n]['head']]
    T=lambda s,n:s.J[s.b[n]['tail']]
    def fk(s,R):
        G={}
        def g(n):
            if n in G:return G[n]
            h=s.H(n);A=np.eye(4);A[:3,:3]=R[n];A[:3,3]=h-R[n]@h;p=s.b[n]['parent'];G[n]=(g(p)@A) if p else A;return G[n]
        for n in s.nama:g(n)
        return G
    def lengan(s,sisi,pergelangan,siku,jari=None,telapak=None,bahu=0.,maju=0.):
        """pergelangan: titik dunia; siku: arah siku; jari: arah jari; telapak: arah hadap telapak"""
        q='.'+sisi;m=-1 if sisi=='R' else 1
        s.R['clavicle'+q]=rot([0,0,1],m*bahu)@rot([0,1,0],-m*maju);G=s.fk(s.R);P=G['shoulder01'+q];pt=lambda A,p:(A@np.r_[p,1])[:3]
        a0,b0,c0=s.H('upperarm01'+q),s.H('lowerarm01'+q),s.H('wrist'+q);A=pt(P,a0);L1,L2=np.linalg.norm(b0-a0),np.linalg.norm(c0-b0);C=np.array(pergelangan,float);d=C-A;D=min(np.linalg.norm(d),(L1+L2)*.995);d=n1(d);C=A+d*D
        x=(L1*L1-L2*L2+D*D)/(2*D);h=np.sqrt(max(L1*L1-x*x,0));e=np.array(siku,float);e=n1(e-e@d*d);B=A+d*x+e*h
        fr=lambda u,v:(lambda X,Z:np.stack([X,np.cross(Z,X),Z],1))(n1(u),n1(np.cross(u,v)))
        r0u,r0l=fr(b0-a0,c0-b0),fr(c0-b0,np.cross(np.cross(b0-a0,c0-b0),c0-b0));hz=np.cross(B-A,C-B);r1u,r1l=fr(B-A,C-B),fr(C-B,np.cross(hz,C-B))
        Gu,Gl=r1u@r0u.T,r1l@r0l.T;Pu=P[:3,:3];s.R['upperarm01'+q]=Pu.T@Gu;s.R['lowerarm01'+q]=Gu.T@Gl
        if jari is not None:
            f0=n1(s.H('finger3-1'+q)-c0);l0=s.H('finger5-1'+q)-s.H('finger2-1'+q);t0=-n1(np.cross(f0,l0))*m # hadap telapak saat istirahat
            fr2=lambda f,t:(lambda X,Z:np.stack([X,np.cross(Z,X),Z],1))(n1(f),n1(np.asarray(t,float)-np.asarray(t,float)@n1(f)*n1(f)))
            Gh=fr2(jari,telapak)@fr2(f0,t0).T;loc=Gl.T@Gh;ax=n1(c0-b0) # putaran sepanjang lengan bawah dibagi rata
            v=Gh@ax;u=Gl@ax;sw=np.eye(3) if np.linalg.norm(np.cross(u,v))<1e-6 else rot(np.cross(u,v),np.arccos(np.clip(u@v,-1,1)));tw=rv(Gl.T@sw.T@Gh)@ax;s.R['lowerarm02'+q]=rot(ax,tw*.62);s.R['wrist'+q]=rot(ax,tw*.62).T@loc;s.info=getattr(s,'info','')+f' {sisi}: puntir {np.degrees(tw):.0f} tekuk {np.degrees(np.arccos(np.clip(u@v,-1,1))):.0f}'
    def jari(s,sisi,sudut,ibu):
        """sudut: 4 jari x (pangkal,tengah,ujung,buka) derajat; ibu: 5 angka derajat"""
        if not hasattr(Tubuh,'_L'):Tubuh._L=Lengan()
        L=Tubuh._L;x=np.zeros(27);x[:16]=np.radians(np.array(sudut,float).ravel());x[16:21]=np.radians(ibu);x[21]=np.radians(7);M=L.mats(x);Bw=L.B
        for n in L.tulang[2:]:
            p=L.par[n];Rl=(M[L.idx[p]][:3,:3].T@M[L.idx[n]][:3,:3]);Rw=Bw.T@Rl@Bw
            if sisi=='L':S=np.diag([-1.,1,1]);Rw=S@Rw@S
            s.R[n.replace('.R','.'+sisi)]=Rw
    def matriks(s,t):return s.fk({n:Rv(rv(R),t) for n,R in s.R.items()})
    def kulit(s,V,w,G):
        M=np.stack([G[n] for n in s.nama]);A=np.einsum('vb,bij->vij',w,M);return np.einsum('vij,vj->vi',A[:,:3,:3],V)+A[:,:3,3]
