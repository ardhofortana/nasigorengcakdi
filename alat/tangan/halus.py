# Perhalus mesh lengan (posisi istirahat + pose) dengan topologi yang sama -> npz segitiga
import bpy,sys,json,numpy as np
nama,lv=sys.argv[1],int(sys.argv[2]);d=np.load(nama+'.npz');p=d['pilih'];m=-np.ones(len(d['v']),int);m[p]=np.arange(len(p))
F=[[int(m[i]) for i in q if i>=0] for q in d['F']];T=[[int(i) for i in q if i>=0] for q in d['T']];VT=d['VT'];hasil={}
bpy.ops.wm.read_factory_settings(use_empty=True)
for k,V in(('v',d['v'][p]),('rest',d['rest'][p])):
    me=bpy.data.meshes.new(k);me.from_pydata(V.tolist(),[],F);uv=me.uv_layers.new(name='UVMap');uv.data.foreach_set('uv',np.concatenate([VT[t] for t in T]).ravel());o=bpy.data.objects.new(k,me);bpy.context.collection.objects.link(o)
    s=o.modifiers.new('s','SUBSURF');s.levels=lv;s.render_levels=lv;s.uv_smooth='PRESERVE_BOUNDARIES';e=o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh();e.calc_loop_triangles()
    n=len(e.vertices);a=np.empty(n*3);e.vertices.foreach_get('co',a);hasil[k]=a.reshape(-1,3);b=np.empty(n*3);e.vertices.foreach_get('normal',b);hasil['n_'+k]=b.reshape(-1,3)
    if k=='v':
        t=np.empty(len(e.loop_triangles)*3,int);e.loop_triangles.foreach_get('vertices',t);hasil['tri']=t.reshape(-1,3);t2=t.copy();e.loop_triangles.foreach_get('loops',t2);u=np.empty(len(e.loops)*2);e.uv_layers[0].data.foreach_get('uv',u);hasil['uv']=u.reshape(-1,2)[t2].reshape(-1,3,2)
np.savez(f'{nama}_h{lv}.npz',**hasil);print(nama,lv,len(hasil['v']),len(hasil['tri']),'uv',hasil['uv'].min((0,1)),hasil['uv'].max((0,1)))
