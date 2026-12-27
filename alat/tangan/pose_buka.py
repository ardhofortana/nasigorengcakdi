# Pose tanpa gagang: `buka` = jari melonggar saat melepas bahan
import sys,json,numpy as np
from genggam import Lengan
L=Lengan();rd=np.radians
POSE=dict(buka=([[24,24,12,-9],[27,24,12,-2],[27,26,13,5],[24,28,14,12]],[16,8,14,4,8],6))
for nama,(j,ibu,ck) in POSE.items():
    x=np.zeros(27);x[:16]=rd(np.array(j,float).ravel());x[16:21]=rd(ibu);x[21]=rd(ck);M=L.mats(x)
    v=np.zeros_like(L.V);v[L.pilih]=L.kulit(M,L.pilih,True);u=np.array([(M[L.idx[f'finger{i}-3.R']]@np.r_[L.J[f'finger{i}-3.R'][1],1])[:3] for i in range(1,6)])
    q=u[1:4].mean(0)*.5;print(nama,'ujung',u.round(3).tolist(),'pusat',q.round(3))
    json.dump(dict(x=x.tolist(),q=q.tolist(),a=[1.,0.,0.],r=.022),open(nama+'.json','w'));np.savez(nama+'.npz',v=v,pilih=L.pilih,F=np.array([[q[0] for q in f]+([-1] if len(f)==3 else []) for f in L.F]),T=np.array([[q[1] for q in f]+([-1] if len(f)==3 else []) for f in L.F]),VT=L.VT,rest=L.V,w=L.w)
