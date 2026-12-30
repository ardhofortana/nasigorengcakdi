# Sambung kulit leher yang terpotong sampai sedikit di atas dagu, supaya lubangnya tidak pernah terlihat di tepi atas layar.
# python sambung_leher.py <nama> <folder>. Aman dijalankan ulang: yang sudah disambung dilewati
import sys,json,struct,numpy as np
n,OUT=sys.argv[1:3];j=json.load(open(f'{OUT}/{n}.json'));B=open(f'{OUT}/{n}.bin','rb').read();N=j['titik'];L=36
if j.get('leher'):sys.exit(n+' sudah disambung')
V=np.frombuffer(B[:N*L],np.uint8).reshape(N,L).copy();I=np.frombuffer(B[N*L:],np.uint16)[:j['indeks']].copy();P=V[:,:12].copy().view('<f4').reshape(N,3);jenis=V[:,33]
kunci={};w=np.array([kunci.setdefault(tuple(np.round(p,4)),i) for i,p in enumerate(P)]);T=I.reshape(-1,3)[len(I)//3-(j['indeks']-j['baju'])//3:];sisi={}
for t in T:
    for a,b in((0,1),(1,2),(2,0)):
        k=tuple(sorted((w[t[a]],w[t[b]])));sisi.setdefault(k,[]).append((t[a],t[b]))
tepi=[v[0] for v in sisi.values() if len(v)==1 and all(P[q][1]>1.4 and abs(P[q][0])<.12 and jenis[q]==0 for q in v[0])];u=sorted({w[q] for e in tepi for q in e});c=P[u].mean(0);atas=j['dagu']+.045;print(n,'tepi',len(tepi),'titik',len(u),'y',P[u][:,1].min(),P[u][:,1].max(),'pusat',c.round(3),'sampai',atas)
baru=[];no={}
def titik(q,naik):
    k=(w[q],naik)
    if k in no:return no[k]
    r=V[w[q]].copy();p=P[w[q]].copy();d=np.array([p[0]-c[0],0,p[2]-c[2]]);d/=np.linalg.norm(d)
    if naik:p[1]=max(atas,p[1]+.004);p[0]=c[0]+(p[0]-c[0])*.97;p[2]=c[2]+(p[2]-c[2])*.95
    r[:12]=np.frombuffer(p.astype('<f4').tobytes(),np.uint8);r[12:15]=np.clip(np.round(d*127),-127,127).astype(np.int8).view(np.uint8);baru.append(r);no[k]=N+len(baru)-1;return no[k]
X=[]
for a,b in tepi:A,Bb,C,D=titik(a,0),titik(b,0),titik(a,1),titik(b,1);X+=[Bb,A,C,Bb,C,D]
V=np.concatenate([V,np.array(baru)]);I=np.concatenate([I,np.array(X,np.uint16)]);j['titik']=len(V);j['indeks']=len(I);j['leher']=len(tepi);assert len(V)<65536
open(f'{OUT}/{n}.bin','wb').write(V.tobytes()+I.astype('<u2').tobytes());json.dump(j,open(f'{OUT}/{n}.json','w'),separators=(',',':'));print('titik',N,'->',len(V),'segitiga',len(I)//3)
