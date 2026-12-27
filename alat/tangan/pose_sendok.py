# Pose `sendok`: gagang sendok teh dijepit ibu jari, telunjuk, dan jari tengah; pangkalnya masuk ke lekuk telapak
import sys,json,numpy as np
from scipy.optimize import minimize
from genggam import Lengan
L=Lengan();rd=np.radians;R=.0028;BANTAL=.0078
A0=rd(np.array([44,38,20,-4, 46,40,21,0, 50,46,24,4, 48,48,26,9],float));I0=rd(np.array([24,20,16,12,18],float));CK=rd(9)
n1=lambda v:v/np.linalg.norm(v)
def susun(t): x=np.zeros(27);x[:21]=t[:21];x[21]=CK;return x
def titik(t):
    M=L.mats(susun(t));f=lambda n,u:(M[L.idx[n]]@np.r_[L.J[n][0]*(1-u)+L.J[n][1]*u,1])[:3]
    return f('finger1-3.R',.7),f('finger2-3.R',.62),f('finger3-3.R',.5),f('finger2-1.R',.35),f('finger1-2.R',.35)
def lepas(p,q,a): d=p-q;return d-(d@a)*a
def biaya(t):
    q=t[21:24]*.1;a=n1(t[24:27]);ib,te,tg,pk,ib2=titik(t);x=t[:21];b=x[:16].reshape(4,4);k=R+BANTAL
    A,B,C=lepas(ib,q,a),lepas(te,q,a),lepas(tg,q,a);e=((np.linalg.norm(A)-k)**2+(np.linalg.norm(B)-k)**2+(np.linalg.norm(C)-k)**2)*9e5
    e+=(n1(A)@n1(B)+.8)**2*9+(n1(A)@n1(C)+.8)**2*6+(n1(B)@n1(C)-.55)**2*4 # ibu jari berhadapan dengan telunjuk dan jari tengah
    e+=(((ib-q)@a)**2+((te-q)@a+.004)**2+((tg-q)@a+.004)**2)*2e4+(np.minimum(0,np.linalg.norm(lepas(pk,q,a))-(R+.012))**2+np.minimum(0,np.linalg.norm(lepas(ib2,q,a))-(R+.011))**2)*2.5e5 # gagang tidak menembus pangkal jari
    e+=(n1(A)[2]-.9)**2*8
    e+=(np.minimum(0,np.linalg.norm(te-tg)-.0165)**2+np.minimum(0,np.linalg.norm(ib-te)-.0185)**2+np.minimum(0,np.linalg.norm(ib-tg)-.0185)**2)*6e5
    e+=((a-n1(np.array([.45,.8,.25])))**2).sum()*12+((x-np.r_[A0,I0])**2*np.r_[np.tile([4,4,4,9],4),[5,5,9,5,5]]).sum()+((b[:,2]-.55*b[:,1])**2).sum()*5
    return e
best=None
for s in range(3):
    g=np.random.default_rng(s);t0=np.r_[A0,I0,np.array(titik(np.r_[A0,I0])[:3]).mean(0)/.1,[.45,.8,.25]];t0[:21]+=g.normal(0,.12*(s>0),21)
    o=minimize(biaya,t0,method='L-BFGS-B',bounds=list(zip(np.r_[np.tile(rd([5,5,0,-14]),4),rd([-5,-15,-30,-5,-5]),[-3]*3,[-1,-.2,.2]],np.r_[np.tile(rd([85,100,60,18]),4),rd([65,60,45,50,65]),[3]*3,[1,1,1]])),options=dict(maxiter=300,maxfun=30000))
    if best is None or o.fun<best.fun:best=o
t=best.x;x=susun(t);q=t[21:24]*.1;a=n1(t[24:27]);print('biaya',round(best.fun,2),'pusat',q.round(4),'arah',a.round(3));print(np.degrees(x[:16]).reshape(4,4).round(0).tolist(),'ibu',np.degrees(x[16:21]).round(0))
v=np.zeros_like(L.V);v[L.pilih]=L.kulit(L.mats(x),L.pilih,True);json.dump(dict(x=x.tolist(),q=q.tolist(),a=a.tolist(),r=R),open('sendok.json','w'))
np.savez('sendok.npz',v=v,pilih=L.pilih,F=np.array([[q[0] for q in f]+([-1] if len(f)==3 else []) for f in L.F]),T=np.array([[q[1] for q in f]+([-1] if len(f)==3 else []) for f in L.F]),VT=L.VT,rest=L.V,w=L.w)
