import bpy,os,sys,json,numpy as np
from mathutils import Vector,Matrix
nama,mode=sys.argv[1],sys.argv[2];D=os.getcwd()+'/';d=np.load(D+nama+'_h2.npz');uv=np.load(D+nama+'_kulit.npz')['uv'];j=json.load(open(D+nama+'.json'))
bpy.ops.wm.read_factory_settings(use_empty=True);S=bpy.context.scene;S.render.engine='CYCLES';S.cycles.device='CPU'
me=bpy.data.meshes.new('t');me.from_pydata(d['v'].tolist(),[],d['tri'].tolist());me.uv_layers.new(name='u').data.foreach_set('uv',uv.reshape(-1));me.polygons.foreach_set('use_smooth',[True]*len(me.polygons));o=bpy.data.objects.new('t',me);S.collection.objects.link(o)
m=bpy.data.materials.new('m');m.use_nodes=True;nt=m.node_tree;b=nt.nodes['Principled BSDF'];me.materials.append(m)
a=Vector(j['a']);bpy.ops.mesh.primitive_cylinder_add(radius=j['r'],depth=.2,vertices=48);c=bpy.context.object;c.matrix_world=Matrix.Translation(Vector(j['q']))@a.to_track_quat('Z','Y').to_matrix().to_4x4()
if mode=='ao':
    img=bpy.data.images.new('ao',1024,1024);n=nt.nodes.new('ShaderNodeTexImage');n.image=img;nt.nodes.active=n;w=bpy.data.worlds.new('w');S.world=w;w.light_settings.distance=.035
    bpy.ops.object.select_all(action='DESELECT');o.select_set(True);bpy.context.view_layer.objects.active=o;S.cycles.samples=48;S.render.bake.margin=6;bpy.ops.object.bake(type='AO');img.filepath_raw=D+nama+'_ao.png';img.file_format='PNG';img.save();sys.exit()
def tx(f,data):
    n=nt.nodes.new('ShaderNodeTexImage');n.image=bpy.data.images.load(D+nama+f)
    if data:n.image.colorspace_settings.name='Non-Color'
    return n
nt.links.new(tx('_warna.png',0).outputs[0],b.inputs['Base Color']);q=nt.nodes.new('ShaderNodeNormalMap');nt.links.new(tx('_normal.png',1).outputs[0],q.inputs['Color']);nt.links.new(q.outputs[0],b.inputs['Normal']);sp=nt.nodes.new('ShaderNodeSeparateColor');nt.links.new(tx('_orm.png',1).outputs[0],sp.inputs[0]);nt.links.new(sp.outputs[1],b.inputs['Roughness'])
k=bpy.data.materials.new('k');k.use_nodes=True;k.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value=(.25,.11,.04,1);c.data.materials.append(k)
w=bpy.data.worlds.new('w');S.world=w;w.use_nodes=True;w.node_tree.nodes['Background'].inputs[0].default_value=(.12,.14,.18,1);bpy.ops.object.light_add(type='AREA',location=(-.3,.6,-.35));l=bpy.context.object;l.data.energy=9;l.data.size=.12;l.data.color=(1,.85,.68);l.rotation_euler=(Vector((0,-.02,-.05))-l.location).to_track_quat('-Z','Y').to_euler()
cam=bpy.data.cameras.new('c');cam.lens=85;co=bpy.data.objects.new('c',cam);S.collection.objects.link(co);S.camera=co;S.cycles.samples=20;S.render.resolution_x=S.render.resolution_y=520;S.view_settings.view_transform='Standard'
for i,(p,t) in enumerate([((-.12,.46,.34),(0,-.01,0)),((-.38,.22,-.12),(-.01,-.03,-.09)),((.1,.35,-.36),(0,-.02,-.08))]):
    co.location=p;co.rotation_euler=(Vector(t)-Vector(p)).to_track_quat('-Z','Y').to_euler();S.render.filepath=D+f'_p{i}.png';bpy.ops.render.render(write_still=True)
