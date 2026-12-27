# Pose menggenggam gagang silinder untuk lengan kanan MakeHuman, di ruang pergelangan
import sys,json,numpy as np
from anatomi import muat
from scipy.optimize import minimize
n1=lambda v:v/np.linalg.norm(v)
def rot(ax,a):
    x,y,z=n1(ax);c,s=np.cos(a),np.sin(a);C=1-c
    return np.array([[c+x*x*C,x*y*C-z*s,x*z*C+y*s],[y*x*C+z*s,c+y*y*C,y*z*C-x*s],[z*x*C-y*s,z*y*C+x*s,c+z*z*C]])
class Lengan:
    def __init__(s,otot=.45):
        V,VT,F,J,rig,W=muat(otot);b=rig['bones'];H=lambda k:J[b[k]['head']];T=lambda k:J[b[k]['tail']]
        o=H('wrist.R');Z=n1(H('lowerarm01.R')-o);X=H('finger5-1.R')-H('finger2-1.R');X=n1(X-X@Z*Z);Y=np.cross(Z,X);s.B=np.stack([X,Y,Z])
        k=lambda p:(p-o)@s.B.T;s.V=k(V);s.VT=VT;s.J={a:(k(H(a)),k(T(a))) for a in b if a.endswith('.R')}
        s.tulang=['lengan','wrist.R']+['metacarpal%d.R'%i for i in range(1,5)]+['finger%d-%d.R'%(i,j) for i in range(1,6) for j in range(1,4)]
        idx={n:i for i,n in enumerate(s.tulang)};nV=len(V);w=np.zeros((nV,len(s.tulang)))
        for n,l in W.items():
            t=idx.get(n,idx['lengan'] if n.split('.')[0] in('lowerarm01','lowerarm02','upperarm01','upperarm02') and n.endswith('.R') else None)
            if t is None: continue
            for i,q in l: w[i,t]+=q
        tot=w.sum(1);SK=k(H('lowerarm01.R'));s.siku=SK;s.atas=n1(k(H('upperarm01.R'))-SK) # sendi siku dan arah lengan atas saat istirahat
        s.pilih=np.where((tot>.5)&((s.V-SK)@s.atas<.15))[0];s.w=w/np.maximum(tot,1e-9)[:,None]
        ada=np.zeros(nV,bool);ada[s.pilih]=1;s.F=[f for f in F if all(ada[q[0]] for q in f)]
        s.idx=idx;s.par={n:(b[n]['parent'] if b[n]['parent'] in idx else 'lengan') for n in s.tulang[1:]};s.par['wrist.R']='lengan'
        # sumbu tekuk tiap ruas jari
        s.ax={}
        for i in range(2,6):
            for j in range(1,4):
                h,t=s.J['finger%d-%d.R'%(i,j)];d=n1(t-h);x=np.array([1.,0,0]);s.ax[i,j]=n1(x-x@d*d)
        d1,d2,d3=[n1(s.J['finger1-%d.R'%j][1]-s.J['finger1-%d.R'%j][0]) for j in(1,2,3)];nr=n1(np.cross(d1,d3));
        if nr@np.cross(d2,n1(s.J['finger3-1.R'][0]*1.0-s.J['finger1-2.R'][0]))<0:nr=-nr
        s.nt=nr;s.dt=(d1,d2,d3)
        # normal istirahat
        N=np.zeros_like(s.V)
        for f in s.F:
            p=[s.V[q[0]] for q in f];c=np.cross(p[2]-p[0],p[-1]-p[1])
            for q in f:N[q[0]]+=c
        s.N=N/np.maximum(np.linalg.norm(N,axis=1),1e-12)[:,None]
    def mats(s,p):
        # p: jari 2..5 -> (mcp,pip,dip,buka); ibu jari: 3 cmc, mcp, ip; telapak cekung
        R={};M={'lengan':np.eye(4)}
        def putar(h,Rm):
            A=np.eye(4);A[:3,:3]=Rm;A[:3,3]=h-Rm@h;return A
        for n in s.tulang[1:]:
            h=s.J[n][0];Rm=np.eye(3)
            if n.startswith('finger'):
                i,j=int(n[6]),int(n[8])
                if i>1:
                    q=p[(i-2)*4:(i-2)*4+4];Rm=rot(s.ax[i,j],-q[j-1])
                    if j==1:Rm=rot([0,1,0],q[3])@Rm
                else:
                    q=p[16:21]
                    if j==1:Rm=rot([0,0,1],q[0])@rot([0,1,0],q[1])@rot(s.dt[0],q[2])
                    else:Rm=rot(s.nt,q[j+1])
            elif n.startswith('metacarpal') and n[10] in'34':Rm=rot([1,0,0],-p[21]*(1 if n[10]=='4' else .5))
            M[n]=M[s.par[n]]@putar(h,Rm)
        return np.stack([M[n] for n in s.tulang])
    def kulit(s,M,ii,dq=False):
        w=s.w[ii];v=np.c_[s.V[ii],np.ones(len(ii))]
        if not dq:return np.einsum('vb,bij,vj->vi',w,M,v,optimize=True)[:,:3]
        def q(R):
            t=np.trace(R)
            if t>0:S=np.sqrt(t+1)*2;return np.array([S/4,(R[2,1]-R[1,2])/S,(R[0,2]-R[2,0])/S,(R[1,0]-R[0,1])/S])
            i=int(np.argmax(np.diag(R)));j,k=(i+1)%3,(i+2)%3;S=np.sqrt(1+R[i,i]-R[j,j]-R[k,k])*2;o=np.zeros(4);o[0]=(R[k,j]-R[j,k])/S;o[1+i]=S/4;o[1+j]=(R[j,i]+R[i,j])/S;o[1+k]=(R[k,i]+R[i,k])/S;return o
        def mul(a,b):
            return np.array([a[0]*b[0]-a[1:]@b[1:],*(a[0]*b[1:]+b[0]*a[1:]+np.cross(a[1:],b[1:]))])
        Q=[q(m[:3,:3]) for m in M];Q=np.stack([a if a[0]>=0 else -a for a in Q])
        # tanda seragam terhadap induk
        for i,n in enumerate(s.tulang[1:],1):
            if Q[i]@Q[s.idx[s.par[n]]]<0:Q[i]*=-1
        D=np.stack([.5*mul(np.array([0,*m[:3,3]]),a) for m,a in zip(M,Q)])
        r=w@Q;d=w@D;l=np.linalg.norm(r,axis=1)[:,None];r/=l;d/=l
        a0,av=r[:,:1],r[:,1:];p=v[:,:3];out=p+2*np.cross(av,np.cross(av,p)+a0*p)
        return out+2*(a0*d[:,1:]-d[:,:1]*av+np.cross(av,d[:,1:]))
def garis(p,q,a):
    d=p-q;return np.linalg.norm(d-(d@a)[:,None]*a,axis=1)
def selesaikan(L,r,miring,z,ibu,cekung=8,naik=0.,tekan=.0012,mcp=35):
    dom=L.w.argmax(1);rd=np.radians;x=np.zeros(27);x[21]=rd(cekung);x[16:21]=ibu;x[[0,4,8,12]]=np.radians([mcp-4,mcp,mcp+3,mcp+6])
    a=n1(np.array([np.cos(rd(miring)),np.sin(rd(naik)),np.sin(rd(miring))]))
    ii=L.pilih[(dom[L.pilih]>0)&(L.V[L.pilih,2]<.02)];wd=dom[ii]
    # rapatkan gagang ke telapak dan pangkal jari
    M=L.mats(x);v=L.kulit(M,ii);tel=np.isin(wd,[L.idx['metacarpal%d.R'%k] for k in range(1,5)])&(L.N[ii][:,1]<-.5)&(np.abs(v[:,0])<.04)
    y=-.12
    while True:
        d=garis(v[tel],np.array([0,y,z]),a)-r
        if np.sort(d)[:12].mean()<-tekan or y>0:break
        y+=.0004
    q=np.array([0,y,z])
    for i in range(2,6):
        for j,batas in((1,95),(2,112),(3,72)):
            m=ii[(wd==L.idx['finger%d-%d.R'%(i,j)])];k=(i-2)*4+j-1;mul=x[k] if j==1 else 0 if j==2 else .35*x[k-1]
            x[k]=mul
            while x[k]<rd(batas):
                d=garis(L.kulit(L.mats(x),m),q,a)-r
                if np.sort(d)[:4].mean()<-tekan:break
                x[k]+=rd(1)
    # jari berdekatan bergerak mirip
    pad=ii[(wd==L.idx['finger1-3.R'])&((L.N[ii]@np.cross(L.nt,L.dt[2]))>.5)];p2=ii[np.isin(wd,[L.idx['finger1-%d.R'%k] for k in(2,3)])]
    def f(t):
        y_=x.copy();y_[16:21]=t;M=L.mats(y_);d=garis(L.kulit(M,pad),q,a)-r;e=(np.sort(d)[:10].mean()+tekan)**2*3e6
        d=garis(L.kulit(M,p2),q,a)-r;e+=(np.minimum(0,d+.0018)**2).sum()*1e5
        J=lambda n,k:(M[L.idx[n]]@np.r_[L.J[n][k],1])[:3]
        ib=[J('finger1-2.R',0)*(1-u)+J('finger1-2.R',1)*u for u in(.3,.7,1)]+[J('finger1-3.R',0)*(1-u)+J('finger1-3.R',1)*u for u in(.5,1)]
        ot=[J('finger%d-%d.R'%(i,j),0)*(1-u)+J('finger%d-%d.R'%(i,j),1)*u for i in(2,3,4) for j in(1,2,3) for u in(0,.35,.7,1)]
        dd=np.linalg.norm(np.array(ib)[:,None]-np.array(ot)[None],axis=2);e+=(np.minimum(0,dd-.0172)**2).sum()*1e6
        return e+((t-ibu)**2*np.array([12,12,25,8,8])).sum()
    res=minimize(f,ibu,method='L-BFGS-B',bounds=[(b-rd(35),b+rd(35)) for b in ibu[:3]]+[(rd(-8),rd(55)),(rd(-8),rd(75))]);x[16:21]=res.x
    return x,res.fun,(q,a)
if __name__=='__main__':
    nama,r,m,z,naik=sys.argv[1],*[float(t) for t in sys.argv[2:6]];mcp=float(sys.argv[7]);ibu=np.radians([float(t) for t in sys.argv[6].split(',')]);L=Lengan()
    x,e,(q,a)=selesaikan(L,r,m,z,ibu,naik=naik,mcp=mcp);print(nama,'err %.1f'%e,'sumbu',q.round(4),a.round(3));print(np.degrees(x[:16]).reshape(4,4).round(0).tolist(),'ibu',np.degrees(x[16:21]).round(0))
    v=np.zeros_like(L.V);v[L.pilih]=L.kulit(L.mats(x),L.pilih,True)
    json.dump(dict(x=x.tolist(),q=q.tolist(),a=a.tolist(),r=r),open(nama+'.json','w'));np.savez(nama+'.npz',v=v,pilih=L.pilih,F=np.array([[q[0] for q in f]+([-1] if len(f)==3 else []) for f in L.F]),T=np.array([[q[1] for q in f]+([-1] if len(f)==3 else []) for f in L.F]),VT=L.VT,rest=L.V,w=L.w)
