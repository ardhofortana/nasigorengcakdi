# Haluskan arah cahaya dan bayangan celah di dada kaus, supaya kerutan jahitan kecilnya tidak menonjol. Bentuk kainnya tidak berubah.
# python halus_dada.py kaus <folder>
import sys,json,numpy as np
n,OUT=sys.argv[1:3];j=json.load(open(f'{OUT}/{n}.json'));B=open(f'{OUT}/{n}.bin','rb').read();N=j['titik'];L=36
if j.get('dada'):sys.exit(n+' sudah dihaluskan')
V=np.frombuffer(B[:N*L],np.uint8).reshape(N,L).copy();I=np.frombuffer(B[N*L:],np.uint16)[:j['indeks']];P=V[:,:12].copy().view('<f4').reshape(N,3).astype(float);C=V[:,32].astype(float);M=V[:,12:15].copy().view(np.int8)/127.
kunci={};w=np.array([kunci.setdefault(tuple(np.round(p,4)),i) for i,p in enumerate(P)]);T=w[I[:j['baju']].reshape(-1,3).astype(int)];e=np.unique(np.sort(np.concatenate([T[:,[0,1]],T[:,[1,2]],T[:,[2,0]]]),1),axis=0);e=np.concatenate([e,e[:,::-1]])
ls=lambda a,b,x:np.clip((x-a)/(b-a),0,1);b=ls(1.06,1.14,P[:,1])*ls(1.42,1.34,P[:,1])*ls(.20,.15,np.abs(P[:,0]))*ls(.02,.05,P[:,2]);baju=np.isin(np.arange(N),I[:j['baju']]);b=b*baju;print('titik',int((b>.05).sum()),'AO terendah sebelum',C[b>.5].min())
def rata(X):Q=X.copy();k=np.ones(N);np.add.at(Q,e[:,0],X[e[:,1]]);np.add.at(k,e[:,0],1);return Q/(k[:,None] if X.ndim>1 else k)
for _ in range(12):M=M*(1-b[:,None]*.7)+rata(M)[w]*b[:,None]*.7;M/=np.maximum(np.linalg.norm(M,axis=1,keepdims=True),1e-9);C=C*(1-b*.7)+rata(C)[w]*b*.7
q=b>0;V[q,12:15]=np.clip(np.round(M[q]*127),-127,127).astype(np.int8).view(np.uint8);V[q,32]=np.clip(np.round(C[q]),0,255).astype(np.uint8);j['dada']=1;print('AO terendah sesudah',C[b>.5].min())
open(f'{OUT}/{n}.bin','wb').write(V.tobytes()+I.tobytes());json.dump(j,open(f'{OUT}/{n}.json','w'),separators=(',',':'))
