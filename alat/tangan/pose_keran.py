# Pose `keran`: tangan menelungkup di atas roda keran, ujung jari melingkari tepinya
# Pakai: pose_keran.py <jari-jari roda, meter>
import sys,json,numpy as np
from scipy.optimize import minimize
from genggam import Lengan
L=Lengan();rd=np.radians;R=float(sys.argv[1]);BANTAL=.0075 # jarak tulang ujung jari ke permukaannya
A0=rd(np.array([34,34,20,-8, 34,34,20,0, 36,36,22,8, 38,38,24,18],float));I0=rd(np.array([24,20,8,16,24],float))
TUJU=np.array([[-.70,.71],[-.62,-.78],[.0,-1.],[.62,-.78],[.97,-.22]]);CK=rd(10) # TUJU: letak tiap ujung jari di tepi roda, dilihat dari atas (ibu jari dulu)
def susun(t): x=np.zeros(27);x[:21]=t[:21];x[21]=CK;return x
def ujung(t):
    M=L.mats(susun(t));f=lambda n,k,u=1:(M[L.idx[n]]@np.r_[L.J[n][0]*(1-u)+L.J[n][1]*u,1])[:3]
    return np.array([f(f'finger{i}-3.R',1,.72) for i in range(1,6)])
def biaya(t):
    u=ujung(t);c=t[21:24]*.1;d=u-c;r=np.hypot(d[:,0],d[:,2]);x=t[:21];e=((r-(R+BANTAL))**2).sum()*4e5+((d[:,1])**2*np.array([1,1,1,1,1])).sum()*3e5
    s=np.arctan2(d[1:,2],d[1:,0]);e+=(np.minimum(0,np.linalg.norm(np.diff(u[1:],axis=0),axis=1)-.0185)**2).sum()*4e5 # jari tidak bertumpuk
    b=x[:16].reshape(4,4);e+=((x-np.r_[A0,I0])**2*np.r_[np.tile([5,5,5,9],4),[6,6,10,5,5]]).sum()+((b[:,2]-.6*b[:,1])**2).sum()*6+(np.diff(b[:,:2],axis=0)**2).sum()*5
    e+=((d[:,[0,2]]/(r[:,None]+1e-6)-TUJU)**2).sum()*14 # telunjuk sampai kelingking di sisi jauh, ibu jari di sisi dekat
    return e
t0=np.r_[A0,I0,(ujung(np.r_[A0,I0,0,0,0])[0]*.5+ujung(np.r_[A0,I0,0,0,0])[2]*.5)/.1];lo=np.r_[np.tile(rd([0,5,0,-16]),4),rd([-10,-20,-30,-5,-5]),[-2,-2,-3]];hi=np.r_[np.tile(rd([85,95,60,20]),4),rd([60,55,45,50,65]),[2,2,3]]
o=minimize(biaya,t0,method='L-BFGS-B',bounds=list(zip(lo,hi)),options=dict(maxiter=400,maxfun=60000));t=o.x;x=susun(t);c=t[21:24]*.1;u=ujung(t)
print('biaya',round(o.fun,2),'pusat',c.round(4),'jari-jari',np.hypot(*(u-c)[:,[0,2]].T).round(4),'tinggi',(u-c)[:,1].round(4));print(np.degrees(x[:16]).reshape(4,4).round(0).tolist(),'ibu',np.degrees(x[16:21]).round(0))
v=np.zeros_like(L.V);v[L.pilih]=L.kulit(L.mats(x),L.pilih,True);json.dump(dict(x=x.tolist(),q=c.tolist(),a=[1.,0.,0.],r=R),open('keran.json','w'))
np.savez('keran.npz',v=v,pilih=L.pilih,F=np.array([[q[0] for q in f]+([-1] if len(f)==3 else []) for f in L.F]),T=np.array([[q[1] for q in f]+([-1] if len(f)==3 else []) for f in L.F]),VT=L.VT,rest=L.V,w=L.w)
