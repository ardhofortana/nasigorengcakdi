# Ratakan tepi bawah kerudung yang bergerigi akibat penyederhanaan. python rapikan_tepi.py hijab <folder>
import sys,json,numpy as np
n,OUT=sys.argv[1:3];j=json.load(open(f'{OUT}/{n}.json'));B=open(f'{OUT}/{n}.bin','rb').read();N=j['titik'];L=36
if j.get('tepi'):sys.exit(n+' sudah dirapikan')
V=np.frombuffer(B[:N*L],np.uint8).reshape(N,L).copy();I=np.frombuffer(B[N*L:],np.uint16)[:j['indeks']];P=V[:,:12].copy().view('<f4').reshape(N,3).astype(float);J=V[:,33]
k={};w=np.array([k.setdefault(tuple(np.round(p,4))+(int(q),),i) for i,(p,q) in enumerate(zip(P,J))]);T=I.reshape(-1,3);T=w[T[J[T[:,0]]==3].astype(int)];e=np.sort(np.concatenate([T[:,[0,1]],T[:,[1,2]],T[:,[2,0]]]),1);u,c=np.unique(e,axis=0,return_counts=True);g={}
for a,b in u[c==1]:g.setdefault(a,[]).append(b);g.setdefault(b,[]).append(a)
sisa=set(g);bawah=[]
while sisa:
    lo=[sisa.pop()]
    while True:
        m=[x for x in g[lo[-1]] if x in sisa]
        if not m:break
        lo.append(m[0]);sisa.discard(m[0])
    if P[lo][:,1].max()<1.4 and len(lo)>len(bawah):bawah=lo
# bobot tulang lengkap tiap titik, supaya tepinya juga bergerak rata
K=len(j['tulang']);W=np.zeros((N,K))
for a in range(4):np.add.at(W,(np.arange(N),V[:,24+a]),V[:,28+a]/255.)
p=P[bawah].copy();q=W[bawah].copy();y0=p[:,1].copy()
rata=lambda x:.5*(np.roll(x,1,0)+np.roll(x,-1,0))-x
for _ in range(10):p=p+.5*rata(p);p=p-.52*rata(p);q=q+.5*rata(q) # maju lalu mundur (Taubin): gerigi hilang tanpa kainnya menyusut
c=p.mean(0);d=p-c;d[:,1]=0;d/=np.linalg.norm(d,axis=1,keepdims=True);p+=d*.008;p[:,1]-=.010 # sedikit keluar dan turun, menutup bekas lekukannya
baru=P.copy();baru[bawah]=p;W[bawah]=q
kena=set(bawah);q=np.array([w[i] in kena and J[i]==3 for i in range(N)]);P1=baru[w];W1=W[w];print('titik',q.sum(),'geser terbesar mm %.0f'%(1000*np.linalg.norm(P1-P,axis=1)[q].max()))
ix=np.argsort(-W1,1)[:,:4];b=np.take_along_axis(W1,ix,1);b/=b.sum(1,keepdims=True);b=np.floor(b*255+.5);b[:,0]+=255-b.sum(1);ix[b==0]=0
V[q,:12]=np.frombuffer(P1[q].astype('<f4').tobytes(),np.uint8).reshape(-1,12);V[q,24:28]=ix[q].astype(np.uint8);V[q,28:32]=b[q].astype(np.uint8);j['tepi']=1
open(f'{OUT}/{n}.bin','wb').write(V.tobytes()+I.tobytes());json.dump(j,open(f'{OUT}/{n}.json','w'),separators=(',',':'))
