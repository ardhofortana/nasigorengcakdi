# Pose `datar`: telapak rata, jari lurus dan terbuka, untuk menekan kertas
import json,numpy as np
from genggam import Lengan
L=Lengan();rd=np.radians;x=np.zeros(27);x[:16]=rd(np.array([[-20,3,2,-13],[-22,3,2,-3],[-21,3,2,7],[-18,5,3,18]],float).ravel());x[16:21]=rd([-44,-14,2,-4,2]);x[21]=rd(2);M=L.mats(x)
v=np.zeros_like(L.V);v[L.pilih]=L.kulit(M,L.pilih,True);f=lambda n,k:(M[L.idx[n]]@np.r_[L.J[n][k],1])[:3]
u=np.array([f(f'finger{i}-3.R',1) for i in range(1,6)]);p=np.array([f(f'finger{i}-1.R',0) for i in range(2,6)]);q=.5*u[1:4].mean(0)+.5*p[:3].mean(0);q[1]=min(u[1:,1].min(),p[:,1].min())-.010
print('ujung',u.round(3).tolist(),'pangkal',p.round(3).tolist(),'pusat',q.round(3))
json.dump(dict(x=x.tolist(),q=q.tolist(),a=[1.,0.,0.],r=.004),open('datar.json','w'));np.savez('datar.npz',v=v,pilih=L.pilih,F=np.array([[q[0] for q in f]+([-1] if len(f)==3 else []) for f in L.F]),T=np.array([[q[1] for q in f]+([-1] if len(f)==3 else []) for f in L.F]),VT=L.VT,rest=L.V,w=L.w)
