# Kerudung: kerucut kain dari bawah dagu, dijatuhkan ke bahu dan dada di atas baju yang sudah jadi
import os,json,time,sys,numpy as np,bpy
D=os.environ.get('KERJA','.')+'/';d=dict(np.load(D+'hijab.npz'));sd=json.load(open(D+'hijab_sendi.json'));kp=np.array(sd['neck03']);FR=int(sys.argv[1]) if len(sys.argv)>1 else 46;t0=time.time()
bpy.ops.wm.read_factory_settings(use_empty=True);S=bpy.context.scene;S.gravity=(0,-9.81,0);S.frame_start=1;S.frame_end=FR
def ob(n,v,f):
    u,i=np.unique(f,return_inverse=True);me=bpy.data.meshes.new(n);me.from_pydata(v[u].tolist(),[],i.reshape(np.shape(f)).tolist());o=bpy.data.objects.new(n,me);S.collection.objects.link(o);return o
def keras(o,luar,gesek):o.modifiers.new('c','COLLISION');q=o.collision;q.thickness_outer=luar;q.thickness_inner=.015;q.cloth_friction=gesek
F=d['bajuF'];keras(ob('baju',d['baju'],F[d['baju'][F][:,:,1].mean(1)>1.0]),.004,14);F=d['btF'];keras(ob('badan',d['bt'],F[(d['bt'][F][:,:,1].mean(1)>1.18)&(d['barm'][F].mean(1)<.4)]),.007,10)
NA,NR=112,34;V=[];rng=np.random.default_rng(4);fase=rng.uniform(0,6.28,6)
for r in range(NR):
    u=r/(NR-1)
    for a in range(NA):
        th=2*np.pi*a/NA;s,c=np.sin(th),np.cos(th);R1=.315+.05*max(c,0)-.04*max(-c,0);R0=np.array([.083*s,.103*c+.012]);x=u**.9;p=R0*(1-x)+np.array([s,c])*R1*x;gel=(.012*np.sin(5*th+fase[0]+u*2)+.009*np.sin(9*th+fase[1])+.006*np.sin(14*th+fase[2]))*u
        V.append([kp[0]+p[0]*(1+gel*3),kp[1]+.045-.07*u-.13*u*u+gel,kp[2]+p[1]*(1+gel*3)])
Fk=[[r*NA+a,(r+1)*NA+a,(r+1)*NA+(a+1)%NA,r*NA+(a+1)%NA] for r in range(NR-1) for a in range(NA)];me=bpy.data.meshes.new('k');me.from_pydata(V,[],Fk);ke=bpy.data.objects.new('k',me);S.collection.objects.link(ke)
g=ke.vertex_groups.new(name='pin');[g.add([a+r*NA],[1.,.7,.3][r],'REPLACE') for r in range(3) for a in range(NA)]
m=ke.modifiers.new('k','CLOTH');s=m.settings;s.quality=6;s.mass=.15;s.air_damping=.6;s.tension_stiffness=s.compression_stiffness=12;s.shear_stiffness=4;s.bending_stiffness=.04;s.tension_damping=s.compression_damping=4;s.bending_damping=.3;s.vertex_group_mass='pin';k=m.collision_settings;k.collision_quality=3;k.distance_min=.004;k.use_self_collision=False;m.point_cache.frame_start=1;m.point_cache.frame_end=FR
for f in range(1,FR+1):S.frame_set(f)
e=ke.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh();v=np.zeros(len(e.vertices)*3,np.float32);e.vertices.foreach_get('co',v);v=v.reshape(-1,3);d.update(ker=v,kerF=np.array([[q[0],q[i],q[i+1]] for q in Fk for i in(1,2)],np.int32),kerR=np.array(V));np.savez_compressed(D+'hijab.npz',**d);print('kerudung y',v[:,1].min().round(2),v[:,1].max().round(2),'%.0f dtk'%(time.time()-t0))
