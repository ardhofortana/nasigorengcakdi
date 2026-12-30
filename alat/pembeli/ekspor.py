# Jadikan satu pembeli siap pakai di three.js: buang kepala, sederhanakan, panggang bayangan celah, kembalikan ke pose istirahat, simpan biner kecil.
# python ekspor.py kaus|hijab <folder tujuan>. Keluar: <nama>.json (rangka dan pose) dan <nama>.bin (titik dan segitiga)
import os,sys,json,time,numpy as np,bpy
from mathutils.bvhtree import BVHTree
n=sys.argv[1];D=os.environ.get('KERJA','.')+'/';OUT=sys.argv[2];d=dict(np.load(D+n+'.npz'));t0=time.time()
nama=[str(x) for x in d['nama']];induk=[str(x) for x in d['induk']];H=d['kepala'];RR=d['R'];pose=[str(x) for x in d['pose']];ix={a:i for i,a in enumerate(nama)}
bpy.ops.wm.read_factory_settings(use_empty=True);S=bpy.context.scene;S.render.engine='CYCLES';S.cycles.device='CPU';S.cycles.samples=48;S.render.threads_mode='FIXED';S.render.threads=2;w=bpy.data.worlds.new('w');S.world=w;w.light_settings.distance=.22
# --- tulang yang dipakai; sisanya digabung ke induknya
def simpan(a):
    k=a.split('.')[0]
    return k in('root','spine05','spine04','spine03','spine02','spine01','neck01','neck02','clavicle','upperarm01','lowerarm01','lowerarm02','wrist','upperleg01','lowerleg01') or k.startswith('finger')
pakai=[a for a in nama if simpan(a)]
def ke(a):
    while not simpan(a):a=induk[ix[a]]
    return a
peta=np.array([pakai.index(ke(a)) for a in nama])
def fk(R):
    G={}
    def g(a):
        if a in G:return G[a]
        h=H[ix[a]];A=np.eye(4);A[:3,:3]=R[ix[a]];A[:3,3]=h-R[ix[a]]@h;p=induk[ix[a]];G[a]=(g(p)@A) if p else A;return G[a]
    return {a:g(a) for a in nama}
G0=fk(RR[pose.index('tunggu')]);GB=np.stack([G0[a] for a in pakai])
def kelompok(W): # n x semua tulang -> 4 tulang terkuat, dibulatkan ke 255
    Q=np.zeros((len(W),len(pakai)));np.add.at(Q.T,peta,W.T);I=np.argsort(-Q,1)[:,:4];q=np.take_along_axis(Q,I,1);q/=q.sum(1,keepdims=True);b=np.floor(q*255+.5);b[:,0]+=255-b.sum(1);I[b==0]=0;return I.astype(np.uint8),b.astype(np.uint8)
F=d['btF'];arm=d['barm'][F].mean(1);sp=d['bsp'][F].mean(1);r=d['br'][F];y=r[:,:,1].mean(1);z=r[:,:,2].mean(1);LH=d['leher'];tulK=np.isin(np.arange(len(nama)),[i for i,a in enumerate(nama) if a in('head','jaw') or a.startswith(('tongue','orbic','eye','levator','oculi','risorius','temporalis','special','oris'))]);kepala=d['bw'][:,tulK].sum(1)[F].mean(1)
batas=1.23 if n=='kaus' else 1.23
kulit=F[((arm>.5)&(sp>{'kaus':.45}.get(n,1.78)))|((arm<=.5)&(y>batas)&(kepala<.5))]
nk=np.zeros(len(d['baju']));B=[('kulit',d['bt'],kulit,d['br'],d['bsp'],d['barm'],d['bw'],1500 if n=='kaus' else 1300,'kulit'),('baju',d['baju'],d['bajuF'],d['rest'],d['sp'],d['arm'],d['W'],3000,'baju'),('celana',d['cel'],d['celF'],d['br'],d['bsp'],d['barm'],d['bw'],420,'celana')]
if 'ker' in d:
    pohon=BVHTree.FromPolygons(d['baju'].tolist(),d['bajuF'].tolist());k=d['ker'].copy()
    for i,p in enumerate(k):
        q,no,_,j=pohon.find_nearest(p.tolist(),.05)
        if q is None:continue
        if (p-np.array(q))@np.array(no)<.012:k[i]=np.array(q)+np.array(no)*.012
    # baju yang tertutup kerudung dibuang, kecuali 3,5 cm dari tepinya: tidak bisa menembus saat badannya condong
    tutup=BVHTree.FromPolygons(k.tolist(),d['kerF'].tolist());ek=np.sort(np.concatenate([d['kerF'][:,[0,1]],d['kerF'][:,[1,2]],d['kerF'][:,[2,0]]]),1);eu,ec=np.unique(ek,axis=0,return_counts=True);tepi=np.unique(eu[ec==1]);tepi=k[tepi];tepi=tepi[tepi[:,1]<d['ker'][:,1].max()-.06];v=d['baju'];Fb=d['bajuF'];ct=v[Fb].mean(1);nb=np.cross(v[Fb[:,1]]-v[Fb[:,0]],v[Fb[:,2]]-v[Fb[:,0]]);nb/=np.maximum(np.linalg.norm(nb,axis=1,keepdims=True),1e-12);buang=np.zeros(len(Fb),bool)
    for i,(p,q) in enumerate(zip(ct,nb)):
        if p[1]>1.1 and tutup.ray_cast((p+q*.001).tolist(),q.tolist(),.12)[0] is not None and np.min(np.linalg.norm(tepi-p,axis=1))>.035:buang[i]=True
    B[1]=B[1][:2]+(Fb[~buang],)+B[1][3:];print('baju tertutup',buang.sum(),'dari',len(Fb))
    # kerudung mengikuti leher di atas, dan baju di bawahnya
    from mathutils.kdtree import KDTree
    kd=KDTree(len(d['baju']));[kd.insert(p,i) for i,p in enumerate(d['baju'].tolist())];kd.balance();lh=d['ker'][:,1].max();W=np.zeros((len(k),len(nama)))
    for i,p in enumerate(k):
        h=kd.find_n(p.tolist(),8);ww=np.array([1/(x[2]+.02) for x in h]);ww/=ww.sum();b=sum(a*d['W'][x[1]] for a,x in zip(ww,h));u=np.clip((p[1]-(lh-.10))/.09,0,1);b=b*(1-u);b[ix['neck01']]+=u;W[i]=b
    # bobotnya dihaluskan supaya kainnya tidak patah
    e=np.concatenate([d['kerF'][:,[0,1]],d['kerF'][:,[1,2]],d['kerF'][:,[2,0]]])
    for _ in range(14):q=W.copy();c=np.ones((len(k),1));np.add.at(q,e[:,0],W[e[:,1]]);np.add.at(c,e[:,0],1);np.add.at(q,e[:,1],W[e[:,0]]);np.add.at(c,e[:,1],1);W=q/c
    B.append(('kerudung',k,d['kerF'],d['kerR'],np.zeros(len(k)),np.zeros(len(k)),W,1700,'kerudung'))
def normal(v,i):
    N=np.zeros_like(v,dtype=float);fn=np.cross(v[i[:,1]]-v[i[:,0]],v[i[:,2]]-v[i[:,0]]);[np.add.at(N,i[:,k],fn) for k in range(3)];return N/np.maximum(np.linalg.norm(N,axis=1,keepdims=True),1e-12)
O=[];S.render.bake.target='VERTEX_COLORS'
for nm,v,f,rs,s,a,W,sisa,jenis in B:
    u,i=np.unique(f,return_inverse=True);i=i.reshape(-1,3);v=v[u];me=bpy.data.meshes.new(nm);me.from_pydata(v.tolist(),[],i.tolist());me.polygons.foreach_set('use_smooth',[True]*len(me.polygons));c=me.color_attributes.new('ao','FLOAT_COLOR','POINT');me.color_attributes.active_color=c;o=bpy.data.objects.new(nm,me);S.collection.objects.link(o);m=bpy.data.materials.new(nm);me.materials.append(m);O.append(dict(o=o,v=v,i=i,r=rs[u],s=s[u],a=a[u],W=W[u],sisa=sisa,nm=nm))
for q in O:
    o,v,i=q['o'],q['v'],q['i'];bpy.ops.object.select_all(action='DESELECT');o.select_set(True);bpy.context.view_layer.objects.active=o;bpy.ops.object.bake(type='AO');c=np.zeros(len(v)*4,np.float32);o.data.color_attributes['ao'].data.foreach_get('color',c);ao=c.reshape(-1,4)[:,0];e=np.concatenate([i[:,[0,1]],i[:,[1,2]],i[:,[2,0]]])
    for _ in range(2):x=ao.copy();k=np.ones(len(v));np.add.at(x,e[:,0],ao[e[:,1]]);np.add.at(k,e[:,0],1);np.add.at(x,e[:,1],ao[e[:,0]]);np.add.at(k,e[:,1],1);ao=x/k
    q['ao']=ao;q['N']=normal(v,i)
Vk=[];Ik=[];off=0;info=[]
for q in O:
    # sederhanakan; sifat tiap titik diambil dari permukaan aslinya
    o=q['o'];m=o.modifiers.new('d','DECIMATE');m.ratio=min(1,q['sisa']/len(q['i']));m.use_collapse_triangulate=True
    if q['nm']=='kulit': # punggung tangan dan jari dijaga, lengan boleh kasar
        g=o.vertex_groups.new(name='g');[g.add([j],float(np.clip((q['s'][j]-1.9)*2,0,.8)) if q['a'][j]>.5 else 0.,'REPLACE') for j in range(len(q['v']))]
    e=o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh();v=np.zeros(len(e.vertices)*3,np.float32);e.vertices.foreach_get('co',v);v=v.reshape(-1,3);f=np.array([list(p.vertices) for p in e.polygons],int)
    pohon=BVHTree.FromPolygons(q['v'].tolist(),q['i'].tolist());A={k:np.zeros((len(v),)+q[k].shape[1:]) for k in('r','s','a','W','ao','N')}
    for j,p in enumerate(v):
        co,_,t,_=pohon.find_nearest(p.tolist());a,b,c=q['v'][q['i'][t]];M=np.stack([b-a,c-a],1);x,*_=np.linalg.lstsq(M,np.array(co)-a,rcond=None);w3=np.clip([1-x.sum(),x[0],x[1]],0,1);w3/=w3.sum()
        for k in A:A[k][j]=sum(ww*q[k][z] for ww,z in zip(w3,q['i'][t]))
    # di lipatan rapat, permukaan terdekatnya bisa lapisan sebelah: arah dan bayangannya dipakai hanya kalau searah
    Nf=normal(v.astype(float),f);beda=np.einsum('ij,ij->i',A['N'],Nf)<.25;A['N'][beda]=Nf[beda]
    if q['nm']=='kerudung':A['ao']=np.maximum(A['ao'],.5)
    # uv dalam meter: badan melingkar dari depan ke samping (jahitannya di punggung), lengan memanjang searah lengannya
    rr=A['r'];lengan=A['a'][f].mean(1)>.5;U=np.zeros((len(f),3,2))
    th=np.arctan2(rr[:,0],rr[:,2]+.02);ub=th*.145;vb=rr[:,1]
    for k in range(3):U[:,k,0]=ub[f[:,k]];U[:,k,1]=vb[f[:,k]]
    lewat=(U[:,:,0].max(1)-U[:,:,0].min(1))>.45;U[lewat,:,0]=np.where(U[lewat,:,0]<0,U[lewat,:,0]+2*np.pi*.145,U[lewat,:,0])
    # lengan baju: melingkari sumbu lengannya
    va=1.43-A['s']*.27;ua=np.zeros(len(v))
    for sisi in 'RL':
        a0,b0,c0=(H[ix[x+'.'+sisi]] for x in('upperarm01','lowerarm01','wrist'));m=(rr[:,0]<0)==(sisi=='R');p=rr[m];atas=A['s'][m]<1;ax=np.where(atas[:,None],(b0-a0)/np.linalg.norm(b0-a0),(c0-b0)/np.linalg.norm(c0-b0));o=np.where(atas[:,None],a0,b0);r2=p-o;r2=r2-ax*np.einsum('ij,ij->i',r2,ax)[:,None];e2=np.cross(ax,[0,0,1.]);ua[m]=np.arctan2(np.einsum('ij,ij->i',r2,e2),r2[:,2])*.055
    for k in range(3):U[lengan,k,0]=ua[f[lengan,k]];U[lengan,k,1]=va[f[lengan,k]]
    lw=lengan&((U[:,:,0].max(1)-U[:,:,0].min(1))>.17);U[lw,:,0]=np.where(U[lw,:,0]<0,U[lw,:,0]+2*np.pi*.055,U[lw,:,0]);U[lengan,:,0]+=.9
    kunci={};nv=[];T=np.zeros(f.shape,int)
    for a in range(len(f)):
        for k in range(3):
            key=(f[a,k],round(U[a,k,0],4),round(U[a,k,1],4)) if q['nm']=='baju' else (f[a,k],0,0)
            if key not in kunci:kunci[key]=len(nv);nv.append((f[a,k],U[a,k]))
            T[a,k]=kunci[key]
    id=np.array([x[0] for x in nv]);uv=np.array([x[1] for x in nv]);I4,B4=kelompok(A['W'][id]);w4=B4/255
    M=np.einsum('vk,vkij->vij',w4,GB[I4]);inv=np.linalg.inv(M);P=v[id];N=A['N'][id];P0=np.einsum('vij,vj->vi',inv[:,:3,:3],P)+inv[:,:3,3];N0=np.einsum('vij,vj->vi',inv[:,:3,:3],N);N0/=np.linalg.norm(N0,axis=1,keepdims=True)
    J=dict(kulit=0,baju=1,celana=2,kerudung=3)[q['nm']];ao=np.clip(np.maximum(A['ao'][id],0)**1.35,0,1)
    b=np.zeros(len(id),dtype=[('p','<f4',3),('n','i1',4),('uv','<f4',2),('i','u1',4),('w','u1',4),('c','u1',4)]);b['p']=P0;b['n'][:,:3]=np.round(N0*127);b['uv']=uv;b['i']=I4;b['w']=B4;b['c'][:,0]=np.round(ao*255);b['c'][:,1]=J;b['c'][:,2]=np.round(np.clip(A['s'][id]/2.4,0,1)*255)
    Vk.append(b);Ik.append(T+off);info.append([q['nm'],len(id),len(T)]);off+=len(id)
# urutan: baju dulu, lalu sisanya jadi satu kelompok warna polos
ur=[k for k,q in enumerate(O) if q['nm']=='baju']+[k for k,q in enumerate(O) if q['nm']!='baju'];I=np.concatenate([Ik[k] for k in ur]).astype('<u2');V=np.concatenate(Vk);assert len(V)<65536
def q4(M):
    from mathutils import Matrix
    q=Matrix(M.tolist()).to_quaternion();return [round(x,5) for x in(q.x,q.y,q.z,q.w)]
# rotasi tiap tulang yang dipakai relatif ke induknya yang dipakai
par=[-1 if not induk[ix[a]] else pakai.index(ke(induk[ix[a]])) for a in pakai];PQ={}
for k,p in enumerate(pose):
    G=fk(RR[k]);PQ[p]=[x for j,a in enumerate(pakai) for x in q4((G[pakai[par[j]]][:3,:3].T@G[a][:3,:3]) if par[j]>=0 else G[a][:3,:3])]
def titik(G,a,akhir=None):return (G[a]@np.r_[H[ix[a]],1])[:3]
open(f'{OUT}/{n}.bin','wb').write(V.tobytes()+I.tobytes());G=fk(RR[pose.index('tunggu')]);js=dict(titik=len(V),baju=len(Ik[ur[0]])*3,indeks=I.size,tulang=pakai,induk=par,letak=[round(float(x),5) for a in pakai for x in H[ix[a]]],pose=PQ,dagu=round(float(titik(G,'head')[1]),4))
json.dump(js,open(f'{OUT}/{n}.json','w'),separators=(',',':'));print(n,info,'segitiga',I.size//3,'titik',len(V),'tulang',len(pakai),round((V.nbytes+I.nbytes)/1e3),'KB','%.0f dtk'%(time.time()-t0))
