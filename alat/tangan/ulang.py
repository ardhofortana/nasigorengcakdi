# Susun ulang mesh satu pose dari sudut sendinya (genggaman_<nama>.json), misalnya setelah potongan lengan berubah
# Pakai: ulang.py <nama> ...   -> <nama>.json dan <nama>.npz di folder kerja
import sys,json,os,numpy as np
from genggam import Lengan
L=Lengan();D=os.path.dirname(os.path.abspath(__file__))+'/'
F=np.array([[q[0] for q in f]+([-1] if len(f)==3 else []) for f in L.F]);T=np.array([[q[1] for q in f]+([-1] if len(f)==3 else []) for f in L.F])
for n in sys.argv[1:]:
    j=json.load(open(D+'genggaman_'+n+'.json'));json.dump(j,open(n+'.json','w'));v=np.zeros_like(L.V);v[L.pilih]=L.kulit(L.mats(np.array(j['x'])),L.pilih,True)
    np.savez(n+'.npz',v=v,pilih=L.pilih,F=F,T=T,VT=L.VT,rest=L.V,w=L.w);print(n,len(L.pilih),len(F))
