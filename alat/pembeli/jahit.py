# Baju dari permukaan tubuh sendiri: dipotong rapi, dilonggarkan, lalu disimulasikan jatuh di badan. Keluar: bagian siap pakai di three.js
import os,sys,time,json,numpy as np,bpy,bmesh
from mathutils import Vector,Matrix
from mathutils.kdtree import KDTree
from orang import semua,DASAR,POSE
nama=sys.argv[1];FR=int(sys.argv[2]) if len(sys.argv)>2 else 46;D=os.environ.get('KERJA','.')+'/';t0=time.time();t,PZ=semua(nama);t.R=PZ[DASAR];n1=lambda v:np.asarray(v,float)/np.linalg.norm(v)
RES=dict(kaus=dict(ujung=.62,longgar=.13,kain='kaus',hem=.86),hijab=dict(ujung=1.93,longgar=.15,kain='tunik',hem=.74),jaket=dict(ujung=1.93,longgar=.17,kain='jaket',hem=.84))[nama]
bpy.ops.wm.read_factory_settings(use_empty=True);S=bpy.context.scene;S.render.fps=24;S.gravity=(0,-9.81,0);S.frame_start=1;S.frame_end=FR
def ob(n,v,f):
    me=bpy.data.meshes.new(n);me.from_pydata([tuple(p) for p in v],[],[tuple(int(i) for i in q) for q in f]);me.polygons.foreach_set('use_smooth',[True]*len(me.polygons));o=bpy.data.objects.new(n,me);S.collection.objects.link(o);return o
def ambil(o):
    dg=bpy.context.evaluated_depsgraph_get();e=o.evaluated_get(dg);m=e.to_mesh();v=np.zeros(len(m.vertices)*3,np.float32);m.vertices.foreach_get('co',v);f=[list(p.vertices) for p in m.polygons];e.to_mesh_clear();return v.reshape(-1,3),f
# --- potong baju dari badan (pose istirahat)
sisi={}
for q in 'RL':
    a,b,c=t.H('upperarm01.'+q),t.H('lowerarm01.'+q),t.H('wrist.'+q);sisi[q]=(a,b,c)
kel=lambda ks:np.array([any(n.startswith(k) for k in ks) for n in t.nama]);wl=t.w[:,kel(['upperarm','lowerarm','wrist','metacarpal','finger'])].sum(1);wt=t.w[:,kel(['toe','foot','lowerleg'])].sum(1)
pilih=np.zeros(len(t.V),bool)
def sepanjang(p): # 0 bahu, 1 siku, 2 pergelangan
    q='R' if p[0]<0 else 'L';a,b,c=sisi[q];u=n1(b-a);x=(p-a)@u/np.linalg.norm(b-a)
    if x>1 or (p-b)@n1(c-b)>0:x=1+(p-b)@n1(c-b)/np.linalg.norm(c-b)
    return x
sp=np.array([sepanjang(p) for p in t.V]);tinggi=t.V[:,1].max();LEHER=t.H('neck01')
hemB=max(RES['hem'],.845*tinggi/1.69) # potongan badan sebelum paha terpisah
bm=bmesh.new();lay=bm.verts.layers.float.new('lengan');ls=bm.verts.layers.float.new('sp');vs=[bm.verts.new(p) for p in t.V];bm.verts.index_update()
for f in t.F:bm.faces.new([vs[i] for i in f])
for i,v in enumerate(vs):v[lay]=wl[i];v[ls]=sp[i]
def potong(co,no,ok):
    g=[f for f in bm.faces if ok(f)];g=g+list({e for f in g for e in f.edges})+list({v for f in g for v in f.verts});bmesh.ops.bisect_plane(bm,geom=g,plane_co=Vector(co),plane_no=Vector(n1(no)),clear_outer=False,dist=1e-6)
    d=Vector(n1(no));c0=Vector(co);bmesh.ops.delete(bm,geom=[f for f in bm.faces if ok(f) and (f.calc_center_median()-c0).dot(d)>1e-6],context='FACES')
lg=lambda f:sum(v[lay] for v in f.verts)/len(f.verts)
for q in 'RL':
    a,b,c=sisi[q];u=RES['ujung'];s=-1 if q=='R' else 1
    if u<1:co=a+(b-a)*u;no=b-a
    else:co=b+(c-b)*(u-1);no=c-b
    potong(co,no,lambda f:lg(f)>.55 and s*f.calc_center_median().x>0)
    bmesh.ops.delete(bm,geom=[f for f in bm.faces if lg(f)>.5 and s*f.calc_center_median().x>0 and sum(v[ls] for v in f.verts)/len(f.verts)>u+.35],context='FACES')
potong((0,hemB,0),(0,-1,0),lambda f:lg(f)<.6)
kerah=dict(kaus=-.03,hijab=-.03,jaket=-.02)[nama];potong((0,LEHER[1]+kerah,LEHER[2]+.02),(0,1,.62),lambda f:lg(f)<.3 and abs(f.calc_center_median().x)<.17 and f.calc_center_median().y>LEHER[1]-.2)
bmesh.ops.delete(bm,geom=[v for v in bm.verts if not v.link_faces],context='VERTS')
# buang pulau kecil
def pulau():
    sisa=set(bm.faces);out=[]
    while sisa:
        k=[sisa.pop()];g=set(k)
        while k:
            f=k.pop()
            for e in f.edges:
                for h in e.link_faces:
                    if h in sisa:sisa.remove(h);g.add(h);k.append(h)
        out.append(g)
    return sorted(out,key=len,reverse=True)
P=pulau();print('pulau',[len(p) for p in P[:5]])
for p in P[1:]:bmesh.ops.delete(bm,geom=list(p),context='FACES')
# hem lebih rendah dari pinggul: ditambah lingkaran kain ke bawah
def tepi(ok):return [e for e in bm.edges if len(e.link_faces)==1 and ok((e.verts[0].co+e.verts[1].co)/2)]
if RES['hem']<hemB-.01:
    es=tepi(lambda p:p.y<hemB+.004);n=max(1,round((hemB-RES['hem'])/.028));dy=(hemB-RES['hem'])/n
    for i in range(n):
        r=bmesh.ops.extrude_edge_only(bm,edges=es);es=[e for e in r['geom'] if isinstance(e,bmesh.types.BMEdge)]
        for v in {v for e in es for v in e.verts}:v.co.y-=dy;v.co.x*=1.012;v.co.z*=1.014
if nama=='jaket': # kerah berdiri
    es=tepi(lambda p:p.y>LEHER[1]-.12 and abs(p.x)<.17 and p.y>1.3)
    for i in range(3):
        r=bmesh.ops.extrude_edge_only(bm,edges=es);es=[e for e in r['geom'] if isinstance(e,bmesh.types.BMEdge)]
        for v in {v for e in es for v in e.verts}:v.co.y+=.0165;d=Vector((v.co.x,0,v.co.z-LEHER[2]));v.co+=d.normalized()*(.004 if i<2 else .007)
bmesh.ops.triangulate(bm,faces=[f for f in bm.faces if len(f.verts)>4]);bmesh.ops.subdivide_edges(bm,edges=bm.edges[:],cuts=1,use_grid_fill=True,smooth=.6);bm.normal_update()
bm.verts.ensure_lookup_table();bm.verts.index_update();X=np.array([v.co for v in bm.verts]);Nn=np.array([v.normal for v in bm.verts]);Q=[[v.index for v in f.verts] for f in bm.faces];batas=np.array([v.is_boundary for v in bm.verts])
# bobot tulang dari 4 titik badan terdekat
kd=KDTree(len(t.V));[kd.insert(p,i) for i,p in enumerate(t.V)];kd.balance();W=np.zeros((len(X),len(t.nama)),np.float32);arm=np.zeros(len(X));S1=np.zeros(len(X))
for i,p in enumerate(X):
    h=kd.find_n(p,4);w=np.array([1/(x[2]+1e-4) for x in h]);w/=w.sum()
    for (c,j,d),k in zip(h,w):W[i]+=k*t.w[j];arm[i]+=k*wl[j];S1[i]+=k*sp[j]
# longgarkan
halus=lambda a,b,x:(lambda u:u*u*(3-2*u))(np.clip((x-a)/(b-a),0,1));Y=X.copy();dada=t.H('shoulder01.R')[1];turun=halus(dada+.01,dada-.33,X[:,1]);L0=RES['longgar'];tb=1-halus(.25,.7,arm)
poros=LEHER[2]*.4;e=tb*(.035+(L0-.035)*turun);Y[:,0]+=X[:,0]*e;Y[:,2]+=(X[:,2]-poros)*e*1.25;Y+=Nn*(.006+.010*turun*tb)[:,None]
u=RES['ujung'];Y+=Nn*((1-tb)*(.006+(.022 if u<1 else .013)*halus(.1,min(u,1.4),S1)))[:,None]
# tengkuk, perut, dan pinggang: kain merentang lurus dari dada ke bawah, tidak mengikuti lekuk badan
for z in(1,-1):
    m=(tb>.6)&((X[:,2]-poros)*z>0)&(X[:,1]<dada)
    if m.any():
        for lo in np.arange(-.36,.36,.04):
            k=m&(X[:,0]>=lo)&(X[:,0]<lo+.04)
            if k.sum()>4:
                pr=(Y[k][:,2]*z);o=np.argsort(-Y[k][:,1]);mx=np.maximum.accumulate(pr[o]);b=pr.copy();b[o]=pr[o]*.35+mx*.65;Y[k,2]=b*z
pin=np.zeros(len(X));lh=np.array([LEHER[0],LEHER[1]+kerah,LEHER[2]+.02]);jl=np.linalg.norm(X-lh,axis=1);tn=X[batas&(X[:,1]>LEHER[1]-.13)&(abs(X[:,0])<.17)&(tb>.5)]
if len(tn):
    kt=KDTree(len(tn));[kt.insert(p,i) for i,p in enumerate(tn)];kt.balance();dl=np.array([kt.find(p)[2] for p in X]);pin=np.clip(1-dl/.02,0,1)**.5
if nama=='jaket':pin=np.maximum(pin,(X[:,1]>LEHER[1]+kerah-.03)*(abs(X[:,0])<.12)*(tb>.6)*1.)
# --- badan bergerak dari istirahat ke pose
arm_d=bpy.data.armatures.new('r');ro=bpy.data.objects.new('r',arm_d);S.collection.objects.link(ro);bpy.context.view_layer.objects.active=ro;bpy.ops.object.mode_set(mode='EDIT')
for n in t.nama:
    b=arm_d.edit_bones.new(n);b.head=t.H(n);b.tail=t.T(n)
    if (b.tail-b.head).length<1e-4:b.tail=b.head+Vector((0,.01,0))
bpy.ops.object.mode_set(mode='POSE');K=[(1,0.),(5,.12),(10,.45),(15,.8),(20,1.),(FR,1.)]
for fr,k in K:
    G=t.matriks(k)
    for n in t.nama:
        pb=ro.pose.bones[n];m=pb.bone.matrix_local;pb.rotation_mode='QUATERNION';mb=m.inverted()@Matrix(G[n].tolist())@m;pb.matrix_basis=mb;pb.keyframe_insert('location',frame=fr);pb.keyframe_insert('rotation_quaternion',frame=fr)
bpy.ops.object.mode_set(mode='OBJECT')
def ikat(o,w):
    for j,n in enumerate(t.nama):
        i=np.where(w[:,j]>1e-4)[0]
        if len(i):
            g=o.vertex_groups.new(name=n)
            for a in i:g.add([int(a)],float(w[a,j]),'REPLACE')
    m=o.modifiers.new('a','ARMATURE');m.object=ro;m.use_deform_preserve_volume=True
badan=ob('badan',t.V,t.F);ikat(badan,t.w);tabrak=ob('tabrak',t.V,[f for f in t.F if wt[f].mean()<.5]);ikat(tabrak,t.w);tabrak.modifiers.new('c','COLLISION');c=tabrak.collision;c.thickness_outer=.005;c.thickness_inner=.02;c.cloth_friction=12;c.damping=.6
baju=ob('baju',Y,Q);ikat(baju,W);g=baju.vertex_groups.new(name='pin')
for i in np.where(pin>.02)[0]:g.add([int(i)],float(pin[i]),'REPLACE')
def kain(o,masa,lentur,tegang,mutu=7,diri=False,pinn='pin'):
    m=o.modifiers.new('k','CLOTH');s=m.settings;s.quality=mutu;s.mass=masa;s.air_damping=1.2;s.tension_stiffness=s.compression_stiffness=tegang;s.shear_stiffness=tegang*.4;s.bending_stiffness=lentur;s.tension_damping=s.compression_damping=6;s.bending_damping=.6;s.vertex_group_mass=pinn;s.pin_stiffness=1.
    k=m.collision_settings;k.collision_quality=3;k.distance_min=.004;k.use_self_collision=diri;k.self_distance_min=.004;m.point_cache.frame_start=1;m.point_cache.frame_end=FR;return m
kain(baju,*dict(kaus=(.18,.12,16),hijab=(.16,.08,14),jaket=(.32,2.2,22))[nama])
for f in range(1,FR+1):S.frame_set(f)
vb,fb=ambil(baju);vt,ft=ambil(badan);print(nama,'baju',len(vb),'titik, y',vb[:,1].min().round(2),vb[:,1].max().round(2),'maks geser',np.abs(vb).max().round(2),'%.0f dtk'%(time.time()-t0),flush=True)
KEL=dict(X=X,arm=arm,S1=S1,batas=batas,pin=pin);out=dict(baju=vb,rest=X,arm=arm,sp=S1,bt=vt,br=t.V,bsp=sp,barm=wl,W=W,bw=t.w,nama=np.array(t.nama),induk=np.array([t.b[n]['parent'] or '' for n in t.nama]),kepala=np.array([t.H(n) for n in t.nama]),R=np.array([[PZ[p][n] for n in t.nama] for p in POSE]),pose=np.array(POSE),leher=LEHER)
def segi(f):return np.array([[q[0],q[i],q[i+1]] for q in f for i in range(1,len(q)-1)],np.int32)
wk=t.w[:,kel(['upperleg','lowerleg','pelvis','root'])].sum(1);G=t.matriks(1);Vn=np.zeros_like(vt);
for f in ft:
    c=np.cross(vt[f[2]]-vt[f[0]],vt[f[-1]]-vt[f[1]])
    for i in f:Vn[i]+=c
Vn/=np.maximum(np.linalg.norm(Vn,axis=1,keepdims=True),1e-9);out.update(cel=vt+Vn*.003,celF=segi([f for f in t.F if t.V[f][:,1].mean()<.88 and t.V[f][:,1].mean()>.09 and wl[f].mean()<.3 and wt[f].mean()<.99]));out.update(bajuF=segi(fb),btF=segi(ft),tangan=np.array([G['wrist.'+q] for q in 'RL']),wrist=np.array([t.H('wrist.'+q) for q in 'RL']))
sendi={n:(G[n]@np.r_[t.H(n),1])[:3].round(4).tolist() for n in t.nama if any(k in n for k in('finger','wrist','neck'))};sendi.update({n+'_u':(G[n]@np.r_[t.T(n),1])[:3].round(4).tolist() for n in t.nama if n.startswith('finger')});json.dump(sendi,open(D+nama+'_sendi.json','w'))
np.savez_compressed(D+nama+'.npz',**out);print(nama,'selesai %.0f dtk'%(time.time()-t0))
